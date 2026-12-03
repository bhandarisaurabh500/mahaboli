// Web: keep the anonymous sign-in in IndexedDB. initializeAuth (not getAuth) avoids loading
// the popup/redirect helper iframe, which the site's Content-Security-Policy blocks.
import type { FirebaseApp } from 'firebase/app';
import { indexedDBLocalPersistence, initializeAuth, type Auth } from 'firebase/auth';

export function makeAuth(app: FirebaseApp): Auth {
  return initializeAuth(app, { persistence: indexedDBLocalPersistence });
}
