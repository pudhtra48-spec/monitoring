import { initializeApp } from 'firebase/app';
import { getAuth, signInWithPopup, GoogleAuthProvider, onAuthStateChanged, User, Auth } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth: Auth = getAuth(app);

// Configure Google OAuth Provider
const provider = new GoogleAuthProvider();
provider.addScope('https://www.googleapis.com/auth/userinfo.email');
provider.addScope('https://www.googleapis.com/auth/userinfo.profile');
provider.addScope('https://www.googleapis.com/auth/spreadsheets');

// Force account selection screen
provider.setCustomParameters({
  prompt: 'select_account'
});

// Flag and Cache for access token
let isSigningIn = false;
let cachedAccessToken: string | null = null;

// Initial list of authorized domain and users
export const AUTHORIZED_EMAIL_LIST = [
  'pudhtra48@gmail.com',
  'diego.putra@spxexpress.com'
];

export const AUTHORIZED_DOMAINS = [
  'spxexpress.com',
  'shopee.com'
];

/**
 * Checks if the logged in user is in the whitelist or company domain
 */
export const isUserAuthorized = (email: string | null | undefined): boolean => {
  if (!email) return false;
  const emailLower = email.toLowerCase().trim();
  
  // 1. Direct whitelist match
  if (AUTHORIZED_EMAIL_LIST.some(e => e.toLowerCase() === emailLower)) {
    return true;
  }
  
  // 2. Domain check
  const domain = emailLower.split('@')[1];
  if (domain && AUTHORIZED_DOMAINS.some(d => d.toLowerCase() === domain)) {
    return true;
  }
  
  return false;
};

/**
 * Initialize Auth State Listener
 */
export const initAuth = (
  onAuthSuccess: (user: User, token: string) => void,
  onAuthFailure: (error?: string) => void
) => {
  // Load token from sessionStorage as fallback if refreshed, but avoid client manipulation
  const sessionToken = sessionStorage.getItem('cikbar_temp_token');
  if (sessionToken) {
    cachedAccessToken = sessionToken;
  }

  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      if (isUserAuthorized(user.email)) {
        if (cachedAccessToken) {
          onAuthSuccess(user, cachedAccessToken);
        } else if (!isSigningIn) {
          // Token is cleared, auth failed token check
          onAuthFailure('Token expired or missing. Please Sign In again.');
        }
      } else {
        // User logged in but unauthorized
        onAuthFailure(`Akses Ditolak: Email ${user.email} tidak terdaftar.`);
      }
    } else {
      cachedAccessToken = null;
      sessionStorage.removeItem('cikbar_temp_token');
      onAuthFailure();
    }
  });
};

/**
 * Perform Google Sign-In popup
 */
export const googleSignIn = async (): Promise<{ user: User; accessToken: string } | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Gagal mendapatkan token akses dari Google Sign-In.');
    }

    const user = result.user;
    if (!isUserAuthorized(user.email)) {
      await auth.signOut();
      cachedAccessToken = null;
      sessionStorage.removeItem('cikbar_temp_token');
      throw new Error(`Akses Ditolak: Akun Google Anda (${user.email}) tidak berhak mengakses sistem ini.`);
    }

    cachedAccessToken = credential.accessToken;
    sessionStorage.setItem('cikbar_temp_token', cachedAccessToken);
    return { user, accessToken: cachedAccessToken };
  } catch (error: any) {
    console.error('Sign in error:', error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

/**
 * Retrieve current active access token
 */
export const getAccessToken = async (): Promise<string | null> => {
  return cachedAccessToken || sessionStorage.getItem('cikbar_temp_token');
};

/**
 * Terminate Session
 */
export const logout = async () => {
  await auth.signOut();
  cachedAccessToken = null;
  sessionStorage.removeItem('cikbar_temp_token');
};
