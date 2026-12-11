import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Landmark,
  PlusCircle,
  Printer,
  FileSignature,
  Wallet,
  Coins,
  TrendingUp,
  MapPin,
  FilePenLine,
  ArrowLeftRight,
} from 'lucide-react';
import { ActiveMenuTab, ASNEmployee, DPABudgetItem, SPTPackage } from '../types';
import { formatRp, getASNByNo } from '../utils/formatters';
import { GoogleAccountProfile } from '../services/googleAuth';
import {
  DashboardSyncPayload,
  SpreadsheetMeta,
} from '../services/googleSheetsService';
import { GoogleSheetsPanel } from './GoogleSheetsPanel';

interface DashboardViewProps {
  sptPackages: SPTPackage[];
  asnDatabase: ASNEmployee[];
  dpaBudgets: DPABudgetItem[];
  onSwitchTab: (tab: ActiveMenuTab) => void;
  onOpenPackageView: (pkgId: string, targetTab: ActiveMenuTab) => void;
  onEditPackage: (pkg: SPTPackage) => void;
  googleAccount: GoogleAccountProfile | null;
  needsAuth: boolean;
  isSigningIn: boolean;
  authError: string;
  onClearAuthError: () => void;
  onGoogleSignIn: (forceConsent?: boolean) => Promise<void>;
  onGoogleSignInGis: () => Promise<void>;
  onAuthExpired: () => void;
  sheetMeta: SpreadsheetMeta | null;
  onSheetMetaChange: (meta: SpreadsheetMeta | null) => void;
  appsScriptUrl: string;
  onAppsScriptUrlChange: (url: string) => void;
  autoSyncEnabled: boolean;
  onAutoSyncEnabledChange: (enabled: boolean) => void;
  lastSyncInfo: string;
  onLastSyncInfoChange: (info: string) => void;
  onApplyImportedData: (
    payload: Partial<DashboardSyncPayload>,
    summary: string
  ) => void;
  onNotify: (msg: string, type?: 'success' | 'info' | 'warning') => void;
  sheetsFocusTrigger?: number;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  sptPackages,
  asnDatabase,
  dpaBudgets,
  onSwitchTab,
  onOpenPackageView,
  onEditPackage,
  googleAccount,
  needsAuth,
  isSigningIn,
  authError,
  onClearAuthError,
  onGoogleSignIn,
  onGoogleSignInGis,
  onAuthExpired,
  sheetMeta,
  onSheetMetaChange,
  appsScriptUrl,
  onAppsScriptUrlChange,
  autoSyncEnabled,
  onAutoSyncEnabledChange,
  lastSyncInfo,
  onLastSyncInfoChange,
  onApplyImportedData,
  onNotify,
  sheetsFocusTrigger = 0,
}) => {
  const [hoveredBar, setHoveredBar] = useState<string | null>(null);
  const [sheetsExpandTrigger, setSheetsExpandTrigger] = useState<number>(0);
  const sheetsSectionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (sheetsFocusTrigger > 0) {
      setSheetsExpandTrigger((prev) => prev + 1);
      sheetsSectionRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }
  }, [sheetsFocusTrigger]);

  const totalSpdCount = sptPackages.reduce(
    (acc, p) => acc + p.petugas.length,
    0
  );
  const totalTerpakai = sptPackages.reduce(
    (acc, p) => acc + p.petugas.reduce((s, pet) => s + pet.bruto, 0),
    0
  );

  const totalPaguDpa = dpaBudgets.reduce((acc, d) => acc + d.paguAnggaran, 0);
  const totalSisaDpa = totalPaguDpa - totalTerpakai;
  const serapanPct =
    totalPaguDpa > 0
      ? Math.min(100, Number(((totalTerpakai / totalPaguDpa) * 100).toFixed(1)))
      : 0;

  // Hitung Pagu vs Realisasi nyata per Bidang DPUPR
  const chartData = useMemo(() => {
    const bidangConfig: { label: string; color: string }[] = [
      { label: 'Sumber Daya Air', color: '#0F294A' },
      { label: 'Bina Marga', color: '#1D4ED8' },
      { label: 'Cipta Karya', color: '#0891B2' },
      { label: 'Penataan Ruang', color: '#4F46E5' },
      { label: 'Sekretariat', color: '#F59E0B' },
    ];

    return bidangConfig.map((b) => {
      const pagu = dpaBudgets
        .filter((d) => d.bidang === b.label)
        .reduce((s, d) => s + d.paguAnggaran, 0);
      const realisasi = sptPackages
        .filter((p) => p.bidang === b.label)
        .reduce(
          (s, p) => s + p.petugas.reduce((ps, pet) => ps + pet.bruto, 0),
          0
        );

      return {
        label: b.label,
        paguJt: Number((pagu / 1_000_000).toFixed(2)),
        realisasiJt: Number((realisasi / 1_000_000).toFixed(2)),
        sisaRp: pagu - realisasi,
        color: b.color,
      };
    });
  }, [dpaBudgets, sptPackages]);

  const maxChartVal = Math.max(
    ...chartData.map((d) => Math.max(d.paguJt, d.realisasiJt)),
    10
  );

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
            Tersinkron penuh antara Input Isian SPT/SPPD, Rekapan Perjalanan Dinas, Kontrol Sisa Pagu DPA TA 2026, Dokumen SPT/SPD, Laporan & Data Visual, Kwitansi, dan Daftar Bayar Bank NTT.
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
          <button
            type="button"
            onClick={() => {
              setSheetsExpandTrigger((prev) => prev + 1);
              sheetsSectionRef.current?.scrollIntoView({
                behavior: 'smooth',
                block: 'start',
              });
            }}
            className="flex-1 sm:flex-none px-4 py-2.5 bg-emerald-500/25 hover:bg-emerald-500/40 border border-emerald-300/40 text-white font-semibold text-xs sm:text-sm rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap"
          >
            <ArrowLeftRight className="w-4 h-4 text-emerald-300" />
            <span>Google Sheets</span>
          </button>
        </div>
      </div>

      {/* Panel Sinkronisasi 2 Arah Google Sheets */}
      <div ref={sheetsSectionRef} className="scroll-mt-4">
        <GoogleSheetsPanel
          googleAccount={googleAccount}
          needsAuth={needsAuth}
          isSigningIn={isSigningIn}
          authError={authError}
          onClearAuthError={onClearAuthError}
          onGoogleSignIn={onGoogleSignIn}
          onGoogleSignInGis={onGoogleSignInGis}
          onAuthExpired={onAuthExpired}
          sptPackages={sptPackages}
          asnDatabase={asnDatabase}
          dpaBudgets={dpaBudgets}
          sheetMeta={sheetMeta}
          onSheetMetaChange={onSheetMetaChange}
          appsScriptUrl={appsScriptUrl}
          onAppsScriptUrlChange={onAppsScriptUrlChange}
          autoSyncEnabled={autoSyncEnabled}
          onAutoSyncEnabledChange={onAutoSyncEnabledChange}
          lastSyncInfo={lastSyncInfo}
          onLastSyncInfoChange={onLastSyncInfoChange}
          onApplyImportedData={onApplyImportedData}
          onNotify={onNotify}
          expandTrigger={sheetsExpandTrigger}
        />
      </div>

      {/* 4 Kartu KPI Live dari DPA & Paket SPT */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {/* KPI 1 */}
        <div className="bg-gradient-to-br from-[#0F294A] to-[#1D4ED8] rounded-2xl p-5 text-white shadow-md">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-blue-200 text-xs font-semibold uppercase tracking-wider">
                Total Paket SPT & SPD
              </p>
              <h3 className="text-3xl font-extrabold mt-1.5 tabular-nums">
                {sptPackages.length}{' '}
                <span className="text-sm font-normal text-blue-200">
                  SPT ({totalSpdCount} SPD)
                </span>
              </h3>
            </div>
            <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center text-amber-400">
              <FileSignature className="w-5 h-5" />
            </div>
          </div>
          <p className="text-[11px] text-blue-200 mt-3 pt-2.5 border-t border-white/15">
            {asnDatabase.length} ASN terdaftar · Tahun Anggaran 2026
          </p>
        </div>

        {/* KPI 2: Pagu DPA Tahun Berjalan */}
        <div className="bg-gradient-to-br from-amber-500 to-orange-600 rounded-2xl p-5 text-white shadow-md">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-amber-50 text-xs font-semibold uppercase tracking-wider">
                Total Pagu DPA 2026
              </p>
              <h3 className="text-2xl font-extrabold mt-2 font-mono tabular-nums">
                Rp {formatRp(totalPaguDpa)}
              </h3>
            </div>
            <div className="w-11 h-11 rounded-xl bg-white/20 flex items-center justify-center text-white">
              <Wallet className="w-5 h-5" />
            </div>
          </div>
          <p className="text-[11px] text-amber-50 mt-3 pt-2.5 border-t border-white/20">
            {dpaBudgets.length} Mata Anggaran DPA aktif
          </p>
        </div>

        {/* KPI 3: Realisasi Terpakai */}
        <div className="bg-gradient-to-br from-cyan-600 to-indigo-700 rounded-2xl p-5 text-white shadow-md">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-cyan-100 text-xs font-semibold uppercase tracking-wider">
                Realisasi Terpakai
              </p>
              <h3 className="text-2xl font-extrabold mt-2 font-mono tabular-nums">
                Rp {formatRp(totalTerpakai)}
              </h3>
            </div>
            <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center text-amber-300">
              <Coins className="w-5 h-5" />
            </div>
          </div>
          <p className="text-[11px] text-cyan-100 mt-3 pt-2.5 border-t border-white/15">
            Serapan berjalan: <strong className="text-amber-300">{serapanPct}%</strong> dari pagu
          </p>
        </div>

        {/* KPI 4: Sisa Anggaran Belum Terpakai */}
        <div
          className={`rounded-2xl p-5 text-white shadow-md ${
            totalSisaDpa < 0
              ? 'bg-gradient-to-br from-rose-600 to-red-800'
              : 'bg-gradient-to-br from-emerald-600 to-teal-800'
          }`}
        >
          <div className="flex justify-between items-start">
            <div>
              <p className="text-emerald-100 text-xs font-semibold uppercase tracking-wider">
                Sisa Anggaran DPA
              </p>
              <h3 className="text-2xl font-extrabold mt-2 font-mono tabular-nums">
                Rp {formatRp(totalSisaDpa)}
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

      {/* Grafik Pagu vs Realisasi & Ringkasan Anggaran DPA */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl p-6 shadow-sm border border-slate-200 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
            <div>
              <h3 className="text-base font-bold text-[#0F294A] flex items-center gap-2">
                <span className="w-2.5 h-5 rounded-full bg-amber-500 inline-block" />
                <span>Pagu DPA vs Realisasi Terpakai per Bidang (Juta Rp)</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Batang abu-abu menunjukkan Pagu DPA TA 2026 · Batang berwarna menunjukkan realisasi SPT/SPPD
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSwitchTab('kontrol-dpa')}
              className="text-xs font-bold px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-800 shrink-0 cursor-pointer"
            >
              Kelola Pagu DPA &rarr;
            </button>
          </div>

          <div className="flex-1 flex flex-col justify-end min-h-[240px]">
            <div className="grid grid-cols-5 gap-3 sm:gap-6 items-end h-52 border-b border-slate-200 pb-2 px-2 relative">
              <div className="absolute inset-0 flex flex-col justify-between pointer-events-none pb-2">
                {[0, 1, 2, 3].map((idx) => (
                  <div key={idx} className="border-t border-slate-100 w-full" />
                ))}
              </div>

              {chartData.map((bar) => {
                const paguHeight = Math.max(
                  10,
                  Math.round((bar.paguJt / maxChartVal) * 100)
                );
                const realHeight =
                  bar.realisasiJt > 0
                    ? Math.max(8, Math.round((bar.realisasiJt / maxChartVal) * 100))
                    : 4;
                const isHovered = hoveredBar === bar.label;

                return (
                  <div
                    key={bar.label}
                    onMouseEnter={() => setHoveredBar(bar.label)}
                    onMouseLeave={() => setHoveredBar(null)}
                    className="flex flex-col items-center justify-end h-full relative z-10 group cursor-pointer"
                  >
                    {isHovered && (
                      <div className="absolute -top-11 bg-[#0F294A] text-white text-[10px] font-mono font-bold px-2.5 py-1.5 rounded shadow-md whitespace-nowrap z-20">
                        Pagu: {bar.paguJt} Jt · Pakai: {bar.realisasiJt} Jt
                      </div>
                    )}
                    <div className="text-[10px] font-mono font-bold text-slate-600 mb-1.5 tabular-nums">
                      {bar.realisasiJt}/{bar.paguJt} Jt
                    </div>
                    <div className="flex items-end gap-1 w-full justify-center h-full">
                      <div
                        className="w-4 sm:w-6 rounded-t-lg bg-slate-200 transition-all duration-300"
                        style={{ height: `${paguHeight}%` }}
                        title={`Pagu ${bar.label}: Rp ${bar.paguJt} Jt`}
                      />
                      <div
                        className="w-5 sm:w-8 rounded-t-lg transition-all duration-300 shadow-sm"
                        style={{
                          height: `${realHeight}%`,
                          backgroundColor: bar.color,
                        }}
                        title={`Terpakai ${bar.label}: Rp ${bar.realisasiJt} Jt`}
                      />
                    </div>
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

        {/* Ringkasan Sisa Anggaran DPA Per Kode Rekening */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-[#0F294A] flex items-center gap-2 mb-4">
              <span className="w-2.5 h-5 rounded-full bg-emerald-500 inline-block" />
              <span>Sisa Anggaran DPA (TA 2026)</span>
            </h3>
            <div className="space-y-2.5 text-xs">
              {dpaBudgets.slice(0, 3).map((dpa) => {
                const used = sptPackages
                  .filter((p) => p.kodeRekening.trim() === dpa.kodeRekening.trim())
                  .reduce(
                    (s, p) => s + p.petugas.reduce((ps, pet) => ps + pet.bruto, 0),
                    0
                  );
                const sisa = dpa.paguAnggaran - used;
                return (
                  <div
                    key={dpa.id}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200"
                  >
                    <p className="font-bold text-[#0F294A] truncate">
                      {dpa.bidang} — {dpa.namaSubKegiatan}
                    </p>
                    <p className="font-mono text-[10px] text-slate-500 mt-0.5">
                      {dpa.kodeRekening}
                    </p>
                    <div className="flex justify-between mt-2 font-mono text-[11px] font-bold tabular-nums">
                      <span className="text-slate-600">
                        Pakai: Rp {formatRp(used)}
                      </span>
                      <span
                        className={
                          sisa < 0 ? 'text-rose-600' : 'text-emerald-700'
                        }
                      >
                        Sisa: Rp {formatRp(sisa)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onSwitchTab('kontrol-dpa')}
            className="mt-4 w-full py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-xs transition-colors cursor-pointer"
          >
            Buka Kontrol Penuh Anggaran DPA &rarr;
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
              Seluruh dokumen tersinkron dengan isian SPT/SPD. Klik Edit untuk mengubah isian atau lihat menu Rekapan untuk laporan lengkap.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onSwitchTab('rekap-perjadin')}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-[#0F294A] text-xs font-bold rounded-xl transition-colors cursor-pointer"
            >
              Lihat Semua Rekapan
            </button>
            <button
              type="button"
              onClick={() => onSwitchTab('input-sppd')}
              className="px-4 py-2 bg-[#0F294A] hover:bg-blue-800 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer"
            >
              + Buat SPT Baru
            </button>
          </div>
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
                const firstPerson = getASNByNo(
                  asnDatabase,
                  pkg.petugas[0]?.asnNo || 1
                );
                return (
                  <tr
                    key={pkg.id}
                    className="hover:bg-blue-50/40 transition-colors"
                  >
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
                        <span>
                          {pkg.tujuanList.map((t) => t.desa).join(', ')}
                        </span>
                      </p>
                      <span className="text-[10px] text-slate-400">
                        {pkg.alatAngkut}
                      </span>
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
                      <p className="font-semibold text-slate-700">
                        {pkg.tglBerangkat}
                      </p>
                      <span className="text-[10px] text-slate-500">
                        {pkg.lamaHari} Hari
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap font-extrabold text-emerald-700 font-mono tabular-nums">
                      Rp {formatRp(pkgTotal)}
                    </td>
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEditPackage(pkg)}
                          title="Edit Isian SPT & SPD"
                          className="p-1.5 rounded bg-slate-100 hover:bg-[#0F294A] text-slate-700 hover:text-white transition-colors cursor-pointer"
                        >
                          <FilePenLine className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onOpenPackageView(pkg.id, 'dokumen-spt')
                          }
                          className="px-2 py-1 rounded bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white font-bold text-[11px] transition-colors cursor-pointer"
                        >
                          SPT/SPD
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onOpenPackageView(pkg.id, 'laporan-visual')
                          }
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
                          onClick={() =>
                            onOpenPackageView(pkg.id, 'daftar-bayar')
                          }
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
