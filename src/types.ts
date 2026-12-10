export type TingkatPerjadin = 'C' | 'D' | 'E' | 'F';

export interface ASNEmployee {
  no: number;
  nama: string;
  nip: string;
  pangkat: string;
  jabatan: string;
  tingkat: TingkatPerjadin;
  npwp: string;
  bank: string;
  rekening: string;
}

export interface TujuanLokasi {
  desa: string;
  jabatanPejabat: string;
  namaPejabat: string;
  nipPejabat: string;
}

export interface PetugasSPPD {
  asnNo: number;
  nomorSpd: string;
  bruto: number;
  pfk: number;
  neto: number;
  statusTx: 'Berhasil' | 'Pending';
}

export interface VisualDocItem {
  caption: string;
  timestamp: string;
  coords: string;
  color: string;
  imageUrl?: string; // Optional user-uploaded data URL
}

export interface DPABudgetItem {
  id: string;
  tahun: string;
  bidang: string;
  namaSubKegiatan: string;
  kodeRekening: string;
  sumberDana: string;
  paguAnggaran: number;
}

export interface SPTPackage {
  id: string;
  kodeKlasifikasi: string;
  indeksSpt: number;
  indeksBulan: string;
  indeksTahun: string;
  nomorSpt: string;
  maksud: string;
  tujuanList: TujuanLokasi[];
  tempatBerangkat: string;
  lamaHari: number;
  tglBerangkat: string;
  tglKembali: string;
  tglTtd: string;
  tglBerangkatIso?: string;
  tglKembaliIso?: string;
  tglTtdIso?: string;
  pejabatTtdKode: '1' | '2'; // 1 = Kadis, 2 = Sekretaris
  alatAngkut: string;
  bidang: string;
  kodeRekening: string;
  kodeRup: string;
  sumberDana: string;
  biayaPerHari: number;
  transportPP: number;
  statusBayar: 'Lunas Transfer' | 'Pending Transfer';
  petugas: PetugasSPPD[];
  hasilLaporan: string;
  usulSaran: string;
  visualDocs: VisualDocItem[];
}

export type ActiveMenuTab =
  | 'dashboard'
  | 'asn'
  | 'input-sppd'
  | 'rekap-perjadin'
  | 'kontrol-dpa'
  | 'dokumen-spt'
  | 'laporan-visual'
  | 'kwitansi'
  | 'daftar-bayar';

export type DocPreviewMode = 'spt' | 'spd' | 'visum';

export interface ToastItem {
  id: string;
  message: string;
  type: 'success' | 'info' | 'warning';
}
