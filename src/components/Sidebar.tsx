import React from 'react';
import {
  PieChart,
  Contact,
  FilePenLine,
  ClipboardList,
  Wallet,
  Landmark,
  X,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { ActiveMenuTab } from '../types';

interface SidebarProps {
  activeTab: ActiveMenuTab;
  onSelectTab: (tab: ActiveMenuTab) => void;
  asnCount: number;
  sptCount: number;
  isOpen: boolean;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  onClose: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  asnCount,
  sptCount,
  isOpen,
  isCollapsed,
  onToggleCollapse,
  onClose,
}) => {
  interface NavItem {
    id: ActiveMenuTab;
    label: string;
    shortLabel: string;
    icon: React.FC<{ className?: string }>;
    iconColor: string;
    badge?: string | number;
    badgeStyle?: string;
    highlightWhenOutput?: boolean;
  }

  const mainNavItems: NavItem[] = [
    {
      id: 'dashboard',
      label: '1. Dashboard Utama',
      shortLabel: 'Dashboard Utama',
      icon: PieChart,
      iconColor: 'text-amber-400',
    },
    {
      id: 'asn',
      label: '2. Data Master ASN & Rek',
      shortLabel: 'Data Master ASN',
      icon: Contact,
      iconColor: 'text-cyan-400',
      badge: asnCount,
      badgeStyle: 'bg-cyan-500/20 text-cyan-300',
    },
    {
      id: 'input-sppd',
      label: '3. Input Isian SPT & SPPD',
      shortLabel: 'Input SPT & SPPD',
      icon: FilePenLine,
      iconColor: 'text-amber-400',
      badge: 'FORM',
      badgeStyle: 'bg-amber-400/20 text-amber-300 border border-amber-400/30',
    },
    {
      id: 'rekap-perjadin',
      label: '4. Rekapan Perjalanan Dinas',
      shortLabel: 'Rekapan & Output Dokumen',
      icon: ClipboardList,
      iconColor: 'text-sky-300',
      badge: sptCount,
      badgeStyle: 'bg-sky-500/20 text-sky-200',
      highlightWhenOutput: true,
    },
    {
      id: 'kontrol-dpa',
      label: '5. Kontrol Anggaran DPA',
      shortLabel: 'Kontrol Anggaran DPA',
      icon: Wallet,
      iconColor: 'text-emerald-300',
    },
  ];

  const isOutputTab =
    activeTab === 'dokumen-spt' ||
    activeTab === 'laporan-visual' ||
    activeTab === 'kwitansi' ||
    activeTab === 'daftar-bayar';

  const renderNavButton = (item: NavItem) => {
    const Icon = item.icon;
    const isActive =
      activeTab === item.id || Boolean(item.highlightWhenOutput && isOutputTab);

    return (
      <button
        key={item.id}
        type="button"
        onClick={() => onSelectTab(item.id)}
        title={isCollapsed ? item.label : undefined}
        className={`w-full flex items-center ${
          isCollapsed ? 'justify-center px-2 py-2.5' : 'justify-between px-3.5 py-2.5'
        } rounded-xl text-left transition-all cursor-pointer relative ${
          isActive
            ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-[#0F294A] font-bold shadow-md shadow-amber-500/20'
            : 'text-blue-100/85 hover:text-white hover:bg-white/10 font-medium'
        }`}
      >
        <div
          className={`flex items-center ${
            isCollapsed ? 'justify-center' : 'gap-3 min-w-0'
          }`}
        >
          <Icon
            className={`w-4 h-4 shrink-0 ${
              isActive ? 'text-[#0F294A]' : item.iconColor
            }`}
          />
          {!isCollapsed && (
            <span className="text-xs sm:text-[13px] truncate">
              {item.label}
            </span>
          )}
        </div>

        {!isCollapsed && item.badge !== undefined && (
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
        className={`fixed inset-y-0 left-0 z-30 ${
          isCollapsed ? 'lg:w-20 w-72' : 'w-72'
        } bg-gradient-to-b from-[#0A1D36] via-[#0F294A] to-[#173A69] text-white transform transition-all duration-200 ease-in-out flex flex-col shadow-2xl no-print lg:translate-x-0 lg:static lg:inset-0 shrink-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Identitas Instansi & Tombol Minimize */}
        <div
          className={`p-4 border-b border-white/10 flex items-center ${
            isCollapsed ? 'lg:flex-col lg:gap-3 justify-between' : 'justify-between gap-2'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white p-1 shadow-lg shadow-amber-500/20 flex-shrink-0 flex items-center justify-center">
              <img
                src="/assets/aistudio/PUPR_91b35df7.png"
                alt="Logo Dinas PUPR"
                className="w-full h-full object-contain rounded-lg"
              />
            </div>

            <div className={isCollapsed ? 'lg:hidden' : ''}>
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
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onToggleCollapse}
              title={isCollapsed ? 'Perluas Menu Samping' : 'Minimize Menu Samping'}
              aria-label={isCollapsed ? 'Perluas Menu Samping' : 'Minimize Menu Samping'}
              className="hidden lg:inline-flex text-blue-200 hover:text-white p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
            >
              {isCollapsed ? (
                <PanelLeftOpen className="w-4 h-4 text-amber-300" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup Menu"
              className="lg:hidden text-slate-300 hover:text-white p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 5 Menu Navigasi Utama (Output Dokumen 6-9 diakses dari Rekapan) */}
        <div className="flex-1 overflow-y-auto py-4 px-3 space-y-1.5">
          {!isCollapsed && (
            <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-blue-300/60 mb-1.5">
              Menu Aplikasi
            </p>
          )}
          {mainNavItems.map(renderNavButton)}
        </div>

        {/* Kartu Informasi Pengguna Anggaran & Bendahara */}
        {isCollapsed ? (
          <div
            className="hidden lg:flex p-3 m-2.5 rounded-xl bg-white/10 border border-white/15 items-center justify-center"
            title="DPA DPUPR 2026 · PA: SYARIFUDIN IBRAHIM, ST · BP: FLORENTINA WONGA"
          >
            <Landmark className="w-4 h-4 text-amber-300" />
          </div>
        ) : (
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
        )}
      </aside>
    </>
  );
};
