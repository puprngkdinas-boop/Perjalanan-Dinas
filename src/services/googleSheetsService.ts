import { ASNEmployee, DPABudgetItem, SPTPackage, PetugasSPPD } from '../types';
import { getASNByNo } from '../utils/formatters';

export const DASHBOARD_SHEET_TABS = [
  'Rekap_SPT_SPD',
  'Rincian_SPD_Petugas',
  'Master_ASN',
  'Kontrol_DPA',
  'SIM_SPPD_DATA',
] as const;

export interface SheetTabMeta {
  sheetId: number;
  title: string;
  rowCount: number;
  columnCount: number;
}

export interface SpreadsheetMeta {
  spreadsheetId: string;
  title: string;
  sheets: SheetTabMeta[];
}

export interface DashboardSyncPayload {
  sptPackages: SPTPackage[];
  asnDatabase: ASNEmployee[];
  dpaBudgets: DPABudgetItem[];
}

export class SheetsAuthError extends Error {
  needsConsent: boolean;
  constructor(message: string, needsConsent = false) {
    super(message);
    this.name = 'SheetsAuthError';
    this.needsConsent = needsConsent;
  }
}

const SPREADSHEET_ID_REGEX = /^[a-zA-Z0-9-_]{15,120}$/;

function extractCandidateUrl(input: string): string {
  const trimmed = input.trim();
  const urlMatch = trimmed.match(/https?:\/\/[^\s"'<>]+/i);
  if (urlMatch) return urlMatch[0];
  const bareMatch = trimmed.match(
    /(?:docs|drive)\.google\.com\/[^\s"'<>]+/i
  );
  if (bareMatch) return `https://${bareMatch[0]}`;
  return trimmed;
}

export function explainSpreadsheetUrlIssue(input: string): string {
  const candidate = extractCandidateUrl(input);
  if (!candidate) {
    return 'Tempelkan URL Google Sheets atau Spreadsheet ID terlebih dahulu.';
  }
  if (/\/spreadsheets\/d\/e\//i.test(candidate)) {
    return 'Tautan "Publish to web" (/d/e/...) tidak dapat dipakai untuk sinkronisasi 2 arah. Buka spreadsheet Anda lalu salin URL dari tombol Bagikan (Share) atau address bar browser (berisi /spreadsheets/d/ID/edit).';
  }
  return 'Format tautan tidak dikenali. Gunakan URL Google Sheets seperti https://docs.google.com/spreadsheets/d/1AbCdEf.../edit atau tempel Spreadsheet ID-nya.';
}

export function extractSpreadsheetId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  if (SPREADSHEET_ID_REGEX.test(trimmed)) {
    return trimmed;
  }

  const candidate = extractCandidateUrl(trimmed);
  if (/\/spreadsheets\/d\/e\//i.test(candidate)) {
    return null;
  }

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'https:') {
      return null;
    }

    if (parsed.hostname === 'docs.google.com') {
      const match = parsed.pathname.match(
        /\/spreadsheets(?:\/u\/\d+)?\/d\/([a-zA-Z0-9-_]{15,120})/
      );
      return match ? match[1] : null;
    }

    if (parsed.hostname === 'drive.google.com') {
      const fileMatch = parsed.pathname.match(
        /\/file\/d\/([a-zA-Z0-9-_]{15,120})/
      );
      if (fileMatch) return fileMatch[1];
      const idParam = parsed.searchParams.get('id');
      if (idParam && SPREADSHEET_ID_REGEX.test(idParam)) return idParam;
    }

    return null;
  } catch {
    return null;
  }
}

export function buildSafeSpreadsheetUrl(spreadsheetId: string): string | null {
  if (!SPREADSHEET_ID_REGEX.test(spreadsheetId)) return null;
  return `https://docs.google.com/spreadsheets/d/${encodeURIComponent(spreadsheetId)}/edit`;
}

function escapeSheetTitle(sheetTitle: string): string {
  return `'${sheetTitle.replace(/'/g, "''")}'`;
}

async function sheetsFetch<T>(
  url: string,
  accessToken: string,
  init?: RequestInit
): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });

  if (res.status === 401) {
    throw new SheetsAuthError(
      'Sesi akses Google Sheets berakhir. Silakan masuk kembali dengan Google.'
    );
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const rawMsg: string = data?.error?.message || '';
    const statusText: string = data?.error?.status || '';
    const detailsText = JSON.stringify(data?.error?.details || '');
    const combined = `${statusText} ${rawMsg} ${detailsText}`.toLowerCase();

    if (res.status === 403) {
      if (combined.includes('insufficient') || combined.includes('scope')) {
        throw new SheetsAuthError(
          'Izin akses Google Sheets belum dicentang saat masuk dengan Google. Klik "Izinkan Ulang Google Sheets" dan pastikan kotak izin Google Sheets dicentang.',
          true
        );
      }
      if (
        combined.includes('has not been used') ||
        combined.includes('is disabled') ||
        combined.includes('service_disabled')
      ) {
        throw new Error(
          'Google Sheets API belum aktif pada proyek Google Cloud aplikasi ini. Hubungi pengelola untuk mengaktifkan sheets.googleapis.com.'
        );
      }
      throw new Error(
        'Akun Google Anda tidak memiliki izin akses ke spreadsheet ini. Pastikan file Google Sheets sudah dibagikan (Share) ke akun Google yang Anda gunakan sebagai Editor.'
      );
    }

    if (res.status === 404) {
      throw new Error(
        'Spreadsheet tidak ditemukan (404). Periksa kembali URL atau Spreadsheet ID yang dimasukkan.'
      );
    }

    if (
      res.status === 400 &&
      combined.includes('not supported for this document')
    ) {
      throw new Error(
        'File tersebut masih berformat Excel (.xlsx) di Google Drive. Buka file di Google Sheets lalu pilih menu File → Simpan sebagai Google Spreadsheet, kemudian hubungkan link file barunya.'
      );
    }

    throw new Error(
      rawMsg || `Permintaan Google Sheets gagal (HTTP ${res.status}).`
    );
  }

  return data as T;
}

export async function fetchSpreadsheetMetadata(
  accessToken: string,
  spreadsheetId: string
): Promise<SpreadsheetMeta> {
  const safeId = encodeURIComponent(spreadsheetId);
  const data = await sheetsFetch<{
    spreadsheetId: string;
    properties?: { title?: string };
    sheets?: Array<{
      properties?: {
        sheetId?: number;
        title?: string;
        gridProperties?: { rowCount?: number; columnCount?: number };
      };
    }>;
  }>(
    `https://sheets.googleapis.com/v4/spreadsheets/${safeId}?fields=spreadsheetId,properties.title,sheets.properties(sheetId,title,gridProperties)`,
    accessToken
  );

  return {
    spreadsheetId: data.spreadsheetId,
    title: data.properties?.title || 'Google Spreadsheet',
    sheets: (data.sheets || []).map((s) => ({
      sheetId: s.properties?.sheetId ?? 0,
      title: s.properties?.title || 'Sheet1',
      rowCount: s.properties?.gridProperties?.rowCount ?? 1000,
      columnCount: s.properties?.gridProperties?.columnCount ?? 26,
    })),
  };
}

export async function readSheetValues(
  accessToken: string,
  spreadsheetId: string,
  sheetTitle: string,
  rangeSuffix = 'A1:Z500'
): Promise<string[][]> {
  const safeId = encodeURIComponent(spreadsheetId);
  const fullRange = encodeURIComponent(
    `${escapeSheetTitle(sheetTitle)}!${rangeSuffix}`
  );
  const data = await sheetsFetch<{ values?: unknown[][] }>(
    `https://sheets.googleapis.com/v4/spreadsheets/${safeId}/values/${fullRange}`,
    accessToken
  );

  return (data.values || []).map((row) =>
    Array.isArray(row) ? row.map((cell) => String(cell ?? '')) : []
  );
}

function parseRupiahNumber(raw: string | undefined): number {
  if (!raw) return 0;
  let cleaned = raw.trim().replace(/,-$/, '').replace(/[^\d.,-]/g, '');
  if (!cleaned) return 0;

  const hasComma = cleaned.includes(',');
  const hasDot = cleaned.includes('.');

  if (hasComma && hasDot) {
    if (cleaned.lastIndexOf(',') > cleaned.lastIndexOf('.')) {
      cleaned = cleaned.replace(/\./g, '').replace(',', '.');
    } else {
      cleaned = cleaned.replace(/,/g, '');
    }
  } else if (hasComma) {
    const parts = cleaned.split(',');
    if (parts.length > 2 || parts[parts.length - 1].length === 3) {
      cleaned = cleaned.replace(/,/g, '');
    } else {
      cleaned = cleaned.replace(',', '.');
    }
  } else if (hasDot) {
    const parts = cleaned.split('.');
    if (parts.length > 2 || parts[parts.length - 1].length === 3) {
      cleaned = cleaned.replace(/\./g, '');
    }
  }

  const num = Number(cleaned);
  return Number.isFinite(num) && num >= 0 ? Math.round(num) : 0;
}

function findColumnIndex(headers: string[], keywords: string[]): number {
  const normalized = headers.map((h) => h.toLowerCase().trim());
  for (const kw of keywords) {
    const exact = normalized.findIndex((h) => h === kw);
    if (exact !== -1) return exact;
  }
  for (const kw of keywords) {
    const partial = normalized.findIndex((h) => h.includes(kw));
    if (partial !== -1) return partial;
  }
  return -1;
}

function buildSpreadsheetRows(payload: DashboardSyncPayload) {
  const { sptPackages, asnDatabase, dpaBudgets } = payload;

  // 1. Rekap_SPT_SPD (sertakan ID_Paket di kolom R untuk sinkronisasi 2 arah)
  const rekapRows: (string | number)[][] = [
    [
      'No',
      'Nomor SPT',
      'Bidang',
      'Kode Rekening',
      'Sumber Dana',
      'Maksud Perjalanan Dinas',
      'Tujuan',
      'Tempat Berangkat',
      'Tanggal Berangkat',
      'Tanggal Kembali',
      'Lama (Hari)',
      'Jumlah Personel',
      'Tim Pelaksana',
      'Total Bruto (Rp)',
      'Total PFK (Rp)',
      'Total Neto (Rp)',
      'Status Bayar',
      'ID_Paket',
    ],
    ...sptPackages.map((pkg, idx) => {
      const totalBruto = pkg.petugas.reduce((s, p) => s + p.bruto, 0);
      const totalPfk = pkg.petugas.reduce((s, p) => s + p.pfk, 0);
      const totalNeto = pkg.petugas.reduce((s, p) => s + p.neto, 0);
      const teamNames = pkg.petugas
        .map((p) => getASNByNo(asnDatabase, p.asnNo).nama)
        .join('; ');
      return [
        idx + 1,
        pkg.nomorSpt,
        pkg.bidang,
        pkg.kodeRekening,
        pkg.sumberDana,
        pkg.maksud,
        pkg.tujuanList.map((t) => t.desa).join('; '),
        pkg.tempatBerangkat,
        pkg.tglBerangkat,
        pkg.tglKembali,
        pkg.lamaHari,
        pkg.petugas.length,
        teamNames,
        totalBruto,
        totalPfk,
        totalNeto,
        pkg.statusBayar,
        pkg.id,
      ];
    }),
  ];

  // 2. Rincian_SPD_Petugas (sertakan ID_Paket & No_ASN di kolom P-Q untuk sinkronisasi 2 arah)
  const rincianRows: (string | number)[][] = [
    [
      'No',
      'Nomor SPT',
      'Nomor SPD',
      'Bidang',
      'Nama Pegawai',
      'NIP',
      'Pangkat / Gol',
      'Jabatan',
      'Tingkat',
      'Bank',
      'No. Rekening',
      'Bruto (Rp)',
      'PFK (Rp)',
      'Neto (Rp)',
      'Status Transfer',
      'ID_Paket',
      'No_ASN',
    ],
  ];
  let rowNo = 1;
  sptPackages.forEach((pkg) => {
    pkg.petugas.forEach((pet) => {
      const emp = getASNByNo(asnDatabase, pet.asnNo);
      rincianRows.push([
        rowNo++,
        pkg.nomorSpt,
        pet.nomorSpd,
        pkg.bidang,
        emp.nama,
        emp.nip,
        emp.pangkat,
        emp.jabatan,
        emp.tingkat,
        emp.bank,
        emp.rekening,
        pet.bruto,
        pet.pfk,
        pet.neto,
        pet.statusTx,
        pkg.id,
        pet.asnNo,
      ]);
    });
  });

  // 3. Master_ASN
  const asnRows: (string | number)[][] = [
    [
      'No',
      'Nama',
      'NIP',
      'Pangkat / Golongan',
      'Jabatan',
      'Tingkat',
      'NPWP',
      'Bank',
      'No. Rekening',
    ],
    ...asnDatabase.map((emp) => [
      emp.no,
      emp.nama,
      emp.nip,
      emp.pangkat,
      emp.jabatan,
      emp.tingkat,
      emp.npwp,
      emp.bank,
      emp.rekening,
    ]),
  ];

  // 4. Kontrol_DPA
  const dpaRows: (string | number)[][] = [
    [
      'ID',
      'Tahun',
      'Bidang',
      'Nama Sub Kegiatan',
      'Kode Rekening',
      'Sumber Dana',
      'Pagu Anggaran (Rp)',
      'Realisasi Terpakai (Rp)',
      'Sisa Anggaran (Rp)',
    ],
    ...dpaBudgets.map((dpa) => {
      const used = sptPackages
        .filter((p) => p.kodeRekening.trim() === dpa.kodeRekening.trim())
        .reduce(
          (s, p) => s + p.petugas.reduce((ps, pet) => ps + pet.bruto, 0),
          0
        );
      return [
        dpa.id,
        dpa.tahun,
        dpa.bidang,
        dpa.namaSubKegiatan,
        dpa.kodeRekening,
        dpa.sumberDana,
        dpa.paguAnggaran,
        used,
        dpa.paguAnggaran - used,
      ];
    }),
  ];

  // 5. SIM_SPPD_DATA (backup struktur detail tanpa gambar base64 besar)
  const sanitizedPackages = sptPackages.map((pkg) => ({
    ...pkg,
    visualDocs: pkg.visualDocs.map((v) =>
      v.imageUrl && v.imageUrl.length > 2000
        ? { ...v, imageUrl: undefined }
        : v
    ),
  }));
  const jsonStr = JSON.stringify({
    version: 2,
    updatedAt: new Date().toISOString(),
    sptPackages: sanitizedPackages,
    asnDatabase,
    dpaBudgets,
  });

  const CHUNK_SIZE = 35000;
  const dataRows: string[][] = [['Chunk_Index', 'JSON_Payload']];
  for (let i = 0; i < jsonStr.length; i += CHUNK_SIZE) {
    dataRows.push([
      String(Math.floor(i / CHUNK_SIZE)),
      jsonStr.slice(i, i + CHUNK_SIZE),
    ]);
  }

  return {
    rekapRows,
    rincianRows,
    asnRows,
    dpaRows,
    dataRows,
  };
}

export async function createDashboardSpreadsheet(
  accessToken: string,
  title: string,
  payload: DashboardSyncPayload
): Promise<SpreadsheetMeta> {
  const created = await sheetsFetch<{
    spreadsheetId: string;
    properties?: { title?: string };
    sheets?: Array<{
      properties?: {
        sheetId?: number;
        title?: string;
        gridProperties?: { rowCount?: number; columnCount?: number };
      };
    }>;
  }>('https://sheets.googleapis.com/v4/spreadsheets', accessToken, {
    method: 'POST',
    body: JSON.stringify({
      properties: {
        title: title.trim() || 'SIM-SPPD Dinas PUPR Kab. Nagekeo (TA 2026)',
      },
      sheets: DASHBOARD_SHEET_TABS.map((tabName) => ({
        properties: { title: tabName },
      })),
    }),
  });

  const meta: SpreadsheetMeta = {
    spreadsheetId: created.spreadsheetId,
    title: created.properties?.title || title,
    sheets: (created.sheets || []).map((s) => ({
      sheetId: s.properties?.sheetId ?? 0,
      title: s.properties?.title || 'Sheet1',
      rowCount: s.properties?.gridProperties?.rowCount ?? 1000,
      columnCount: s.properties?.gridProperties?.columnCount ?? 26,
    })),
  };

  await syncDashboardToSpreadsheet(
    accessToken,
    meta.spreadsheetId,
    meta.sheets.map((s) => s.title),
    payload
  );

  return fetchSpreadsheetMetadata(accessToken, meta.spreadsheetId);
}

export async function syncDashboardToSpreadsheet(
  accessToken: string,
  spreadsheetId: string,
  existingSheetTitles: string[],
  payload: DashboardSyncPayload
): Promise<SpreadsheetMeta> {
  const safeId = encodeURIComponent(spreadsheetId);
  const missingTabs = DASHBOARD_SHEET_TABS.filter(
    (tab) => !existingSheetTitles.includes(tab)
  );

  if (missingTabs.length > 0) {
    await sheetsFetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${safeId}:batchUpdate`,
      accessToken,
      {
        method: 'POST',
        body: JSON.stringify({
          requests: missingTabs.map((tab) => ({
            addSheet: { properties: { title: tab } },
          })),
        }),
      }
    );
  }

  await sheetsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${safeId}/values:batchClear`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        ranges: DASHBOARD_SHEET_TABS.map(
          (tab) => `${escapeSheetTitle(tab)}!A1:Z1000`
        ),
      }),
    }
  );

  const { rekapRows, rincianRows, asnRows, dpaRows, dataRows } =
    buildSpreadsheetRows(payload);

  await sheetsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${safeId}/values:batchUpdate`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        valueInputOption: 'USER_ENTERED',
        data: [
          {
            range: `${escapeSheetTitle('Rekap_SPT_SPD')}!A1`,
            values: rekapRows,
          },
          {
            range: `${escapeSheetTitle('Rincian_SPD_Petugas')}!A1`,
            values: rincianRows,
          },
          {
            range: `${escapeSheetTitle('Master_ASN')}!A1`,
            values: asnRows,
          },
          {
            range: `${escapeSheetTitle('Kontrol_DPA')}!A1`,
            values: dpaRows,
          },
        ],
      }),
    }
  );

  await sheetsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${safeId}/values:batchUpdate`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        valueInputOption: 'RAW',
        data: [
          {
            range: `${escapeSheetTitle('SIM_SPPD_DATA')}!A1`,
            values: dataRows,
          },
        ],
      }),
    }
  );

  return fetchSpreadsheetMetadata(accessToken, spreadsheetId);
}

function parseAsnRows(rows: string[][]): ASNEmployee[] {
  if (rows.length <= 1) return [];
  const headers = rows[0];
  const colNo = findColumnIndex(headers, ['no', 'nomor']);
  const colNama = findColumnIndex(headers, ['nama pegawai', 'nama asn', 'nama']);
  const colNip = findColumnIndex(headers, ['nip']);
  const colPangkat = findColumnIndex(headers, ['pangkat', 'golongan', 'gol']);
  const colJabatan = findColumnIndex(headers, ['jabatan']);
  const colTingkat = findColumnIndex(headers, ['tingkat']);
  const colNpwp = findColumnIndex(headers, ['npwp']);
  const colBank = findColumnIndex(headers, ['bank']);
  const colRek = findColumnIndex(headers, ['rekening', 'no rek', 'no. rek']);

  const nameIdx = colNama !== -1 ? colNama : 1;
  return rows
    .slice(1)
    .filter((r) => (r[nameIdx] || '').trim().length > 0)
    .map((r, idx) => {
      const tingkatRaw = (colTingkat !== -1 ? r[colTingkat] : r[5] || 'E')
        .trim()
        .toUpperCase();
      const tingkat = (['C', 'D', 'E', 'F'].includes(tingkatRaw)
        ? tingkatRaw
        : 'E') as ASNEmployee['tingkat'];
      return {
        no: (colNo !== -1 ? Number(r[colNo]) : Number(r[0])) || idx + 1,
        nama: r[nameIdx].trim(),
        nip: (colNip !== -1 ? r[colNip] : r[2] || '-').trim() || '-',
        pangkat: (colPangkat !== -1 ? r[colPangkat] : r[3] || '-').trim() || '-',
        jabatan: (colJabatan !== -1 ? r[colJabatan] : r[4] || '-').trim() || '-',
        tingkat,
        npwp: (colNpwp !== -1 ? r[colNpwp] : r[6] || '-').trim() || '-',
        bank: (colBank !== -1 ? r[colBank] : r[7] || 'Bank NTT').trim() || 'Bank NTT',
        rekening: (colRek !== -1 ? r[colRek] : r[8] || '-').trim() || '-',
      };
    });
}

function parseDpaRows(rows: string[][]): DPABudgetItem[] {
  if (rows.length <= 1) return [];
  const headers = rows[0];
  const colId = findColumnIndex(headers, ['id']);
  const colTahun = findColumnIndex(headers, ['tahun', 'ta']);
  const colBidang = findColumnIndex(headers, ['bidang']);
  const colSub = findColumnIndex(headers, [
    'sub kegiatan',
    'nama sub',
    'kegiatan',
    'uraian',
  ]);
  const colRek = findColumnIndex(headers, ['kode rekening', 'rekening', 'kode rek']);
  const colSumber = findColumnIndex(headers, ['sumber dana', 'sumber']);
  const colPagu = findColumnIndex(headers, ['pagu', 'anggaran']);

  const subIdx = colSub !== -1 ? colSub : 3;
  const rekIdx = colRek !== -1 ? colRek : 4;

  return rows
    .slice(1)
    .filter((r) => (r[subIdx] || '').trim() || (r[rekIdx] || '').trim())
    .map((r, idx) => ({
      id: (colId !== -1 && r[colId] ? r[colId] : `dpa-sheet-${idx + 1}`).trim(),
      tahun: (colTahun !== -1 && r[colTahun] ? r[colTahun] : '2026').trim(),
      bidang: (colBidang !== -1 && r[colBidang] ? r[colBidang] : 'Sumber Daya Air').trim(),
      namaSubKegiatan: (r[subIdx] || `Sub Kegiatan ${idx + 1}`).trim(),
      kodeRekening: (r[rekIdx] || '1.03.02.2.02.0002.5.1.02.04.001.00003').trim(),
      sumberDana: (colSumber !== -1 && r[colSumber] ? r[colSumber] : 'DAU / APBD').trim(),
      paguAnggaran: parseRupiahNumber(colPagu !== -1 ? r[colPagu] : r[6]),
    }));
}

function parseSptRowsAndMerge(
  rekapRows: string[][],
  rincianRows: string[][],
  asnPool: ASNEmployee[],
  basePackages: SPTPackage[]
): SPTPackage[] {
  if (rekapRows.length <= 1) return basePackages;
  const headers = rekapRows[0];
  const colNomor = findColumnIndex(headers, ['nomor spt', 'no spt', 'spt']);
  const colBidang = findColumnIndex(headers, ['bidang']);
  const colRek = findColumnIndex(headers, ['kode rekening', 'kode rek', 'rekening']);
  const colSumber = findColumnIndex(headers, ['sumber dana', 'sumber']);
  const colMaksud = findColumnIndex(headers, ['maksud', 'perihal', 'uraian']);
  const colTujuan = findColumnIndex(headers, ['tujuan', 'lokasi', 'desa']);
  const colBerangkat = findColumnIndex(headers, ['tempat berangkat', 'asal']);
  const colTglPergi = findColumnIndex(headers, ['tanggal berangkat', 'tgl berangkat']);
  const colTglPulang = findColumnIndex(headers, ['tanggal kembali', 'tgl kembali']);
  const colLama = findColumnIndex(headers, ['lama']);
  const colTim = findColumnIndex(headers, ['tim', 'pelaksana', 'nama']);
  const colBruto = findColumnIndex(headers, ['bruto', 'total', 'biaya']);
  const colStatus = findColumnIndex(headers, ['status']);
  const colIdPaket = findColumnIndex(headers, ['id_paket', 'id paket']);

  // Parse Rincian_SPD_Petugas jika tersedia
  const rincianByPkgKey = new Map<string, PetugasSPPD[]>();
  if (rincianRows.length > 1) {
    const rHead = rincianRows[0];
    const rColSpt = findColumnIndex(rHead, ['nomor spt', 'no spt']);
    const rColSpd = findColumnIndex(rHead, ['nomor spd', 'no spd']);
    const rColNama = findColumnIndex(rHead, ['nama pegawai', 'nama']);
    const rColBruto = findColumnIndex(rHead, ['bruto']);
    const rColPfk = findColumnIndex(rHead, ['pfk']);
    const rColNeto = findColumnIndex(rHead, ['neto']);
    const rColTx = findColumnIndex(rHead, ['status transfer', 'status']);
    const rColPkgId = findColumnIndex(rHead, ['id_paket', 'id paket']);
    const rColAsnNo = findColumnIndex(rHead, ['no_asn', 'no asn']);

    rincianRows.slice(1).forEach((row) => {
      const sptKey = (rColSpt !== -1 ? row[rColSpt] : row[1] || '').trim();
      const pkgIdKey = (rColPkgId !== -1 ? row[rColPkgId] : '').trim();
      const groupKey = pkgIdKey || sptKey;
      if (!groupKey) return;

      const namaStr = (rColNama !== -1 ? row[rColNama] : row[4] || '').trim();
      const asnNoNum = rColAsnNo !== -1 ? Number(row[rColAsnNo]) : 0;
      const matchedEmp =
        (asnNoNum > 0 && asnPool.find((a) => a.no === asnNoNum)) ||
        asnPool.find(
          (a) => a.nama.toLowerCase() === namaStr.toLowerCase()
        ) ||
        asnPool.find((a) =>
          namaStr.toLowerCase().includes(a.nama.toLowerCase())
        ) ||
        asnPool[0];
      if (!matchedEmp) return;

      const bruto = parseRupiahNumber(rColBruto !== -1 ? row[rColBruto] : row[11]);
      const pfk = parseRupiahNumber(rColPfk !== -1 ? row[rColPfk] : row[12]);
      const rawNeto = parseRupiahNumber(rColNeto !== -1 ? row[rColNeto] : row[13]);
      const neto = rawNeto > 0 ? rawNeto : Math.max(0, bruto - pfk);
      const txRaw = (rColTx !== -1 ? row[rColTx] : row[14] || '').toLowerCase();
      const statusTx: PetugasSPPD['statusTx'] =
        txRaw.includes('berhasil') || txRaw.includes('lunas')
          ? 'Berhasil'
          : 'Pending';

      const list = rincianByPkgKey.get(groupKey) || [];
      list.push({
        asnNo: matchedEmp.no,
        nomorSpd: (rColSpd !== -1 ? row[rColSpd] : row[2] || sptKey).trim(),
        bruto,
        pfk,
        neto,
        statusTx,
      });
      rincianByPkgKey.set(groupKey, list);
    });
  }

  const nomorIdx = colNomor !== -1 ? colNomor : 1;

  return rekapRows
    .slice(1)
    .filter((r) => (r[nomorIdx] || '').trim().length > 0)
    .map((r, idx) => {
      const nomorSpt = r[nomorIdx].trim();
      const sheetPkgId = (colIdPaket !== -1 ? r[colIdPaket] : '').trim();
      const existing =
        (sheetPkgId && basePackages.find((p) => p.id === sheetPkgId)) ||
        basePackages.find(
          (p) => p.nomorSpt.trim().toLowerCase() === nomorSpt.toLowerCase()
        );

      const lamaHari = Math.max(
        1,
        Number(String(colLama !== -1 ? r[colLama] : existing?.lamaHari || '1').replace(/\D/g, '')) || 1
      );
      const totalBruto = parseRupiahNumber(colBruto !== -1 ? r[colBruto] : '0');
      const tujuanText = (
        colTujuan !== -1 && r[colTujuan]
          ? r[colTujuan]
          : existing?.tujuanList.map((t) => t.desa).join('; ') || 'Desa Nggolombai'
      ).trim();

      const statusRaw = (colStatus !== -1 ? r[colStatus] : '').toLowerCase();
      const isPaid = statusRaw
        ? statusRaw.includes('lunas') || statusRaw.includes('berhasil')
        : existing?.statusBayar === 'Lunas Transfer';

      const tujuanParts = tujuanText
        .split(';')
        .map((d) => d.trim())
        .filter(Boolean)
        .slice(0, 3);

      const mergedTujuanList = tujuanParts.map((desa, tIdx) => {
        const prevT = existing?.tujuanList[tIdx];
        if (prevT && prevT.desa.toLowerCase() === desa.toLowerCase()) {
          return prevT;
        }
        return {
          desa,
          jabatanPejabat: `Kepala ${desa}`,
          namaPejabat: '...........................',
          nipPejabat: '-',
        };
      });

      const rincianFromSheet =
        (sheetPkgId && rincianByPkgKey.get(sheetPkgId)) ||
        rincianByPkgKey.get(nomorSpt);

      let petugas = rincianFromSheet || existing?.petugas || [];
      if (petugas.length === 0) {
        const timText = (colTim !== -1 ? r[colTim] : '').trim();
        const names = timText
          .split(';')
          .map((n) => n.trim())
          .filter(Boolean);
        const matchedList = names
          .map((n) =>
            asnPool.find((a) =>
              n.toLowerCase().includes(a.nama.toLowerCase())
            )
          )
          .filter((a): a is ASNEmployee => Boolean(a));
        const selectedEmp = matchedList.length > 0 ? matchedList : asnPool.slice(0, 1);
        const brutoEach =
          totalBruto > 0
            ? Math.round(totalBruto / Math.max(1, selectedEmp.length))
            : 500000;
        petugas = selectedEmp.map((emp) => ({
          asnNo: emp.no,
          nomorSpd: nomorSpt,
          bruto: brutoEach,
          pfk: 0,
          neto: brutoEach,
          statusTx: isPaid ? 'Berhasil' : 'Pending',
        }));
      }

      const tglBerangkat = (
        colTglPergi !== -1 && r[colTglPergi]
          ? r[colTglPergi]
          : existing?.tglBerangkat || '14 Juli 2026'
      ).trim();
      const tglKembali = (
        colTglPulang !== -1 && r[colTglPulang]
          ? r[colTglPulang]
          : existing?.tglKembali || tglBerangkat
      ).trim();
      const maksud = (
        colMaksud !== -1 && r[colMaksud]
          ? r[colMaksud]
          : existing?.maksud || 'Perjalanan Dinas Bidang SDA'
      ).trim();

      return {
        id: existing?.id || sheetPkgId || `spt-sheet-${idx + 1}-${Date.now()}`,
        kodeKlasifikasi: existing?.kodeKlasifikasi || '000.1.2.3',
        indeksSpt: existing?.indeksSpt ?? 701 + idx,
        indeksBulan: existing?.indeksBulan || '06',
        indeksTahun: existing?.indeksTahun || '2026',
        nomorSpt,
        maksud,
        tujuanList: mergedTujuanList,
        tempatBerangkat: (
          colBerangkat !== -1 && r[colBerangkat]
            ? r[colBerangkat]
            : existing?.tempatBerangkat || 'Mbay'
        ).trim(),
        lamaHari,
        tglBerangkat,
        tglKembali,
        tglTtd: existing?.tglTtd || tglBerangkat,
        pejabatTtdKode: existing?.pejabatTtdKode || '1',
        alatAngkut: existing?.alatAngkut || 'Kendaraan Dinas / Pribadi',
        bidang: (
          colBidang !== -1 && r[colBidang]
            ? r[colBidang]
            : existing?.bidang || 'Sumber Daya Air'
        ).trim(),
        kodeRekening: (
          colRek !== -1 && r[colRek]
            ? r[colRek]
            : existing?.kodeRekening || '1.03.02.2.02.0002.5.1.02.04.001.00003'
        ).trim(),
        kodeRup: existing?.kodeRup || '-',
        sumberDana: (
          colSumber !== -1 && r[colSumber]
            ? r[colSumber]
            : existing?.sumberDana || 'DAU / APBD'
        ).trim(),
        biayaPerHari:
          existing?.biayaPerHari ??
          Math.round((totalBruto || 500000) / Math.max(1, lamaHari)),
        transportPP: existing?.transportPP ?? 0,
        statusBayar: isPaid ? 'Lunas Transfer' : 'Pending Transfer',
        petugas,
        hasilLaporan:
          existing?.hasilLaporan ||
          `Hasil pelaksanaan ${maksud} di ${tujuanText}.`,
        usulSaran:
          existing?.usulSaran ||
          'Koordinasi berkelanjutan dengan pemerintah setempat.',
        visualDocs:
          existing?.visualDocs || [
            {
              caption: `Dokumentasi - ${tujuanText}`,
              timestamp: tglBerangkat,
              coords: '-8.5821, 121.2814',
              color: '#0F294A',
            },
          ],
      };
    });
}

type TabReader = (tabTitle: string, rangeSuffix?: string) => Promise<string[][]>;

async function pullDashboardWithReader(
  sheetTitles: string[],
  readTab: TabReader,
  currentState: DashboardSyncPayload
): Promise<{
  payload: Partial<DashboardSyncPayload>;
  sourceSummary: string;
}> {
  const basePayload: DashboardSyncPayload = { ...currentState };
  const parts: string[] = [];

  if (sheetTitles.includes('SIM_SPPD_DATA')) {
    const rows = await readTab('SIM_SPPD_DATA', 'A2:B500');
    const joined = rows
      .sort((a, b) => Number(a[0] || 0) - Number(b[0] || 0))
      .map((r) => r[1] || '')
      .join('');

    if (joined) {
      try {
        const parsed = JSON.parse(joined);
        if (Array.isArray(parsed.sptPackages)) {
          basePayload.sptPackages = parsed.sptPackages;
        }
        if (Array.isArray(parsed.asnDatabase)) {
          basePayload.asnDatabase = parsed.asnDatabase;
        }
        if (Array.isArray(parsed.dpaBudgets)) {
          basePayload.dpaBudgets = parsed.dpaBudgets;
        }
      } catch {
        // lanjutkan pembacaan dari tab tabel jika JSON belum lengkap
      }
    }
  }

  const nextPayload: Partial<DashboardSyncPayload> = {};

  if (sheetTitles.includes('Master_ASN')) {
    const asnRows = await readTab('Master_ASN', 'A1:Z500');
    const parsedAsn = parseAsnRows(asnRows);
    if (parsedAsn.length > 0) {
      nextPayload.asnDatabase = parsedAsn;
      basePayload.asnDatabase = parsedAsn;
      parts.push(`${parsedAsn.length} ASN (Master_ASN)`);
    }
  } else if (sheetTitles.includes('SIM_SPPD_DATA')) {
    nextPayload.asnDatabase = basePayload.asnDatabase;
  }

  if (sheetTitles.includes('Kontrol_DPA')) {
    const dpaRows = await readTab('Kontrol_DPA', 'A1:Z500');
    const parsedDpa = parseDpaRows(dpaRows);
    if (parsedDpa.length > 0) {
      nextPayload.dpaBudgets = parsedDpa;
      basePayload.dpaBudgets = parsedDpa;
      parts.push(`${parsedDpa.length} Pagu DPA (Kontrol_DPA)`);
    }
  } else if (sheetTitles.includes('SIM_SPPD_DATA')) {
    nextPayload.dpaBudgets = basePayload.dpaBudgets;
  }

  if (sheetTitles.includes('Rekap_SPT_SPD')) {
    const rekapRows = await readTab('Rekap_SPT_SPD', 'A1:Z500');
    const rincianRows = sheetTitles.includes('Rincian_SPD_Petugas')
      ? await readTab('Rincian_SPD_Petugas', 'A1:Z500')
      : [];

    if (rekapRows.length > 1) {
      const mergedSpt = parseSptRowsAndMerge(
        rekapRows,
        rincianRows,
        basePayload.asnDatabase,
        basePayload.sptPackages
      );
      nextPayload.sptPackages = mergedSpt;
      parts.push(`${mergedSpt.length} Paket SPT (Rekap_SPT_SPD)`);
    }
  } else if (sheetTitles.includes('SIM_SPPD_DATA')) {
    nextPayload.sptPackages = basePayload.sptPackages;
    parts.push(`${basePayload.sptPackages.length} Paket SPT (SIM_SPPD_DATA)`);
  }

  if (parts.length === 0) {
    throw new Error(
      'Belum ada data pada tab standar (Rekap_SPT_SPD, Master_ASN, Kontrol_DPA) di spreadsheet ini. Gunakan "Kirim Dasbor → Sheets" terlebih dahulu atau pilih tab Anda pada Pemetaan Tab Khusus di bawah.'
    );
  }

  return {
    payload: nextPayload,
    sourceSummary: parts.join(' · '),
  };
}

export async function pullDashboardFromSpreadsheet(
  accessToken: string,
  spreadsheetId: string,
  sheetTitles: string[],
  currentState: DashboardSyncPayload
): Promise<{
  payload: Partial<DashboardSyncPayload>;
  sourceSummary: string;
}> {
  return pullDashboardWithReader(
    sheetTitles,
    (tab, range) => readSheetValues(accessToken, spreadsheetId, tab, range),
    currentState
  );
}

export interface CustomSheetMapping {
  asnTab?: string;
  dpaTab?: string;
  sptTab?: string;
}

async function importMappedWithReader(
  mapping: CustomSheetMapping,
  readTab: TabReader,
  currentState: DashboardSyncPayload
): Promise<{
  payload: Partial<DashboardSyncPayload>;
  sourceSummary: string;
}> {
  const payload: Partial<DashboardSyncPayload> = {};
  const parts: string[] = [];

  if (mapping.asnTab) {
    const rows = await readTab(mapping.asnTab, 'A1:Z500');
    const parsedAsn = parseAsnRows(rows);
    if (parsedAsn.length > 0) {
      payload.asnDatabase = parsedAsn;
      parts.push(`${parsedAsn.length} ASN dari "${mapping.asnTab}"`);
    }
  }

  if (mapping.dpaTab) {
    const rows = await readTab(mapping.dpaTab, 'A1:Z500');
    const parsedDpa = parseDpaRows(rows);
    if (parsedDpa.length > 0) {
      payload.dpaBudgets = parsedDpa;
      parts.push(`${parsedDpa.length} Pagu DPA dari "${mapping.dpaTab}"`);
    }
  }

  if (mapping.sptTab) {
    const rows = await readTab(mapping.sptTab, 'A1:Z500');
    const asnPool = payload.asnDatabase || currentState.asnDatabase;
    if (rows.length > 1) {
      const parsedSpt = parseSptRowsAndMerge(
        rows,
        [],
        asnPool,
        currentState.sptPackages
      );
      if (parsedSpt.length > 0) {
        payload.sptPackages = parsedSpt;
        parts.push(`${parsedSpt.length} Paket SPT dari "${mapping.sptTab}"`);
      }
    }
  }

  if (parts.length === 0) {
    throw new Error(
      'Baris data tidak ditemukan pada tab yang dipilih. Pastikan baris pertama (baris 1) berisi judul kolom (misalnya Nama, NIP, Kode Rekening, Pagu, Nomor SPT).'
    );
  }

  return {
    payload,
    sourceSummary: parts.join(', '),
  };
}

export async function importFromMappedTabs(
  accessToken: string,
  spreadsheetId: string,
  mapping: CustomSheetMapping,
  currentState: DashboardSyncPayload
): Promise<{
  payload: Partial<DashboardSyncPayload>;
  sourceSummary: string;
}> {
  return importMappedWithReader(
    mapping,
    (tab, range) => readSheetValues(accessToken, spreadsheetId, tab, range),
    currentState
  );
}

// =========================================================================
// JEMBATAN APPS SCRIPT WEB APP (OTOMATIS TERHUBUNG TANPA ORIGIN_MISMATCH)
// =========================================================================

export function validateAppsScriptUrl(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (
      parsed.protocol === 'https:' &&
      parsed.hostname === 'script.google.com' &&
      /^\/macros\/s\/[a-zA-Z0-9_-]+\/exec$/.test(parsed.pathname)
    ) {
      return `${parsed.origin}${parsed.pathname}`;
    }
  } catch {
    return null;
  }
  return null;
}

export const APPS_SCRIPT_BRIDGE_CODE = `function doGet(e) {
  try {
    var p = (e && e.parameter) || {};
    var action = p.action || 'meta';
    var ss = SpreadsheetApp.getActiveSpreadsheet();

    if (action === 'read') {
      var tabName = p.tab || '';
      var sheet = ss.getSheetByName(tabName);
      var limit = Math.min(Number(p.limit || 500), 600);
      return jsonOut({ ok: true, values: readSheetSafe(sheet, limit) });
    }

    if (action === 'pull') {
      var tabData = {};
      ss.getSheets().forEach(function (s) {
        var name = s.getName();
        tabData[name] = readSheetSafe(s, 600);
      });
      var meta = buildMeta(ss);
      meta.tabData = tabData;
      return jsonOut(meta);
    }

    return jsonOut(buildMeta(ss));
  } catch (err) {
    return jsonOut({ ok: false, error: err && err.message ? err.message : String(err) });
  }
}

function doPost(e) {
  try {
    var body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var ss = SpreadsheetApp.getActiveSpreadsheet();

    if (body.action === 'sync' && body.tabs) {
      var tabNames = Object.keys(body.tabs);
      tabNames.forEach(function (name) {
        var rows = body.tabs[name];
        if (!Array.isArray(rows) || rows.length === 0) return;
        var sheet = ss.getSheetByName(name) || ss.insertSheet(name);
        sheet.clearContents();
        var maxCols = rows.reduce(function (m, r) {
          return Math.max(m, Array.isArray(r) ? r.length : 0);
        }, 1);
        var padded = [];
        var formats = [];
        for (var i = 0; i < rows.length; i++) {
          var src = Array.isArray(rows[i]) ? rows[i] : [];
          var row = [];
          var fmt = [];
          for (var j = 0; j < maxCols; j++) {
            var val = j < src.length && src[j] !== null && src[j] !== undefined ? src[j] : '';
            row.push(val);
            fmt.push(typeof val === 'number' ? '0' : '@');
          }
          padded.push(row);
          formats.push(fmt);
        }
        var range = sheet.getRange(1, 1, padded.length, maxCols);
        range.setNumberFormats(formats);
        range.setValues(padded);
      });
      SpreadsheetApp.flush();
      return jsonOut(buildMeta(ss));
    }

    return jsonOut({ ok: false, error: 'Aksi tidak dikenal.' });
  } catch (err) {
    return jsonOut({ ok: false, error: err && err.message ? err.message : String(err) });
  }
}

function readSheetSafe(sheet, maxRows) {
  if (!sheet || sheet.getLastRow() === 0 || sheet.getLastColumn() === 0) {
    return [];
  }
  var r = Math.min(sheet.getLastRow(), maxRows);
  var c = Math.min(sheet.getLastColumn(), 26);
  return sheet.getRange(1, 1, r, c).getDisplayValues();
}

function buildMeta(ss) {
  return {
    ok: true,
    spreadsheetId: ss.getId(),
    title: ss.getName(),
    sheets: ss.getSheets().map(function (s) {
      return {
        sheetId: s.getSheetId(),
        title: s.getName(),
        rowCount: s.getMaxRows(),
        columnCount: s.getMaxColumns(),
      };
    }),
  };
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}`;

interface AppsScriptResponse {
  ok?: boolean;
  error?: string;
  spreadsheetId?: string;
  title?: string;
  sheets?: SheetTabMeta[];
  values?: string[][];
  tabData?: Record<string, string[][]>;
}

async function appsScriptFetch(
  url: string,
  init?: RequestInit
): Promise<AppsScriptResponse> {
  const safeUrl = validateAppsScriptUrl(url);
  if (!safeUrl && !url.startsWith('https://script.google.com/macros/s/')) {
    throw new Error(
      'URL Web App Apps Script harus berawalan https://script.google.com/macros/s/.../exec'
    );
  }

  let res: Response;
  try {
    res = await fetch(url, init);
  } catch {
    throw new Error(
      'Gagal terhubung ke Web App Apps Script. Pastikan saat Deploy dipilih "Yang memiliki akses: Siapa saja (Anyone)" dan URL Web App berakhiran /exec.'
    );
  }

  const text = await res.text();
  let parsed: AppsScriptResponse;
  try {
    parsed = JSON.parse(text) as AppsScriptResponse;
  } catch {
    throw new Error(
      'Apps Script tidak mengembalikan JSON. Pastikan kode jembatan sudah ditempel benar lalu pilih Deploy → Deployment Baru → Aplikasi Web (Akses: Siapa saja).'
    );
  }

  if (!res.ok || parsed.ok === false) {
    throw new Error(
      parsed.error || `Permintaan Apps Script gagal (HTTP ${res.status}).`
    );
  }

  return parsed;
}

function normalizeBridgeMeta(resp: AppsScriptResponse): SpreadsheetMeta {
  return {
    spreadsheetId: resp.spreadsheetId || '',
    title: resp.title || 'Google Spreadsheet',
    sheets: (resp.sheets || []).map((s) => ({
      sheetId: s.sheetId ?? 0,
      title: s.title || 'Sheet1',
      rowCount: s.rowCount ?? 1000,
      columnCount: s.columnCount ?? 26,
    })),
  };
}

export async function fetchAppsScriptMetadata(
  webAppUrl: string
): Promise<SpreadsheetMeta> {
  const safeUrl = validateAppsScriptUrl(webAppUrl);
  if (!safeUrl) {
    throw new Error(
      'Format URL Apps Script tidak valid. Harus berupa https://script.google.com/macros/s/.../exec'
    );
  }
  const resp = await appsScriptFetch(`${safeUrl}?action=meta`);
  return normalizeBridgeMeta(resp);
}

export async function readAppsScriptTabValues(
  webAppUrl: string,
  tabTitle: string,
  limit = 20
): Promise<string[][]> {
  const safeUrl = validateAppsScriptUrl(webAppUrl);
  if (!safeUrl) {
    throw new Error('Format URL Apps Script tidak valid.');
  }
  const resp = await appsScriptFetch(
    `${safeUrl}?action=read&tab=${encodeURIComponent(tabTitle)}&limit=${limit}`
  );
  return (resp.values || []).map((row) =>
    Array.isArray(row) ? row.map((c) => String(c ?? '')) : []
  );
}

export async function syncDashboardViaAppsScript(
  webAppUrl: string,
  payload: DashboardSyncPayload
): Promise<SpreadsheetMeta> {
  const safeUrl = validateAppsScriptUrl(webAppUrl);
  if (!safeUrl) {
    throw new Error('Format URL Apps Script tidak valid.');
  }

  const { rekapRows, rincianRows, asnRows, dpaRows, dataRows } =
    buildSpreadsheetRows(payload);

  const resp = await appsScriptFetch(safeUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify({
      action: 'sync',
      tabs: {
        Rekap_SPT_SPD: rekapRows,
        Rincian_SPD_Petugas: rincianRows,
        Master_ASN: asnRows,
        Kontrol_DPA: dpaRows,
        SIM_SPPD_DATA: dataRows,
      },
    }),
  });

  return normalizeBridgeMeta(resp);
}

export async function pullDashboardViaAppsScript(
  webAppUrl: string,
  currentState: DashboardSyncPayload
): Promise<{
  meta: SpreadsheetMeta;
  payload: Partial<DashboardSyncPayload>;
  sourceSummary: string;
}> {
  const safeUrl = validateAppsScriptUrl(webAppUrl);
  if (!safeUrl) {
    throw new Error('Format URL Apps Script tidak valid.');
  }
  const resp = await appsScriptFetch(`${safeUrl}?action=pull`);
  const meta = normalizeBridgeMeta(resp);
  const tabData = resp.tabData || {};

  const result = await pullDashboardWithReader(
    meta.sheets.map((s) => s.title),
    async (tabTitle, range) => {
      const rows = tabData[tabTitle] || [];
      return range === 'A2:B500' ? rows.slice(1) : rows;
    },
    currentState
  );

  return {
    meta,
    ...result,
  };
}

export async function importMappedViaAppsScript(
  webAppUrl: string,
  mapping: CustomSheetMapping,
  currentState: DashboardSyncPayload
): Promise<{
  meta: SpreadsheetMeta;
  payload: Partial<DashboardSyncPayload>;
  sourceSummary: string;
}> {
  const safeUrl = validateAppsScriptUrl(webAppUrl);
  if (!safeUrl) {
    throw new Error('Format URL Apps Script tidak valid.');
  }
  const resp = await appsScriptFetch(`${safeUrl}?action=pull`);
  const meta = normalizeBridgeMeta(resp);
  const tabData = resp.tabData || {};

  const result = await importMappedWithReader(
    mapping,
    async (tabTitle) => tabData[tabTitle] || [],
    currentState
  );

  return {
    meta,
    ...result,
  };
}
