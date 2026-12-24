/* Firebase settings for CXL Lemur Budget (project cxl-budget). Not secret: sign-in and the rules control access.
   Opened as a file on your computer, or with ?test at the end of the address, the app runs in TEST MODE:
   data stays in that browser only and the live database is not touched. */
window.FIREBASE_CONFIG = (location.protocol === 'file:' || /[?&]test\b/.test(location.search)) ? null : {
  apiKey: "AIzaSyAGgD6qTDZ8ZFyp3RxIY0AfvgKlPhwSLGg",
  authDomain: "cxl-budget.firebaseapp.com",
  projectId: "cxl-budget",
  storageBucket: "cxl-budget.firebasestorage.app",
  messagingSenderId: "617944271677",
  appId: "1:617944271677:web:7fe02b0be8b9e7940f1354"
};
