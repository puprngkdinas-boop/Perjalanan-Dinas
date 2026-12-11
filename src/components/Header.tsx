import React from 'react';
import { Menu, FolderTree, FileSpreadsheet } from 'lucide-react';
import { ActiveMenuTab, SPTPackage } from '../types';

interface HeaderProps {
  activeTab: ActiveMenuTab;
  sptPackages: SPTPackage[];
  activeSptId: string;
  onSelectActiveSpt: (id: string) => void;
  onToggleSidebar: () => void;
  isSheetsConnected?: boolean;
  onOpenSheets?: () => void;
}

const TAB_TITLES: Record<ActiveMenuTab, string> = {
  dashboard: '1. Dashboard Utama & Kontrol DPA',
  asn: '2. Data Master ASN & Rekening Bank NTT',
  'input-sppd': '3. Input Isian SPT & SPPD (Format Resmi)',
  'rekap-perjadin': '4. Rekapan Perjalanan Dinas & Output Dokumen',
  'kontrol-dpa': '5. Kontrol Anggaran & Sisa Pagu DPA 2026',
  'dokumen-spt': 'Output Rekapan: Dokumen SPT & SPD (A4 Portrait)',
  'laporan-visual': 'Output Rekapan: Laporan & Data Visual (A4 Portrait)',
  kwitansi: 'Output Rekapan: Kwitansi / Bukti Bayar (A4 Landscape)',
  'daftar-bayar': 'Output Rekapan: Daftar Bayar Kolektif (A4 Landscape)',
};

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  sptPackages,
  activeSptId,
  onSelectActiveSpt,
  onToggleSidebar,
  isSheetsConnected = false,
  onOpenSheets,
}) => {
  return (
    <header className="bg-white border-b border-slate-200 px-4 sm:px-7 py-3 flex items-center justify-between gap-4 z-10 shadow-sm no-print shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label="Buka Menu"
          className="lg:hidden p-2 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer shrink-0"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-base sm:text-lg font-extrabold text-[#0F294A] tracking-tight truncate">
              {TAB_TITLES[activeTab]}
            </h1>
            <span className="hidden md:inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 shrink-0">
              TA 2026
            </span>
          </div>
          <p className="text-[11px] text-slate-500 hidden sm:block truncate">
            Pemerintah Kabupaten Nagekeo · Dinas Pekerjaan Umum dan Penataan Ruang · Bidang SDA
          </p>
        </div>
      </div>

      {/* Pemilih Paket SPT Aktif & Profil Operator */}
      <div className="flex items-center gap-3 shrink-0">
        <div className="hidden md:flex items-center gap-2 bg-blue-50/80 border border-blue-200 px-3 py-1.5 rounded-xl">
          <span className="text-[11px] font-bold text-[#0F294A] whitespace-nowrap flex items-center gap-1.5">
            <FolderTree className="w-3.5 h-3.5 text-blue-600" />
            Paket SPT Aktif:
          </span>
          <select
            value={activeSptId}
            onChange={(e) => onSelectActiveSpt(e.target.value)}
            className="text-xs font-bold text-blue-800 bg-transparent outline-none cursor-pointer max-w-[230px] font-mono"
          >
            {sptPackages.map((pkg) => (
              <option key={pkg.id} value={pkg.id}>
                {pkg.nomorSpt} ({pkg.bidang})
              </option>
            ))}
          </select>
        </div>

        {onOpenSheets && (
          <button
            type="button"
            onClick={onOpenSheets}
            title="Sinkronisasi 2 Arah Google Sheets"
            className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
              isSheetsConnected
                ? 'bg-emerald-100 hover:bg-emerald-200 border-emerald-300 text-emerald-900'
                : 'bg-emerald-50 hover:bg-emerald-100 border-emerald-200 text-emerald-800'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
            <span>{isSheetsConnected ? 'Sheets 2-Arah' : 'Google Sheets'}</span>
          </button>
        )}

        {/* Profil Operator / Bendahara */}
        <div className="flex items-center gap-2.5 pl-2 border-l border-slate-200">
          <div className="text-right hidden sm:block">
            <p className="text-xs font-bold text-slate-800 leading-tight">
              Florentina Wonga
            </p>
            <p className="text-[10px] font-semibold text-amber-600">
              Bendahara Pengeluaran
            </p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#0F294A] to-blue-700 text-amber-400 font-extrabold flex items-center justify-center shadow text-xs ring-2 ring-amber-400/50">
            FW
          </div>
        </div>
      </div>
    </header>
  );
};
