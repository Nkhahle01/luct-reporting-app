const admin = require("firebase-admin");

// Check if Firebase app is already initialized to avoid duplicate initialization errors
let app;
try {
  app = admin.app();
} catch (error) {
  // No app initialized, proceed with initialization
}

if (!app) {
  // Keep the service account outside source control; backend/.gitignore and
  // the repo root .gitignore both exclude this local credential file.
  const serviceAccount = require("../serviceAccount.json");
  app = admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
}

const db = admin.firestore();

module.exports = { admin, db };
