import { ASNEmployee, DPABudgetItem, SPTPackage } from './types';

export const initialDPABudgets: DPABudgetItem[] = [
  {
    id: 'dpa-sda-irigasi',
    tahun: '2026',
    bidang: 'Sumber Daya Air',
    namaSubKegiatan: 'Pengembangan & Pengelolaan Sistem Irigasi Primer/Sekunder & Air Tanah',
    kodeRekening: '1.03.02.2.02.0002.5.1.02.04.001.00003',
    sumberDana: 'Pendapatan transfer antar Daerah',
    paguAnggaran: 45000000,
  },
  {
    id: 'dpa-sda-banjir',
    tahun: '2026',
    bidang: 'Sumber Daya Air',
    namaSubKegiatan: 'Pengendalian Banjir, Pengamanan Tebing Sungai & Drainase SDA',
    kodeRekening: '1.03.02.2.04.0001.5.1.02.04.001.00002',
    sumberDana: 'Pendapatan transfer antar Daerah',
    paguAnggaran: 25000000,
  },
  {
    id: 'dpa-bina-marga',
    tahun: '2026',
    bidang: 'Bina Marga',
    namaSubKegiatan: 'Penyelenggaraan Jalan Kabupaten / Pengawasan Teknis Jalan & Jembatan',
    kodeRekening: '1.03.10.2.01.0004.5.1.02.04.001.00001',
    sumberDana: 'DAU / DAK Fisik',
    paguAnggaran: 55000000,
  },
  {
    id: 'dpa-cipta-karya',
    tahun: '2026',
    bidang: 'Cipta Karya',
    namaSubKegiatan: 'Penataan Bangunan Gedung & Prasarana Permukiman Kabupaten',
    kodeRekening: '1.03.05.2.01.0001.5.1.02.04.001.00002',
    sumberDana: 'Pendapatan transfer antar Daerah',
    paguAnggaran: 35000000,
  },
  {
    id: 'dpa-tata-ruang',
    tahun: '2026',
    bidang: 'Penataan Ruang',
    namaSubKegiatan: 'Koordinasi & Pengawasan Penyelenggaraan Penataan Ruang Daerah',
    kodeRekening: '1.03.12.2.01.0002.5.1.02.04.001.00001',
    sumberDana: 'Pendapatan transfer antar Daerah',
    paguAnggaran: 20000000,
  },
  {
    id: 'dpa-sekretariat',
    tahun: '2026',
    bidang: 'Sekretariat',
    namaSubKegiatan: 'Koordinasi Administrasi Keuangan, Umum & Kepegawaian DPUPR',
    kodeRekening: '1.03.01.2.02.0001.5.1.02.04.001.00001',
    sumberDana: 'Pendapatan Asli Daerah / DAU',
    paguAnggaran: 30000000,
  },
];

export const initialASNDatabase: ASNEmployee[] = [
  { no: 1, nama: 'SYARIFUDIN IBRAHIM, ST', nip: '19681102 199703 1 008', pangkat: 'Pembina Utama Muda - IV/c', jabatan: 'Kepala Dinas Pekerjaan Umum dan Penataan Ruang', tingkat: 'C', npwp: '16.348.100.1-923.000', bank: 'BANK NTT CAB. MBAY', rekening: '040 02.06.000010-1' },
  { no: 2, nama: 'ANSELMUS MERE, SE', nip: '19740413 200901 1 007', pangkat: 'Pembina - IV/b', jabatan: 'Sekretaris Dinas PUPR', tingkat: 'D', npwp: '16.348.105.4-923.000', bank: 'BANK NTT CAB. MBAY', rekening: '040 02.06.000025-3' },
  { no: 3, nama: 'ARIF HASAN AKUBA, ST', nip: '19791028 200804 1 002', pangkat: 'Pembina - IV/a', jabatan: 'Kepala Bidang Sumber Daya Air', tingkat: 'D', npwp: '16.348.195.5-923.000', bank: 'BANK NTT CAB. MBAY', rekening: '040 02.06.000050-1' },
  { no: 4, nama: 'YOHANES DONI, ST', nip: '19821009 201101 1 014', pangkat: 'Penata TK.I - III/d', jabatan: 'Teknik Pengairan (Perencanaan & Pengendalian SDA)', tingkat: 'E', npwp: '89.389.041.8-923.000', bank: 'BANK NTT CAB. MBAY', rekening: '040 02.06.001439-1' },
  { no: 5, nama: 'MUTHALIB ISMAIL, ST', nip: '19830515 201503 1 001', pangkat: 'Penata - III/c', jabatan: 'JFT Operasi dan Pemeliharaan', tingkat: 'E', npwp: '73.417.292.7-923.000', bank: 'BANK NTT CAB. MBAY', rekening: '040 02.06.001554-1' },
  { no: 6, nama: 'PAULUS MENGGOTU SOGEN, ST', nip: '19911019 201903 1 011', pangkat: 'Penata Muda TK.I - III/b', jabatan: 'Analis Pengelolaan Sumber Daya Air', tingkat: 'E', npwp: '73.861.106.0-923.000', bank: 'BANK NTT CAB. MBAY', rekening: '040 02.06.003898-8' },
  { no: 7, nama: 'SILWANUS LAISKODAT', nip: '19690926 200701 1 015', pangkat: 'Penata Muda - III/a', jabatan: 'Pengamat Irigasi', tingkat: 'E', npwp: '47.809.888.2-923.000', bank: 'BANK NTT CAB. MBAY', rekening: '040 02.06.001533-2' },
  { no: 8, nama: 'YOHANES BOSCO DEDO', nip: '19800519 200701 1 006', pangkat: 'Penata Muda - III/a', jabatan: 'Pengelola Pemeliharaan Jaringan Irigasi', tingkat: 'E', npwp: '47.809.887.4-923.000', bank: 'BANK NTT CAB. MBAY', rekening: '040 02.06.001552-6' },
  { no: 9, nama: 'FRANSISKUS X.A. WANGU', nip: '19691030 200701 1 016', pangkat: 'Juru TK.I - I/d', jabatan: 'Pengelola Pemeliharaan Jaringan Irigasi', tingkat: 'F', npwp: '47.809.879.1-923.000', bank: 'BANK NTT CAB. MBAY', rekening: '040 02.06.001534-4' },
  { no: 10, nama: 'MARIA YUNITHA EBU, ST', nip: '19900628 202506 2 002', pangkat: 'Penata Muda - III/a', jabatan: 'Pengelola Sumber Daya Air', tingkat: 'F', npwp: '93.961.369.1-923.000', bank: 'BANK NTT CAB. MBAY', rekening: '2511305678' },
  { no: 11, nama: 'ILHAM RIFAIL, ST', nip: '19871206 202421 1 003', pangkat: 'Penata Muda - IX', jabatan: 'Pengelola Sumber Daya Air Ahli Pratama', tingkat: 'E', npwp: '53.932.223.0-923.000', bank: 'BANK NTT CAB. MBAY', rekening: '2508948223' },
  { no: 12, nama: 'HONORIUS RIWU TIWA, S.Sos', nip: '19870930 202521 1 102', pangkat: 'Penata Layanan - IX', jabatan: 'Penata Layanan Operasional', tingkat: 'E', npwp: '63.698.595.4-923.000', bank: 'BANK NTT CAB. MBAY', rekening: '2514269281' },
  { no: 13, nama: 'FLORENTINA WONGA', nip: '19780822 200312 2 006', pangkat: 'Penata Muda TK.I - III/b', jabatan: 'Bendahara Pengeluaran DPUPR', tingkat: 'E', npwp: '16.239.276.5-923.000', bank: 'BANK NTT CAB. MBAY', rekening: '040 02.06.001543-5' },
  { no: 14, nama: 'ROBERTUS RENA, ST', nip: '19691013 200502 1 001', pangkat: 'Pembina - IV/a', jabatan: 'Kepala Bidang Bina Marga', tingkat: 'D', npwp: '79.927.850.1-923.000', bank: 'BANK NTT CAB. MBAY', rekening: '040 02.06.001139-9' },
  { no: 15, nama: 'ARNOLDUS JANSEN TIBO, ST', nip: '19851004 201101 1 000', pangkat: 'Penata TK.I - III/d', jabatan: 'Teknik Jalan dan Jembatan Ahli Muda', tingkat: 'E', npwp: '89.389.043.4-923.000', bank: 'BANK NTT CAB. MBAY', rekening: '040 02.06.001557-5' },
  { no: 16, nama: 'HIERONYMUS NIKODEMUS ROSOK, ST', nip: '19770417 201001 1 012', pangkat: 'Penata TK.I - III/d', jabatan: 'Kepala Bidang Cipta Karya', tingkat: 'D', npwp: '16.386.118.0-923.000', bank: 'BANK NTT CAB. MBAY', rekening: '040 02.06.000126-6' },
  { no: 17, nama: 'GREGORIUS AGUNG TOWA, ST', nip: '19790903 201001 1 015', pangkat: 'Penata TK.I - III/d', jabatan: 'Kepala Bidang Penataan Ruang', tingkat: 'D', npwp: '16.041.171.6-923.000', bank: 'BANK NTT CAB. MBAY', rekening: '040 02.06.003871-1' },
  { no: 18, nama: 'ALEXANDER BASRI, SE', nip: '19860506 201503 1 001', pangkat: 'Penata - III/c', jabatan: 'Kasubag Umum & Kepegawaian', tingkat: 'E', npwp: '90.995.038.8-923.000', bank: 'BANK NTT CAB. MBAY', rekening: '040 02.06.000261-0' },
  { no: 19, nama: 'WILHELMUS LAJU LISE', nip: '19750625 199903 1 004', pangkat: 'Penata Muda TK.I - III/b', jabatan: 'Pengelola Sarana Prasarana', tingkat: 'E', npwp: '16.348.034.6-923.000', bank: 'BANK NTT CAB. MBAY', rekening: '040 02.06.000390-0' },
  { no: 20, nama: 'SUKUR SEDA', nip: '19680614 200501 1 010', pangkat: 'Penata Muda - III/a', jabatan: 'Pengawas Lapangan Infrastruktur', tingkat: 'E', npwp: '17.309.898.1-923.000', bank: 'BANK NTT CAB. MBAY', rekening: '040 02.06.001691-9' },
  { no: 21, nama: 'DHAWE ABDURAHMAN, A.MD.', nip: '19730814 200501 1 013', pangkat: 'Penata Muda TK.I - III/b', jabatan: 'Pengelola Data Tata Ruang', tingkat: 'E', npwp: '16.104.861.6-923.000', bank: 'BANK NTT CAB. MBAY', rekening: '040 02.06.000059-6' },
  { no: 22, nama: 'GILDEFRIDUS NIPADO, ST', nip: '19780125 201101 1 006', pangkat: 'Penata TK.I - III/d', jabatan: 'Teknik Tata Bangunan & Perumahan', tingkat: 'E', npwp: '89.389.040.0-923.000', bank: 'BANK NTT CAB. MBAY', rekening: '040 02.06.001083-8' },
  { no: 23, nama: 'ANTONIUS OKI HARTONO, ST', nip: '19761031 200803 1 001', pangkat: 'Penata TK.I - III/d', jabatan: 'Teknik Jalan & Jembatan', tingkat: 'E', npwp: '14.533.787.9-923.000', bank: 'BANK NTT CAB. MBAY', rekening: '2501638652' },
  { no: 24, nama: 'RICHARDO SUNNY JODO, ST', nip: '19900831 201503 1 003', pangkat: 'Penata - III/c', jabatan: 'Analis Infrastruktur Wilayah', tingkat: 'E', npwp: '70.412.829.7-923.000', bank: 'BANK NTT CAB. MBAY', rekening: '040 02.06.001558-7' },
  { no: 25, nama: 'ILONA SUSAN LOKOLLO, SE.', nip: '19830629 201503 2 001', pangkat: 'Penata - III/c', jabatan: 'Verifikator Keuangan', tingkat: 'E', npwp: '73.417.237.2-923.000', bank: 'BANK NTT CAB. MBAY', rekening: '040 02.06.001555-0' },
  { no: 26, nama: 'VERONIKA EJU, A.MD.', nip: '19790617 201001 2 022', pangkat: 'Penata Muda TK.I - III/b', jabatan: 'Pengadministrasi Keuangan', tingkat: 'E', npwp: '16.077.890.8-923.000', bank: 'BANK NTT CAB. MBAY', rekening: '040 02.06.001546-7' },
  { no: 27, nama: 'STEPHANUS SERA SAPUTRA', nip: '19700719 200702 1 018', pangkat: 'Pengatur TK.I - II/d', jabatan: 'Juru Operasi Bendung', tingkat: 'F', npwp: '47.809.890.8-923.000', bank: 'BANK NTT CAB. MBAY', rekening: '040 02.06.001535-6' },
  { no: 28, nama: 'HERIBERTUS MBIRU', nip: '19791123 200802 1 016', pangkat: 'Pengatur TK.I - II/d', jabatan: 'Petugas Operasi & Pemeliharaan', tingkat: 'F', npwp: '47.809.880.9-923.000', bank: 'BANK NTT CAB. MBAY', rekening: '040 02.06.001550-2' },
  { no: 29, nama: 'WILFRIDUS HEYMAS', nip: '19680802 200701 1 036', pangkat: 'Pengatur TK.I - II/d', jabatan: 'Pengamat Pengairan', tingkat: 'F', npwp: '47.809.889.0-923.000', bank: 'BANK NTT CAB. MBAY', rekening: '040 02.06.001532-1' },
  { no: 30, nama: 'SIPRIANUS BAO', nip: '19800329 200901 1 008', pangkat: 'Pengatur - II/c', jabatan: 'Petugas Pintu Air', tingkat: 'F', npwp: '47.809.884.1-923.000', bank: 'BANK NTT CAB. MBAY', rekening: '040 02.06.001551-4' },
  { no: 31, nama: 'SERGIUS NADENG', nip: '19790720 200701 1 010', pangkat: 'Pengatur TK.I - II/d', jabatan: 'Teknisi Peralatan Berat', tingkat: 'F', npwp: '89.389.045.7-923.000', bank: 'BANK NTT CAB. MBAY', rekening: '040 02.06.001547-2' },
  { no: 32, nama: 'YOHANES ADRIANUS MONI, A.Md', nip: '19790126 200501 1 008', pangkat: 'Penata Muda TK.I - III/b', jabatan: 'Pengelola Laboratorium Konstruksi', tingkat: 'E', npwp: '47.809.885.8-923.000', bank: 'BANK NTT CAB. MBAY', rekening: '040 02.06.001545-9' },
  { no: 33, nama: 'SEVERINUS FAO', nip: '19770716 200701 1 020', pangkat: 'Pengatur TK.I - II/d', jabatan: 'Pengadministrasi Umum', tingkat: 'F', npwp: '16.104.858.2-923.000', bank: 'BANK NTT CAB. MBAY', rekening: '040 02.06.000065-0' },
  { no: 34, nama: 'LAMBERTUS DOGHA, ST.', nip: '19860209 201903 1 010', pangkat: 'Penata Muda TK.I - III/b', jabatan: 'Teknik Pengairan Ahli Pertama', tingkat: 'E', npwp: '80.735.479.0-923.000', bank: 'BANK NTT CAB. MBAY', rekening: '040 02.06.003899-1' },
  { no: 35, nama: 'ROBERTUS THOMAS SIGA TAGE, ST', nip: '19941128 201903 1 010', pangkat: 'Penata Muda TK.I - III/b', jabatan: 'Teknik Jalan & Jembatan Ahli Pertama', tingkat: 'E', npwp: '86.065.754.3-923.000', bank: 'BANK NTT CAB. MBAY', rekening: '040 02.06.003896-4' },
  { no: 36, nama: 'MARTHA DAHU IKA CORNELIS, ST.', nip: '19840313 201903 2 006', pangkat: 'Penata Muda TK.I - III/b', jabatan: 'Penata Ruang Ahli Pertama', tingkat: 'E', npwp: '71.231.002.8-924.000', bank: 'BANK NTT CAB. MBAY', rekening: '040 02.06.003897-6' },
  { no: 37, nama: 'KOSMAS DAMIANUS BAWANG', nip: '19780926 200804 1 001', pangkat: 'Penata Muda - III/a', jabatan: 'Pengelola Aset & Barang Milik Daerah', tingkat: 'E', npwp: '16.123.198.0-923.000', bank: 'BANK NTT CAB. MBAY', rekening: '040 02.06.000226-1' }
];

export const initialSPTPackages: SPTPackage[] = [
  {
    id: 'spt-701',
    kodeKlasifikasi: '000.1.2.3/DPUPR-NGK',
    indeksSpt: 701,
    indeksBulan: '06',
    indeksTahun: '2026',
    nomorSpt: '000.1.2.3/DPUPR-NGK/701/06/2026',
    maksud: 'Dalam Rangka Survey Geolistrik air tanah di Desa Nggolombay',
    tujuanList: [
      { desa: 'Desa Nggolombai', jabatanPejabat: 'Kepala Desa Nggolombai', namaPejabat: 'Yohanes Vianey', nipPejabat: '-' },
      { desa: 'Desa Tendatoto', jabatanPejabat: 'Kepala Desa Tendatoto', namaPejabat: 'Albertus Dae', nipPejabat: '-' }
    ],
    tempatBerangkat: 'Mbay',
    lamaHari: 2,
    tglBerangkat: '14 July 2026',
    tglKembali: '15 July 2026',
    tglTtd: '14 July 2026',
    tglBerangkatIso: '2026-07-14',
    tglKembaliIso: '2026-07-15',
    tglTtdIso: '2026-07-14',
    pejabatTtdKode: '1',
    alatAngkut: 'Kendaraan Pribadi',
    bidang: 'Sumber Daya Air',
    kodeRekening: '1.03.02.2.02.0002.5.1.02.04.001.00003',
    kodeRup: '28797272',
    sumberDana: 'Pendapatan transfer antar Daerah',
    biayaPerHari: 170000,
    transportPP: 60000,
    statusBayar: 'Lunas Transfer',
    petugas: [
      { asnNo: 6, nomorSpd: '000.1.2.3/DPUPR-NGK/702/06/2026', bruto: 400000, pfk: 0, neto: 400000, statusTx: 'Berhasil' },
      { asnNo: 11, nomorSpd: '000.1.2.3/DPUPR-NGK/703/06/2026', bruto: 400000, pfk: 0, neto: 400000, statusTx: 'Berhasil' },
      { asnNo: 7, nomorSpd: '000.1.2.3/DPUPR-NGK/704/06/2026', bruto: 400000, pfk: 0, neto: 400000, statusTx: 'Berhasil' },
      { asnNo: 8, nomorSpd: '000.1.2.3/DPUPR-NGK/705/06/2026', bruto: 400000, pfk: 0, neto: 400000, statusTx: 'Berhasil' },
      { asnNo: 12, nomorSpd: '000.1.2.3/DPUPR-NGK/706/06/2026', bruto: 400000, pfk: 0, neto: 400000, statusTx: 'Berhasil' },
      { asnNo: 9, nomorSpd: '000.1.2.3/DPUPR-NGK/707/06/2026', bruto: 400000, pfk: 0, neto: 400000, statusTx: 'Berhasil' }
    ],
    hasilLaporan:
      'Telah melakukan pengukuran geolistrik di Desa Tendatoto, Kecamatan Aesesa Selatan, dengan hasil sebagai berikut:\n1. Tim menuju lokasi pertama pada koordinat 8° 38\'28.42"S; 121°27\'21.90"E dan melaksanakan pengukuran geolistrik dengan hasil Geolistrik Pendugaan Kedalaman Akuifer lepas pada kedalaman 26,9 meter s/d 46 meter dengan tebal akuifer lepas 27,3 meter.\n2. Data kurva resistivitas dan penampang bawah permukaan terlampir.',
    usulSaran:
      'Perlu ditindaklanjuti dengan perencanaan teknis pengeboran sumur air tanah dalam untuk mendukung kebutuhan air baku masyarakat Desa Nggolombay dan Desa Tendatoto.',
    visualDocs: [
      { caption: 'Pengukuran Geolistrik Titik 1 - Desa Nggolombay', timestamp: '14.07.2026 10:36', coords: '-8.64132, 121.45596', color: 'from-emerald-700 to-teal-900' },
      { caption: 'Pembentangan Kabel Elektroda & Alat Resistivity Meter', timestamp: '14.07.2026 10:35', coords: '-8.64136, 121.45583', color: 'from-blue-800 to-indigo-900' },
      { caption: 'Koordinasi Lapangan bersama Aparat Desa & Tim Teknis SDA', timestamp: '14.07.2026 10:35', coords: '-8.64140, 121.45581', color: 'from-amber-700 to-orange-900' }
    ]
  },
  {
    id: 'spt-685',
    kodeKlasifikasi: '000.1.2.3/DPUPR-NGK',
    indeksSpt: 685,
    indeksBulan: '06',
    indeksTahun: '2026',
    nomorSpt: '000.1.2.3/DPUPR-NGK/685/06/2026',
    maksud: 'Inspeksi Teknis Saluran Primer & Pemeliharaan Pintu Air D.I. Mbay Kiri dan D.I. Lowo Bea',
    tujuanList: [
      { desa: 'Kecamatan Aesesa', jabatanPejabat: 'Camat Aesesa', namaPejabat: 'Leonardus Lado, S.IP', nipPejabat: '19760512 200312 1 005' },
      { desa: 'Kecamatan Boawae', jabatanPejabat: 'Camat Boawae', namaPejabat: 'Vitalis Ndona, S.Sos', nipPejabat: '19740918 200212 1 004' }
    ],
    tempatBerangkat: 'Mbay',
    lamaHari: 3,
    tglBerangkat: '08 June 2026',
    tglKembali: '10 June 2026',
    tglTtd: '08 June 2026',
    tglBerangkatIso: '2026-06-08',
    tglKembaliIso: '2026-06-10',
    tglTtdIso: '2026-06-08',
    pejabatTtdKode: '1',
    alatAngkut: 'Kendaraan Dinas',
    bidang: 'Sumber Daya Air',
    kodeRekening: '1.03.02.2.02.0002.5.1.02.04.001.00003',
    kodeRup: '51849310',
    sumberDana: 'Pendapatan transfer antar Daerah',
    biayaPerHari: 250000,
    transportPP: 150000,
    statusBayar: 'Lunas Transfer',
    petugas: [
      { asnNo: 3, nomorSpd: '000.1.2.3/DPUPR-NGK/686/06/2026', bruto: 900000, pfk: 0, neto: 900000, statusTx: 'Berhasil' },
      { asnNo: 4, nomorSpd: '000.1.2.3/DPUPR-NGK/687/06/2026', bruto: 900000, pfk: 0, neto: 900000, statusTx: 'Berhasil' },
      { asnNo: 5, nomorSpd: '000.1.2.3/DPUPR-NGK/688/06/2026', bruto: 900000, pfk: 0, neto: 900000, statusTx: 'Berhasil' }
    ],
    hasilLaporan:
      'Telah dilaksanakan inspeksi kondisi saluran irigasi primer dan pintu pengatur air sepanjang 14,2 km pada D.I. Mbay Kiri dan D.I. Lowo Bea.\n1. Ditemukan 3 titik sedimentasi lumpur pada kantong lumpur (sand trap) dan 2 unit stang pintu air perlu pelumasan serta penggantian ulir.\n2. Dokumentasi titik koordinat telah dicatat untuk jadwal pemeliharaan rutin.',
    usulSaran: 'Segera dijadwalkan pembersihan sedimen bersama kelompok P3A dan penggantian komponen pintu air pada triwulan III TA 2026.',
    visualDocs: [
      { caption: 'Pemeriksaan Pintu Pengatur Bendung Mbay Kiri', timestamp: '08.06.2026 09:45', coords: '-8.62240, 121.29410', color: 'from-slate-700 to-blue-900' },
      { caption: 'Pengukuran Elevasi Saluran Sekunder Boawae', timestamp: '09.06.2026 11:20', coords: '-8.78910, 121.28190', color: 'from-amber-600 to-yellow-800' }
    ]
  },
  {
    id: 'spt-692',
    kodeKlasifikasi: '000.1.2.3/DPUPR-NGK',
    indeksSpt: 692,
    indeksBulan: '06',
    indeksTahun: '2026',
    nomorSpt: '000.1.2.3/DPUPR-NGK/692/06/2026',
    maksud: 'Monitoring Fisik Pengamanan Tebing Sungai & Pengendalian Banjir Desa Kotakeo',
    tujuanList: [
      { desa: 'Desa Kotakeo, Kec. Nangaroro', jabatanPejabat: 'Kepala Desa Kotakeo', namaPejabat: 'Petrus Nggadas', nipPejabat: '-' }
    ],
    tempatBerangkat: 'Mbay',
    lamaHari: 2,
    tglBerangkat: '22 June 2026',
    tglKembali: '23 June 2026',
    tglTtd: '22 June 2026',
    tglBerangkatIso: '2026-06-22',
    tglKembaliIso: '2026-06-23',
    tglTtdIso: '2026-06-22',
    pejabatTtdKode: '2',
    alatAngkut: 'Kendaraan Pribadi',
    bidang: 'Sumber Daya Air',
    kodeRekening: '1.03.02.2.04.0001.5.1.02.04.001.00002',
    kodeRup: '51849455',
    sumberDana: 'Pendapatan transfer antar Daerah',
    biayaPerHari: 200000,
    transportPP: 100000,
    statusBayar: 'Pending Transfer',
    petugas: [
      { asnNo: 34, nomorSpd: '000.1.2.3/DPUPR-NGK/693/06/2026', bruto: 500000, pfk: 0, neto: 500000, statusTx: 'Pending' },
      { asnNo: 10, nomorSpd: '000.1.2.3/DPUPR-NGK/694/06/2026', bruto: 500000, pfk: 0, neto: 500000, statusTx: 'Pending' }
    ],
    hasilLaporan:
      'Progres fisik pemasangan bronjong kawat galvanis pengaman tebing sungai sepanjang 120 meter telah mencapai 76,5% sesuai kurva S rencana.',
    usulSaran: 'Penyedia jasa agar menambah tenaga kerja pengisian batu bronjong agar selesai sebelum debit sungai meningkat.',
    visualDocs: [
      { caption: 'Pengecekan Struktur Bronjong Sungai Desa Kotakeo', timestamp: '22.06.2026 14:15', coords: '-8.84512, 121.38901', color: 'from-cyan-700 to-blue-900' }
    ]
  }
];
