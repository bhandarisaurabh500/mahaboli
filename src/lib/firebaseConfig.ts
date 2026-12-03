/**
 * Firebase web-app config from Firebase console → Project settings → Your apps → Web app.
 * These values are not secrets: they only identify the project. What protects the data is
 * firestore.rules and storage.rules (deploy them before going live).
 *
 * While apiKey/projectId are empty the app runs fully offline (entries stay on the device).
 */
export const firebaseConfig = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: '',
};

export const firebaseEnabled = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);
