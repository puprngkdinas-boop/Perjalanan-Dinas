import { ASNEmployee, DPABudgetItem, SPTPackage } from '../types';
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
    return 'Tautan "Publish to web" (/d/e/...) tidak dapat dipakai untuk sinkronisasi. Buka spreadsheet Anda lalu salin URL dari tombol Bagikan (Share) atau address bar browser (berisi /spreadsheets/d/ID/edit).';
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
      if (
        combined.includes('insufficient') ||
        combined.includes('scope')
      ) {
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
  rangeSuffix = 'A1:Z200'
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

function buildSpreadsheetRows(payload: DashboardSyncPayload) {
  const { sptPackages, asnDatabase, dpaBudgets } = payload;

  // 1. Rekap_SPT_SPD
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
      ];
    }),
  ];

  // 2. Rincian_SPD_Petugas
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

  // 5. SIM_SPPD_DATA (chunked JSON backup excluding large inline base64 images so cells never exceed 50k chars)
  const sanitizedPackages = sptPackages.map((pkg) => ({
    ...pkg,
    visualDocs: pkg.visualDocs.map((v) =>
      v.imageUrl && v.imageUrl.length > 2000
        ? { ...v, imageUrl: undefined }
        : v
    ),
  }));
  const jsonStr = JSON.stringify({
    version: 1,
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

  // Clear existing data in the 5 dashboard tabs before writing fresh snapshot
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

  // Store raw JSON backup in SIM_SPPD_DATA so Google Sheets never reformats JSON strings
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

export async function pullDashboardFromSpreadsheet(
  accessToken: string,
  spreadsheetId: string,
  sheetTitles: string[]
): Promise<{
  payload: Partial<DashboardSyncPayload>;
  sourceSummary: string;
}> {
  if (sheetTitles.includes('SIM_SPPD_DATA')) {
    const rows = await readSheetValues(
      accessToken,
      spreadsheetId,
      'SIM_SPPD_DATA',
      'A2:B500'
    );
    const joined = rows
      .sort((a, b) => Number(a[0] || 0) - Number(b[0] || 0))
      .map((r) => r[1] || '')
      .join('');

    if (joined) {
      const parsed = JSON.parse(joined);
      const nextPayload: Partial<DashboardSyncPayload> = {};
      if (Array.isArray(parsed.sptPackages)) {
        nextPayload.sptPackages = parsed.sptPackages;
      }
      if (Array.isArray(parsed.asnDatabase)) {
        nextPayload.asnDatabase = parsed.asnDatabase;
      }
      if (Array.isArray(parsed.dpaBudgets)) {
        nextPayload.dpaBudgets = parsed.dpaBudgets;
      }
      return {
        payload: nextPayload,
        sourceSummary: `Sheet SIM_SPPD_DATA (${nextPayload.sptPackages?.length ?? 0} SPT, ${nextPayload.asnDatabase?.length ?? 0} ASN, ${nextPayload.dpaBudgets?.length ?? 0} DPA)`,
      };
    }
  }

  // Fallback: import Master_ASN / Kontrol_DPA if user manually created those tabs
  const partial: Partial<DashboardSyncPayload> = {};
  const parts: string[] = [];

  if (sheetTitles.includes('Master_ASN')) {
    const rows = await readSheetValues(
      accessToken,
      spreadsheetId,
      'Master_ASN',
      'A2:I500'
    );
    const parsedAsn: ASNEmployee[] = rows
      .filter((r) => r[1] && r[1].trim().length > 0)
      .map((r, idx) => {
        const tingkatRaw = (r[5] || 'E').trim().toUpperCase();
        const tingkat = (['C', 'D', 'E', 'F'].includes(tingkatRaw)
          ? tingkatRaw
          : 'E') as ASNEmployee['tingkat'];
        return {
          no: Number(r[0]) || idx + 1,
          nama: r[1].trim(),
          nip: (r[2] || '-').trim(),
          pangkat: (r[3] || '-').trim(),
          jabatan: (r[4] || '-').trim(),
          tingkat,
          npwp: (r[6] || '-').trim(),
          bank: (r[7] || 'Bank NTT').trim(),
          rekening: (r[8] || '-').trim(),
        };
      });
    if (parsedAsn.length > 0) {
      partial.asnDatabase = parsedAsn;
      parts.push(`${parsedAsn.length} ASN`);
    }
  }

  if (sheetTitles.includes('Kontrol_DPA')) {
    const rows = await readSheetValues(
      accessToken,
      spreadsheetId,
      'Kontrol_DPA',
      'A2:G500'
    );
    const parsedDpa: DPABudgetItem[] = rows
      .filter((r) => r[3] && r[4])
      .map((r, idx) => ({
        id: (r[0] || `dpa-sheet-${idx + 1}`).trim(),
        tahun: (r[1] || '2026').trim(),
        bidang: (r[2] || 'Sumber Daya Air').trim(),
        namaSubKegiatan: r[3].trim(),
        kodeRekening: r[4].trim(),
        sumberDana: (r[5] || 'DAU / APBD').trim(),
        paguAnggaran: parseRupiahNumber(r[6]),
      }));
    if (parsedDpa.length > 0) {
      partial.dpaBudgets = parsedDpa;
      parts.push(`${parsedDpa.length} Mata Anggaran DPA`);
    }
  }

  if (parts.length === 0) {
    throw new Error(
      'Tidak ditemukan data SIM-SPPD yang dapat diimpor pada spreadsheet ini. Gunakan "Kirim / Sync ke Google Sheets" terlebih dahulu untuk membuat struktur tab standar.'
    );
  }

  return {
    payload: partial,
    sourceSummary: parts.join(' & '),
  };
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

export interface CustomSheetMapping {
  asnTab?: string;
  dpaTab?: string;
  sptTab?: string;
}

export async function importFromMappedTabs(
  accessToken: string,
  spreadsheetId: string,
  mapping: CustomSheetMapping,
  fallbackAsn: ASNEmployee[]
): Promise<{
  payload: Partial<DashboardSyncPayload>;
  sourceSummary: string;
}> {
  const payload: Partial<DashboardSyncPayload> = {};
  const parts: string[] = [];

  if (mapping.asnTab) {
    const rows = await readSheetValues(
      accessToken,
      spreadsheetId,
      mapping.asnTab,
      'A1:Z500'
    );
    if (rows.length > 1) {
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
      const parsedAsn: ASNEmployee[] = rows
        .slice(1)
        .filter((r) => (r[nameIdx] || '').trim().length > 0)
        .map((r, idx) => {
          const tingkatRaw = (colTingkat !== -1 ? r[colTingkat] : 'E')
            .trim()
            .toUpperCase();
          const tingkat = (['C', 'D', 'E', 'F'].includes(tingkatRaw)
            ? tingkatRaw
            : 'E') as ASNEmployee['tingkat'];
          return {
            no: (colNo !== -1 ? Number(r[colNo]) : 0) || idx + 1,
            nama: r[nameIdx].trim(),
            nip: (colNip !== -1 ? r[colNip] : '-').trim() || '-',
            pangkat: (colPangkat !== -1 ? r[colPangkat] : '-').trim() || '-',
            jabatan: (colJabatan !== -1 ? r[colJabatan] : '-').trim() || '-',
            tingkat,
            npwp: (colNpwp !== -1 ? r[colNpwp] : '-').trim() || '-',
            bank: (colBank !== -1 ? r[colBank] : 'Bank NTT').trim() || 'Bank NTT',
            rekening: (colRek !== -1 ? r[colRek] : '-').trim() || '-',
          };
        });

      if (parsedAsn.length > 0) {
        payload.asnDatabase = parsedAsn;
        parts.push(`${parsedAsn.length} ASN dari "${mapping.asnTab}"`);
      }
    }
  }

  if (mapping.dpaTab) {
    const rows = await readSheetValues(
      accessToken,
      spreadsheetId,
      mapping.dpaTab,
      'A1:Z500'
    );
    if (rows.length > 1) {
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

      const subIdx = colSub !== -1 ? colSub : 1;
      const rekIdx = colRek !== -1 ? colRek : 2;
      const parsedDpa: DPABudgetItem[] = rows
        .slice(1)
        .filter((r) => (r[subIdx] || '').trim() || (r[rekIdx] || '').trim())
        .map((r, idx) => ({
          id: (colId !== -1 && r[colId] ? r[colId] : `dpa-sheet-${idx + 1}`).trim(),
          tahun: (colTahun !== -1 && r[colTahun] ? r[colTahun] : '2026').trim(),
          bidang:
            (colBidang !== -1 && r[colBidang]
              ? r[colBidang]
              : 'Sumber Daya Air'
            ).trim(),
          namaSubKegiatan: (r[subIdx] || `Sub Kegiatan ${idx + 1}`).trim(),
          kodeRekening: (r[rekIdx] || '1.03.02.2.02.0002.5.1.02.04.001.00003').trim(),
          sumberDana:
            (colSumber !== -1 && r[colSumber] ? r[colSumber] : 'DAU / APBD').trim(),
          paguAnggaran: parseRupiahNumber(colPagu !== -1 ? r[colPagu] : r[6]),
        }));

      if (parsedDpa.length > 0) {
        payload.dpaBudgets = parsedDpa;
        parts.push(`${parsedDpa.length} Pagu DPA dari "${mapping.dpaTab}"`);
      }
    }
  }

  if (mapping.sptTab) {
    const rows = await readSheetValues(
      accessToken,
      spreadsheetId,
      mapping.sptTab,
      'A1:Z500'
    );
    if (rows.length > 1) {
      const headers = rows[0];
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

      const asnPool = payload.asnDatabase || fallbackAsn;
      const nomorIdx = colNomor !== -1 ? colNomor : 1;

      const parsedSpt: SPTPackage[] = rows
        .slice(1)
        .filter((r) => (r[nomorIdx] || '').trim().length > 0)
        .map((r, idx) => {
          const nomorSpt = r[nomorIdx].trim();
          const lamaHari =
            Math.max(1, Number(String(colLama !== -1 ? r[colLama] : '1').replace(/\D/g, '')) || 1);
          const totalBruto = parseRupiahNumber(colBruto !== -1 ? r[colBruto] : '0');
          const timText = (colTim !== -1 ? r[colTim] : '').trim();
          const matchedAsn =
            asnPool.find((a) =>
              timText.toLowerCase().includes(a.nama.toLowerCase())
            ) || asnPool[0];
          const brutoEach = totalBruto > 0 ? totalBruto : 500000;
          const statusRaw = (colStatus !== -1 ? r[colStatus] : '').toLowerCase();
          const isPaid = statusRaw.includes('lunas') || statusRaw.includes('berhasil');
          const tujuanText = (colTujuan !== -1 ? r[colTujuan] : 'Desa Nggolombai').trim();

          return {
            id: `spt-sheet-${idx + 1}-${Date.now()}`,
            kodeKlasifikasi: '000.1.2.3',
            indeksSpt: 700 + idx,
            indeksBulan: '06',
            indeksTahun: '2026',
            nomorSpt,
            maksud:
              (colMaksud !== -1 && r[colMaksud]
                ? r[colMaksud]
                : 'Perjalanan Dinas Bidang SDA'
              ).trim(),
            tujuanList: tujuanText
              .split(';')
              .map((d) => d.trim())
              .filter(Boolean)
              .slice(0, 3)
              .map((desa) => ({
                desa,
                jabatanPejabat: `Kepala ${desa}`,
                namaPejabat: '...........................',
                nipPejabat: '-',
              })),
            tempatBerangkat:
              (colBerangkat !== -1 && r[colBerangkat]
                ? r[colBerangkat]
                : 'Mbay'
              ).trim(),
            lamaHari,
            tglBerangkat:
              (colTglPergi !== -1 && r[colTglPergi]
                ? r[colTglPergi]
                : '14 Juli 2026'
              ).trim(),
            tglKembali:
              (colTglPulang !== -1 && r[colTglPulang]
                ? r[colTglPulang]
                : '14 Juli 2026'
              ).trim(),
            tglTtd:
              (colTglPergi !== -1 && r[colTglPergi]
                ? r[colTglPergi]
                : '14 Juli 2026'
              ).trim(),
            pejabatTtdKode: '1',
            alatAngkut: 'Kendaraan Dinas / Pribadi',
            bidang:
              (colBidang !== -1 && r[colBidang]
                ? r[colBidang]
                : 'Sumber Daya Air'
              ).trim(),
            kodeRekening:
              (colRek !== -1 && r[colRek]
                ? r[colRek]
                : '1.03.02.2.02.0002.5.1.02.04.001.00003'
              ).trim(),
            kodeRup: '-',
            sumberDana:
              (colSumber !== -1 && r[colSumber]
                ? r[colSumber]
                : 'DAU / APBD'
              ).trim(),
            biayaPerHari: Math.round(brutoEach / lamaHari),
            transportPP: 0,
            statusBayar: isPaid ? 'Lunas Transfer' : 'Pending Transfer',
            petugas: matchedAsn
              ? [
                  {
                    asnNo: matchedAsn.no,
                    nomorSpd: nomorSpt,
                    bruto: brutoEach,
                    pfk: 0,
                    neto: brutoEach,
                    statusTx: isPaid ? 'Berhasil' : 'Pending',
                  },
                ]
              : [],
            hasilLaporan: `Hasil pelaksanaan ${
              (colMaksud !== -1 && r[colMaksud]) || 'tugas lapangan'
            } di ${tujuanText}.`,
            usulSaran: 'Koordinasi berkelanjutan dengan pemerintah setempat.',
            visualDocs: [
              {
                caption: `Dokumentasi - ${tujuanText}`,
                timestamp:
                  (colTglPergi !== -1 && r[colTglPergi]) || '14 Juli 2026',
                coords: '-8.5821, 121.2814',
                color: '#0F294A',
              },
            ],
          };
        });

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
