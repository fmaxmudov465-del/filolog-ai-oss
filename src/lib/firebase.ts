import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import {
  doc,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
} from "firebase/firestore";
import firebaseConfig from "../../firebase-applet-config.json";

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);

const databaseId = firebaseConfig.firestoreDatabaseId?.trim();
const targetDatabaseId =
  databaseId && databaseId !== "(default)" ? databaseId : undefined;

function createFirestoreDb() {
  // Force HTTP long-polling in browser environments so proxied/iframe networks
  // that buffer WebChannel streaming responses do not hang for 10s and drop offline.
  if (typeof window !== "undefined") {
    try {
      return targetDatabaseId
        ? initializeFirestore(
            app,
            { experimentalForceLongPolling: true },
            targetDatabaseId
          )
        : initializeFirestore(app, { experimentalForceLongPolling: true });
    } catch {
      // Reuse the existing instance if Firestore was already initialized.
    }
  }
  return targetDatabaseId ? getFirestore(app, targetDatabaseId) : getFirestore(app);
}

export const db = createFirestoreDb();

export enum OperationType {
  CREATE = "create",
  UPDATE = "update",
  DELETE = "delete",
  LIST = "list",
  GET = "get",
  WRITE = "write",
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
  path: string | null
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
  console.error("Firestore Error: ", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(attempt = 0) {
  if (typeof window === "undefined") return;
  if (typeof navigator !== "undefined" && !navigator.onLine) return;
  try {
    await getDocFromServer(doc(db, "platform_settings", "public_quotas"));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes("the client is offline")
    ) {
      if (attempt < 1) {
        setTimeout(() => {
          void testConnection(attempt + 1);
        }, 2000);
        return;
      }
      console.error("Please check your Firebase configuration.");
    }
  }
}

void testConnection();
