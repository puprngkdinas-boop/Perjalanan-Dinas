import React from 'react';
import {
  ClipboardList,
  FilePenLine,
  ArrowLeft,
  FileText,
  Camera,
  Receipt,
  Banknote,
} from 'lucide-react';
import { ActiveMenuTab, SPTPackage } from '../types';
import { formatRp } from '../utils/formatters';

interface RekapSourceBarProps {
  activeTab: ActiveMenuTab;
  sptPackages: SPTPackage[];
  activePackage: SPTPackage;
  onSelectPackage: (id: string) => void;
  onEditPackage: (pkg: SPTPackage) => void;
  onSwitchTab: (tab: ActiveMenuTab) => void;
}

export const RekapSourceBar: React.FC<RekapSourceBarProps> = ({
  activeTab,
  sptPackages,
  activePackage,
  onSelectPackage,
  onEditPackage,
  onSwitchTab,
}) => {
  const totalBiaya = activePackage.petugas.reduce((s, p) => s + p.bruto, 0);

  const outputTabs: {
    id: ActiveMenuTab;
    label: string;
    icon: React.FC<{ className?: string }>;
  }[] = [
    { id: 'dokumen-spt', label: 'SPT & SPD', icon: FileText },
    { id: 'laporan-visual', label: 'Laporan & Visual', icon: Camera },
    { id: 'kwitansi', label: 'Kwitansi (A4 Landscape)', icon: Receipt },
    { id: 'daftar-bayar', label: 'Daftar Bayar (A4 Landscape)', icon: Banknote },
  ];

  return (
    <div className="bg-blue-50/80 border border-blue-200 rounded-2xl p-3.5 sm:px-5 space-y-3 no-print">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 min-w-0 flex-1">
          <div className="flex items-center gap-2 text-xs font-extrabold text-[#0F294A] shrink-0">
            <ClipboardList className="w-4 h-4 text-blue-700" />
            <span>Sumber Rekapitulasi:</span>
          </div>

          <select
            value={activePackage.id}
            onChange={(e) => onSelectPackage(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-blue-300 bg-white text-xs font-bold text-[#0F294A] font-mono max-w-full sm:max-w-md outline-none cursor-pointer"
          >
            {sptPackages.map((p, idx) => (
              <option key={p.id} value={p.id}>
                {idx + 1}. {p.nomorSpt} — {p.bidang} ({p.petugas.length} Org)
              </option>
            ))}
          </select>

          <span className="text-[11px] text-slate-600 truncate font-medium">
            {activePackage.tglBerangkat} · {activePackage.lamaHari} Hr ·{' '}
            <strong className="font-mono text-emerald-700 tabular-nums">
              Rp {formatRp(totalBiaya)}
            </strong>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onSwitchTab('rekap-perjadin')}
            className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-blue-200 text-[#0F294A] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Rekapitulasi</span>
          </button>
          <button
            type="button"
            onClick={() => onEditPackage(activePackage)}
            className="px-3 py-1.5 rounded-xl bg-[#0F294A] hover:bg-blue-900 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <FilePenLine className="w-3.5 h-3.5 text-amber-400" />
            <span>Ubah Isian SPT</span>
          </button>
        </div>
      </div>

      {/* Tab Pindah Cepat Antar 4 Output Dokumen */}
      <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-blue-200/70">
        {outputTabs.map((tab) => {
          const Icon = tab.icon;
          const isCurrent = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSwitchTab(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                isCurrent
                  ? 'bg-[#0F294A] text-amber-300 shadow-sm'
                  : 'bg-white/90 hover:bg-white text-slate-700 border border-blue-200/80'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
