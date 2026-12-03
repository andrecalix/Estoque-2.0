import { initializeApp } from "firebase/app";
import { getAuth, signInWithPopup, GoogleAuthProvider, onAuthStateChanged, User } from "firebase/auth";
import firebaseConfig from "../firebase-applet-config.json";

// Initialize Firebase App
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
// Request Google Sheets and Google Drive permissions
provider.addScope("https://www.googleapis.com/auth/spreadsheets");
provider.addScope("https://www.googleapis.com/auth/drive.file");
provider.addScope("https://www.googleapis.com/auth/drive.readonly");
provider.addScope("https://www.googleapis.com/auth/drive");

let isSigningIn = false;

// Clear stored Google Access Token on initial app load/open to ensure starting at login screen
if (typeof window !== "undefined") {
  try {
    localStorage.removeItem("google_access_token");
  } catch (err) {
    console.error("Error clearing access token on load:", err);
  }
}
let cachedAccessToken: string | null = null;

// Force logout from Firebase on initial app load/open
try {
  auth.signOut();
} catch (err) {
  console.error("Error signing out on startup:", err);
}

// Initialize auth listener
export const initAuth = (
  onAuthSuccess: (user: User, token: string) => void,
  onAuthFailure: () => void
) => {
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        onAuthSuccess(user, cachedAccessToken);
      } else if (!isSigningIn) {
        // Try retrieving from localStorage as fallback
        const savedToken = localStorage.getItem("google_access_token");
        if (savedToken) {
          cachedAccessToken = savedToken;
          onAuthSuccess(user, savedToken);
        } else {
          cachedAccessToken = null;
          onAuthFailure();
        }
      }
    } else {
      cachedAccessToken = null;
      onAuthFailure();
    }
  });
};

// Handle Gmail/Sheets authentication via Popup
export const googleSignIn = async (): Promise<{ user: User; accessToken: string } | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error("Não foi possível obter o token de acesso do Google.");
    }

    cachedAccessToken = credential.accessToken;
    localStorage.setItem("google_access_token", cachedAccessToken);
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error: any) {
    console.error("Erro no login Google:", error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = async (): Promise<string | null> => {
  return cachedAccessToken;
};

export const logout = async () => {
  await auth.signOut();
  cachedAccessToken = null;
  localStorage.removeItem("google_access_token");
};
