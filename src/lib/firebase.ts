import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

let db: Firestore | null = null;

export function initFirebase() {
  const app = getApps()[0] ?? initializeApp({
    apiKey: firebaseConfig.apiKey,
    authDomain: firebaseConfig.authDomain,
    projectId: firebaseConfig.projectId,
    storageBucket: firebaseConfig.storageBucket,
    messagingSenderId: firebaseConfig.messagingSenderId,
    appId: firebaseConfig.appId,
  });

  const databaseId = firebaseConfig.firestoreDatabaseId || '(default)';

  if (!db) {
    try {
      db = initializeFirestore(
        app,
        {
          localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
        },
        databaseId,
      );
    } catch {
      try {
        db = getFirestore(app, databaseId);
      } catch {
        db = getFirestore(app);
      }
    }
  }

  const auth = getAuth(app);
  return { app, db, auth };
}
