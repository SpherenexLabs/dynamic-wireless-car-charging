// Firebase utility functions
import { db, auth, storage, database } from './firebase'
import { 
  collection, 
  addDoc, 
  getDocs, 
  doc, 
  getDoc, 
  updateDoc, 
  deleteDoc,
  query,
  where,
  orderBy,
  limit
} from 'firebase/firestore'
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut,
  onAuthStateChanged
} from 'firebase/auth'
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage'
import { ref as dbRef, set, get, push, onValue, off } from 'firebase/database'

// Firestore utilities
export const firestoreUtils = {
  // Add a document to a collection
  addDocument: async (collectionName, data) => {
    try {
      const docRef = await addDoc(collection(db, collectionName), {
        ...data,
        createdAt: new Date()
      })
      return { success: true, id: docRef.id }
    } catch (error) {
      console.error('Error adding document:', error)
      return { success: false, error: error.message }
    }
  },

  // Get all documents from a collection
  getDocuments: async (collectionName) => {
    try {
      const querySnapshot = await getDocs(collection(db, collectionName))
      const documents = []
      querySnapshot.forEach((doc) => {
        documents.push({ id: doc.id, ...doc.data() })
      })
      return { success: true, data: documents }
    } catch (error) {
      console.error('Error getting documents:', error)
      return { success: false, error: error.message }
    }
  },

  // Get a specific document
  getDocument: async (collectionName, docId) => {
    try {
      const docRef = doc(db, collectionName, docId)
      const docSnap = await getDoc(docRef)
      if (docSnap.exists()) {
        return { success: true, data: { id: docSnap.id, ...docSnap.data() } }
      } else {
        return { success: false, error: 'Document not found' }
      }
    } catch (error) {
      console.error('Error getting document:', error)
      return { success: false, error: error.message }
    }
  },

  // Update a document
  updateDocument: async (collectionName, docId, data) => {
    try {
      const docRef = doc(db, collectionName, docId)
      await updateDoc(docRef, {
        ...data,
        updatedAt: new Date()
      })
      return { success: true }
    } catch (error) {
      console.error('Error updating document:', error)
      return { success: false, error: error.message }
    }
  },

  // Delete a document
  deleteDocument: async (collectionName, docId) => {
    try {
      await deleteDoc(doc(db, collectionName, docId))
      return { success: true }
    } catch (error) {
      console.error('Error deleting document:', error)
      return { success: false, error: error.message }
    }
  }
}

// Authentication utilities
export const authUtils = {
  // Sign up with email and password
  signUp: async (email, password) => {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password)
      return { success: true, user: userCredential.user }
    } catch (error) {
      console.error('Error signing up:', error)
      return { success: false, error: error.message }
    }
  },

  // Sign in with email and password
  signIn: async (email, password) => {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password)
      return { success: true, user: userCredential.user }
    } catch (error) {
      console.error('Error signing in:', error)
      return { success: false, error: error.message }
    }
  },

  // Sign out
  signOutUser: async () => {
    try {
      await signOut(auth)
      return { success: true }
    } catch (error) {
      console.error('Error signing out:', error)
      return { success: false, error: error.message }
    }
  },

  // Monitor auth state changes
  onAuthStateChange: (callback) => {
    return onAuthStateChanged(auth, callback)
  }
}

// Storage utilities
export const storageUtils = {
  // Upload a file
  uploadFile: async (file, path) => {
    try {
      const storageRef = ref(storage, path)
      const snapshot = await uploadBytes(storageRef, file)
      const downloadURL = await getDownloadURL(snapshot.ref)
      return { success: true, downloadURL, snapshot }
    } catch (error) {
      console.error('Error uploading file:', error)
      return { success: false, error: error.message }
    }
  },

  // Get download URL
  getFileURL: async (path) => {
    try {
      const downloadURL = await getDownloadURL(ref(storage, path))
      return { success: true, downloadURL }
    } catch (error) {
      console.error('Error getting file URL:', error)
      return { success: false, error: error.message }
    }
  }
}

// Realtime Database utilities
export const realtimeDbUtils = {
  // Set data
  setData: async (path, data) => {
    try {
      await set(dbRef(database, path), {
        ...data,
        timestamp: Date.now()
      })
      return { success: true }
    } catch (error) {
      console.error('Error setting data:', error)
      return { success: false, error: error.message }
    }
  },

  // Get data
  getData: async (path) => {
    try {
      const snapshot = await get(dbRef(database, path))
      if (snapshot.exists()) {
        return { success: true, data: snapshot.val() }
      } else {
        return { success: false, error: 'No data available' }
      }
    } catch (error) {
      console.error('Error getting data:', error)
      return { success: false, error: error.message }
    }
  },

  // Push data (generates unique key)
  pushData: async (path, data) => {
    try {
      const newRef = push(dbRef(database, path))
      await set(newRef, {
        ...data,
        timestamp: Date.now()
      })
      return { success: true, key: newRef.key }
    } catch (error) {
      console.error('Error pushing data:', error)
      return { success: false, error: error.message }
    }
  },

  // Listen for data changes
  listenToData: (path, callback) => {
    const dataRef = dbRef(database, path)
    onValue(dataRef, callback)
    return () => off(dataRef, 'value', callback) // Return cleanup function
  }
}

export default {
  firestoreUtils,
  authUtils,
  storageUtils,
  realtimeDbUtils
}