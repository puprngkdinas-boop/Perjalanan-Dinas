import { useState, useEffect, useCallback } from 'react';
import { CheckCircle2, Info, AlertTriangle } from 'lucide-react';
import {
  ActiveMenuTab,
  ASNEmployee,
  SPTPackage,
  ToastItem,
  VisualDocItem,
} from './types';
import { initialASNDatabase, initialSPTPackages } from './mockData';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { DashboardView } from './components/DashboardView';
import { ASNManagerView } from './components/ASNManagerView';
import { InputSPTFormView } from './components/InputSPTFormView';
import { OfficialDocumentsView } from './components/OfficialDocumentsView';
import { LaporanVisualView } from './components/LaporanVisualView';
import { KwitansiView } from './components/KwitansiView';
import { DaftarBayarView } from './components/DaftarBayarView';

const ASN_STORAGE_KEY = 'sim_sppd_nagekeo_asn_v2';
const PACKAGES_STORAGE_KEY = 'sim_sppd_nagekeo_packages_v2';

function loadStoredASN(): ASNEmployee[] {
  try {
    const raw = localStorage.getItem(ASN_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // fallback to seed
  }
  return initialASNDatabase;
}

function loadStoredPackages(): SPTPackage[] {
  try {
    const raw = localStorage.getItem(PACKAGES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // fallback to seed
  }
  return initialSPTPackages;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveMenuTab>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [asnDatabase, setAsnDatabase] = useState<ASNEmployee[]>(loadStoredASN);
  const [sptPackages, setSptPackages] =
    useState<SPTPackage[]>(loadStoredPackages);
  const [activeSptId, setActiveSptId] = useState<string>(
    () => loadStoredPackages()[0]?.id || 'spt-701'
  );

  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(ASN_STORAGE_KEY, JSON.stringify(asnDatabase));
    } catch {
      // ignore storage quota errors
    }
  }, [asnDatabase]);

  useEffect(() => {
    try {
      localStorage.setItem(PACKAGES_STORAGE_KEY, JSON.stringify(sptPackages));
    } catch {
      // ignore storage quota errors
    }
  }, [sptPackages]);

  const addToast = useCallback(
    (message: string, type: 'success' | 'info' | 'warning' = 'success') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3200);
    },
    []
  );

  const activePackage =
    sptPackages.find((p) => p.id === activeSptId) || sptPackages[0];

  const nextStartIndex =
    sptPackages.reduce(
      (maxIdx, p) => Math.max(maxIdx, p.indeksSpt + p.petugas.length + 1),
      710
    ) || 710;

  const handleSelectTab = (tab: ActiveMenuTab) => {
    setActiveTab(tab);
    setSidebarOpen(false);
  };

  const handleSelectActiveSpt = (id: string) => {
    setActiveSptId(id);
    const chosen = sptPackages.find((p) => p.id === id);
    if (chosen) {
      addToast(`Paket aktif diganti ke ${chosen.nomorSpt}`, 'info');
    }
  };

  const handleOpenPackageView = (pkgId: string, targetTab: ActiveMenuTab) => {
    setActiveSptId(pkgId);
    setActiveTab(targetTab);
    setSidebarOpen(false);
  };

  const handleAddASN = (emp: ASNEmployee) => {
    setAsnDatabase((prev) => [...prev, emp]);
    addToast(`Pegawai ${emp.nama} berhasil ditambahkan ke Master ASN.`, 'success');
  };

  const handleSavePackage = (pkg: SPTPackage) => {
    setSptPackages((prev) => [pkg, ...prev]);
    setActiveSptId(pkg.id);
    setActiveTab('dokumen-spt');
    addToast(
      `Paket ${pkg.nomorSpt} (${pkg.petugas.length} SPD) berhasil disimpan & digenerate!`,
      'success'
    );
  };

  const handleUpdateLaporan = (
    pkgId: string,
    hasilLaporan: string,
    usulSaran: string,
    visualDocs: VisualDocItem[]
  ) => {
    setSptPackages((prev) =>
      prev.map((pkg) =>
        pkg.id === pkgId
          ? { ...pkg, hasilLaporan, usulSaran, visualDocs }
          : pkg
      )
    );
    addToast('Laporan & dokumentasi visual berhasil diperbarui.', 'info');
  };

  const handleToggleTxStatus = (pkgId: string, personIdx: number) => {
    setSptPackages((prev) =>
      prev.map((pkg) => {
        if (pkg.id !== pkgId) return pkg;
        const nextPetugas = pkg.petugas.map((pet, idx) =>
          idx === personIdx
            ? {
                ...pet,
                statusTx:
                  pet.statusTx === 'Berhasil'
                    ? ('Pending' as const)
                    : ('Berhasil' as const),
              }
            : pet
        );
        const allPaid = nextPetugas.every((p) => p.statusTx === 'Berhasil');
        return {
          ...pkg,
          petugas: nextPetugas,
          statusBayar: allPaid ? 'Lunas Transfer' : 'Pending Transfer',
        };
      })
    );
    addToast('Status transaksi rekening penerima diperbarui.', 'info');
  };

  const handleMarkAllPaid = (pkgId: string) => {
    setSptPackages((prev) =>
      prev.map((pkg) => {
        if (pkg.id !== pkgId) return pkg;
        return {
          ...pkg,
          statusBayar: 'Lunas Transfer',
          petugas: pkg.petugas.map((pet) => ({
            ...pet,
            statusTx: 'Berhasil' as const,
          })),
        };
      })
    );
    addToast(
      'Seluruh penerima pada daftar bayar ditandai TERTRANSFER (Bank NTT Cab. Mbay).',
      'success'
    );
  };

  return (
    <div className="flex h-screen overflow-hidden bg-slate-100 text-slate-800">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        asnCount={asnDatabase.length}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <Header
          activeTab={activeTab}
          sptPackages={sptPackages}
          activeSptId={activePackage?.id || activeSptId}
          onSelectActiveSpt={handleSelectActiveSpt}
          onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
        />

        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          {activeTab === 'dashboard' && (
            <DashboardView
              sptPackages={sptPackages}
              asnDatabase={asnDatabase}
              onSwitchTab={handleSelectTab}
              onOpenPackageView={handleOpenPackageView}
            />
          )}

          {activeTab === 'asn' && (
            <ASNManagerView
              asnDatabase={asnDatabase}
              onAddASN={handleAddASN}
            />
          )}

          {activeTab === 'input-sppd' && (
            <InputSPTFormView
              asnDatabase={asnDatabase}
              nextStartIndex={nextStartIndex}
              onSavePackage={handleSavePackage}
              onNotify={addToast}
            />
          )}

          {activeTab === 'dokumen-spt' && activePackage && (
            <OfficialDocumentsView
              pkg={activePackage}
              asnDatabase={asnDatabase}
            />
          )}

          {activeTab === 'laporan-visual' && activePackage && (
            <LaporanVisualView
              pkg={activePackage}
              asnDatabase={asnDatabase}
              onUpdateLaporan={handleUpdateLaporan}
            />
          )}

          {activeTab === 'kwitansi' && activePackage && (
            <KwitansiView
              pkg={activePackage}
              asnDatabase={asnDatabase}
            />
          )}

          {activeTab === 'daftar-bayar' && activePackage && (
            <DaftarBayarView
              pkg={activePackage}
              asnDatabase={asnDatabase}
              onToggleTxStatus={handleToggleTxStatus}
              onMarkAllPaid={handleMarkAllPaid}
            />
          )}
        </main>
      </div>

      {/* Toast Container */}
      <div className="fixed bottom-5 right-5 z-50 space-y-2 no-print pointer-events-none">
        {toasts.map((toast) => {
          const styleMap = {
            success: 'bg-emerald-700 text-white border-emerald-500',
            info: 'bg-[#0F294A] text-white border-blue-500',
            warning: 'bg-amber-500 text-[#0F294A] border-amber-300',
          }[toast.type];

          const IconComp =
            toast.type === 'success'
              ? CheckCircle2
              : toast.type === 'warning'
                ? AlertTriangle
                : Info;

          return (
            <div
              key={toast.id}
              className={`pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-xl border text-xs font-bold max-w-sm ${styleMap}`}
            >
              <IconComp className="w-4 h-4 shrink-0" />
              <span>{toast.message}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
