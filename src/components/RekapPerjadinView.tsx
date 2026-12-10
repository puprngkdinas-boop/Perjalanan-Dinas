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
  FileText,
  Camera,
  Receipt,
  Banknote,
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
    <div className="space-y-4">
      {/* Header, Filter & Ringkasan Padat Satu Layar */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-sm border border-slate-200 space-y-3.5 no-print">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-200">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-[#0F294A]">
              Rekapan Perjalanan Dinas & Pusat Cetak Output Dokumen
            </h2>
            <p className="text-xs text-slate-500">
              Seluruh dokumen cetak (SPT/SPD, Laporan, Kwitansi, Daftar Bayar) siap dibuka dan dicetak langsung dalam satu layar tanpa menggeser tabel.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onCreateNew}
              className="px-3.5 py-2 rounded-xl bg-[#0F294A] hover:bg-blue-900 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <PlusCircle className="w-3.5 h-3.5 text-amber-400" />
              <span>Input SPT Baru</span>
            </button>
            <button
              type="button"
              onClick={handleExportCSV}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Excel (CSV)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setShowPrintPreview(true);
                setTimeout(() => window.print(), 120);
              }}
              className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-[#0F294A] text-xs font-extrabold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak Rekapan (A4)</span>
            </button>
          </div>
        </div>

        {/* Filter & Ringkasan Terpadu */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari SPT/SPD, Nama, Tujuan..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs outline-none focus:border-blue-600"
            />
          </div>

          <select
            value={bidangFilter}
            onChange={(e) => setBidangFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700"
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
            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700"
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
            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700"
          >
            <option value="Semua">Semua Status Pembayaran</option>
            <option value="Lunas Transfer">Lunas Transfer</option>
            <option value="Pending Transfer">Pending Transfer</option>
          </select>
        </div>

        {initialKodeRekeningFilter && (
          <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-between text-xs">
            <span className="font-semibold text-blue-900">
              Filter Kode Rekening DPA:{' '}
              <strong className="font-mono">{initialKodeRekeningFilter}</strong>
            </span>
            {onClearKodeRekeningFilter && (
              <button
                type="button"
                onClick={onClearKodeRekeningFilter}
                className="px-2.5 py-1 rounded-lg bg-white border border-blue-200 text-blue-800 font-bold hover:bg-blue-100 cursor-pointer"
              >
                Tampilkan Semua
              </button>
            )}
          </div>
        )}

        {/* Strip Ringkasan 4 Angka Ringkas */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase">
              Total SPT / SPD
            </span>
            <span className="text-sm font-extrabold text-[#0F294A] tabular-nums">
              {summary.totalSpt} SPT / {summary.totalSpd} SPD
            </span>
          </div>
          <div className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase">
              Orang-Hari
            </span>
            <span className="text-sm font-extrabold text-blue-700 tabular-nums">
              {summary.totalHariOrang} Hari
            </span>
          </div>
          <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
            <span className="text-[11px] font-bold text-emerald-700 uppercase">
              Total Biaya
            </span>
            <span className="text-sm font-extrabold text-emerald-800 font-mono tabular-nums">
              Rp {formatRp(summary.totalBruto)}
            </span>
          </div>
          <div className="px-3.5 py-2.5 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between text-[11px] font-mono font-bold tabular-nums">
            <span className="text-emerald-700">
              Cair: {formatRp(summary.totalTertransfer)}
            </span>
            <span className="text-amber-700">
              Sisa: {formatRp(summary.totalPending)}
            </span>
          </div>
        </div>
      </div>

      {/* Daftar Rekapan Satu Layar (Zero Horizontal Scroll) */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden no-print">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70">
          <h3 className="text-sm font-extrabold text-[#0F294A]">
            Daftar Rekapan Perjalanan Dinas ({filteredPackages.length} Paket)
          </h3>
          <button
            type="button"
            onClick={() => setShowPrintPreview((p) => !p)}
            className="text-xs font-bold text-blue-700 hover:underline cursor-pointer"
          >
            {showPrintPreview
              ? 'Sembunyikan Pratinjau Cetak Rekapan'
              : 'Lihat Pratinjau Cetak Rekapan (A4)'}
          </button>
        </div>

        {filteredPackages.length === 0 ? (
          <div className="py-12 text-center text-slate-400 px-4">
            <p className="font-semibold text-slate-600 mb-2 text-sm">
              Belum ada perjalanan dinas yang sesuai filter pencarian.
            </p>
            <button
              type="button"
              onClick={onCreateNew}
              className="px-4 py-2 rounded-xl bg-[#0F294A] text-white text-xs font-bold cursor-pointer"
            >
              + Input SPT & SPPD Pertama
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {filteredPackages.map((pkg, idx) => {
              const totalPkg = pkg.petugas.reduce((s, p) => s + p.bruto, 0);
              const isExpanded = expandedId === pkg.id;
              const isLunas = pkg.statusBayar === 'Lunas Transfer';
              const firstPerson = getASNByNo(
                asnDatabase,
                pkg.petugas[0]?.asnNo || 1
              );

              return (
                <div
                  key={pkg.id}
                  className="p-4 hover:bg-blue-50/25 transition-colors"
                >
                  {/* Grid Responsif 12 Kolom agar seluruh data & tombol cetak terlihat dalam 1 layar */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
                    {/* Kolom 1: Nomor SPT, Bidang & Status (3 col) */}
                    <div className="lg:col-span-3 min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-extrabold text-slate-400 tabular-nums">
                          #{idx + 1}
                        </span>
                        <span className="font-mono text-xs font-extrabold text-[#0F294A] break-all">
                          {pkg.nomorSpt}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap text-[11px]">
                        <span className="font-semibold text-blue-800">
                          {pkg.bidang}
                        </span>
                        <span className="text-slate-300">·</span>
                        <span
                          className={`inline-flex items-center gap-1 font-bold ${
                            isLunas ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {isLunas ? (
                            <CheckCircle2 className="w-3 h-3" />
                          ) : (
                            <Clock className="w-3 h-3" />
                          )}
                          <span>{pkg.statusBayar}</span>
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedId(isExpanded ? null : pkg.id)
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 hover:underline cursor-pointer"
                      >
                        {isExpanded ? (
                          <>
                            <ChevronUp className="w-3 h-3" />
                            <span>Tutup Daftar Personel ({pkg.petugas.length})</span>
                          </>
                        ) : (
                          <>
                            <ChevronDown className="w-3 h-3" />
                            <span>Lihat Daftar Personel ({pkg.petugas.length})</span>
                          </>
                        )}
                      </button>
                    </div>

                    {/* Kolom 2: Maksud, Tujuan & Kode Rekening (4 col) */}
                    <div className="lg:col-span-4 min-w-0 space-y-1">
                      <p className="text-xs font-bold text-slate-800 leading-snug line-clamp-2">
                        {pkg.maksud}
                      </p>
                      <p className="text-[11px] text-slate-600 flex items-start gap-1">
                        <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                        <span className="break-words">
                          {pkg.tujuanList.map((t) => t.desa).join(', ')}
                        </span>
                      </p>
                      <p className="text-[10px] font-mono text-slate-500 break-all">
                        Rek. {pkg.kodeRekening} · RUP: {pkg.kodeRup}
                      </p>
                    </div>

                    {/* Kolom 3: Pelaksana, Jadwal & Biaya (2 col) */}
                    <div className="lg:col-span-2 min-w-0 space-y-0.5">
                      <p className="text-xs font-bold text-slate-800 flex items-center gap-1 truncate">
                        <Users className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                        <span className="truncate">
                          {firstPerson.nama}
                          {pkg.petugas.length > 1
                            ? ` (+${pkg.petugas.length - 1})`
                            : ''}
                        </span>
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {pkg.tglBerangkat} ({pkg.lamaHari} Hr)
                      </p>
                      <p className="text-xs font-extrabold text-emerald-700 font-mono tabular-nums">
                        Rp {formatRp(totalPkg)}
                      </p>
                    </div>

                    {/* Kolom 4: Tombol Output Cetak A4 & Aksi — Selalu Terlihat Tanpa Geser (3 col) */}
                    <div className="lg:col-span-3 flex flex-col items-start lg:items-end gap-1.5">
                      <div className="flex flex-wrap lg:justify-end gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            onOpenPackageView(pkg.id, 'dokumen-spt')
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-600 text-blue-800 hover:text-white font-bold text-[11px] inline-flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <FileText className="w-3 h-3" />
                          <span>SPT/SPD</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onOpenPackageView(pkg.id, 'laporan-visual')
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-600 text-indigo-800 hover:text-white font-bold text-[11px] inline-flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <Camera className="w-3 h-3" />
                          <span>Laporan</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenPackageView(pkg.id, 'kwitansi')}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-600 text-emerald-800 hover:text-white font-bold text-[11px] inline-flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <Receipt className="w-3 h-3" />
                          <span>Kwitansi</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onOpenPackageView(pkg.id, 'daftar-bayar')
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-500 text-amber-800 hover:text-white font-bold text-[11px] inline-flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <Banknote className="w-3 h-3" />
                          <span>Daftar Bayar</span>
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onEditPackage(pkg)}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-[#0F294A] text-slate-700 hover:text-white font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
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
                            className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Detail Rincian Personel & SPD */}
                  {isExpanded && (
                    <div className="mt-3 border border-slate-200 rounded-xl bg-slate-50 overflow-hidden">
                      <div className="px-4 py-2 bg-slate-100 border-b border-slate-200 flex flex-wrap justify-between items-center text-[11px] font-bold text-[#0F294A]">
                        <span>
                          Rincian Pelaksana SPD — {pkg.nomorSpt}
                        </span>
                        <span className="font-mono text-slate-600 tabular-nums">
                          Uang Harian: Rp {formatRp(pkg.biayaPerHari)}/hr · Transport PP: Rp{' '}
                          {formatRp(pkg.transportPP)}
                        </span>
                      </div>
                      <div className="divide-y divide-slate-200 bg-white">
                        {pkg.petugas.map((pet, pIdx) => {
                          const asn = getASNByNo(asnDatabase, pet.asnNo);
                          return (
                            <div
                              key={pet.nomorSpd}
                              className="px-4 py-2 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center text-xs"
                            >
                              <div className="sm:col-span-4 font-mono text-[11px] font-bold text-blue-800 break-all">
                                {pIdx + 1}. {pet.nomorSpd}
                              </div>
                              <div className="sm:col-span-4">
                                <span className="font-bold text-slate-800 block">
                                  {asn.nama}
                                </span>
                                <span className="text-[10px] font-mono text-slate-500">
                                  NIP. {asn.nip} · Rek. {asn.rekening}
                                </span>
                              </div>
                              <div className="sm:col-span-2 text-left sm:text-right font-mono font-bold text-emerald-700 tabular-nums">
                                Rp {formatRp(pet.neto)}
                              </div>
                              <div className="sm:col-span-2 text-left sm:text-right font-bold text-[11px]">
                                {pet.statusTx === 'Berhasil' ? (
                                  <span className="text-emerald-700">
                                    TERTRANSFER
                                  </span>
                                ) : (
                                  <span className="text-amber-700">PENDING</span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Dokumen Cetak Rekapan Resmi (A4 Landscape) */}
      {showPrintPreview && (
        <div className="official-paper official-paper-landscape print-container mx-auto p-6 sm:p-8 rounded-2xl shadow-lg border border-slate-300 text-[10.5px] leading-snug">
          <OfficialKopSurat compact />

          <div className="text-center mb-4">
            <h3 className="text-sm font-bold underline uppercase tracking-wider">
              REKAPITULASI PELAKSANAAN PERJALANAN DINAS (SPT & SPPD)
            </h3>
            <p className="text-xs font-bold mt-0.5">
              TAHUN ANGGARAN 2026 · BIDANG:{' '}
              {bidangFilter === 'Semua'
                ? 'SELURUH BIDANG DPUPR'
                : bidangFilter.toUpperCase()}
            </p>
          </div>

          <table className="official-table table-fixed text-[10px] mb-4">
            <thead>
              <tr className="bg-slate-100 text-center font-bold">
                <th className="w-[4%]">NO</th>
                <th className="w-[18%]">NOMOR SPT & SPD</th>
                <th className="w-[16%]">PELAKSANA (ASN)</th>
                <th className="w-[21%]">MAKSUD & TUJUAN</th>
                <th className="w-[12%]">TANGGAL / HARI</th>
                <th className="w-[14%]">KODE REKENING DPA</th>
                <th className="w-[9%]">TOTAL (Rp)</th>
                <th className="w-[6%]">STATUS</th>
              </tr>
            </thead>
            <tbody>
              {filteredPackages.map((pkg, idx) => {
                const totalPkg = pkg.petugas.reduce((s, p) => s + p.bruto, 0);
                return (
                  <tr key={pkg.id}>
                    <td className="text-center">{idx + 1}.</td>
                    <td className="font-mono break-words">
                      <strong>SPT: {pkg.nomorSpt}</strong>
                      {pkg.petugas.map((p) => (
                        <div key={p.nomorSpd}>SPD: {p.nomorSpd}</div>
                      ))}
                    </td>
                    <td className="break-words">
                      {pkg.petugas.map((p, i) => (
                        <div key={p.nomorSpd}>
                          {i + 1}. {getASNByNo(asnDatabase, p.asnNo).nama}
                        </div>
                      ))}
                    </td>
                    <td className="break-words">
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
                    <td className="font-mono break-all">{pkg.kodeRekening}</td>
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
