import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  updateProfile,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  ADMIN_BOOTSTRAP_EMAIL,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  safeId,
  testConnection,
  timestampToIso,
} from '../lib/firebase';
import type { ThemeMode, UserAccount } from '../types';

interface AuthContextValue {
  firebaseUser: FirebaseUser | null;
  account: UserAccount | null;
  authReady: boolean;
  isAdmin: boolean;
  registerWithEmail: (params: {
    fullName: string;
    username: string;
    email: string;
    password: string;
  }) => Promise<void>;
  loginWithEmailOrUsername: (identifier: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  logout: () => Promise<void>;
  updateAccountProfile: (params: {
    fullName: string;
    bio: string;
    photoURL: string;
    languagePref: string;
    themePref: ThemeMode;
  }) => Promise<void>;
  changeUserPassword: (newPassword: string) => Promise<void>;
  deleteCurrentAccount: () => Promise<void>;
  refreshAccount: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function sanitizeUsername(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .slice(0, 32);
}

async function resolveIsAdmin(fbUser: FirebaseUser): Promise<boolean> {
  if (
    fbUser.email?.toLowerCase() === ADMIN_BOOTSTRAP_EMAIL.toLowerCase() &&
    fbUser.emailVerified
  ) {
    return true;
  }
  try {
    const adminDoc = await getDoc(doc(db, 'admins', fbUser.uid));
    return adminDoc.exists();
  } catch {
    return false;
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [account, setAccount] = useState<UserAccount | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const syncUserDocument = async (fbUser: FirebaseUser, preferred?: { fullName?: string; username?: string }) => {
    const userRef = doc(db, 'users', fbUser.uid);
    const profileRef = doc(db, 'userProfiles', fbUser.uid);
    const adminFlag = await resolveIsAdmin(fbUser);

    let existingData: Record<string, unknown> | null = null;
    try {
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        existingData = snap.data() as Record<string, unknown>;
      }
    } catch {
      existingData = null;
    }

    if (!existingData) {
      const rawName = preferred?.fullName?.trim() || fbUser.displayName?.trim() || 'شاعر دوست';
      const fallbackBase = sanitizeUsername(
        preferred?.username || fbUser.email?.split('@')[0] || `poet_${fbUser.uid.slice(0, 6)}`,
      );
      let finalUsername = fallbackBase.length >= 2 ? fallbackBase : `poet_${fbUser.uid.slice(0, 5)}`;

      // Check username collision gracefully
      try {
        const uSnap = await getDoc(doc(db, 'usernames', finalUsername));
        if (uSnap.exists() && uSnap.data()?.uid !== fbUser.uid) {
          finalUsername = `${finalUsername.slice(0, 22)}_${fbUser.uid.slice(0, 5)}`;
        }
        await setDoc(doc(db, 'usernames', finalUsername), {
          uid: fbUser.uid,
          username: finalUsername,
          createdAt: serverTimestamp(),
        });
      } catch {
        // username reservation may already exist for this user
      }

      const newUserDoc = {
        uid: fbUser.uid,
        fullName: rawName.slice(0, 120),
        username: finalUsername,
        email: (fbUser.email || '').slice(0, 180),
        bio: 'لفظوں اور احساسات کا مسافر۔',
        photoURL: (fbUser.photoURL || '').slice(0, 1000),
        status: 'active',
        languagePref: 'Urdu',
        themePref: 'dark',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      try {
        await setDoc(userRef, newUserDoc);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${fbUser.uid}`);
      }

      try {
        await setDoc(profileRef, {
          uid: fbUser.uid,
          fullName: rawName.slice(0, 120),
          username: finalUsername,
          bio: 'لفظوں اور احساسات کا مسافر۔',
          photoURL: (fbUser.photoURL || '').slice(0, 1000),
          poetryCount: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch {
        // non-blocking profile mirror
      }

      // Send admin notification of new registration
      try {
        await setDoc(doc(db, 'notifications', safeId('notif_reg')), {
          userId: fbUser.uid,
          audience: 'admin',
          type: 'new_user',
          title: 'نیا صارف رجسٹر ہوا',
          message: `${rawName} (@${finalUsername}) نے حسن پوئٹری ہب میں شمولیت اختیار کی۔`,
          isRead: false,
          createdAt: serverTimestamp(),
        });
      } catch {
        // non-blocking notification
      }

      setAccount({
        uid: fbUser.uid,
        fullName: rawName,
        username: finalUsername,
        email: fbUser.email || '',
        bio: 'لفظوں اور احساسات کا مسافر۔',
        photoURL: fbUser.photoURL || '',
        status: 'active',
        isAdmin: adminFlag,
        languagePref: 'Urdu',
        themePref: 'dark',
        createdAtIso: new Date().toISOString(),
      });
      return;
    }

    setAccount({
      uid: fbUser.uid,
      fullName: String(existingData.fullName || fbUser.displayName || 'شاعر دوست'),
      username: String(existingData.username || `poet_${fbUser.uid.slice(0, 5)}`),
      email: String(existingData.email || fbUser.email || ''),
      bio: String(existingData.bio || ''),
      photoURL: String(existingData.photoURL || fbUser.photoURL || ''),
      status: existingData.status === 'blocked' ? 'blocked' : 'active',
      isAdmin: adminFlag,
      languagePref: String(existingData.languagePref || 'Urdu'),
      themePref: existingData.themePref === 'light' ? 'light' : 'dark',
      createdAtIso: timestampToIso(existingData.createdAt),
    });
  };

  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (fbUser) {
        try {
          await syncUserDocument(fbUser);
        } catch (e) {
          console.error('Failed syncing user profile:', e);
        }
      } else {
        setAccount(null);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const registerWithEmail = async ({
    fullName,
    username,
    email,
    password,
  }: {
    fullName: string;
    username: string;
    email: string;
    password: string;
  }) => {
    const cleanUsername = sanitizeUsername(username);
    if (cleanUsername.length < 3 || !/^[a-z0-9_]+$/.test(cleanUsername)) {
      throw new Error('یوزر نیم کم از کم 3 حروف کا اور صرف انگریزی حروف، نمبرز یا انڈرسکور پر مشتمل ہونا چاہیے۔');
    }

    // Check username availability first
    const unameDoc = await getDoc(doc(db, 'usernames', cleanUsername));
    if (unameDoc.exists()) {
      throw new Error('یہ یوزر نیم پہلے ہی استعمال میں ہے۔ براہِ کرم دوسرا منفرد یوزر نیم منتخب کریں۔');
    }

    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    await updateProfile(cred.user, { displayName: fullName.trim() });
    try {
      await sendEmailVerification(cred.user);
    } catch {
      // email verification best-effort
    }
    await syncUserDocument(cred.user, { fullName: fullName.trim(), username: cleanUsername });
  };

  const loginWithEmailOrUsername = async (identifier: string, password: string) => {
    const trimmed = identifier.trim();
    if (!trimmed.includes('@')) {
      throw new Error('لاگ اِن کے لیے اپنا ای میل ایڈریس درج کریں۔ (پہلی رجسٹریشن کے بعد ای میل کے ذریعے محفوظ لاگ اِن دستیاب ہے۔)');
    }
    await signInWithEmailAndPassword(auth, trimmed, password);
  };

  const loginWithGoogle = async () => {
    const cred = await signInWithPopup(auth, googleProvider);
    await syncUserDocument(cred.user);
  };

  const resetPassword = async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  };

  const resendVerificationEmail = async () => {
    if (auth.currentUser) {
      await sendEmailVerification(auth.currentUser);
    }
  };

  const logout = async () => {
    await signOut(auth);
    setAccount(null);
  };

  const updateAccountProfile = async (params: {
    fullName: string;
    bio: string;
    photoURL: string;
    languagePref: string;
    themePref: ThemeMode;
  }) => {
    const fbUser = auth.currentUser;
    if (!fbUser || !account) return;

    const cleanFullName = params.fullName.trim().slice(0, 120) || account.fullName;
    const cleanBio = params.bio.trim().slice(0, 500);
    const cleanPhoto = params.photoURL.trim().slice(0, 1000);

    try {
      await updateDoc(doc(db, 'users', fbUser.uid), {
        fullName: cleanFullName,
        bio: cleanBio,
        photoURL: cleanPhoto,
        languagePref: params.languagePref.slice(0, 32),
        themePref: params.themePref,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${fbUser.uid}`);
    }

    try {
      await updateDoc(doc(db, 'userProfiles', fbUser.uid), {
        fullName: cleanFullName,
        bio: cleanBio,
        photoURL: cleanPhoto,
        updatedAt: serverTimestamp(),
      });
    } catch {
      // non-blocking public mirror
    }

    try {
      await updateProfile(fbUser, { displayName: cleanFullName, photoURL: cleanPhoto || undefined });
    } catch {
      // non-blocking auth profile sync
    }

    setAccount((prev) =>
      prev
        ? {
            ...prev,
            fullName: cleanFullName,
            bio: cleanBio,
            photoURL: cleanPhoto,
            languagePref: params.languagePref,
            themePref: params.themePref,
          }
        : prev,
    );
  };

  const changeUserPassword = async (newPassword: string) => {
    if (!auth.currentUser) throw new Error('براہِ کرم پہلے لاگ اِن کریں۔');
    await updatePassword(auth.currentUser, newPassword);
  };

  const deleteCurrentAccount = async () => {
    const fbUser = auth.currentUser;
    if (!fbUser || !account) return;
    try {
      await deleteDoc(doc(db, 'userProfiles', fbUser.uid));
    } catch {
      // ignore if missing
    }
    try {
      await deleteDoc(doc(db, 'usernames', account.username));
    } catch {
      // ignore if missing
    }
    try {
      await deleteDoc(doc(db, 'users', fbUser.uid));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${fbUser.uid}`);
    }
    await deleteUser(fbUser);
    setAccount(null);
  };

  const refreshAccount = async () => {
    if (auth.currentUser) {
      await syncUserDocument(auth.currentUser);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        account,
        authReady,
        isAdmin: Boolean(account?.isAdmin),
        registerWithEmail,
        loginWithEmailOrUsername,
        loginWithGoogle,
        resetPassword,
        resendVerificationEmail,
        logout,
        updateAccountProfile,
        changeUserPassword,
        deleteCurrentAccount,
        refreshAccount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
