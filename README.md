# Dynamic Wireless Car Charging - React + Vite + Firebase

This template provides a minimal setup to get React working in Vite with HMR, ESLint rules, and Firebase integration.

## Firebase Integration

This project includes Firebase integration with the following services:
- **Firestore**: NoSQL document database
- **Authentication**: User authentication service
- **Storage**: File storage service
- **Realtime Database**: Real-time synchronization
- **Analytics**: App analytics

### Firebase Configuration

The Firebase configuration is located in `src/firebase.js`. The following services are initialized:
- `db` - Firestore database
- `auth` - Authentication service
- `storage` - Cloud storage
- `database` - Realtime database
- `analytics` - Analytics service

### Firebase Utilities

The `src/firebaseUtils.js` file contains utility functions for common Firebase operations:

#### Firestore Utils
- `addDocument(collectionName, data)` - Add a document to a collection
- `getDocuments(collectionName)` - Get all documents from a collection
- `getDocument(collectionName, docId)` - Get a specific document
- `updateDocument(collectionName, docId, data)` - Update a document
- `deleteDocument(collectionName, docId)` - Delete a document

#### Authentication Utils
- `signUp(email, password)` - Create a new user account
- `signIn(email, password)` - Sign in an existing user
- `signOutUser()` - Sign out the current user
- `onAuthStateChange(callback)` - Monitor authentication state

#### Storage Utils
- `uploadFile(file, path)` - Upload a file to Firebase Storage
- `getFileURL(path)` - Get download URL for a file

#### Realtime Database Utils
- `setData(path, data)` - Set data at a specific path
- `getData(path)` - Get data from a specific path
- `pushData(path, data)` - Push data with auto-generated key
- `listenToData(path, callback)` - Listen for real-time data changes

### Usage Example

```javascript
import { firestoreUtils, authUtils } from './firebaseUtils'

// Add data to Firestore
const result = await firestoreUtils.addDocument('users', {
  name: 'John Doe',
  email: 'john@example.com'
})

// Sign up a user
const authResult = await authUtils.signUp('user@example.com', 'password123')
```

### Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the development server:
   ```bash
   npm run dev
   ```

3. The Firebase integration is already set up and ready to use. Check the main App component for a working example.

## Original Vite Template Info

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) (or [oxc](https://oxc.rs) when used in [rolldown-vite](https://vite.dev/guide/rolldown)) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
