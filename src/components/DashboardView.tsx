import React, { useState } from 'react';
import {
  Landmark,
  PlusCircle,
  Printer,
  FileSignature,
  Users,
  Coins,
  TrendingUp,
  MapPin,
} from 'lucide-react';
import { ActiveMenuTab, ASNEmployee, SPTPackage } from '../types';
import { formatRp, getASNByNo } from '../utils/formatters';

interface DashboardViewProps {
  sptPackages: SPTPackage[];
  asnDatabase: ASNEmployee[];
  onSwitchTab: (tab: ActiveMenuTab) => void;
  onOpenPackageView: (pkgId: string, targetTab: ActiveMenuTab) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  sptPackages,
  asnDatabase,
  onSwitchTab,
  onOpenPackageView,
}) => {
  const [hoveredBar, setHoveredBar] = useState<string | null>(null);

  const totalSpdCount = sptPackages.reduce((acc, p) => acc + p.petugas.length, 0);
  const totalBiayaAll = sptPackages.reduce(
    (acc, p) => acc + p.petugas.reduce((s, pet) => s + pet.bruto, 0),
    0
  );

  // Hitung realisasi dinamis per bidang (ditambah baseline pagu berjalan agar proporsional)
  const bidangBaseline: Record<string, { value: number; color: string }> = {
    'Sumber Daya Air': { value: 42.5, color: '#0F294A' },
    'Bina Marga': { value: 58.0, color: '#1D4ED8' },
    'Cipta Karya': { value: 36.4, color: '#0891B2' },
    'Penataan Ruang': { value: 24.8, color: '#4F46E5' },
    Sekretariat: { value: 31.2, color: '#F59E0B' },
  };

  // Tambahkan kontribusi dari paket SPT baru di atas 3 paket awal
  const extraPerBidang: Record<string, number> = {};
  sptPackages.slice(0, Math.max(0, sptPackages.length - 3)).forEach((pkg) => {
    const pkgSum = pkg.petugas.reduce((s, p) => s + p.bruto, 0) / 1_000_000;
    extraPerBidang[pkg.bidang] = (extraPerBidang[pkg.bidang] || 0) + pkgSum;
  });

  const chartData = Object.entries(bidangBaseline).map(([label, meta]) => ({
    label,
    value: Number((meta.value + (extraPerBidang[label] || 0)).toFixed(2)),
    color: meta.color,
  }));
  const maxChartVal = Math.max(...chartData.map((d) => d.value), 60);

  const serapanPct = Math.min(99.5, Number((68.5 + (totalBiayaAll - 6100000) / 1000000).toFixed(1)));

  return (
    <div className="space-y-6">
      {/* Banner Identitas Instansi & Tombol Cepat */}
      <div className="bg-gradient-to-r from-[#0F294A] via-[#163B6B] to-[#1D4ED8] rounded-2xl p-6 text-white shadow-lg relative overflow-hidden flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-400/30 text-amber-300 text-xs font-semibold mb-2">
            <Landmark className="w-3.5 h-3.5" />
            <span>Kompleks Bendung Sutami - Mbay, Kab. Nagekeo</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            Sistem Manajemen Perjalanan Dinas (SIM-SPPD)
          </h2>
          <p className="text-blue-100/90 text-xs sm:text-sm mt-1 max-w-2xl leading-relaxed">
            Terintegrasi dari Format Isian SPT & SPPD Dalam/Luar Daerah, Laporan Kegiatan & Koordinat Visual, Tanda Bukti Pembayaran (Kwitansi), hingga Daftar Bayar Kolektif Bank NTT Cab. Mbay.
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap gap-2.5 w-full lg:w-auto shrink-0">
          <button
            type="button"
            onClick={() => onSwitchTab('input-sppd')}
            className="flex-1 sm:flex-none px-4 py-2.5 bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-500 hover:to-orange-600 text-[#0F294A] font-extrabold text-xs sm:text-sm rounded-xl shadow-lg shadow-amber-500/30 flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Input Isian SPT & SPPD</span>
          </button>
          <button
            type="button"
            onClick={() => onSwitchTab('dokumen-spt')}
            className="flex-1 sm:flex-none px-4 py-2.5 bg-white/15 hover:bg-white/25 border border-white/25 text-white font-semibold text-xs sm:text-sm rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-4 h-4 text-amber-300" />
            <span>Cetak Dokumen</span>
          </button>
        </div>
      </div>

      {/* 4 Kartu KPI Warna Kontras */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {/* KPI 1 */}
        <div className="bg-gradient-to-br from-[#0F294A] to-[#1D4ED8] rounded-2xl p-5 text-white shadow-md">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-blue-200 text-xs font-semibold uppercase tracking-wider">
                Total Paket SPT
              </p>
              <h3 className="text-3xl font-extrabold mt-1.5 tabular-nums">
                {sptPackages.length}{' '}
                <span className="text-sm font-normal text-blue-200">SPT</span>
              </h3>
            </div>
            <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center text-amber-400">
              <FileSignature className="w-5 h-5" />
            </div>
          </div>
          <p className="text-[11px] text-blue-200 mt-3 pt-2.5 border-t border-white/15">
            <span className="font-bold text-amber-300 tabular-nums">
              {totalSpdCount} Lembar SPD
            </span>{' '}
            diterbitkan TA 2026
          </p>
        </div>

        {/* KPI 2 */}
        <div className="bg-gradient-to-br from-amber-500 to-orange-600 rounded-2xl p-5 text-white shadow-md">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-amber-50 text-xs font-semibold uppercase tracking-wider">
                Database ASN & Rekening
              </p>
              <h3 className="text-3xl font-extrabold mt-1.5 tabular-nums">
                {asnDatabase.length}{' '}
                <span className="text-sm font-normal text-amber-100">Pegawai</span>
              </h3>
            </div>
            <div className="w-11 h-11 rounded-xl bg-white/20 flex items-center justify-center text-white">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <p className="text-[11px] text-amber-50 mt-3 pt-2.5 border-t border-white/20">
            Terverifikasi NPWP & <span className="font-bold">Bank NTT Cab. Mbay</span>
          </p>
        </div>

        {/* KPI 3 */}
        <div className="bg-gradient-to-br from-cyan-600 to-indigo-700 rounded-2xl p-5 text-white shadow-md">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-cyan-100 text-xs font-semibold uppercase tracking-wider">
                Realisasi Kwitansi
              </p>
              <h3 className="text-2xl font-extrabold mt-2 tabular-nums">
                Rp {formatRp(totalBiayaAll)}
              </h3>
            </div>
            <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center text-amber-300">
              <Coins className="w-5 h-5" />
            </div>
          </div>
          <p className="text-[11px] text-cyan-100 mt-3 pt-2.5 border-t border-white/15">
            DPA DPUPR Kab. Nagekeo TA 2026
          </p>
        </div>

        {/* KPI 4 */}
        <div className="bg-gradient-to-br from-emerald-600 to-teal-800 rounded-2xl p-5 text-white shadow-md">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-emerald-100 text-xs font-semibold uppercase tracking-wider">
                Serapan Pagu Perjadin
              </p>
              <h3 className="text-3xl font-extrabold mt-1.5 tabular-nums">
                {serapanPct}%
              </h3>
            </div>
            <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center text-amber-300">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 pt-2.5 border-t border-white/15">
            <div className="w-full bg-black/25 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-amber-400 h-1.5 rounded-full transition-all duration-500"
                style={{ width: `${serapanPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Grafik & Ringkasan Anggaran DPA */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Grafik Batang Realisasi per Bidang */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-6 shadow-sm border border-slate-200 flex flex-col">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-base font-bold text-[#0F294A] flex items-center gap-2">
                <span className="w-2.5 h-5 rounded-full bg-amber-500 inline-block" />
                <span>Realisasi Perjalanan Dinas per Bidang DPUPR</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Sumber Daya Air, Bina Marga, Cipta Karya, Penataan Ruang & Sekretariat (dalam Juta Rp)
              </p>
            </div>
            <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 shrink-0">
              TA 2026
            </span>
          </div>

          <div className="flex-1 flex flex-col justify-end min-h-[240px]">
            <div className="grid grid-cols-5 gap-3 sm:gap-6 items-end h-52 border-b border-slate-200 pb-2 px-2 relative">
              {/* Background horizontal guidelines */}
              <div className="absolute inset-0 flex flex-col justify-between pointer-events-none pb-2">
                {[0, 1, 2, 3].map((idx) => (
                  <div key={idx} className="border-t border-slate-100 w-full" />
                ))}
              </div>

              {chartData.map((bar) => {
                const heightPct = Math.max(12, Math.round((bar.value / maxChartVal) * 100));
                const isHovered = hoveredBar === bar.label;
                return (
                  <div
                    key={bar.label}
                    onMouseEnter={() => setHoveredBar(bar.label)}
                    onMouseLeave={() => setHoveredBar(null)}
                    className="flex flex-col items-center justify-end h-full relative z-10 group cursor-pointer"
                  >
                    {isHovered && (
                      <div className="absolute -top-8 bg-[#0F294A] text-white text-[10px] font-mono font-bold px-2 py-1 rounded shadow-md whitespace-nowrap">
                        Rp {bar.value} Jt
                      </div>
                    )}
                    <div className="text-[11px] font-mono font-bold text-slate-600 mb-1.5 tabular-nums">
                      {bar.value} Jt
                    </div>
                    <div
                      className="w-full max-w-[54px] rounded-t-xl transition-all duration-300 shadow-sm group-hover:opacity-90"
                      style={{
                        height: `${heightPct}%`,
                        backgroundColor: bar.color,
                      }}
                    />
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-5 gap-3 sm:gap-6 pt-2.5 px-2 text-center">
              {chartData.map((bar) => (
                <div
                  key={bar.label}
                  className="text-[11px] font-semibold text-slate-700 leading-tight truncate"
                  title={bar.label}
                >
                  {bar.label}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Ringkasan Kode Rekening DPA */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-[#0F294A] flex items-center gap-2 mb-4">
              <span className="w-2.5 h-5 rounded-full bg-emerald-500 inline-block" />
              <span>Ringkasan Anggaran DPA</span>
            </h3>
            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <p className="font-bold text-[#0F294A]">Bidang Sumber Daya Air (SDA)</p>
                <p className="font-mono text-[11px] text-slate-500 mt-0.5">
                  1.03.02.2.02.0002.5.1.02.04.001.00003
                </p>
                <div className="flex justify-between mt-2 font-semibold">
                  <span className="text-slate-600">Sumber: Pendapatan Transfer</span>
                  <span className="text-emerald-600">Aktif</span>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <p className="font-bold text-[#0F294A]">Bidang Bina Marga</p>
                <p className="font-mono text-[11px] text-slate-500 mt-0.5">
                  1.03.10.2.01.0004.5.1.02.04.001.00001
                </p>
                <div className="flex justify-between mt-2 font-semibold">
                  <span className="text-slate-600">Sumber: DAU / DAK Fisik</span>
                  <span className="text-emerald-600">Aktif</span>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <p className="font-bold text-[#0F294A]">Bidang Cipta Karya & Tata Ruang</p>
                <p className="font-mono text-[11px] text-slate-500 mt-0.5">
                  1.03.05.2.01.0001.5.1.02.04.001.00002
                </p>
                <div className="flex justify-between mt-2 font-semibold">
                  <span className="text-slate-600">Sumber: Pendapatan Transfer</span>
                  <span className="text-emerald-600">Aktif</span>
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onSwitchTab('kwitansi')}
            className="mt-4 w-full py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-xs transition-colors cursor-pointer"
          >
            Lihat Rincian Kwitansi & DPA &rarr;
          </button>
        </div>
      </div>

      {/* Tabel Daftar Paket SPT & SPPD Terbaru */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-[#0F294A]">
              Daftar Paket Perjalanan Dinas Terbaru (DPUPR Kab. Nagekeo)
            </h3>
            <p className="text-xs text-slate-500">
              Klik aksi untuk langsung membuka Pratinjau SPT/SPD, Laporan, Kwitansi, atau Daftar Bayar
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSwitchTab('input-sppd')}
            className="px-4 py-2 bg-[#0F294A] hover:bg-blue-800 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer shrink-0"
          >
            + Buat SPT Baru
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                <th className="py-3 px-4">Nomor SPT & SPD</th>
                <th className="py-3 px-4">Bidang & Maksud Perjalanan</th>
                <th className="py-3 px-4">Tempat Tujuan</th>
                <th className="py-3 px-4">Tim Pelaksana</th>
                <th className="py-3 px-4">Tgl & Lama</th>
                <th className="py-3 px-4 text-right">Total Biaya</th>
                <th className="py-3 px-4 text-center">Dokumen Resmi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {sptPackages.map((pkg) => {
                const pkgTotal = pkg.petugas.reduce((s, p) => s + p.bruto, 0);
                const firstPerson = getASNByNo(asnDatabase, pkg.petugas[0]?.asnNo || 1);
                return (
                  <tr key={pkg.id} className="hover:bg-blue-50/40 transition-colors">
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="font-mono font-bold text-[#0F294A] bg-slate-100 px-2 py-1 rounded border border-slate-200 block w-fit">
                        {pkg.nomorSpt}
                      </span>
                      <span className="text-[10px] text-blue-600 font-semibold mt-1 block">
                        {pkg.petugas.length} Lembar SPD Terlampir
                      </span>
                    </td>
                    <td className="py-3.5 px-4 max-w-xs">
                      <span className="inline-block px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold text-[10px] mb-1">
                        {pkg.bidang}
                      </span>
                      <p className="font-semibold text-slate-800 line-clamp-2">
                        {pkg.maksud}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-slate-700 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                        <span>{pkg.tujuanList.map((t) => t.desa).join(', ')}</span>
                      </p>
                      <span className="text-[10px] text-slate-400">{pkg.alatAngkut}</span>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-slate-800">
                        {firstPerson.nama}
                        {pkg.petugas.length > 1
                          ? `, dkk (${pkg.petugas.length} Org)`
                          : ''}
                      </p>
                      <p className="text-[10px] text-slate-400 font-mono">
                        NIP. {firstPerson.nip}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <p className="font-semibold text-slate-700">{pkg.tglBerangkat}</p>
                      <span className="text-[10px] text-slate-500">{pkg.lamaHari} Hari</span>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap font-extrabold text-emerald-700 font-mono tabular-nums">
                      Rp {formatRp(pkgTotal)}
                    </td>
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onOpenPackageView(pkg.id, 'dokumen-spt')}
                          className="px-2 py-1 rounded bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white font-bold text-[11px] transition-colors cursor-pointer"
                        >
                          SPT/SPD
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenPackageView(pkg.id, 'laporan-visual')}
                          className="px-2 py-1 rounded bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white font-bold text-[11px] transition-colors cursor-pointer"
                        >
                          Laporan
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenPackageView(pkg.id, 'kwitansi')}
                          className="px-2 py-1 rounded bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white font-bold text-[11px] transition-colors cursor-pointer"
                        >
                          Kwitansi
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenPackageView(pkg.id, 'daftar-bayar')}
                          className="px-2 py-1 rounded bg-amber-50 hover:bg-amber-500 text-amber-800 hover:text-white font-bold text-[11px] transition-colors cursor-pointer"
                        >
                          Bayar
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
