import React, { useMemo, useState } from 'react';
import {
  Search,
  Printer,
  Download,
  FilePenLine,
  Trash2,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Clock,
  MapPin,
  Users,
  PlusCircle,
} from 'lucide-react';
import { ActiveMenuTab, ASNEmployee, SPTPackage } from '../types';
import { formatRp, getASNByNo } from '../utils/formatters';
import { OfficialKopSurat } from './OfficialKopSurat';

interface RekapPerjadinViewProps {
  sptPackages: SPTPackage[];
  asnDatabase: ASNEmployee[];
  initialKodeRekeningFilter?: string;
  onClearKodeRekeningFilter?: () => void;
  onOpenPackageView: (pkgId: string, targetTab: ActiveMenuTab) => void;
  onEditPackage: (pkg: SPTPackage) => void;
  onDeletePackage: (pkgId: string) => void;
  onCreateNew: () => void;
}

export const RekapPerjadinView: React.FC<RekapPerjadinViewProps> = ({
  sptPackages,
  asnDatabase,
  initialKodeRekeningFilter = '',
  onClearKodeRekeningFilter,
  onOpenPackageView,
  onEditPackage,
  onDeletePackage,
  onCreateNew,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [bidangFilter, setBidangFilter] = useState('Semua');
  const [bulanFilter, setBulanFilter] = useState('Semua');
  const [statusFilter, setStatusFilter] = useState('Semua');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [showPrintPreview, setShowPrintPreview] = useState(false);

  const filteredPackages = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return sptPackages.filter((pkg) => {
      if (bidangFilter !== 'Semua' && pkg.bidang !== bidangFilter) return false;
      if (bulanFilter !== 'Semua' && pkg.indeksBulan !== bulanFilter)
        return false;
      if (statusFilter !== 'Semua' && pkg.statusBayar !== statusFilter)
        return false;
      if (
        initialKodeRekeningFilter &&
        pkg.kodeRekening.trim() !== initialKodeRekeningFilter.trim()
      ) {
        return false;
      }

      if (!q) return true;
      const petugasNames = pkg.petugas
        .map((p) => getASNByNo(asnDatabase, p.asnNo).nama.toLowerCase())
        .join(' ');
      const spdNums = pkg.petugas
        .map((p) => p.nomorSpd.toLowerCase())
        .join(' ');
      const tujuan = pkg.tujuanList.map((t) => t.desa.toLowerCase()).join(' ');

      return (
        pkg.nomorSpt.toLowerCase().includes(q) ||
        pkg.maksud.toLowerCase().includes(q) ||
        pkg.kodeRekening.toLowerCase().includes(q) ||
        petugasNames.includes(q) ||
        spdNums.includes(q) ||
        tujuan.includes(q)
      );
    });
  }, [
    sptPackages,
    asnDatabase,
    searchQuery,
    bidangFilter,
    bulanFilter,
    statusFilter,
    initialKodeRekeningFilter,
  ]);

  const summary = useMemo(() => {
    let totalSpd = 0;
    let totalHariOrang = 0;
    let totalBruto = 0;
    let totalTertransfer = 0;
    let totalPending = 0;

    filteredPackages.forEach((pkg) => {
      totalSpd += pkg.petugas.length;
      totalHariOrang += pkg.petugas.length * pkg.lamaHari;
      pkg.petugas.forEach((pet) => {
        totalBruto += pet.bruto;
        if (pet.statusTx === 'Berhasil') {
          totalTertransfer += pet.neto;
        } else {
          totalPending += pet.neto;
        }
      });
    });

    return {
      totalSpt: filteredPackages.length,
      totalSpd,
      totalHariOrang,
      totalBruto,
      totalTertransfer,
      totalPending,
    };
  }, [filteredPackages]);

  const handleExportCSV = () => {
    const headers = [
      'No',
      'Nomor SPT',
      'Bidang',
      'Kode Rekening DPA',
      'Maksud Perjalanan',
      'Tempat Tujuan',
      'Tgl Berangkat',
      'Tgl Kembali',
      'Lama (Hari)',
      'Jumlah Personel',
      'Daftar Nama Pelaksana & Nomor SPD',
      'Biaya/Hari (Rp)',
      'Transport PP (Rp)',
      'Total Bruto (Rp)',
      'Status Pembayaran',
    ];

    const rows = filteredPackages.map((pkg, idx) => {
      const totalPkg = pkg.petugas.reduce((s, p) => s + p.bruto, 0);
      const teamDesc = pkg.petugas
        .map((p) => `${getASNByNo(asnDatabase, p.asnNo).nama} [${p.nomorSpd}]`)
        .join(' | ');
      const tujuan = pkg.tujuanList.map((t) => t.desa).join('; ');

      return [
        idx + 1,
        pkg.nomorSpt,
        pkg.bidang,
        pkg.kodeRekening,
        pkg.maksud,
        tujuan,
        pkg.tglBerangkat,
        pkg.tglKembali,
        pkg.lamaHari,
        pkg.petugas.length,
        teamDesc,
        pkg.biayaPerHari,
        pkg.transportPP,
        totalPkg,
        pkg.statusBayar,
      ].map((val) => `"${String(val).replace(/"/g, '""')}"`);
    });

    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Rekapan_Perjalanan_Dinas_DPUPR_Nagekeo_2026.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header & Ringkasan Rekapan */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-5 no-print">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-lg font-extrabold text-[#0F294A]">
              Rekapan Perjalanan Dinas (SPT, SPD, Laporan, Kwitansi & Daftar Bayar)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Pantau seluruh paket SPT yang telah dibuat, edit isian kapan saja agar semua dokumen tetap sinkron, atau cetak rekapan resmi.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onCreateNew}
              className="px-4 py-2 rounded-xl bg-[#0F294A] hover:bg-blue-900 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <PlusCircle className="w-3.5 h-3.5 text-amber-400" />
              <span>Buat SPT Baru</span>
            </button>
            <button
              type="button"
              onClick={handleExportCSV}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Unduh Excel (CSV)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setShowPrintPreview(true);
                setTimeout(() => window.print(), 120);
              }}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-[#0F294A] text-xs font-extrabold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak Rekapan Resmi</span>
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari No. SPT/SPD, Nama, Tujuan, Rek..."
              className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs outline-none focus:border-blue-600"
            />
          </div>

          <select
            value={bidangFilter}
            onChange={(e) => setBidangFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700"
          >
            <option value="Semua">Semua Bidang DPUPR</option>
            <option value="Sumber Daya Air">Sumber Daya Air</option>
            <option value="Bina Marga">Bina Marga</option>
            <option value="Cipta Karya">Cipta Karya</option>
            <option value="Penataan Ruang">Penataan Ruang</option>
            <option value="Sekretariat">Sekretariat</option>
          </select>

          <select
            value={bulanFilter}
            onChange={(e) => setBulanFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700"
          >
            <option value="Semua">Semua Bulan (TA 2026)</option>
            <option value="01">01 - Januari</option>
            <option value="02">02 - Februari</option>
            <option value="03">03 - Maret</option>
            <option value="04">04 - April</option>
            <option value="05">05 - Mei</option>
            <option value="06">06 - Juni</option>
            <option value="07">07 - Juli</option>
            <option value="08">08 - Agustus</option>
            <option value="09">09 - September</option>
            <option value="10">10 - Oktober</option>
            <option value="11">11 - November</option>
            <option value="12">12 - Desember</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700"
          >
            <option value="Semua">Semua Status Pembayaran</option>
            <option value="Lunas Transfer">Lunas Transfer</option>
            <option value="Pending Transfer">Pending Transfer</option>
          </select>
        </div>

        {initialKodeRekeningFilter && (
          <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-between text-xs">
            <span className="font-semibold text-blue-900">
              Menampilkan rekapan khusus Kode Rekening DPA:{' '}
              <strong className="font-mono">{initialKodeRekeningFilter}</strong>
            </span>
            {onClearKodeRekeningFilter && (
              <button
                type="button"
                onClick={onClearKodeRekeningFilter}
                className="px-2.5 py-1 rounded-lg bg-white border border-blue-200 text-blue-800 font-bold hover:bg-blue-100 cursor-pointer"
              >
                Tampilkan Semua Rekening
              </button>
            )}
          </div>
        )}

        {/* 4 Kartu Ringkasan Angka Rekapan */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-1">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-[11px] font-bold text-slate-500 uppercase block">
              Jumlah Paket SPT
            </span>
            <p className="text-2xl font-extrabold text-[#0F294A] tabular-nums mt-1">
              {summary.totalSpt}{' '}
              <span className="text-xs font-semibold text-slate-500">
                SPT / {summary.totalSpd} SPD
              </span>
            </p>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-[11px] font-bold text-slate-500 uppercase block">
              Akumulasi Hari Personel
            </span>
            <p className="text-2xl font-extrabold text-blue-700 tabular-nums mt-1">
              {summary.totalHariOrang}{' '}
              <span className="text-xs font-semibold text-slate-500">
                Orang-Hari
              </span>
            </p>
          </div>
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
            <span className="text-[11px] font-bold text-emerald-700 uppercase block">
              Total Biaya Bruto (Kwitansi)
            </span>
            <p className="text-xl font-extrabold text-emerald-800 font-mono tabular-nums mt-1">
              Rp {formatRp(summary.totalBruto)}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
            <span className="text-[11px] font-bold text-amber-800 uppercase block">
              Tertransfer vs Pending
            </span>
            <p className="text-xs font-mono font-bold text-emerald-700 tabular-nums mt-1">
              Lunas: Rp {formatRp(summary.totalTertransfer)}
            </p>
            <p className="text-xs font-mono font-bold text-amber-700 tabular-nums">
              Pending: Rp {formatRp(summary.totalPending)}
            </p>
          </div>
        </div>
      </div>

      {/* Tabel Rekapan Interaktif */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden no-print">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-[#0F294A]">
            Daftar Rekapan per Perjalanan Dinas ({filteredPackages.length} Paket)
          </h3>
          <button
            type="button"
            onClick={() => setShowPrintPreview((p) => !p)}
            className="text-xs font-bold text-blue-700 hover:underline cursor-pointer"
          >
            {showPrintPreview
              ? 'Sembunyikan Pratinjau Cetak Resmi'
              : 'Lihat Pratinjau Cetak Resmi'}
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                <th className="py-3 px-4">No & SPT / SPD</th>
                <th className="py-3 px-4">Maksud & Tujuan</th>
                <th className="py-3 px-4">Personel & Jadwal</th>
                <th className="py-3 px-4">Kode Rekening DPA</th>
                <th className="py-3 px-4 text-right">Total Biaya</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">Aksi & Dokumen</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredPackages.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <p className="font-semibold text-slate-600 mb-2">
                      Belum ada perjalanan dinas yang sesuai filter pencarian.
                    </p>
                    <button
                      type="button"
                      onClick={onCreateNew}
                      className="px-4 py-2 rounded-xl bg-[#0F294A] text-white text-xs font-bold cursor-pointer"
                    >
                      + Input SPT & SPPD Pertama
                    </button>
                  </td>
                </tr>
              ) : (
                filteredPackages.map((pkg, idx) => {
                  const totalPkg = pkg.petugas.reduce(
                    (s, p) => s + p.bruto,
                    0
                  );
                  const isExpanded = expandedId === pkg.id;
                  const isLunas = pkg.statusBayar === 'Lunas Transfer';

                  return (
                    <React.Fragment key={pkg.id}>
                      <tr className="hover:bg-blue-50/35 transition-colors align-top">
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="flex items-start gap-2">
                            <span className="font-bold text-slate-400 tabular-nums">
                              {idx + 1}.
                            </span>
                            <div>
                              <span className="font-mono font-bold text-[#0F294A] block">
                                {pkg.nomorSpt}
                              </span>
                              <span className="text-[11px] text-slate-500 block mt-0.5">
                                {pkg.bidang} · {pkg.petugas.length} SPD
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedId(isExpanded ? null : pkg.id)
                                }
                                className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 hover:underline cursor-pointer"
                              >
                                {isExpanded ? (
                                  <>
                                    <ChevronUp className="w-3 h-3" />
                                    <span>Tutup Rincian</span>
                                  </>
                                ) : (
                                  <>
                                    <ChevronDown className="w-3 h-3" />
                                    <span>Rincian Personel & SPD</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 max-w-xs">
                          <p className="font-semibold text-slate-800 leading-snug">
                            {pkg.maksud}
                          </p>
                          <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                            <span>
                              {pkg.tujuanList.map((t) => t.desa).join(', ')}
                            </span>
                          </p>
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <p className="font-bold text-slate-800 flex items-center gap-1">
                            <Users className="w-3.5 h-3.5 text-blue-600" />
                            <span>{pkg.petugas.length} Orang Pelaksana</span>
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {pkg.tglBerangkat} s/d {pkg.tglKembali} (
                            {pkg.lamaHari} Hr)
                          </p>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="font-mono text-[11px] font-bold text-slate-700 block">
                            {pkg.kodeRekening}
                          </span>
                          <span className="text-[10px] text-slate-500 block mt-0.5">
                            RUP: {pkg.kodeRup} · {pkg.sumberDana}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <span className="font-mono font-extrabold text-emerald-700 tabular-nums block">
                            Rp {formatRp(totalPkg)}
                          </span>
                          <span className="text-[10px] text-slate-500 font-mono tabular-nums">
                            @{formatRp(pkg.lamaHari * pkg.biayaPerHari + pkg.transportPP)}/org
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                              isLunas
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-amber-50 text-amber-800 border border-amber-200'
                            }`}
                          >
                            {isLunas ? (
                              <CheckCircle2 className="w-3 h-3" />
                            ) : (
                              <Clock className="w-3 h-3" />
                            )}
                            <span>{pkg.statusBayar}</span>
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          <div className="flex flex-col items-center gap-1.5">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  onOpenPackageView(pkg.id, 'dokumen-spt')
                                }
                                className="px-2 py-1 rounded bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white font-bold text-[11px] cursor-pointer"
                              >
                                SPT/SPD
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onOpenPackageView(pkg.id, 'laporan-visual')
                                }
                                className="px-2 py-1 rounded bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white font-bold text-[11px] cursor-pointer"
                              >
                                Laporan
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onOpenPackageView(pkg.id, 'kwitansi')
                                }
                                className="px-2 py-1 rounded bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white font-bold text-[11px] cursor-pointer"
                              >
                                Kwitansi
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onOpenPackageView(pkg.id, 'daftar-bayar')
                                }
                                className="px-2 py-1 rounded bg-amber-50 hover:bg-amber-500 text-amber-800 hover:text-white font-bold text-[11px] cursor-pointer"
                              >
                                Bayar
                              </button>
                            </div>

                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => onEditPackage(pkg)}
                                className="px-2.5 py-1 rounded bg-slate-100 hover:bg-[#0F294A] text-slate-700 hover:text-white font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                              >
                                <FilePenLine className="w-3 h-3" />
                                <span>Edit Isian</span>
                              </button>

                              {confirmDeleteId === pkg.id ? (
                                <span className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onDeletePackage(pkg.id);
                                      setConfirmDeleteId(null);
                                    }}
                                    className="px-2 py-1 rounded bg-rose-600 text-white font-bold text-[10px] cursor-pointer"
                                  >
                                    Ya, Hapus
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="px-2 py-1 rounded bg-slate-200 text-slate-700 font-bold text-[10px] cursor-pointer"
                                  >
                                    Batal
                                  </button>
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(pkg.id)}
                                  title="Hapus Paket SPT"
                                  className="p-1.5 rounded text-rose-500 hover:bg-rose-50 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>

                      {/* Baris Rincian Personel & SPD */}
                      {isExpanded && (
                        <tr className="bg-slate-50/90">
                          <td colSpan={7} className="p-4">
                            <div className="border border-slate-200 rounded-xl bg-white overflow-hidden">
                              <div className="px-4 py-2.5 bg-slate-100 border-b border-slate-200 flex flex-wrap justify-between items-center text-[11px] font-bold text-[#0F294A]">
                                <span>
                                  Rincian Pelaksana SPD untuk SPT {pkg.nomorSpt}
                                </span>
                                <span className="font-mono text-slate-600">
                                  Uang Harian: Rp {formatRp(pkg.biayaPerHari)}/hr · Transport PP: Rp{' '}
                                  {formatRp(pkg.transportPP)}
                                </span>
                              </div>
                              <table className="w-full text-xs">
                                <thead>
                                  <tr className="border-b border-slate-200 text-[10px] uppercase text-slate-500 bg-slate-50">
                                    <th className="py-2 px-3 text-center">No</th>
                                    <th className="py-2 px-3">Nomor SPD</th>
                                    <th className="py-2 px-3">Nama Pelaksana & NIP</th>
                                    <th className="py-2 px-3">Rekening Bank NTT</th>
                                    <th className="py-2 px-3 text-right">Bruto</th>
                                    <th className="py-2 px-3 text-right">Neto</th>
                                    <th className="py-2 px-3 text-center">Status Tx</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                  {pkg.petugas.map((pet, pIdx) => {
                                    const asn = getASNByNo(
                                      asnDatabase,
                                      pet.asnNo
                                    );
                                    return (
                                      <tr key={pet.nomorSpd}>
                                        <td className="py-2 px-3 text-center font-bold text-slate-500">
                                          {pIdx + 1}
                                        </td>
                                        <td className="py-2 px-3 font-mono font-bold text-blue-800">
                                          {pet.nomorSpd}
                                        </td>
                                        <td className="py-2 px-3">
                                          <span className="font-bold text-slate-800 block">
                                            {asn.nama}
                                          </span>
                                          <span className="text-[10px] font-mono text-slate-500">
                                            NIP. {asn.nip}
                                          </span>
                                        </td>
                                        <td className="py-2 px-3 font-mono text-slate-700">
                                          {asn.rekening}
                                        </td>
                                        <td className="py-2 px-3 text-right font-mono tabular-nums">
                                          Rp {formatRp(pet.bruto)}
                                        </td>
                                        <td className="py-2 px-3 text-right font-mono font-bold text-emerald-700 tabular-nums">
                                          Rp {formatRp(pet.neto)}
                                        </td>
                                        <td className="py-2 px-3 text-center font-bold">
                                          {pet.statusTx === 'Berhasil' ? (
                                            <span className="text-emerald-700">
                                              TERTRANSFER
                                            </span>
                                          ) : (
                                            <span className="text-amber-700">
                                              PENDING
                                            </span>
                                          )}
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Dokumen Cetak Rekapan Resmi */}
      {showPrintPreview && (
        <div className="official-paper print-container max-w-6xl mx-auto p-8 sm:p-10 rounded-2xl shadow-lg border border-slate-300 text-[11px] leading-snug">
          <OfficialKopSurat />

          <div className="text-center mb-4">
            <h3 className="text-sm font-bold underline uppercase tracking-wider">
              REKAPITULASI PELAKSANAAN PERJALANAN DINAS (SPT & SPPD)
            </h3>
            <p className="text-xs font-bold mt-0.5">
              TAHUN ANGGARAN 2026 · BIDANG:{' '}
              {bidangFilter === 'Semua' ? 'SELURUH BIDANG DPUPR' : bidangFilter.toUpperCase()}
            </p>
          </div>

          <table className="official-table text-[10px] mb-4">
            <thead>
              <tr className="bg-slate-100 text-center font-bold">
                <th>NO</th>
                <th>NOMOR SPT & DAFTAR SPD</th>
                <th>PELAKSANA (ASN)</th>
                <th>MAKSUD & TUJUAN</th>
                <th>TANGGAL / HARI</th>
                <th>KODE REKENING DPA</th>
                <th>TOTAL BRUTO (Rp)</th>
                <th>STATUS</th>
              </tr>
            </thead>
            <tbody>
              {filteredPackages.map((pkg, idx) => {
                const totalPkg = pkg.petugas.reduce((s, p) => s + p.bruto, 0);
                return (
                  <tr key={pkg.id}>
                    <td className="text-center">{idx + 1}.</td>
                    <td className="font-mono">
                      <strong>SPT: {pkg.nomorSpt}</strong>
                      <br />
                      {pkg.petugas.map((p) => (
                        <div key={p.nomorSpd}>SPD: {p.nomorSpd}</div>
                      ))}
                    </td>
                    <td>
                      {pkg.petugas.map((p, i) => (
                        <div key={p.nomorSpd}>
                          {i + 1}. {getASNByNo(asnDatabase, p.asnNo).nama}
                        </div>
                      ))}
                    </td>
                    <td>
                      {pkg.maksud}
                      <br />
                      <strong>
                        Tujuan: {pkg.tujuanList.map((t) => t.desa).join(', ')}
                      </strong>
                    </td>
                    <td className="text-center">
                      {pkg.tglBerangkat}
                      <br />
                      s/d {pkg.tglKembali}
                      <br />({pkg.lamaHari} Hari)
                    </td>
                    <td className="font-mono">{pkg.kodeRekening}</td>
                    <td className="text-right font-bold tabular-nums">
                      Rp {formatRp(totalPkg)}
                    </td>
                    <td className="text-center font-bold">{pkg.statusBayar}</td>
                  </tr>
                );
              })}
              <tr className="font-bold bg-slate-50">
                <td colSpan={6} className="text-right uppercase">
                  TOTAL KESELURUHAN ({summary.totalSpt} SPT / {summary.totalSpd} SPD)
                </td>
                <td className="text-right tabular-nums">
                  Rp {formatRp(summary.totalBruto)}
                </td>
                <td />
              </tr>
            </tbody>
          </table>

          <div className="grid grid-cols-2 gap-8 mt-6 text-xs">
            <div className="text-center">
              <p>Mengetahui / Menyetujui,</p>
              <p className="font-bold">Pengguna Anggaran,</p>
              <div className="h-16" />
              <p className="font-bold underline">SYARIFUDIN IBRAHIM, ST</p>
              <p>Nip. 19681102 199703 1 008</p>
            </div>
            <div className="text-center">
              <p>Mbay, ........................ 2026</p>
              <p className="font-bold">Bendahara Pengeluaran,</p>
              <div className="h-16" />
              <p className="font-bold underline">FLORENTINA WONGA</p>
              <p>Nip. 19780822 200312 2 006</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
