/* ============================================================
   Firebase Initialization — Realtime Database version
   ------------------------------------------------------------
   1. Go to https://console.firebase.google.com
   2. Create a project → Add a Web App → copy the config below
   3. In Firebase Console, enable:
        - Authentication → Sign-in method → Email/Password
        - Databases & Storage → Realtime Database → Create Database
          → Start in test mode (no billing/card required)
   4. After creating the Realtime Database, copy its URL (shown at the
      top of the Realtime Database page, looks like:
        https://YOUR_PROJECT-default-rtdb.asia-southeast1.firebasedatabase.app
      and paste it into "databaseURL" below.
   ============================================================ */

const firebaseConfig = {
  apiKey: "AIzaSyBOs356jzFp5gaeJHKzOUGilUzJPQQrfPM",
  authDomain: "smart-grocery-6032c.firebaseapp.com",
  databaseURL: "https://smart-grocery-6032c-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "smart-grocery-6032c",
  storageBucket: "smart-grocery-6032c.firebasestorage.app",
  messagingSenderId: "963176940299",
  appId: "1:963176940299:web:762aec19a7f4773373180e"
};

firebase.initializeApp(firebaseConfig);

const auth = firebase.auth();
const db = firebase.database();

// Top-level references (single source of truth for paths)
const REF = {
  products: db.ref("products"),
  categories: db.ref("categories"),
  customers: db.ref("customers"),
  bills: db.ref("bills")
};
