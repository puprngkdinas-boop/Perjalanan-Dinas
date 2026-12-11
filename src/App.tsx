import { useState, useEffect, useCallback, useRef } from 'react';
import { CheckCircle2, Info, AlertTriangle } from 'lucide-react';
import {
  ActiveMenuTab,
  ASNEmployee,
  DPABudgetItem,
  SPTPackage,
  ToastItem,
  VisualDocItem,
} from './types';
import {
  initialASNDatabase,
  initialDPABudgets,
  initialSPTPackages,
} from './mockData';
import {
  clearAccessToken,
  getAccessToken,
  GoogleAccountProfile,
  googleSignIn,
  googleSignInWithGis,
  initAuth,
  isCustomDomainHost,
  trySilentAccessToken,
} from './services/googleAuth';
import {
  DashboardSyncPayload,
  fetchAppsScriptMetadata,
  SheetsAuthError,
  SpreadsheetMeta,
  syncDashboardToSpreadsheet,
  syncDashboardViaAppsScript,
  validateAppsScriptUrl,
} from './services/googleSheetsService';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { DashboardView } from './components/DashboardView';
import { ASNManagerView } from './components/ASNManagerView';
import { InputSPTFormView } from './components/InputSPTFormView';
import { RekapPerjadinView } from './components/RekapPerjadinView';
import { KontrolDPAView } from './components/KontrolDPAView';
import { OfficialDocumentsView } from './components/OfficialDocumentsView';
import { LaporanVisualView } from './components/LaporanVisualView';
import { KwitansiView } from './components/KwitansiView';
import { DaftarBayarView } from './components/DaftarBayarView';

const ASN_STORAGE_KEY = 'sim_sppd_nagekeo_asn_v2';
const PACKAGES_STORAGE_KEY = 'sim_sppd_nagekeo_packages_v2';
const DPA_STORAGE_KEY = 'sim_sppd_nagekeo_dpa_v2';
const APPS_SCRIPT_URL_KEY = 'sim_sppd_apps_script_url_v1';
const AUTOSYNC_PREF_KEY = 'sim_sppd_autosync_pref_v1';

function loadStoredAppsScriptUrl(): string {
  try {
    const raw = localStorage.getItem(APPS_SCRIPT_URL_KEY);
    if (!raw) return '';
    return validateAppsScriptUrl(raw) || '';
  } catch {
    return '';
  }
}

function loadStoredAutoSyncPref(): boolean {
  try {
    return localStorage.getItem(AUTOSYNC_PREF_KEY) === 'true';
  } catch {
    return false;
  }
}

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

function loadStoredDPA(): DPABudgetItem[] {
  try {
    const raw = localStorage.getItem(DPA_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // fallback to seed
  }
  return initialDPABudgets;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveMenuTab>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const [asnDatabase, setAsnDatabase] = useState<ASNEmployee[]>(loadStoredASN);
  const [sptPackages, setSptPackages] =
    useState<SPTPackage[]>(loadStoredPackages);
  const [dpaBudgets, setDpaBudgets] = useState<DPABudgetItem[]>(loadStoredDPA);

  const [activeSptId, setActiveSptId] = useState<string>(
    () => loadStoredPackages()[0]?.id || 'spt-701'
  );
  const [editingPackage, setEditingPackage] = useState<SPTPackage | null>(null);
  const [rekapKodeRekFilter, setRekapKodeRekFilter] = useState<string>('');

  const [googleAccount, setGoogleAccount] =
    useState<GoogleAccountProfile | null>(null);
  const [needsAuth, setNeedsAuth] = useState<boolean>(true);
  const [isSigningIn, setIsSigningIn] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string>('');
  const [connectedSheetMeta, setConnectedSheetMeta] =
    useState<SpreadsheetMeta | null>(null);
  const [appsScriptUrl, setAppsScriptUrl] = useState<string>(
    loadStoredAppsScriptUrl
  );
  const [autoSyncEnabled, setAutoSyncEnabled] = useState<boolean>(
    loadStoredAutoSyncPref
  );
  const [lastSheetSyncInfo, setLastSheetSyncInfo] = useState<string>('');
  const [sheetsFocusTrigger, setSheetsFocusTrigger] = useState<number>(0);

  const skipNextAutoSyncRef = useRef<boolean>(false);
  const prevSyncSigRef = useRef<string>('');
  const silentTriedRef = useRef<boolean>(false);

  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    try {
      if (appsScriptUrl) {
        localStorage.setItem(APPS_SCRIPT_URL_KEY, appsScriptUrl);
      } else {
        localStorage.removeItem(APPS_SCRIPT_URL_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }, [appsScriptUrl]);

  useEffect(() => {
    try {
      localStorage.setItem(AUTOSYNC_PREF_KEY, String(autoSyncEnabled));
    } catch {
      // ignore storage errors
    }
  }, [autoSyncEnabled]);

  useEffect(() => {
    const unsubscribe = initAuth(
      (account) => {
        setGoogleAccount(account);
        setNeedsAuth(false);
        setAuthError('');
      },
      (account) => {
        setGoogleAccount(account);
        setNeedsAuth(true);
        if (account && !silentTriedRef.current && !isCustomDomainHost()) {
          silentTriedRef.current = true;
          trySilentAccessToken(account.email).then((res) => {
            if (res) {
              setGoogleAccount(res.account);
              setNeedsAuth(false);
              setAuthError('');
            }
          });
        }
      }
    );
    return () => unsubscribe();
  }, []);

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

  useEffect(() => {
    try {
      localStorage.setItem(DPA_STORAGE_KEY, JSON.stringify(dpaBudgets));
    } catch {
      // ignore storage quota errors
    }
  }, [dpaBudgets]);

  useEffect(() => {
    const isLandscape =
      activeTab === 'kwitansi' ||
      activeTab === 'daftar-bayar' ||
      activeTab === 'rekap-perjadin';

    let styleEl = document.getElementById(
      'dynamic-print-page'
    ) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = 'dynamic-print-page';
      document.head.appendChild(styleEl);
    }

    styleEl.textContent = isLandscape
      ? `@media print { @page { size: A4 landscape; margin: 8mm; } }`
      : `@media print { @page { size: A4 portrait; margin: 10mm; } }`;
  }, [activeTab]);

  const addToast = useCallback(
    (message: string, type: 'success' | 'info' | 'warning' = 'success') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(
        () => {
          setToasts((prev) => prev.filter((t) => t.id !== id));
        },
        type === 'warning' ? 6000 : 3500
      );
    },
    []
  );

  useEffect(() => {
    if (!appsScriptUrl || connectedSheetMeta) return;
    let cancelled = false;
    fetchAppsScriptMetadata(appsScriptUrl)
      .then((meta) => {
        if (cancelled) return;
        setConnectedSheetMeta(meta);
        const time = new Date().toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
        });
        setLastSheetSyncInfo(`Terhubung otomatis pukul ${time}`);
      })
      .catch(() => {
        // Error ditangani saat pengguna melakukan aksi manual di panel jika link tidak aktif
      });
    return () => {
      cancelled = true;
    };
  }, [appsScriptUrl, connectedSheetMeta]);

  useEffect(() => {
    const sig = JSON.stringify({ sptPackages, asnDatabase, dpaBudgets });
    const hasBridge = Boolean(appsScriptUrl && connectedSheetMeta);
    const hasOAuth = Boolean(!needsAuth && connectedSheetMeta);

    if (!autoSyncEnabled || (!hasBridge && !hasOAuth) || !connectedSheetMeta) {
      prevSyncSigRef.current = sig;
      return;
    }

    if (skipNextAutoSyncRef.current) {
      skipNextAutoSyncRef.current = false;
      prevSyncSigRef.current = sig;
      return;
    }

    if (prevSyncSigRef.current === sig) return;
    prevSyncSigRef.current = sig;

    const token = getAccessToken();
    if (!hasBridge && !token) return;

    const timer = setTimeout(() => {
      const syncPromise = hasBridge
        ? syncDashboardViaAppsScript(appsScriptUrl, {
            sptPackages,
            asnDatabase,
            dpaBudgets,
          })
        : syncDashboardToSpreadsheet(
            token as string,
            connectedSheetMeta.spreadsheetId,
            connectedSheetMeta.sheets.map((s) => s.title),
            { sptPackages, asnDatabase, dpaBudgets }
          );

      syncPromise
        .then((updatedMeta) => {
          setConnectedSheetMeta(updatedMeta);
          const time = new Date().toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit',
          });
          setLastSheetSyncInfo(`Auto-sync ke Sheets pukul ${time}`);
          addToast(
            `Perubahan otomatis tersinkron ke "${updatedMeta.title}".`,
            'info'
          );
        })
        .catch((err) => {
          if (err instanceof SheetsAuthError) {
            clearAccessToken();
            setAutoSyncEnabled(false);
            setNeedsAuth(true);
            setAuthError(err.message);
            addToast(err.message, 'warning');
          } else {
            const msg =
              err instanceof Error
                ? err.message
                : 'Auto-sync ke Google Sheets gagal.';
            addToast(msg, 'warning');
          }
        });
    }, 1500);

    return () => clearTimeout(timer);
  }, [
    autoSyncEnabled,
    appsScriptUrl,
    needsAuth,
    connectedSheetMeta,
    sptPackages,
    asnDatabase,
    dpaBudgets,
    addToast,
  ]);

  const activePackage =
    sptPackages.find((p) => p.id === activeSptId) || sptPackages[0];

  const nextStartIndex =
    sptPackages.reduce(
      (maxIdx, p) => Math.max(maxIdx, p.indeksSpt + p.petugas.length + 1),
      710
    ) || 710;

  const handleSelectTab = (tab: ActiveMenuTab) => {
    if (tab === 'input-sppd' && activeTab !== 'input-sppd') {
      setEditingPackage(null);
    }
    if (tab !== 'rekap-perjadin') {
      setRekapKodeRekFilter('');
    }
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

  const handleEditPackage = (pkg: SPTPackage) => {
    setEditingPackage(pkg);
    setActiveSptId(pkg.id);
    setActiveTab('input-sppd');
    setSidebarOpen(false);
    addToast(`Mengedit isian paket ${pkg.nomorSpt}`, 'info');
  };

  const handleDeletePackage = (pkgId: string) => {
    const target = sptPackages.find((p) => p.id === pkgId);
    const remaining = sptPackages.filter((p) => p.id !== pkgId);
    setSptPackages(remaining);
    if (activeSptId === pkgId) {
      setActiveSptId(remaining[0]?.id || '');
    }
    if (editingPackage?.id === pkgId) {
      setEditingPackage(null);
    }
    addToast(
      `Paket ${target?.nomorSpt || ''} dihapus dari daftar & anggaran DPA disesuaikan.`,
      'warning'
    );
  };

  const handleAddASN = (emp: ASNEmployee) => {
    setAsnDatabase((prev) => [...prev, emp]);
    addToast(`Pegawai ${emp.nama} berhasil ditambahkan ke Master ASN.`, 'success');
  };

  const handleSavePackage = (pkg: SPTPackage, isEdit: boolean) => {
    if (isEdit) {
      setSptPackages((prev) =>
        prev.map((item) => (item.id === pkg.id ? pkg : item))
      );
      setEditingPackage(null);
      setActiveSptId(pkg.id);
      setActiveTab('rekap-perjadin');
      addToast(
        `Perubahan ${pkg.nomorSpt} masuk ke Rekapitulasi & disinkronkan ke semua dokumen!`,
        'success'
      );
    } else {
      setSptPackages((prev) => [pkg, ...prev]);
      setActiveSptId(pkg.id);
      setActiveTab('rekap-perjadin');
      addToast(
        `Paket ${pkg.nomorSpt} (${pkg.petugas.length} SPD) masuk ke Rekapitulasi & siap dicetak di Output Dokumen!`,
        'success'
      );
    }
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

  const handleSaveDpaItem = (item: DPABudgetItem) => {
    setDpaBudgets((prev) => {
      const exists = prev.some((d) => d.id === item.id);
      if (exists) {
        return prev.map((d) => (d.id === item.id ? item : d));
      }
      return [...prev, item];
    });
    addToast(`Pagu DPA ${item.kodeRekening} berhasil disimpan.`, 'success');
  };

  const handleDeleteDpaItem = (id: string) => {
    setDpaBudgets((prev) => prev.filter((d) => d.id !== id));
    addToast('Mata anggaran DPA dihapus.', 'warning');
  };

  const handleFilterRekapByKodeRekening = (kodeRekening: string) => {
    setRekapKodeRekFilter(kodeRekening);
    setActiveTab('rekap-perjadin');
    setSidebarOpen(false);
  };

  const handleGoogleSignIn = async (forceConsent = false) => {
    setIsSigningIn(true);
    setAuthError('');
    try {
      const result = await googleSignIn(forceConsent);
      setGoogleAccount(result.account);
      setNeedsAuth(false);
      setAuthError('');
      addToast(
        `Terhubung dengan akun Google ${result.account.email || ''}.`,
        'success'
      );
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Gagal masuk dengan Google. Coba lagi.';
      setAuthError(msg);
      addToast(msg, 'warning');
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleGoogleSignInGis = async () => {
    setIsSigningIn(true);
    setAuthError('');
    try {
      const result = await googleSignInWithGis(true);
      setGoogleAccount(result.account);
      setNeedsAuth(false);
      setAuthError('');
      addToast('Otorisasi Google Sheets berhasil!', 'success');
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Gagal otorisasi alternatif Google Sheets.';
      setAuthError(msg);
      addToast(msg, 'warning');
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleApplyImportedData = (
    payload: Partial<DashboardSyncPayload>,
    summary: string
  ) => {
    skipNextAutoSyncRef.current = true;
    if (payload.asnDatabase && payload.asnDatabase.length > 0) {
      setAsnDatabase(payload.asnDatabase);
    }
    if (payload.dpaBudgets && payload.dpaBudgets.length > 0) {
      setDpaBudgets(payload.dpaBudgets);
    }
    if (payload.sptPackages) {
      setSptPackages(payload.sptPackages);
      setActiveSptId(payload.sptPackages[0]?.id || '');
      setEditingPackage(null);
    }
    addToast(`Data berhasil ditarik dari Google Sheets: ${summary}`, 'success');
  };

  const isOutputTab =
    activeTab === 'dokumen-spt' ||
    activeTab === 'laporan-visual' ||
    activeTab === 'kwitansi' ||
    activeTab === 'daftar-bayar';

  return (
    <div className="app-shell flex h-screen overflow-hidden bg-slate-100 text-slate-800">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        asnCount={asnDatabase.length}
        sptCount={sptPackages.length}
        isOpen={sidebarOpen}
        isCollapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <Header
          activeTab={activeTab}
          sptPackages={sptPackages}
          activeSptId={activePackage?.id || activeSptId}
          onSelectActiveSpt={handleSelectActiveSpt}
          onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
          isSheetsConnected={Boolean(
            connectedSheetMeta && (!needsAuth || appsScriptUrl)
          )}
          onOpenSheets={() => {
            setActiveTab('dashboard');
            setSidebarOpen(false);
            setSheetsFocusTrigger((prev) => prev + 1);
          }}
        />

        <main className="app-main flex-1 overflow-y-auto p-4 sm:p-6">
          {activeTab === 'dashboard' && (
            <DashboardView
              sptPackages={sptPackages}
              asnDatabase={asnDatabase}
              dpaBudgets={dpaBudgets}
              onSwitchTab={handleSelectTab}
              onOpenPackageView={handleOpenPackageView}
              onEditPackage={handleEditPackage}
              googleAccount={googleAccount}
              needsAuth={needsAuth}
              isSigningIn={isSigningIn}
              authError={authError}
              onClearAuthError={() => setAuthError('')}
              onGoogleSignIn={handleGoogleSignIn}
              onGoogleSignInGis={handleGoogleSignInGis}
              onAuthExpired={() => setNeedsAuth(true)}
              sheetMeta={connectedSheetMeta}
              onSheetMetaChange={setConnectedSheetMeta}
              appsScriptUrl={appsScriptUrl}
              onAppsScriptUrlChange={setAppsScriptUrl}
              autoSyncEnabled={autoSyncEnabled}
              onAutoSyncEnabledChange={(enabled) => {
                if (enabled) {
                  prevSyncSigRef.current = JSON.stringify({
                    sptPackages,
                    asnDatabase,
                    dpaBudgets,
                  });
                }
                setAutoSyncEnabled(enabled);
              }}
              lastSyncInfo={lastSheetSyncInfo}
              onLastSyncInfoChange={setLastSheetSyncInfo}
              onApplyImportedData={handleApplyImportedData}
              onNotify={addToast}
              sheetsFocusTrigger={sheetsFocusTrigger}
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
              dpaBudgets={dpaBudgets}
              sptPackages={sptPackages}
              nextStartIndex={nextStartIndex}
              editingPackage={editingPackage}
              onCancelEdit={() => {
                setEditingPackage(null);
                setActiveTab('rekap-perjadin');
              }}
              onSavePackage={handleSavePackage}
              onNotify={addToast}
            />
          )}

          {activeTab === 'rekap-perjadin' && (
            <RekapPerjadinView
              sptPackages={sptPackages}
              asnDatabase={asnDatabase}
              initialKodeRekeningFilter={rekapKodeRekFilter}
              onClearKodeRekeningFilter={() => setRekapKodeRekFilter('')}
              onOpenPackageView={handleOpenPackageView}
              onEditPackage={handleEditPackage}
              onDeletePackage={handleDeletePackage}
              onCreateNew={() => handleSelectTab('input-sppd')}
            />
          )}

          {activeTab === 'kontrol-dpa' && (
            <KontrolDPAView
              dpaBudgets={dpaBudgets}
              sptPackages={sptPackages}
              onSaveDpaItem={handleSaveDpaItem}
              onDeleteDpaItem={handleDeleteDpaItem}
              onFilterRekapByKodeRekening={handleFilterRekapByKodeRekening}
            />
          )}

          {isOutputTab && !activePackage && (
            <div className="bg-white rounded-2xl p-10 text-center border border-slate-200 shadow-sm max-w-xl mx-auto mt-8 space-y-3">
              <h3 className="text-base font-extrabold text-[#0F294A]">
                Belum Ada Data di Rekapitulasi Perjalanan Dinas
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Output dokumen (SPT, SPD, Laporan & Data Visual, Kwitansi, dan Daftar Bayar) dibuat langsung dari perjalanan dinas yang telah diinput ke dalam Rekapitulasi.
              </p>
              <button
                type="button"
                onClick={() => handleSelectTab('input-sppd')}
                className="px-5 py-2.5 rounded-xl bg-[#0F294A] hover:bg-blue-900 text-white text-xs font-bold cursor-pointer"
              >
                + Input Isian SPT & SPPD Sekarang
              </button>
            </div>
          )}

          {activeTab === 'dokumen-spt' && activePackage && (
            <OfficialDocumentsView
              pkg={activePackage}
              sptPackages={sptPackages}
              asnDatabase={asnDatabase}
              onSelectPackage={handleSelectActiveSpt}
              onEditPackage={handleEditPackage}
              onSwitchTab={handleSelectTab}
            />
          )}

          {activeTab === 'laporan-visual' && activePackage && (
            <LaporanVisualView
              pkg={activePackage}
              sptPackages={sptPackages}
              asnDatabase={asnDatabase}
              onSelectPackage={handleSelectActiveSpt}
              onUpdateLaporan={handleUpdateLaporan}
              onEditPackage={handleEditPackage}
              onSwitchTab={handleSelectTab}
            />
          )}

          {activeTab === 'kwitansi' && activePackage && (
            <KwitansiView
              pkg={activePackage}
              sptPackages={sptPackages}
              asnDatabase={asnDatabase}
              onSelectPackage={handleSelectActiveSpt}
              onEditPackage={handleEditPackage}
              onSwitchTab={handleSelectTab}
            />
          )}

          {activeTab === 'daftar-bayar' && activePackage && (
            <DaftarBayarView
              pkg={activePackage}
              sptPackages={sptPackages}
              asnDatabase={asnDatabase}
              onSelectPackage={handleSelectActiveSpt}
              onToggleTxStatus={handleToggleTxStatus}
              onMarkAllPaid={handleMarkAllPaid}
              onEditPackage={handleEditPackage}
              onSwitchTab={handleSelectTab}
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
