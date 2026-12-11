import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const SCOPES = ['https://www.googleapis.com/auth/spreadsheets'] as const;

export const OAUTH_SETUP_INFO = {
  projectId: firebaseConfig.projectId,
  clientId: firebaseConfig.oAuthClientId,
} as const;

export interface GoogleAccountProfile {
  email: string;
  displayName: string;
  mode: 'firebase' | 'gis';
}

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

function createGoogleProvider(forceConsent = false): GoogleAuthProvider {
  const provider = new GoogleAuthProvider();
  SCOPES.forEach((scope) => {
    provider.addScope(scope);
  });
  provider.setCustomParameters({
    prompt: forceConsent ? 'consent select_account' : 'select_account',
    include_granted_scopes: 'true',
  });
  return provider;
}

let isSigningIn = false;
// Cache OAuth access token strictly in memory (never in localStorage/sessionStorage).
let cachedAccessToken: string | null = null;
let cachedProfile: GoogleAccountProfile | null = null;

function formatFirebaseAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';
  const rawMessage = err instanceof Error ? err.message : String(err || '');

  switch (code) {
    case 'auth/popup-blocked':
      return 'Pop-up login Google diblokir oleh browser/iframe. Izinkan pop-up untuk situs ini atau gunakan tombol "Login OAuth Alternatif" / buka aplikasi di tab baru.';
    case 'auth/popup-closed-by-user':
      return 'Jendela login Google ditutup sebelum proses masuk selesai. Silakan klik tombol Sign in with Google lagi.';
    case 'auth/cancelled-popup-request':
      return 'Permintaan pop-up login sebelumnya dibatalkan karena ada klik baru. Silakan coba sekali lagi.';
    case 'auth/unauthorized-domain':
      return `Domain kustom (${window.location.hostname}) belum didaftarkan di Firebase Auth & Google Cloud OAuth (origin_mismatch). Daftarkan origin "${window.location.origin}" di Google Cloud Console & Firebase Console sesuai panduan di bawah, atau buka aplikasi dari URL Shared AI Studio (*.run.app).`;
    case 'auth/operation-not-allowed':
      return 'Login Google belum diaktifkan pada konfigurasi Firebase Auth proyek ini.';
    case 'auth/network-request-failed':
      return 'Koneksi jaringan ke layanan login Google gagal. Periksa koneksi internet Anda lalu coba lagi.';
    case 'auth/internal-error':
      return 'Terjadi kendala internal pada pop-up Firebase Auth di dalam iframe. Coba gunakan tombol "Login OAuth Alternatif" atau buka aplikasi di tab baru.';
    default:
      return code
        ? `Gagal login Google (${code}): ${rawMessage}`
        : rawMessage || 'Gagal masuk dengan Google. Silakan coba lagi.';
  }
}

export const initAuth = (
  onAuthSuccess?: (account: GoogleAccountProfile, token: string) => void,
  onAuthFailure?: (account: GoogleAccountProfile | null) => void
) => {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user && cachedAccessToken) {
      const profile: GoogleAccountProfile = {
        email: user.email || '',
        displayName: user.displayName || 'Akun Google',
        mode: 'firebase',
      };
      cachedProfile = profile;
      onAuthSuccess?.(profile, cachedAccessToken);
      return;
    }

    if (cachedProfile?.mode === 'gis' && cachedAccessToken) {
      onAuthSuccess?.(cachedProfile, cachedAccessToken);
      return;
    }

    if (user && !isSigningIn) {
      cachedAccessToken = null;
      const profile: GoogleAccountProfile = {
        email: user.email || '',
        displayName: user.displayName || 'Akun Google',
        mode: 'firebase',
      };
      cachedProfile = profile;
      onAuthFailure?.(profile);
      return;
    }

    if (!user && !isSigningIn) {
      cachedAccessToken = null;
      cachedProfile = null;
      onAuthFailure?.(null);
    }
  });
};

export const googleSignIn = async (
  forceConsent = false
): Promise<{
  account: GoogleAccountProfile;
  accessToken: string;
}> => {
  try {
    isSigningIn = true;
    const provider = createGoogleProvider(forceConsent);
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error(
        'Token akses Google Sheets tidak diterima saat login. Pastikan Anda mencentang izin akses Google Sheets pada layar persetujuan Google.'
      );
    }

    cachedAccessToken = credential.accessToken;
    const account: GoogleAccountProfile = {
      email: result.user.email || '',
      displayName: result.user.displayName || 'Akun Google',
      mode: 'firebase',
    };
    cachedProfile = account;
    return { account, accessToken: cachedAccessToken };
  } catch (err) {
    throw new Error(formatFirebaseAuthError(err));
  } finally {
    isSigningIn = false;
  }
};

interface GisTokenResponse {
  access_token?: string;
  error?: string;
  error_description?: string;
  scope?: string;
}

interface GisWindow extends Window {
  google?: {
    accounts?: {
      oauth2?: {
        initTokenClient: (config: {
          client_id: string;
          scope: string;
          prompt?: string;
          callback: (response: GisTokenResponse) => void;
          error_callback?: (err: { type?: string; message?: string }) => void;
        }) => {
          requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
        };
      };
    };
  };
}

let gisScriptPromise: Promise<void> | null = null;

function loadGisScript(): Promise<void> {
  const gWin = window as GisWindow;
  if (gWin.google?.accounts?.oauth2) {
    return Promise.resolve();
  }
  if (gisScriptPromise) {
    return gisScriptPromise;
  }

  gisScriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector(
      'script[src="https://accounts.google.com/gsi/client"]'
    ) as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener(
        'error',
        () => reject(new Error('Gagal memuat skrip Google Identity Services.')),
        { once: true }
      );
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      gisScriptPromise = null;
      reject(
        new Error(
          'Tidak dapat memuat layanan login Google (accounts.google.com). Periksa koneksi atau pemblokir skrip browser.'
        )
      );
    };
    document.head.appendChild(script);
  });

  return gisScriptPromise;
}

export const googleSignInWithGis = async (
  forceConsent = true
): Promise<{
  account: GoogleAccountProfile;
  accessToken: string;
}> => {
  const clientId = firebaseConfig.oAuthClientId;
  if (!clientId) {
    throw new Error('OAuth Client ID belum dikonfigurasi pada proyek ini.');
  }

  await loadGisScript();
  const gWin = window as GisWindow;
  const oauth2 = gWin.google?.accounts?.oauth2;
  if (!oauth2) {
    throw new Error('Google Identity Services belum siap di browser ini.');
  }

  return new Promise((resolve, reject) => {
    try {
      const tokenClient = oauth2.initTokenClient({
        client_id: clientId,
        scope: SCOPES.join(' '),
        prompt: forceConsent ? 'consent' : 'select_account',
        callback: (resp) => {
          if (resp.error || !resp.access_token) {
            reject(
              new Error(
                resp.error_description ||
                  `Otorisasi Google dibatalkan atau gagal (${resp.error || 'unknown'}).`
              )
            );
            return;
          }
          cachedAccessToken = resp.access_token;
          const account: GoogleAccountProfile = {
            email: auth.currentUser?.email || 'Terhubung via Google OAuth',
            displayName: auth.currentUser?.displayName || 'Akun Google',
            mode: 'gis',
          };
          cachedProfile = account;
          resolve({ account, accessToken: resp.access_token });
        },
        error_callback: (err) => {
          reject(
            new Error(
              err?.type === 'popup_failed_to_open'
                ? 'Pop-up Google OAuth diblokir oleh browser/iframe. Buka aplikasi di tab baru atau izinkan pop-up.'
                : err?.type === 'popup_closed'
                  ? 'Jendela otorisasi Google ditutup sebelum selesai.'
                  : err?.message || 'Gagal membuka jendela login Google.'
            )
          );
        },
      });

      tokenClient.requestAccessToken({
        prompt: forceConsent ? 'consent' : 'select_account',
      });
    } catch (err) {
      reject(
        new Error(
          err instanceof Error
            ? err.message
            : 'Gagal memulai otorisasi Google OAuth.'
        )
      );
    }
  });
};

export const getAccessToken = (): string | null => {
  return cachedAccessToken;
};

export const clearAccessToken = () => {
  cachedAccessToken = null;
};

export const logout = async () => {
  cachedAccessToken = null;
  cachedProfile = null;
  try {
    await auth.signOut();
  } catch {
    // ignore signOut errors when only GIS session existed
  }
};
