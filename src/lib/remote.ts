// Talks to Firebase: uploads a contributor's entries for review and downloads approved ones.
// Only used when firebaseEnabled is true.
import { File } from 'expo-file-system';
import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { signInAnonymously, type Auth } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
  type Firestore,
  type Timestamp,
} from 'firebase/firestore';
import { deleteObject, getDownloadURL, getStorage, ref, uploadBytes, type FirebaseStorage } from 'firebase/storage';
import { Platform } from 'react-native';
import { firebaseConfig } from './firebaseConfig';
import { makeAuth } from './firebaseAuth';
import type { Entry } from './store';

const COLLECTION = 'entries';
const MAX_COMMUNITY = 1000;

let services: { app: FirebaseApp; auth: Auth; db: Firestore; storage: FirebaseStorage } | null = null;

function fb() {
  if (!services) {
    const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
    services = { app, auth: makeAuth(app), db: getFirestore(app), storage: getStorage(app) };
  }
  return services;
}

/** Anonymous account: no sign-up screen, but each device gets a stable id the security rules can check. */
async function userId(): Promise<string> {
  const { auth } = fb();
  await auth.authStateReady();
  if (auth.currentUser) return auth.currentUser.uid;
  const cred = await signInAnonymously(auth);
  return cred.user.uid;
}

/** Errors that will never succeed on retry (rules rejected the data), as opposed to being offline. */
export function isPermanentError(e: unknown) {
  const code = (e as { code?: string })?.code ?? '';
  return /permission-denied|invalid-argument|unauthorized|invalid-format|unauthenticated/.test(code);
}

async function audioPayload(uri: string): Promise<{ data: Blob | Uint8Array; contentType: string; ext: string }> {
  if (uri.startsWith('data:')) {
    const blob = await (await fetch(uri)).blob();
    const contentType = (blob.type || 'audio/webm').split(';')[0];
    return { data: blob, contentType, ext: contentType.includes('mp4') ? 'm4a' : 'webm' };
  }
  if (Platform.OS !== 'web' && uri.startsWith('file://')) {
    const data = await new File(uri).bytes();
    const lower = uri.toLowerCase();
    if (lower.endsWith('.webm')) return { data, contentType: 'audio/webm', ext: 'webm' };
    if (lower.endsWith('.aac')) return { data, contentType: 'audio/aac', ext: 'aac' };
    return { data, contentType: 'audio/mp4', ext: 'm4a' };
  }
  throw Object.assign(new Error('unsupported audio uri'), { code: 'invalid-format' });
}

/** Upload one of this device's entries. It stays hidden ("pending") until a moderator approves it. */
export async function uploadEntry(e: Entry): Promise<void> {
  const uid = await userId();
  const { db, storage } = fb();

  let audioUrl: string | undefined;
  if (e.audioUri) {
    const { data, contentType, ext } = await audioPayload(e.audioUri);
    const r = ref(storage, `audio/${uid}/${e.id}.${ext}`);
    await uploadBytes(r, data, { contentType });
    audioUrl = await getDownloadURL(r);
  }

  const optional = {
    english: e.english,
    example: e.example,
    contributor: e.contributor,
    age: e.age,
    audioUrl,
  };
  await setDoc(doc(db, COLLECTION, e.id), {
    uid,
    status: 'pending',
    createdAt: serverTimestamp(),
    type: e.type,
    dialect: e.dialect,
    region: e.region ?? '',
    place: e.place ?? '',
    text: e.text,
    meaning: e.meaning,
    ...Object.fromEntries(Object.entries(optional).filter(([, v]) => v !== undefined && v !== '')),
  });
}

/** Remove this device's entry (and its recording) from the shared dictionary. */
export async function deleteRemoteEntry(e: Entry): Promise<void> {
  const uid = await userId();
  const { db, storage } = fb();
  await deleteDoc(doc(db, COLLECTION, e.id));
  for (const ext of ['webm', 'm4a', 'aac']) {
    await deleteObject(ref(storage, `audio/${uid}/${e.id}.${ext}`)).catch(() => {});
  }
}

/** Approved entries from everyone. */
export async function fetchCommunity(): Promise<Entry[]> {
  const { db } = fb();
  const snap = await getDocs(query(collection(db, COLLECTION), where('status', '==', 'approved'), limit(MAX_COMMUNITY)));
  return snap.docs
    .map((d) => {
      const v = d.data() as Record<string, unknown>;
      const created = v.createdAt as Timestamp | undefined;
      return {
        id: d.id,
        createdAt: created?.toMillis?.() ?? 0,
        type: v.type,
        dialect: v.dialect,
        region: (v.region as string) ?? '',
        place: (v.place as string) ?? '',
        text: v.text,
        meaning: v.meaning,
        english: v.english,
        example: v.example,
        contributor: v.contributor,
        age: v.age,
        audioUri: v.audioUrl,
        community: true,
      } as Entry;
    })
    .filter((x) => typeof x.text === 'string' && typeof x.dialect === 'string')
    .sort((a, b) => b.createdAt - a.createdAt);
}
