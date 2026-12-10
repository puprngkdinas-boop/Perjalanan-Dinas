import React from 'react';
import {
  PieChart,
  Contact,
  FilePenLine,
  ClipboardList,
  Wallet,
  FileText,
  Camera,
  Receipt,
  Banknote,
  Landmark,
  X,
} from 'lucide-react';
import { ActiveMenuTab } from '../types';

interface SidebarProps {
  activeTab: ActiveMenuTab;
  onSelectTab: (tab: ActiveMenuTab) => void;
  asnCount: number;
  sptCount: number;
  isOpen: boolean;
  onClose: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  asnCount,
  sptCount,
  isOpen,
  onClose,
}) => {
  interface NavItem {
    id: ActiveMenuTab;
    label: string;
    icon: React.FC<{ className?: string }>;
    iconColor: string;
    badge?: string | number;
    badgeStyle?: string;
  }

  const mainNavItems: NavItem[] = [
    {
      id: 'dashboard',
      label: '1. Dashboard Utama',
      icon: PieChart,
      iconColor: 'text-amber-400',
    },
    {
      id: 'asn',
      label: '2. Data Master ASN & Rek',
      icon: Contact,
      iconColor: 'text-cyan-400',
      badge: asnCount,
      badgeStyle: 'bg-cyan-500/20 text-cyan-300',
    },
    {
      id: 'input-sppd',
      label: '3. Input Isian SPT & SPPD',
      icon: FilePenLine,
      iconColor: 'text-amber-400',
      badge: 'FORM',
      badgeStyle: 'bg-amber-400/20 text-amber-300 border border-amber-400/30',
    },
    {
      id: 'rekap-perjadin',
      label: '4. Rekapan Perjalanan Dinas',
      icon: ClipboardList,
      iconColor: 'text-sky-300',
      badge: sptCount,
      badgeStyle: 'bg-sky-500/20 text-sky-200',
    },
    {
      id: 'kontrol-dpa',
      label: '5. Kontrol Anggaran DPA',
      icon: Wallet,
      iconColor: 'text-emerald-300',
    },
  ];

  const workflowNavItems: NavItem[] = [
    {
      id: 'dokumen-spt',
      label: '6. Dokumen SPT & SPD',
      icon: FileText,
      iconColor: 'text-blue-400',
    },
    {
      id: 'laporan-visual',
      label: '7. Laporan & Visual',
      icon: Camera,
      iconColor: 'text-indigo-400',
    },
    {
      id: 'kwitansi',
      label: '8. Kwitansi / Bukti Bayar',
      icon: Receipt,
      iconColor: 'text-emerald-400',
    },
    {
      id: 'daftar-bayar',
      label: '9. Daftar Bayar Kolektif',
      icon: Banknote,
      iconColor: 'text-teal-300',
    },
  ];

  const renderNavButton = (item: NavItem) => {
    const Icon = item.icon;
    const isActive = activeTab === item.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => onSelectTab(item.id)}
        className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-left transition-all cursor-pointer ${
          isActive
            ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-[#0F294A] font-bold shadow-md shadow-amber-500/20'
            : 'text-blue-100/85 hover:text-white hover:bg-white/10 font-medium'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <Icon
            className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#0F294A]' : item.iconColor}`}
          />
          <span className="text-xs sm:text-[13px] truncate">{item.label}</span>
        </div>
        {item.badge !== undefined && (
          <span
            className={`px-1.5 py-0.5 text-[10px] font-bold rounded-md shrink-0 ml-2 tabular-nums ${
              isActive ? 'bg-[#0F294A]/15 text-[#0F294A]' : item.badgeStyle
            }`}
          >
            {item.badge}
          </span>
        )}
      </button>
    );
  };

  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-slate-900/60 z-20 lg:hidden backdrop-blur-sm transition-opacity no-print"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-30 w-72 bg-gradient-to-b from-[#0A1D36] via-[#0F294A] to-[#173A69] text-white transform transition-transform duration-300 ease-in-out flex flex-col shadow-2xl no-print lg:translate-x-0 lg:static lg:inset-0 shrink-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Identitas Instansi: DPUPR Kabupaten Nagekeo */}
        <div className="p-5 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 p-0.5 shadow-lg shadow-amber-500/30 flex-shrink-0">
              <div className="w-full h-full bg-[#0F294A] rounded-[10px] flex items-center justify-center">
                <svg
                  className="w-7 h-7 text-amber-400"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3 21h18M4 18h16M6 18V9l6-5 6 5v9M9 18v-5h6v5"
                  />
                  <circle cx="12" cy="8.5" r="1.2" fill="#F59E0B" />
                </svg>
              </div>
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-base tracking-tight text-white">
                  SIM-SPPD
                </span>
                <span className="px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider bg-amber-400 text-[#0F294A] rounded">
                  NAGEKEO
                </span>
              </div>
              <p className="text-[11px] text-blue-200/90 leading-tight mt-0.5 font-medium">
                DPUPR Kab. Nagekeo · Bidang SDA
                <br />
                <span className="text-[10px] text-amber-300/85">
                  Kompleks Bendung Sutami - Mbay
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Menu"
            className="lg:hidden text-slate-300 hover:text-white p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 9 Menu Navigasi Utama & Alur Dokumen */}
        <div className="flex-1 overflow-y-auto py-4 px-3.5 space-y-1">
          <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-blue-300/60 mb-1.5">
            Manajemen & Kontrol Anggaran
          </p>
          {mainNavItems.map(renderNavButton)}

          <p className="px-3 pt-4 text-[10px] font-bold uppercase tracking-wider text-blue-300/60 mb-1.5">
            Output Dokumen Tersinkron
          </p>
          {workflowNavItems.map(renderNavButton)}
        </div>

        {/* Kartu Informasi Pengguna Anggaran & Bendahara */}
        <div className="p-3.5 m-3.5 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
              <Landmark className="w-3.5 h-3.5" />
              DPA DPUPR 2026
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-semibold">
              Bank NTT Mbay
            </span>
          </div>
          <div className="text-[11px] text-blue-100/90 space-y-0.5">
            <p className="truncate">
              <span className="text-blue-300">PA:</span> SYARIFUDIN IBRAHIM, ST
            </p>
            <p className="truncate">
              <span className="text-blue-300">BP:</span> FLORENTINA WONGA
            </p>
          </div>
        </div>
      </aside>
    </>
  );
};
