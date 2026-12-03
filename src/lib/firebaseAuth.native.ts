// Phone: keep the anonymous sign-in in AsyncStorage so the same user id survives app restarts
// (that id is what lets a contributor delete their own entries).
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { FirebaseApp } from 'firebase/app';
import * as FirebaseAuth from 'firebase/auth';

// getReactNativePersistence exists only in Firebase's react-native build, not in the default typings.
const { getReactNativePersistence } = FirebaseAuth as unknown as {
  getReactNativePersistence: (storage: typeof AsyncStorage) => FirebaseAuth.Persistence;
};

export function makeAuth(app: FirebaseApp): FirebaseAuth.Auth {
  return FirebaseAuth.initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
}
