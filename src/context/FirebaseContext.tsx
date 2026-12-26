import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  reauthenticateWithPopup,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import { ADMIN_EMAIL, BLUEPRINT_LIMITS } from '../config/firebaseSchema';

interface FirebaseContextValue {
  user: User | null;
  authReady: boolean;
  authError: string | null;
  isSigningIn: boolean;
  isAdmin: boolean;
  signInWithGoogle: () => Promise<User | null>;
  reauthenticateWithGoogle: () => Promise<User | null>;
  signOutUser: () => Promise<void>;
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

function sanitizeDisplayName(user: User): string {
  const raw = (user.displayName || user.email?.split('@')[0] || 'VEYRA User').trim();
  return raw.slice(0, BLUEPRINT_LIMITS.displayName.max) || 'VEYRA User';
}

async function syncUserProfile(user: User): Promise<void> {
  if (!user.emailVerified || !user.email) return;
  const email = user.email.trim().slice(0, BLUEPRINT_LIMITS.email.max);
  const displayName = sanitizeDisplayName(user);
  const profilePath = `users/${user.uid}`;
  const profileRef = doc(db, 'users', user.uid);

  try {
    const snap = await getDoc(profileRef);
    if (!snap.exists()) {
      await setDoc(profileRef, {
        uid: user.uid,
        email,
        displayName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const data = snap.data();
      if (data.displayName !== displayName || data.email !== email) {
        await updateDoc(profileRef, {
          displayName,
          email,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, profilePath);
  }
}

export const FirebaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [hasAdminDoc, setHasAdminDoc] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser || !nextUser.emailVerified) {
        setHasAdminDoc(false);
        return;
      }

      if (nextUser.email === ADMIN_EMAIL) {
        setHasAdminDoc(true);
        return;
      }

      getDoc(doc(db, 'admins', nextUser.uid))
        .then((snap) => setHasAdminDoc(snap.exists()))
        .catch(() => setHasAdminDoc(false));
    });

    return unsubscribe;
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<User | null> => {
    setAuthError(null);
    setIsSigningIn(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (result.user) {
        await syncUserProfile(result.user);
      }
      return result.user;
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return null;
      }
      if (code === 'auth/popup-blocked') {
        setAuthError(
          'Your browser blocked the Google sign-in popup. Allow popups for this site or open this page in Chrome/your default browser and try again.'
        );
        return null;
      }
      const message =
        error instanceof Error ? error.message : 'Unable to complete Google Sign-In.';
      setAuthError(message);
      return null;
    } finally {
      setIsSigningIn(false);
    }
  }, []);

  const reauthenticateWithGoogle = useCallback(async (): Promise<User | null> => {
    setAuthError(null);
    setIsSigningIn(true);
    try {
      const current = auth.currentUser;
      if (!current) {
        return null;
      }
      const result = await reauthenticateWithPopup(current, googleProvider);
      return result.user;
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return null;
      }
      if (code === 'auth/popup-blocked') {
        setAuthError(
          'Your browser blocked the Google re-authentication popup. Allow popups for this site or open this page in Chrome/your default browser and try again.'
        );
        return null;
      }
      const message =
        error instanceof Error ? error.message : 'Unable to re-authenticate with Google.';
      setAuthError(message);
      return null;
    } finally {
      setIsSigningIn(false);
    }
  }, []);

  const signOutUser = useCallback(async (): Promise<void> => {
    setAuthError(null);
    await signOut(auth);
    setHasAdminDoc(false);
  }, []);

  const isAdmin = Boolean(
    user?.emailVerified && (user.email === ADMIN_EMAIL || hasAdminDoc)
  );

  return (
    <FirebaseContext.Provider
      value={{
        user,
        authReady,
        authError,
        isSigningIn,
        isAdmin,
        signInWithGoogle,
        reauthenticateWithGoogle,
        signOutUser,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
};

export function useFirebase(): FirebaseContextValue {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebase must be used inside FirebaseProvider.');
  }
  return ctx;
}
