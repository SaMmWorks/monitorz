import { getApps, initializeApp } from 'firebase/app'
import { getFirestore } from 'firebase/firestore'

const firebaseConfig = {
  apiKey: 'AIzaSyDMR4BOIhFJI6r6G3dqXi5HODll8STx7YQ',
  authDomain: 'simsam-3f102.firebaseapp.com',
  projectId: 'simsam-3f102',
  storageBucket: 'simsam-3f102.firebasestorage.app',
}

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig)

export const db = getFirestore(app)
