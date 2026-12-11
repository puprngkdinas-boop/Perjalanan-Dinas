import React, { useState, useEffect, useCallback } from 'react';
import {
  FileSpreadsheet,
  Link2,
  Plus,
  RefreshCw,
  Download,
  Upload,
  ExternalLink,
  LogOut,
  AlertTriangle,
  CheckCircle2,
  X,
  Eye,
  Unlink,
  ChevronDown,
  ChevronUp,
  TableProperties,
  KeyRound,
  Copy,
  ArrowLeftRight,
  Zap,
  Code2,
} from 'lucide-react';
import { ASNEmployee, DPABudgetItem, SPTPackage } from '../types';
import {
  clearAccessToken,
  getAccessToken,
  GoogleAccountProfile,
  isCustomDomainHost,
  logout,
  OAUTH_SETUP_INFO,
} from '../services/googleAuth';
import {
  APPS_SCRIPT_BRIDGE_CODE,
  buildSafeSpreadsheetUrl,
  createDashboardSpreadsheet,
  DASHBOARD_SHEET_TABS,
  DashboardSyncPayload,
  explainSpreadsheetUrlIssue,
  extractSpreadsheetId,
  fetchAppsScriptMetadata,
  fetchSpreadsheetMetadata,
  importFromMappedTabs,
  importMappedViaAppsScript,
  pullDashboardFromSpreadsheet,
  pullDashboardViaAppsScript,
  readAppsScriptTabValues,
  readSheetValues,
  SheetsAuthError,
  SpreadsheetMeta,
  syncDashboardToSpreadsheet,
  syncDashboardViaAppsScript,
  validateAppsScriptUrl,
} from '../services/googleSheetsService';
import { GoogleSignInButton } from './GoogleSignInButton';

const AUTHORIZED_AI_STUDIO_URL =
  'https://ais-pre-vxzmamnxclhf3akmm2dyny-289786162453.asia-northeast1.run.app';

const SAVED_SHEET_META_KEY = 'sim_sppd_connected_sheet_v1';

export interface SavedSheetRef {
  spreadsheetId: string;
  title: string;
}

function loadSavedSheetRef(): SavedSheetRef | null {
  try {
    const raw = localStorage.getItem(SAVED_SHEET_META_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.spreadsheetId === 'string') {
      const validId = extractSpreadsheetId(parsed.spreadsheetId);
      if (validId) {
        return {
          spreadsheetId: validId,
          title:
            typeof parsed.title === 'string'
              ? parsed.title
              : 'Google Spreadsheet',
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function suggestDefaultTabMappings(sheetTitles: string[]) {
  const findMatch = (pattern: RegExp) =>
    sheetTitles.find((t) => pattern.test(t) && t !== 'SIM_SPPD_DATA') || '';

  return {
    asnTab: findMatch(/master_asn|asn|pegawai|karyawan|personel/i),
    dpaTab: findMatch(/kontrol_dpa|dpa|anggaran|pagu|rekening/i),
    sptTab: findMatch(/rekap_spt_spd|rekap|spt|sppd|perjadin/i),
  };
}

type PendingAction =
  | {
      kind: 'create';
      title: string;
    }
  | {
      kind: 'push';
      spreadsheetId: string;
      spreadsheetTitle: string;
    }
  | {
      kind: 'pull';
      spreadsheetId: string;
      spreadsheetTitle: string;
      payload: Partial<DashboardSyncPayload>;
      summary: string;
    }
  | {
      kind: 'enable-autosync';
      spreadsheetTitle: string;
    };

interface GoogleSheetsPanelProps {
  googleAccount: GoogleAccountProfile | null;
  needsAuth: boolean;
  isSigningIn: boolean;
  authError: string;
  onClearAuthError: () => void;
  onGoogleSignIn: (forceConsent?: boolean) => Promise<void>;
  onGoogleSignInGis: () => Promise<void>;
  onAuthExpired: () => void;
  sptPackages: SPTPackage[];
  asnDatabase: ASNEmployee[];
  dpaBudgets: DPABudgetItem[];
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
  onSpreadsheetStatusChange?: (meta: SavedSheetRef | null) => void;
  expandTrigger?: number;
}

export const GoogleSheetsPanel: React.FC<GoogleSheetsPanelProps> = ({
  googleAccount,
  needsAuth,
  isSigningIn,
  authError,
  onClearAuthError,
  onGoogleSignIn,
  onGoogleSignInGis,
  onAuthExpired,
  sptPackages,
  asnDatabase,
  dpaBudgets,
  sheetMeta,
  onSheetMetaChange: setSheetMeta,
  appsScriptUrl,
  onAppsScriptUrlChange,
  autoSyncEnabled,
  onAutoSyncEnabledChange: setAutoSyncEnabled,
  lastSyncInfo,
  onLastSyncInfoChange: setLastSyncInfo,
  onApplyImportedData,
  onNotify,
  onSpreadsheetStatusChange,
  expandTrigger = 0,
}) => {
  const isCustomDomain = isCustomDomainHost();
  const [savedRef, setSavedRef] = useState<SavedSheetRef | null>(
    loadSavedSheetRef
  );
  const [connectionTab, setConnectionTab] = useState<'auto-bridge' | 'oauth'>(
    () => (appsScriptUrl || isCustomDomain ? 'auto-bridge' : 'oauth')
  );
  const [scriptUrlInput, setScriptUrlInput] = useState<string>(appsScriptUrl);
  const [showScriptCode, setShowScriptCode] = useState<boolean>(false);
  const [sheetInput, setSheetInput] = useState<string>(
    () => loadSavedSheetRef()?.spreadsheetId || ''
  );
  const [newSheetTitle, setNewSheetTitle] = useState<string>(
    'SIM-SPPD Dinas PUPR Kab. Nagekeo (TA 2026)'
  );
  const [showCreateBox, setShowCreateBox] = useState<boolean>(false);
  const [isExpanded, setIsExpanded] = useState<boolean>(true);

  const [panelError, setPanelError] = useState<string>('');
  const [needsConsentRetry, setNeedsConsentRetry] = useState<boolean>(false);

  const [mapAsnTab, setMapAsnTab] = useState<string>('');
  const [mapDpaTab, setMapDpaTab] = useState<string>('');
  const [mapSptTab, setMapSptTab] = useState<string>('');

  const [selectedTabTitle, setSelectedTabTitle] = useState<string>('');
  const [previewRows, setPreviewRows] = useState<string[][]>([]);
  const [showPreview, setShowPreview] = useState<boolean>(false);

  const [isBusy, setIsBusy] = useState<boolean>(false);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(
    null
  );

  const isInIframe =
    typeof window !== 'undefined' && window.self !== window.top;

  const isBridgeActive = Boolean(appsScriptUrl);
  const isConnected = Boolean(sheetMeta && (isBridgeActive || !needsAuth));

  useEffect(() => {
    if (appsScriptUrl) {
      setScriptUrlInput(appsScriptUrl);
      setConnectionTab('auto-bridge');
    }
  }, [appsScriptUrl]);

  useEffect(() => {
    if (sheetMeta && !selectedTabTitle) {
      const titles = sheetMeta.sheets.map((s) => s.title);
      setSelectedTabTitle(
        titles.find((t) => t === 'Rekap_SPT_SPD') || titles[0] || ''
      );
      const suggested = suggestDefaultTabMappings(titles);
      setMapAsnTab(suggested.asnTab);
      setMapDpaTab(suggested.dpaTab);
      setMapSptTab(suggested.sptTab);
    }
  }, [sheetMeta, selectedTabTitle]);

  useEffect(() => {
    if (expandTrigger > 0) {
      setIsExpanded(true);
    }
  }, [expandTrigger]);

  const applyMetaDefaults = useCallback((meta: SpreadsheetMeta) => {
    const titles = meta.sheets.map((s) => s.title);
    const preferred =
      titles.find((t) => t === 'Rekap_SPT_SPD') || titles[0] || '';
    setSelectedTabTitle(preferred);
    const suggested = suggestDefaultTabMappings(titles);
    setMapAsnTab(suggested.asnTab);
    setMapDpaTab(suggested.dpaTab);
    setMapSptTab(suggested.sptTab);
  }, []);

  const persistSheetRef = useCallback(
    (next: SavedSheetRef | null) => {
      setSavedRef(next);
      onSpreadsheetStatusChange?.(next);
      try {
        if (next) {
          localStorage.setItem(SAVED_SHEET_META_KEY, JSON.stringify(next));
        } else {
          localStorage.removeItem(SAVED_SHEET_META_KEY);
        }
      } catch {
        // ignore storage quota errors
      }
    },
    [onSpreadsheetStatusChange]
  );

  useEffect(() => {
    onSpreadsheetStatusChange?.(savedRef);
  }, [savedRef, onSpreadsheetStatusChange]);

  const handleApiError = useCallback(
    (err: unknown) => {
      if (err instanceof SheetsAuthError) {
        clearAccessToken();
        setAutoSyncEnabled(false);
        onAuthExpired();
        setNeedsConsentRetry(err.needsConsent);
        setPanelError(err.message);
        onNotify(err.message, 'warning');
        return;
      }
      const message =
        err instanceof Error
          ? err.message
          : 'Terjadi kesalahan saat menghubungi Google Sheets.';
      setNeedsConsentRetry(false);
      setPanelError(message);
      onNotify(message, 'warning');
    },
    [onAuthExpired, onNotify]
  );

  const requireToken = useCallback((): string | null => {
    const token = getAccessToken();
    if (!token || needsAuth) {
      onAuthExpired();
      const msg =
        'Langkah 1 belum selesai: Klik tombol "Sign in with Google" terlebih dahulu agar aplikasi mendapat izin sinkronisasi 2 arah.';
      setPanelError(msg);
      onNotify(msg, 'info');
      return null;
    }
    return token;
  }, [needsAuth, onAuthExpired, onNotify]);

  useEffect(() => {
    const token = getAccessToken();
    if (isBridgeActive || needsAuth || !token || !savedRef?.spreadsheetId || sheetMeta) return;

    let cancelled = false;
    setIsBusy(true);
    fetchSpreadsheetMetadata(token, savedRef.spreadsheetId)
      .then((meta) => {
        if (cancelled) return;
        setSheetMeta(meta);
        setPanelError('');
        setNeedsConsentRetry(false);
        persistSheetRef({
          spreadsheetId: meta.spreadsheetId,
          title: meta.title,
        });
        applyMetaDefaults(meta);
      })
      .catch((err) => {
        if (!cancelled) handleApiError(err);
      })
      .finally(() => {
        if (!cancelled) setIsBusy(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    isBridgeActive,
    needsAuth,
    savedRef?.spreadsheetId,
    sheetMeta,
    persistSheetRef,
    applyMetaDefaults,
    handleApiError,
    setSheetMeta,
  ]);

  const handleConnectExisting = async () => {
    setPanelError('');
    setNeedsConsentRetry(false);

    const extracted = extractSpreadsheetId(sheetInput);
    if (!extracted) {
      const msg = explainSpreadsheetUrlIssue(sheetInput);
      setPanelError(msg);
      onNotify(msg, 'warning');
      return;
    }

    const token = requireToken();
    if (!token) return;

    setIsBusy(true);
    try {
      const meta = await fetchSpreadsheetMetadata(token, extracted);
      onAppsScriptUrlChange('');
      setSheetMeta(meta);
      setPanelError('');
      setNeedsConsentRetry(false);
      persistSheetRef({
        spreadsheetId: meta.spreadsheetId,
        title: meta.title,
      });
      applyMetaDefaults(meta);
      setPreviewRows([]);
      setShowPreview(false);
      onNotify(
        `Terhubung 2 arah ke "${meta.title}" (${meta.sheets.length} tab terdeteksi).`,
        'success'
      );
    } catch (err) {
      handleApiError(err);
    } finally {
      setIsBusy(false);
    }
  };

  const handleConnectAppsScript = async () => {
    setPanelError('');
    setNeedsConsentRetry(false);
    onClearAuthError();

    const validUrl = validateAppsScriptUrl(scriptUrlInput);
    if (!validUrl) {
      const msg =
        'Format URL Apps Script tidak valid. Salin URL Web App yang berawalan https://script.google.com/macros/s/... dan berakhiran /exec.';
      setPanelError(msg);
      onNotify(msg, 'warning');
      return;
    }

    setIsBusy(true);
    try {
      const meta = await fetchAppsScriptMetadata(validUrl);
      onAppsScriptUrlChange(validUrl);
      setSheetMeta(meta);
      persistSheetRef({
        spreadsheetId: meta.spreadsheetId,
        title: meta.title,
      });
      applyMetaDefaults(meta);
      setPreviewRows([]);
      setShowPreview(false);
      const time = new Date().toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
      });
      setLastSyncInfo(`Terhubung otomatis pukul ${time}`);
      onNotify(
        `Terhubung otomatis 2 arah ke "${meta.title}"! Koneksi tersimpan dan aktif setiap kali dasbor dibuka.`,
        'success'
      );
    } catch (err) {
      handleApiError(err);
    } finally {
      setIsBusy(false);
    }
  };

  const handleDisconnectSpreadsheet = () => {
    setAutoSyncEnabled(false);
    onAppsScriptUrlChange('');
    setSheetMeta(null);
    setSelectedTabTitle('');
    setMapAsnTab('');
    setMapDpaTab('');
    setMapSptTab('');
    setPreviewRows([]);
    setShowPreview(false);
    setSheetInput('');
    setScriptUrlInput('');
    setPanelError('');
    setLastSyncInfo('');
    persistSheetRef(null);
    onNotify('Tautan spreadsheet diputuskan dari dasbor.', 'info');
  };

  const handlePreviewSelectedTab = async () => {
    if (!sheetMeta || !selectedTabTitle) return;

    let token: string | null = null;
    if (!isBridgeActive) {
      token = requireToken();
      if (!token) return;
    }

    setIsBusy(true);
    setPanelError('');
    try {
      const rows = isBridgeActive
        ? await readAppsScriptTabValues(appsScriptUrl, selectedTabTitle, 15)
        : await readSheetValues(
            token as string,
            sheetMeta.spreadsheetId,
            selectedTabTitle,
            'A1:R12'
          );
      setPreviewRows(rows);
      setShowPreview(true);
    } catch (err) {
      handleApiError(err);
    } finally {
      setIsBusy(false);
    }
  };

  const handleRequestCreateSpreadsheet = () => {
    const token = requireToken();
    if (!token) return;
    setPanelError('');
    setPendingAction({
      kind: 'create',
      title:
        newSheetTitle.trim() || 'SIM-SPPD Dinas PUPR Kab. Nagekeo (TA 2026)',
    });
  };

  const handleRequestPushSync = () => {
    if (!sheetMeta) return;
    if (!isBridgeActive) {
      const token = requireToken();
      if (!token) return;
    }
    setPanelError('');
    setPendingAction({
      kind: 'push',
      spreadsheetId: sheetMeta.spreadsheetId,
      spreadsheetTitle: sheetMeta.title,
    });
  };

  const handleRequestPullTwoWay = async () => {
    if (!sheetMeta) return;
    if (!isBridgeActive) {
      const token = requireToken();
      if (!token) return;
    }

    setIsBusy(true);
    setPanelError('');
    try {
      if (isBridgeActive) {
        const result = await pullDashboardViaAppsScript(appsScriptUrl, {
          sptPackages,
          asnDatabase,
          dpaBudgets,
        });
        setSheetMeta(result.meta);
        setPendingAction({
          kind: 'pull',
          spreadsheetId: result.meta.spreadsheetId,
          spreadsheetTitle: result.meta.title,
          payload: result.payload,
          summary: result.sourceSummary,
        });
      } else {
        const token = getAccessToken() as string;
        const result = await pullDashboardFromSpreadsheet(
          token,
          sheetMeta.spreadsheetId,
          sheetMeta.sheets.map((s) => s.title),
          { sptPackages, asnDatabase, dpaBudgets }
        );
        setPendingAction({
          kind: 'pull',
          spreadsheetId: sheetMeta.spreadsheetId,
          spreadsheetTitle: sheetMeta.title,
          payload: result.payload,
          summary: result.sourceSummary,
        });
      }
    } catch (err) {
      handleApiError(err);
    } finally {
      setIsBusy(false);
    }
  };

  const handleRequestMappedPull = async () => {
    if (!sheetMeta) return;
    if (!isBridgeActive) {
      const token = requireToken();
      if (!token) return;
    }

    if (!mapAsnTab && !mapDpaTab && !mapSptTab) {
      const msg =
        'Pilih minimal satu tab (ASN, Pagu DPA, atau Rekap SPT) yang ingin ditarik dari spreadsheet Anda.';
      setPanelError(msg);
      onNotify(msg, 'warning');
      return;
    }

    setIsBusy(true);
    setPanelError('');
    try {
      if (isBridgeActive) {
        const result = await importMappedViaAppsScript(
          appsScriptUrl,
          {
            asnTab: mapAsnTab || undefined,
            dpaTab: mapDpaTab || undefined,
            sptTab: mapSptTab || undefined,
          },
          { sptPackages, asnDatabase, dpaBudgets }
        );
        setSheetMeta(result.meta);
        setPendingAction({
          kind: 'pull',
          spreadsheetId: result.meta.spreadsheetId,
          spreadsheetTitle: result.meta.title,
          payload: result.payload,
          summary: result.sourceSummary,
        });
      } else {
        const token = getAccessToken() as string;
        const result = await importFromMappedTabs(
          token,
          sheetMeta.spreadsheetId,
          {
            asnTab: mapAsnTab || undefined,
            dpaTab: mapDpaTab || undefined,
            sptTab: mapSptTab || undefined,
          },
          { sptPackages, asnDatabase, dpaBudgets }
        );
        setPendingAction({
          kind: 'pull',
          spreadsheetId: sheetMeta.spreadsheetId,
          spreadsheetTitle: sheetMeta.title,
          payload: result.payload,
          summary: result.sourceSummary,
        });
      }
    } catch (err) {
      handleApiError(err);
    } finally {
      setIsBusy(false);
    }
  };

  const handleToggleAutoSync = () => {
    if (autoSyncEnabled) {
      setAutoSyncEnabled(false);
      onNotify('Sinkronisasi otomatis ke Google Sheets dimatikan.', 'info');
      return;
    }
    if (!sheetMeta) return;
    if (!isBridgeActive) {
      const token = requireToken();
      if (!token) return;
    }
    setPendingAction({
      kind: 'enable-autosync',
      spreadsheetTitle: sheetMeta.title,
    });
  };

  const handleConfirmPendingAction = async () => {
    if (!pendingAction) return;
    const action = pendingAction;
    setPendingAction(null);

    if (action.kind === 'enable-autosync') {
      setAutoSyncEnabled(true);
      onNotify(
        `Sinkronisasi otomatis Dasbor → "${action.spreadsheetTitle}" diaktifkan.`,
        'success'
      );
      return;
    }

    if (action.kind === 'pull') {
      onApplyImportedData(action.payload, action.summary);
      const time = new Date().toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
      });
      setLastSyncInfo(`Tarik dari Sheets pukul ${time}`);
      return;
    }

    const payload: DashboardSyncPayload = {
      sptPackages,
      asnDatabase,
      dpaBudgets,
    };

    setIsBusy(true);
    setPanelError('');
    try {
      let updatedMeta: SpreadsheetMeta;
      if (action.kind === 'push' && isBridgeActive) {
        updatedMeta = await syncDashboardViaAppsScript(appsScriptUrl, payload);
        onNotify(
          `Seluruh data dasbor berhasil dikirim ke "${updatedMeta.title}".`,
          'success'
        );
      } else {
        const token = requireToken();
        if (!token) {
          setIsBusy(false);
          return;
        }
        if (action.kind === 'create') {
          updatedMeta = await createDashboardSpreadsheet(
            token,
            action.title,
            payload
          );
          onNotify(
            `Spreadsheet baru "${updatedMeta.title}" berhasil dibuat & disinkronkan!`,
            'success'
          );
          setShowCreateBox(false);
        } else {
          const existingTitles = sheetMeta?.sheets.map((s) => s.title) || [];
          updatedMeta = await syncDashboardToSpreadsheet(
            token,
            action.spreadsheetId,
            existingTitles,
            payload
          );
          onNotify(
            `Seluruh data dasbor berhasil dikirim ke "${updatedMeta.title}".`,
            'success'
          );
        }
      }

      setSheetMeta(updatedMeta);
      setSheetInput(updatedMeta.spreadsheetId);
      persistSheetRef({
        spreadsheetId: updatedMeta.spreadsheetId,
        title: updatedMeta.title,
      });
      applyMetaDefaults(updatedMeta);
      const time = new Date().toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
      });
      setLastSyncInfo(`Kirim ke Sheets pukul ${time}`);
      setShowPreview(false);
    } catch (err) {
      handleApiError(err);
    } finally {
      setIsBusy(false);
    }
  };

  const handleGoogleLogout = async () => {
    await logout();
    if (!isBridgeActive) {
      setAutoSyncEnabled(false);
      setSheetMeta(null);
    }
    setPanelError('');
    setNeedsConsentRetry(false);
    onClearAuthError();
    onAuthExpired();
    onNotify('Sesi akun Google ditutup.', 'info');
  };

  const safeSheetUrl = sheetMeta
    ? buildSafeSpreadsheetUrl(sheetMeta.spreadsheetId)
    : savedRef
      ? buildSafeSpreadsheetUrl(savedRef.spreadsheetId)
      : null;

  const selectableTabs =
    sheetMeta?.sheets.filter((s) => s.title !== 'SIM_SPPD_DATA') || [];

  const activeError = panelError || authError;
  const currentHost =
    typeof window !== 'undefined' ? window.location.hostname : '';
  const currentOrigin =
    typeof window !== 'undefined' ? window.location.origin : '';
  const showOriginGuide =
    isCustomDomain &&
    !isBridgeActive &&
    (needsAuth ||
      /origin_mismatch|unauthorized-domain|domain/i.test(activeError));

  const copyText = (text: string, label: string) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(
        () => onNotify(`${label} disalin!`, 'info'),
        () => onNotify('Salin teks secara manual dari kotak.', 'info')
      );
    }
  };

  return (
    <>
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 bg-gradient-to-r from-emerald-900 via-emerald-800 to-teal-800 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center text-emerald-200 shrink-0">
              <ArrowLeftRight className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-extrabold tracking-tight flex flex-wrap items-center gap-2">
                <span>Sinkronisasi 2 Arah: Dasbor &harr; Google Sheets</span>
                {sheetMeta ? (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-400/20 border border-emerald-300/40 text-emerald-100 text-[10px] font-bold">
                    Terhubung: {sheetMeta.title}
                  </span>
                ) : savedRef ? (
                  <span className="px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-100 text-[10px] font-bold">
                    Tersimpan: {savedRef.title}
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full bg-white/15 text-emerald-100 text-[10px] font-semibold">
                    Siap Dihubungkan
                  </span>
                )}
              </h3>
              <p className="text-[11px] sm:text-xs text-emerald-100/90 truncate">
                Kirim data dari dasbor ke Google Sheets dan tarik perubahan langsung dari tab Google Sheets kembali ke dasbor.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isBridgeActive && (
              <span className="px-3 py-1.5 rounded-xl bg-emerald-500/25 border border-emerald-300/40 text-emerald-100 text-[11px] font-bold flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-amber-300" />
                <span>Otomatis Aktif</span>
              </span>
            )}
            {!needsAuth && googleAccount ? (
              <div className="flex items-center gap-2 bg-black/20 px-3 py-1.5 rounded-xl border border-white/15">
                <div className="text-right">
                  <p className="text-[11px] font-bold leading-tight">
                    {googleAccount.displayName}
                  </p>
                  <p className="text-[10px] text-emerald-200 leading-tight">
                    {googleAccount.email || 'OAuth Aktif'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleGoogleLogout}
                  title="Keluar Akun Google"
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-rose-500/80 text-white transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <GoogleSignInButton
                onClick={() => onGoogleSignIn(false)}
                disabled={isSigningIn}
                label={isSigningIn ? 'Menghubungkan...' : 'Sign in with Google'}
              />
            )}

            <button
              type="button"
              onClick={() => setIsExpanded((prev) => !prev)}
              aria-label={isExpanded ? 'Ciutkan Panel Sheets' : 'Buka Panel Sheets'}
              className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
            >
              {isExpanded ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {!isExpanded ? (
          <div className="px-5 py-2.5 bg-emerald-50/60 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-slate-700 font-semibold">
              {sheetMeta
                ? `Terhubung 2 arah ke: ${sheetMeta.title}${lastSyncInfo ? ` (${lastSyncInfo})` : ''}`
                : savedRef
                  ? `Spreadsheet tersimpan: ${savedRef.title} — klik Atur Koneksi untuk melanjutkan`
                  : 'Panel Google Sheets diciutkan — klik Atur Koneksi untuk menghubungkan.'}
            </span>
            <div className="flex items-center gap-2">
              {isConnected && (
                <>
                  <button
                    type="button"
                    onClick={handleRequestPushSync}
                    disabled={isBusy}
                    className="px-3 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                  >
                    <Upload className="w-3 h-3" />
                    <span>Kirim ke Sheets</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleRequestPullTwoWay}
                    disabled={isBusy}
                    className="px-3 py-1 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3 h-3" />
                    <span>Tarik dari Sheets</span>
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setIsExpanded(true)}
                className="px-3 py-1 rounded-lg bg-white border border-emerald-300 text-emerald-800 font-bold text-[11px] cursor-pointer"
              >
                Atur Koneksi
              </button>
            </div>
          </div>
        ) : (
          <div className="p-5 space-y-4">
            {/* Banner Diagnosa Error Persisten */}
            {activeError && (
              <div className="rounded-xl border border-rose-300 bg-rose-50 p-3.5 text-xs text-rose-900 flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <div className="space-y-2">
                    <p className="font-bold leading-relaxed">{activeError}</p>
                    <div className="flex flex-wrap items-center gap-2">
                      {needsConsentRetry && (
                        <button
                          type="button"
                          onClick={() => onGoogleSignIn(true)}
                          disabled={isSigningIn}
                          className="px-3 py-1.5 rounded-lg bg-rose-700 hover:bg-rose-800 text-white font-bold text-[11px] flex items-center gap-1.5 cursor-pointer"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          <span>Izinkan Ulang Google Sheets</span>
                        </button>
                      )}
                      {needsAuth && !isCustomDomain && (
                        <button
                          type="button"
                          onClick={onGoogleSignInGis}
                          disabled={isSigningIn}
                          className="px-3 py-1.5 rounded-lg bg-[#0F294A] hover:bg-blue-900 text-white font-bold text-[11px] cursor-pointer"
                        >
                          Login OAuth Alternatif
                        </button>
                      )}
                      {isInIframe && (
                        <a
                          href={window.location.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1.5 rounded-lg bg-white border border-rose-300 text-rose-800 font-bold text-[11px] inline-flex items-center gap-1"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>Buka Aplikasi di Tab Baru</span>
                        </a>
                      )}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPanelError('');
                    setNeedsConsentRetry(false);
                    onClearAuthError();
                  }}
                  className="p-1 rounded-lg hover:bg-rose-100 text-rose-700 cursor-pointer shrink-0"
                  aria-label="Tutup pesan error"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Pemilih Jalur Koneksi 2 Arah */}
            {!isConnected && (
              <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
                <button
                  type="button"
                  onClick={() => setConnectionTab('auto-bridge')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-colors cursor-pointer ${
                    connectionTab === 'auto-bridge'
                      ? 'bg-emerald-700 text-white shadow-xs'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5 text-amber-300" />
                  <span>Otomatis Terhubung (Tanpa Origin Mismatch)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConnectionTab('oauth')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-colors cursor-pointer ${
                    connectionTab === 'oauth'
                      ? 'bg-[#0F294A] text-white shadow-xs'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  }`}
                >
                  <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                  <span>Login Akun Google (OAuth Standar)</span>
                </button>
              </div>
            )}

            {/* Jalur A: Koneksi Otomatis 2 Arah via Google Apps Script Web App */}
            {connectionTab === 'auto-bridge' && !isConnected && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 space-y-3 text-xs text-slate-700">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="font-extrabold text-[#0F294A] flex items-center gap-1.5">
                      <Zap className="w-4 h-4 text-emerald-700" />
                      <span>
                        Koneksi Otomatis 2 Arah (Langsung Jalan di {currentHost || 'Domain Ini'})
                      </span>
                    </p>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      Pasang 1x pada Google Spreadsheet Anda agar dasbor otomatis terhubung setiap kali dibuka tanpa login ulang dan tanpa error <code>origin_mismatch</code>.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        copyText(
                          APPS_SCRIPT_BRIDGE_CODE,
                          'Kode jembatan Apps Script'
                        )
                      }
                      className="px-3 py-1.5 rounded-lg bg-[#0F294A] hover:bg-blue-900 text-white font-bold text-[11px] flex items-center gap-1.5 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5 text-amber-400" />
                      <span>1. Salin Kode Apps Script</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowScriptCode((prev) => !prev)}
                      className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                    >
                      <Code2 className="w-3.5 h-3.5" />
                      <span>{showScriptCode ? 'Tutup Kode' : 'Lihat Kode'}</span>
                    </button>
                  </div>
                </div>

                <ol className="list-decimal list-inside space-y-1 text-[11px] text-slate-700 bg-white/80 rounded-lg border border-emerald-200/80 p-3">
                  <li>
                    Buka Google Spreadsheet Anda &rarr; klik menu{' '}
                    <strong>Ekstensi &rarr; Apps Script</strong>.
                  </li>
                  <li>
                    Hapus isi editor lalu tempel hasil dari tombol{' '}
                    <strong>Salin Kode Apps Script</strong> di atas, kemudian simpan.
                  </li>
                  <li>
                    Klik <strong>Terapkan (Deploy) &rarr; Deployment Baru &rarr; Aplikasi Web</strong>, pilih <em>Eksekusi sebagai: Saya</em> dan <em>Yang memiliki akses: Siapa saja (Anyone)</em>, lalu salin URL Web App (<code>.../exec</code>).
                  </li>
                </ol>

                {showScriptCode && (
                  <pre className="p-3 rounded-lg bg-slate-900 text-emerald-200 text-[11px] overflow-x-auto max-h-48 font-mono leading-relaxed">
                    {APPS_SCRIPT_BRIDGE_CODE}
                  </pre>
                )}

                <div className="flex flex-col sm:flex-row gap-2 pt-1">
                  <input
                    type="text"
                    value={scriptUrlInput}
                    onChange={(e) => {
                      setScriptUrlInput(e.target.value);
                      if (panelError) setPanelError('');
                    }}
                    placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs bg-white focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleConnectAppsScript}
                    disabled={isBusy}
                    className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shrink-0 shadow-sm cursor-pointer"
                  >
                    <Zap className="w-4 h-4 text-amber-300" />
                    <span>
                      {isBusy ? 'Menghubungkan...' : 'Hubungkan Otomatis'}
                    </span>
                  </button>
                </div>

                {isCustomDomain && (
                  <div className="pt-1 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 border-t border-emerald-200/70">
                    <span>
                      Atau ingin langsung pakai login Google tanpa memasang Apps Script? Buka melalui URL resmi yang sudah terotorisasi:
                    </span>
                    <a
                      href={AUTHORIZED_AI_STUDIO_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-lg bg-white border border-blue-300 text-[#0F294A] hover:bg-blue-50 font-bold inline-flex items-center gap-1.5"
                    >
                      <ExternalLink className="w-3 h-3 text-blue-700" />
                      <span>Buka di URL Terotorisasi (*.run.app)</span>
                    </a>
                  </div>
                )}
              </div>
            )}

            {/* Panduan Domain Kustom (Error 400: origin_mismatch / unauthorized-domain) */}
            {connectionTab === 'oauth' && showOriginGuide && (
              <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 space-y-2.5 text-xs text-slate-700">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <p className="font-extrabold text-[#0F294A]">
                    Domain Kustom Terdeteksi ({currentHost}) — Gunakan Jalur Otomatis atau Daftarkan Origin
                  </p>
                  <div className="flex flex-wrap gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setConnectionTab('auto-bridge')}
                      className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                    >
                      <Zap className="w-3.5 h-3.5 text-amber-300" />
                      <span>Pakai Koneksi Otomatis</span>
                    </button>
                    <a
                      href={AUTHORIZED_AI_STUDIO_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-lg bg-white border border-blue-300 text-[#0F294A] hover:bg-blue-100 font-bold text-[11px] inline-flex items-center gap-1"
                    >
                      <ExternalLink className="w-3 h-3 text-blue-700" />
                      <span>Buka URL *.run.app</span>
                    </a>
                  </div>
                </div>
                <p className="text-[11px] leading-relaxed">
                  Untuk mencegah error <code>400: origin_mismatch</code> saat login Google di <strong>{currentHost}</strong>, pakai tab <strong>Otomatis Terhubung</strong> di atas, buka melalui URL Shared AI Studio, atau tambahkan origin &amp; domain ini di Google Cloud &amp; Firebase Console:
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px]">
                  <div className="bg-white rounded-lg border border-blue-200 p-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="block text-[10px] font-bold text-slate-500">
                        1. Authorized JavaScript origin (Google Cloud OAuth)
                      </span>
                      <code className="font-mono font-bold text-[#0F294A] break-all">
                        {currentOrigin}
                      </code>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyText(currentOrigin, 'Origin OAuth')}
                      className="p-1.5 rounded bg-slate-100 hover:bg-slate-200 text-[#0F294A] shrink-0 cursor-pointer"
                      title="Salin Origin"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="bg-white rounded-lg border border-blue-200 p-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="block text-[10px] font-bold text-slate-500">
                        2. Authorized domain (Firebase Auth)
                      </span>
                      <code className="font-mono font-bold text-[#0F294A] break-all">
                        {currentHost}
                      </code>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyText(currentHost, 'Domain Firebase')}
                      className="p-1.5 rounded bg-slate-100 hover:bg-slate-200 text-[#0F294A] shrink-0 cursor-pointer"
                      title="Salin Domain"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px]">
                  <a
                    href={`https://console.cloud.google.com/apis/credentials/oauthclient/${encodeURIComponent(
                      OAUTH_SETUP_INFO.clientId
                    )}?project=${encodeURIComponent(OAUTH_SETUP_INFO.projectId)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-lg bg-[#0F294A] hover:bg-blue-900 text-white font-bold inline-flex items-center gap-1.5"
                  >
                    <ExternalLink className="w-3 h-3 text-amber-400" />
                    <span>Buka OAuth Client Google Cloud</span>
                  </a>
                  <a
                    href={`https://console.firebase.google.com/project/${encodeURIComponent(
                      OAUTH_SETUP_INFO.projectId
                    )}/authentication/settings`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-lg bg-white border border-blue-300 text-[#0F294A] hover:bg-blue-100 font-bold inline-flex items-center gap-1.5"
                  >
                    <ExternalLink className="w-3 h-3 text-blue-700" />
                    <span>Buka Authorized Domains Firebase</span>
                  </a>
                </div>
              </div>
            )}

            {/* Jalur B: Langkah 1 & 2 OAuth Standar */}
            {connectionTab === 'oauth' && needsAuth && !isBridgeActive && (
              <div className="rounded-xl bg-amber-50/70 border border-amber-200 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-xs font-extrabold text-[#0F294A]">
                    Langkah 1: Masuk dengan Akun Google Pemilik / Editor Spreadsheet
                  </p>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    Saat jendela persetujuan Google muncul, pastikan kotak izin <strong>Google Sheets</strong> dicentang agar sinkronisasi 2 arah berjalan penuh.
                    {savedRef && (
                      <>
                        {' '}
                        Spreadsheet tersimpan: <strong>{savedRef.title}</strong>.
                      </>
                    )}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <GoogleSignInButton
                    onClick={() => onGoogleSignIn(false)}
                    disabled={isSigningIn}
                    label={
                      isSigningIn ? 'Menghubungkan...' : 'Sign in with Google'
                    }
                  />
                  {!isCustomDomain && (
                    <button
                      type="button"
                      onClick={onGoogleSignInGis}
                      disabled={isSigningIn}
                      className="px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[#0F294A] text-xs font-bold cursor-pointer"
                    >
                      Login OAuth Alternatif
                    </button>
                  )}
                  {isInIframe && (
                    <a
                      href={window.location.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Gunakan ini jika pop-up login Google diblokir di tampilan preview"
                      className="px-3 py-2.5 rounded-lg border border-amber-300 bg-white hover:bg-amber-50 text-amber-900 text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Tab Baru</span>
                    </a>
                  )}
                </div>
              </div>
            )}

            {/* Langkah 2 OAuth: Tempel Link / ID Google Spreadsheet Anda */}
            {(connectionTab === 'oauth' || (!needsAuth && !isBridgeActive)) && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <label className="text-xs font-extrabold text-[#0F294A]">
                    {needsAuth
                      ? 'Langkah 2: Tempel Link / ID Google Spreadsheet yang Sudah Anda Siapkan'
                      : 'Tempel Link / ID Google Spreadsheet untuk Sinkronisasi 2 Arah'}
                  </label>
                  {!needsAuth && (
                    <button
                      type="button"
                      onClick={() => setShowCreateBox((prev) => !prev)}
                      className="text-[11px] font-bold text-emerald-800 hover:underline flex items-center gap-1 self-start sm:self-auto cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>
                        {showCreateBox
                          ? 'Tutup Form Buat Baru'
                          : 'Atau Buat Spreadsheet Baru'}
                      </span>
                    </button>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={sheetInput}
                    onChange={(e) => {
                      setSheetInput(e.target.value);
                      if (panelError) setPanelError('');
                    }}
                    placeholder="https://docs.google.com/spreadsheets/d/1AbCdEf.../edit atau Spreadsheet ID"
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs bg-white focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleConnectExisting}
                    disabled={isBusy}
                    className="px-5 py-2.5 rounded-xl bg-[#0F294A] hover:bg-blue-900 disabled:opacity-60 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shrink-0 shadow-sm cursor-pointer"
                  >
                    <Link2 className="w-4 h-4 text-amber-400" />
                    <span>{isBusy ? 'Memuat...' : 'Hubungkan Spreadsheet'}</span>
                  </button>
                </div>
                <p className="text-[11px] text-slate-600">
                  {needsAuth ? (
                    'Tempelkan link spreadsheet Anda di sini lalu selesaikan Langkah 1.'
                  ) : (
                    <>
                      Akun aktif:{' '}
                      <strong>{googleAccount?.email || 'Akun Google'}</strong>. Pastikan file Google Sheets berformat Google Spreadsheet asli (bukan .xlsx mentah) dan Anda memiliki akses Editor.
                    </>
                  )}
                </p>
              </div>
            )}

            {/* Form Sekunder Opsional: Buat Spreadsheet Baru (Mode OAuth) */}
            {!needsAuth && !isBridgeActive && showCreateBox && (
              <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 space-y-2">
                <label className="block text-xs font-extrabold text-[#0F294A]">
                  Buat Google Spreadsheet Baru Khusus SIM-SPPD (5 Tab Siap Pakai)
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={newSheetTitle}
                    onChange={(e) => setNewSheetTitle(e.target.value)}
                    placeholder="Judul Google Spreadsheet baru..."
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleRequestCreateSpreadsheet}
                    disabled={isBusy}
                    className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-xs font-bold flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Buat &amp; Isi Data Dasbor</span>
                  </button>
                </div>
              </div>
            )}

            {/* Kontrol Sinkronisasi 2 Arah Saat Spreadsheet Terhubung (OAuth atau Apps Script Otomatis) */}
            {isConnected && sheetMeta && (
              <div className="rounded-xl border border-emerald-200 bg-white p-4 space-y-4 shadow-xs">
                <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                      <span className="text-sm font-extrabold text-[#0F294A] truncate">
                        {sheetMeta.title}
                      </span>
                      {lastSyncInfo && (
                        <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">
                          {lastSyncInfo}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 font-mono truncate">
                      {sheetMeta.sheets.length} Tab:{' '}
                      {sheetMeta.sheets.map((s) => s.title).join(', ')}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {/* Arah 1: Dasbor -> Google Sheets */}
                    <button
                      type="button"
                      onClick={handleRequestPushSync}
                      disabled={isBusy}
                      className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Kirim Dasbor &rarr; Sheets</span>
                    </button>

                    {/* Arah 2: Google Sheets -> Dasbor */}
                    <button
                      type="button"
                      onClick={handleRequestPullTwoWay}
                      disabled={isBusy}
                      className="px-3.5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Tarik Sheets &rarr; Dasbor</span>
                    </button>

                    {safeSheetUrl && (
                      <a
                        href={safeSheetUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-[#0F294A] text-xs font-bold flex items-center gap-1.5"
                      >
                        <ExternalLink className="w-3.5 h-3.5 text-emerald-700" />
                        <span>Buka Sheets</span>
                      </a>
                    )}

                    <button
                      type="button"
                      onClick={handleDisconnectSpreadsheet}
                      title="Putuskan Tautan Spreadsheet"
                      className="p-2 rounded-xl bg-white hover:bg-rose-50 border border-slate-200 text-slate-500 hover:text-rose-600 cursor-pointer"
                    >
                      <Unlink className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Toggle Auto-Sync Dasbor -> Sheets */}
                <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div className="space-y-0.5">
                    <p className="font-bold text-[#0F294A] flex items-center gap-1.5">
                      <RefreshCw
                        className={`w-3.5 h-3.5 text-emerald-700 ${autoSyncEnabled ? 'animate-spin' : ''}`}
                      />
                      <span>
                        Sinkron Otomatis Saat Input / Edit di Dasbor
                      </span>
                    </p>
                    <p className="text-[11px] text-slate-600">
                      Jika aktif, setiap penambahan SPT/SPD, ASN, atau DPA di dasbor otomatis dikirim ke Google Sheets. Untuk mengambil suntingan yang dilakukan langsung di Google Sheets, klik <strong>Tarik Sheets &rarr; Dasbor</strong>.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleToggleAutoSync}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold shrink-0 transition-colors cursor-pointer ${
                      autoSyncEnabled
                        ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                        : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {autoSyncEnabled ? 'Auto-Sync: AKTIF' : 'Auto-Sync: MATI'}
                  </button>
                </div>

                {/* Pemetaan Tab Spreadsheet Milik Pengguna */}
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <TableProperties className="w-4 h-4 text-[#0F294A]" />
                      <h4 className="text-xs font-extrabold text-[#0F294A]">
                        Pemetaan Tab Khusus Spreadsheet Anda (Jika Nama Tab Berbeda)
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={handleRequestMappedPull}
                      disabled={
                        isBusy || (!mapAsnTab && !mapDpaTab && !mapSptTab)
                      }
                      className="px-3.5 py-1.5 rounded-lg bg-[#0F294A] hover:bg-blue-900 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-amber-400" />
                      <span>Tarik dari Tab Terpilih</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Tab Data Pegawai / ASN
                      </label>
                      <select
                        value={mapAsnTab}
                        onChange={(e) => setMapAsnTab(e.target.value)}
                        className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#0F294A]"
                      >
                        <option value="">-- Tidak Diimpor --</option>
                        {selectableTabs.map((s) => (
                          <option key={s.sheetId} value={s.title}>
                            {s.title}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Tab Pagu / Anggaran DPA
                      </label>
                      <select
                        value={mapDpaTab}
                        onChange={(e) => setMapDpaTab(e.target.value)}
                        className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#0F294A]"
                      >
                        <option value="">-- Tidak Diimpor --</option>
                        {selectableTabs.map((s) => (
                          <option key={s.sheetId} value={s.title}>
                            {s.title}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Tab Rekap SPT / SPPD
                      </label>
                      <select
                        value={mapSptTab}
                        onChange={(e) => setMapSptTab(e.target.value)}
                        className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#0F294A]"
                      >
                        <option value="">-- Tidak Diimpor --</option>
                        {selectableTabs.map((s) => (
                          <option key={s.sheetId} value={s.title}>
                            {s.title}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Baris ke-1 dibaca otomatis berdasarkan nama kolom (Nama, NIP, Pangkat, Kode Rekening, Pagu, Nomor SPT, Tujuan, Bruto).
                  </p>
                </div>

                {/* Pratinjau Isi Tab */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-bold text-slate-700">
                    Pratinjau Tab Sheet:
                  </span>
                  <select
                    value={selectedTabTitle}
                    onChange={(e) => {
                      setSelectedTabTitle(e.target.value);
                      setShowPreview(false);
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-[#0F294A]"
                  >
                    {sheetMeta.sheets.map((s) => (
                      <option key={s.sheetId} value={s.title}>
                        {s.title}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handlePreviewSelectedTab}
                    disabled={isBusy || !selectedTabTitle}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#0F294A] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5 text-blue-700" />
                    <span>Lihat Isi Tab</span>
                  </button>
                  {showPreview && (
                    <button
                      type="button"
                      onClick={() => setShowPreview(false)}
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-600 text-xs font-bold cursor-pointer"
                    >
                      Tutup Pratinjau
                    </button>
                  )}
                </div>

                {showPreview && (
                  <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto max-h-64">
                    {previewRows.length === 0 ? (
                      <p className="p-4 text-xs text-slate-500 text-center">
                        Tab "{selectedTabTitle}" masih kosong atau belum memiliki baris data.
                      </p>
                    ) : (
                      <table className="w-full text-left border-collapse text-[11px]">
                        <thead>
                          <tr className="bg-slate-100 border-b border-slate-200 font-bold text-[#0F294A]">
                            {previewRows[0].map((cell, cIdx) => (
                              <th
                                key={cIdx}
                                className="px-2.5 py-1.5 whitespace-nowrap"
                              >
                                {cell || `Kolom ${cIdx + 1}`}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {previewRows.slice(1).map((row, rIdx) => (
                            <tr key={rIdx} className="hover:bg-slate-50">
                              {previewRows[0].map((_, cIdx) => (
                                <td
                                  key={cIdx}
                                  className="px-2.5 py-1.5 whitespace-nowrap max-w-[220px] truncate text-slate-700"
                                >
                                  {row[cIdx] ?? ''}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modal Konfirmasi Eksplisit Sebelum Mutasi Google Sheets atau Tarik Data */}
      {pendingAction && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 bg-[#0F294A] text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="w-5 h-5 text-amber-400" />
                <h4 className="text-sm font-extrabold">
                  {pendingAction.kind === 'create'
                    ? 'Konfirmasi Pembuatan Google Spreadsheet'
                    : pendingAction.kind === 'push'
                      ? 'Konfirmasi Kirim Data ke Google Sheets'
                      : pendingAction.kind === 'enable-autosync'
                        ? 'Konfirmasi Aktifkan Sinkronisasi Otomatis'
                        : 'Konfirmasi Tarik Data ke Dasbor'}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                className="p-1 rounded-lg hover:bg-white/15 text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3 text-xs text-slate-700 leading-relaxed">
              {pendingAction.kind === 'create' && (
                <>
                  <p>
                    Aplikasi akan membuat spreadsheet baru berjudul{' '}
                    <strong className="text-[#0F294A]">
                      "{pendingAction.title}"
                    </strong>{' '}
                    di Google Drive Anda dengan 5 tab sinkronisasi 2 arah:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {DASHBOARD_SHEET_TABS.map((t) => (
                      <span
                        key={t}
                        className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 font-mono text-[11px] font-bold"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                  <p className="text-slate-600">
                    Data awal yang akan ditulis:{' '}
                    <strong>{sptPackages.length} Paket SPT</strong>,{' '}
                    <strong>{asnDatabase.length} Pegawai ASN</strong>, dan{' '}
                    <strong>{dpaBudgets.length} Mata Anggaran DPA</strong>.
                  </p>
                </>
              )}

              {pendingAction.kind === 'push' && (
                <>
                  <p>
                    Operasi ini akan <strong>memperbarui dan menimpa isi</strong>{' '}
                    5 tab SIM-SPPD pada spreadsheet{' '}
                    <strong className="text-[#0F294A]">
                      "{pendingAction.spreadsheetTitle}"
                    </strong>
                    :
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {DASHBOARD_SHEET_TABS.map((t) => (
                      <span
                        key={t}
                        className="px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-900 font-mono text-[11px] font-bold"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                  <p className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 font-semibold">
                    Tab lain milik Anda di luar 5 tab tersebut tidak akan diubah atau dihapus.
                  </p>
                  <p className="text-slate-600">
                    Total data yang dikirim:{' '}
                    <strong>{sptPackages.length} Paket SPT</strong>,{' '}
                    <strong>{asnDatabase.length} Pegawai ASN</strong>, dan{' '}
                    <strong>{dpaBudgets.length} Mata Anggaran DPA</strong>.
                  </p>
                </>
              )}

              {pendingAction.kind === 'enable-autosync' && (
                <>
                  <p>
                    Jika diaktifkan, setiap perubahan data SPT/SPD, Master ASN, atau Pagu DPA di dasbor akan <strong>otomatis memperbarui</strong> 5 tab SIM-SPPD pada spreadsheet{' '}
                    <strong className="text-[#0F294A]">
                      "{pendingAction.spreadsheetTitle}"
                    </strong>
                    .
                  </p>
                  <p className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 font-semibold">
                    Tab lain milik Anda di luar 5 tab SIM-SPPD tidak akan diubah atau dihapus.
                  </p>
                </>
              )}

              {pendingAction.kind === 'pull' && (
                <>
                  <p>
                    Data pada dasbor saat ini akan{' '}
                    <strong>diperbarui dan digabungkan dengan perubahan dari</strong>{' '}
                    <strong className="text-[#0F294A]">
                      "{pendingAction.spreadsheetTitle}"
                    </strong>
                    .
                  </p>
                  <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 font-semibold">
                    Data terdeteksi: {pendingAction.summary}
                  </div>
                </>
              )}
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                className="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmPendingAction}
                className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-extrabold shadow cursor-pointer"
              >
                {pendingAction.kind === 'create'
                  ? 'Konfirmasi & Buat Spreadsheet'
                  : pendingAction.kind === 'push'
                    ? 'Konfirmasi & Kirim ke Sheets'
                    : pendingAction.kind === 'enable-autosync'
                      ? 'Aktifkan Auto-Sync'
                      : 'Konfirmasi & Terapkan ke Dasbor'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
