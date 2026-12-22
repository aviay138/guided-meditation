/* שיתוף הקלטה עם חבר בקישור: כאן מדביקים את firebaseConfig של פרויקט Firebase
   (Authentication ← Anonymous מופעל, והכללים מ-firestore.rules מפורסמים).
   אם הערך null, הקלטות נשמרות רק במכשיר, וכפתורי הקישור לא מוצגים.
   הערכים כאן גלויים מטבעם ואינם סוד. מה ששומר על ההקלטות הוא firestore.rules.
   ההקלטה עולה לענן רק כשמישהו לוחץ "ליצור קישור", ונפתחת רק למי שיש לו את הקישור. */
window.FIREBASE_CONFIG = {
  apiKey: "AIzaSyCVxHM7vudKqnZ1qOQvqvecVLC1nm8mxio",
  authDomain: "ayin-meditation.firebaseapp.com",
  projectId: "ayin-meditation",
  storageBucket: "ayin-meditation.firebasestorage.app",
  messagingSenderId: "98558357929",
  appId: "1:98558357929:web:3043ba5937cdcb4bbcd4b8"
};
