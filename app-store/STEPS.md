# מדריך: להעלות את "אַיִן" ל-App Store

מה כבר מוכן בפרויקט: עטיפת Capacitor, תזכורת יומית (התראות מקומיות), עבודה בלי אינטרנט (כל הקולות נארזים באפליקציה), מדיניות פרטיות וטקסטים להגשה.
מה שדורש אותך: חשבון מפתח, Mac, והגשה.

## שלב 0: פעם אחת
1. הרשמה ל-Apple Developer Program (כ-99 דולר בשנה): developer.apple.com/programs
2. מחשב Mac עם Xcode (חינם מה-App Store) ו-Node.js (nodejs.org).
3. כתובת המייל ב-privacy.html כבר מעודכנת. אין צורך לעשות כלום.
4. ב-capacitor.config.json לבדוק את `appId`. הוא חייב להיות ייחודי, ואי אפשר לשנות אותו אחרי ההגשה.

## שלב 1: בניית פרויקט ה-iOS
בטרמינל, בתיקיית הפרויקט:

    git clone https://github.com/aviay138/guided-meditation && cd guided-meditation
    npm install
    npm run ios:add      # בונה, יוצר את תיקיית ios ומוסיף הרשאת מיקרופון והשמעה ברקע
    npm run ios:open     # פותח ב-Xcode

## שלב 2: ב-Xcode
1. בחר את הפרויקט App ← Signing & Capabilities ← Team: החשבון שלך.
2. ודא ש-Bundle Identifier זהה ל-appId.
3. Deployment Target: iOS 15 ומעלה.
4. אייקון: ב-Assets ← AppIcon גרור את app-store/icon-1024.png (1024×1024).
5. הרץ על הטלפון (כבל + Run) ובדוק: הקלטה, השמעה כשהמסך נעול, תזכורת יומית, מצב בלי אינטרנט (מצב טיסה).

## שלב 3: ארכיון והעלאה
1. Product ← Destination: Any iOS Device ← Product ← Archive.
2. Distribute App ← App Store Connect ← Upload.

## שלב 4: App Store Connect (appstoreconnect.apple.com)
1. My Apps ← "+" ← New App. פרטים לפי app-store/listing.md.
2. מדיניות פרטיות: https://aviay138.github.io/guided-meditation/privacy.html
3. App Privacy: יש להצהיר על איסוף: Audio Data (הקלטה ששותפה בקישור), Name (שם המקריא) ו-User ID (מזהה אקראי). מטרה: App Functionality. לא למעקב. לוודא מול הגדרות Apple בזמן ההגשה.
4. צילומי מסך (6.9" ו-6.5").
5. בחר את הבילד שהעלית ולחץ Submit for Review.

## אם אפל דוחה את האפליקציה
הסיבה הנפוצה היא Guideline 4.2 (פונקציונליות מינימלית). התשובה: האפליקציה כוללת תזכורות מקומיות, הקלטת קול, עבודה מלאה בלי אינטרנט ושמירת נתונים במכשיר. הסבר את זה בתגובה ל-Review.

## Google Play (אופציונלי)
חשבון מפתח חד-פעמי (כ-25 דולר). `npm run android:add` ואז פתיחה ב-Android Studio. אפשר גם PWABuilder.com בלי קוד.
