import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore, Timestamp } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export const ADMIN_BOOTSTRAP_EMAIL = 'gondalhassansajid141@gmail.com';
export const FIREBASE_CONFIG_META = {
  projectId: firebaseConfig.projectId,
  databaseId: firebaseConfig.firestoreDatabaseId,
};

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Firebase client is offline. Please verify configuration.');
      return false;
    }
    // Permission denied on non-existent test doc still confirms server reachability
    return true;
  }
}

export function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (value && typeof value === 'object' && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof value === 'string') {
    return value;
  }
  return new Date().toISOString();
}

export function safeId(prefix = 'id'): string {
  const rand = Math.random().toString(36).replace(/[^a-z0-9]/g, '').slice(0, 10);
  return `${prefix}_${Date.now()}_${rand}`;
}

export function formatUrduError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('auth/invalid-credential') || raw.includes('auth/wrong-password') || raw.includes('auth/user-not-found')) {
    return 'ای میل یا پاس ورڈ درست نہیں ہے۔ براہِ کرم دوبارہ چیک کریں۔';
  }
  if (raw.includes('auth/email-already-in-use')) {
    return 'یہ ای میل ایڈریس پہلے سے رجسٹرڈ ہے۔ براہِ کرم لاگ اِن کریں۔';
  }
  if (raw.includes('auth/weak-password')) {
    return 'پاس ورڈ کم از کم 6 حروف پر مشتمل ہونا چاہیے۔';
  }
  if (raw.includes('auth/invalid-email')) {
    return 'براہِ کرم درست ای میل ایڈریس درج کریں۔';
  }
  if (raw.includes('auth/operation-not-allowed')) {
    return 'Firebase Console میں Email/Password لاگ اِن ابھی فعال نہیں کیا گیا۔ براہِ کرم Firebase Authentication > Sign-in method میں اسے فعال کریں، یا فی الحال Google کے ذریعے لاگ اِن کریں۔';
  }
  if (raw.includes('auth/popup-closed-by-user')) {
    return 'لاگ اِن ونڈو بند کر دی گئی۔ دوبارہ کوشش کریں۔';
  }
  if (raw.includes('auth/too-many-requests')) {
    return 'بہت زیادہ کوششیں کی گئی ہیں۔ براہِ کرم کچھ دیر بعد دوبارہ کوشش کریں۔';
  }
  if (raw.includes('Quota exceeded')) {
    return 'آج کا مفت ڈیٹا بیس کوٹہ مکمل ہو چکا ہے۔ کل دوبارہ دستیاب ہو جائے گا۔';
  }
  if (raw.includes('permission-denied') || raw.includes('Missing or insufficient permissions')) {
    return 'آپ کو اس عمل کی اجازت نہیں ہے۔';
  }
  return 'ایک تکنیکی مسئلہ پیش آیا ہے۔ براہِ کرم دوبارہ کوشش کریں۔';
}
