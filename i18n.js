/* Language: Hebrew (default for Hebrew browsers) or English. T('עברית') returns the English text when English is on. */
(function () {
  var saved = null;
  try { saved = (JSON.parse(localStorage.getItem('kd.prefs') || '{}') || {}).lang; } catch (e) {}
  var lang = saved || ((navigator.language || 'en').slice(0, 2) === 'he' ? 'he' : 'en');
  var EN = {
    'דקה': '1 min', ' דקות': ' min', 'צלילי רקע': 'Background sounds', 'פעמון': 'Bell', 'סוג הפעמון': 'Bell type',
    'לשמוע את פעמון הסיום': 'Hear the closing bell', 'צלילי רקע (אפשר לערבב)': 'Background sounds (mix as many as you like)', 'עוצמת הרקע': 'Background volume',
    'סגירה': 'Close', 'בוקר טוב': 'Good morning', 'צהריים שקטים': 'A quiet noon', 'ערב טוב': 'Good evening', 'לילה טוב': 'Good night',
    'מועדף: ': 'Favorite: ', 'דק׳': 'min', 'עוד אין מועדפים. לחצו על הלב ליד מדיטציה כדי לשמור אותה כאן.': 'No favorites yet. Tap the heart next to a meditation to keep it here.',
    'תרגולים מהמסורת היהודית, בניסוח חדש. רובם בהשראת השיטות שתיאר אריה קפלן בספרו Jewish Meditation, ואינם ציטוט ממנו.': 'Practices from the Jewish tradition, in fresh wording. Most are inspired by methods Aryeh Kaplan described in his book Jewish Meditation, and are not quotations from it.',
    'אין': 'Ayin', 'אַיִן': 'Ayin', 'שם עצם': 'noun', 'היעדר, כלום, שקט בלי מילים.': 'Absence, nothingness, silence without words.', 'בקבלה ובחסידות: המקור הפתוח שממנו הכול נולד.': 'In Kabbalah and Hasidism: the open source from which everything is born.', 'להתחיל: ': 'Start: ', 'מתאים לעכשיו: ': 'Right for now: ', 'מועדפים': 'Favorites', 'סינון': 'Filter',
    'טוען הקלטות…': 'Loading recordings…', 'להתחיל': 'Begin', 'למחוק את ההקלטה של ': 'Delete the recording by ', 'המחיקה לא הצליחה. נסו שוב.': 'Could not delete. Try again.',
    'מחיקה': 'Delete', 'בקולו של ': 'Read by ', 'משותף לכולם': 'Shared with everyone', 'שמור במכשיר הזה': 'Saved on this device', 'בלי קול': 'No voice',
    'הטקסט מופיע על המסך, שורה אחר שורה': 'The text appears on screen, line by line', 'מביא את ההקלטה…': 'Fetching the recording…',
    'לא הצלחתי לנגן את ההקלטה הזו בדפדפן הזה. בחרו קול אחר או "בלי קול".': 'This recording could not be played in this browser. Choose another voice or "No voice".',
    'כמה זמן': 'How long', ' דק׳': ' min', 'משך': 'Duration', 'מי מקריא': 'Who reads', 'להקליט את המדיטציה בקולי': 'Record this meditation in my voice',
    'לקרוא את כל ההדרכה': 'Read the whole script', 'יושבים בשקט. הפעמון יקרא לכם.': 'Sitting in silence. The bell will call you.', 'להשהות': 'Pause', 'להמשיך': 'Resume',
    'שעון מדיטציה': 'Meditation timer', 'שאיפה': 'Breathe in', 'עצירה': 'Hold', 'נשיפה': 'Breathe out',
    'סיימתם. הישארו עוד רגע עם השקט לפני שאתם קמים.': 'You are done. Stay a moment longer in the quiet before you get up.', 'סיום': 'Done',
    'משך בדקות': 'Duration in minutes', 'פעמון לפתיחה, שקט, ופעמון מיוחד לסיום.': 'An opening bell, silence, and a special bell to close.', 'פעמון ביניים': 'Interval bell',
    'בלי': 'None', 'כל דקה': 'Every minute', 'כל 3 דקות': 'Every 3 min', 'כל 5 דקות': 'Every 5 min', 'כל 10 דקות': 'Every 10 min', 'להתחיל לשבת': 'Begin sitting',
    'השאירו את המסך דולק. נעילה של הטלפון עלולה להשתיק את הפעמון.': 'Keep the screen on. Locking the phone may silence the bell.',
    'הקלטה בקול שלכם': 'Record your voice', 'בוחרים מדיטציה וקוראים שורה אחר שורה. את השקט בין השורות האתר מוסיף לבד, לפי הזמן שהמתרגל בוחר.': 'Pick a meditation and read it line by line. The app adds the silences between lines by itself, to fit the time the listener chooses.',
    'הקלטה שתשמרו תהיה זמינה לכל מי שנכנס לאתר.': 'A recording you save will be available to everyone who visits.', 'כרגע הקלטה נשמרת רק במכשיר הזה. שיתוף לכולם עוד לא חובר.': 'For now, recordings are saved only on this device. Sharing with everyone is not connected yet.',
    'הדפדפן הזה לא יודע להקליט': 'This browser cannot record', 'פתחו את האתר ב־Safari או ב־Chrome עדכניים.': 'Open the site in an up-to-date Safari or Chrome.',
    'שבו במקום שקט, קרוב למיקרופון, וקראו לאט ובנחת.': 'Sit somewhere quiet, close to the microphone, and read slowly and calmly.',
    'להקליט': 'Record', 'הקודמת': 'Previous', 'הבאה': 'Next', 'שורה ': 'Line ', ' מתוך ': ' of ', 'להקליט מחדש': 'Record again', 'לשמירה': 'Save',
    'השורה ארוכה מדי. הקליטו אותה שוב, בפחות מדקה וחצי.': 'This line is too long. Record it again, in under a minute and a half.',
    'נשמעת טוב? אפשר לשמוע, להקליט מחדש או להמשיך.': 'Sounds good? You can listen, record again, or continue.', 'לעצור': 'Stop',
    'מקליט. קראו את השורה, ואז לחצו לעצור.': 'Recording. Read the line, then tap Stop.',
    'המיקרופון חסום לאתר הזה. באייפון: הגדרות, Safari, מיקרופון, ובחרו "שאל". או לחצו על אAא בשורת הכתובת, הגדרות האתר, מיקרופון, אפשר. (': 'The microphone is blocked for this site. On iPhone: Settings, Safari, Microphone, choose "Ask". Or tap the aA in the address bar, Website Settings, Microphone, Allow. (',
    'לא נמצא מיקרופון במכשיר. (': 'No microphone was found on this device. (', 'ההקלטה לא התחילה. (': 'Recording did not start. (',
    'השם שיוצג': 'Name to show', 'כתבו שם, כדי שידעו מי מקריא.': 'Enter a name, so people know who is reading.', 'כדי לשתף, סמנו את תיבת ההסכמה.': 'To share, tick the consent box.', 'שומר…': 'Saving…',
    'השמירה לא הצליחה. בדקו את החיבור או את המקום הפנוי ונסו שוב.': 'Saving failed. Check your connection or free space and try again.', 'לשתף את ההקלטה': 'Share the recording', 'לשמור במכשיר': 'Save on this device',
    'ההקלטה מוכנה': 'Your recording is ready', ' שורות בקולכם.': ' lines in your voice.', 'שם המקריא': 'Reader name',
    'אני מסכים שכל מי שנכנס לאתר יוכל לשמוע את ההקלטה.': 'I agree that everyone who visits can hear this recording.', 'לצאת? ההקלטה עוד לא נשמרה.': 'Leave? The recording has not been saved.',
    'ימי תרגול בארבעת השבועות האחרונים': 'Practice days in the last four weeks', 'יומן': 'Journal', 'כל נקודת אור היא יום שבו עצרתם.': 'Each point of light is a day you paused.',
    'אחרי המדיטציה הראשונה תידלק כאן נקודת אור.': 'After your first meditation, a point of light will appear here.', 'ימים ברצף': 'Day streak', 'דקות בסך הכול': 'Total minutes', 'ישיבות': 'Sessions',
    'היומן נשמר רק במכשיר הזה.': 'The journal is kept only on this device.',
    'קריינות אוטומטית': 'Automatic narration', 'הקול הכי טבעי שיש במכשיר הזה': 'The most natural voice available on this device', 'בחירת קול': 'Choose a voice', 'לשמוע דוגמה': 'Hear a sample',
    'באייפון אפשר להוריד קול משופר: הגדרות, נגישות, תוכן מדובר, קולות. בכרום ובאדג׳ קולות המקוון של גוגל ושל מיקרוסופט נשמעים אנושיים יותר.': 'On iPhone you can download an Enhanced voice: Settings, Accessibility, Spoken Content, Voices. In Chrome and Edge, the online Google and Microsoft voices sound the most human.',
    'לא נמצא קול בעברית במכשיר הזה. אפשר להקליט בקולכם, או לפתוח את האתר בכרום או באדג׳.': 'No voice was found for this language on this device. You can record your own voice, or open the site in Chrome or Edge.',
    'הקול שלכם, נשמר במכשיר הזה': 'Your own voice, saved on this device',
    'פעמון וצלילי רקע': 'Bell and background sounds', 'ההקלטות נשמרות במכשיר הזה. רק אתם שומעים אותן, אלא אם תבחרו לשלוח.': 'Recordings are saved on this device. Only you can hear them, unless you choose to send one.', 'ההקלטות שלי': 'My recordings', 'כל המדיטציות': 'All meditations', 'הקלטות': 'recordings', 'הוקלט': 'Recorded', 'לסיים את המדיטציה עכשיו?': 'End the meditation now?', '28 הימים האחרונים': 'Last 28 days', 'כל יום שתתרגלו יידלק כאן בעיגול. ': 'Each day you practice lights a circle here. ', 'אין': 'Ayin', 'אַיִן': 'Ayin', 'שם עצם': 'noun', 'היעדר, כלום, שקט בלי מילים.': 'Absence, nothingness, silence without words.', 'בקבלה ובחסידות: המקור הפתוח שממנו הכול נולד.': 'In Kabbalah and Hasidism: the open source from which everything is born.',
    'הורדה ושליחה': 'Download or send',
    'להוריד או לשלוח לחבר': 'Download or send to a friend',
    'להוריד או לשלוח': 'Download or send',
    'ההקלטה נשמרה': 'Your recording is saved',
    'להכין את הקובץ': 'Prepare the file',
    'מכין את הקובץ…': 'Preparing the file…',
    'לא הצלחתי להכין את הקובץ. נסו שוב, או בחרו זמן קצר יותר.': 'The file could not be prepared. Try again, or choose a shorter time.',
    'הקובץ מוכן: ': 'File ready: ',
    ' דקות, ': ' min, ',
    'השליחה לא נפתחה. הורידו את הקובץ וצרפו אותו להודעה.': 'Sharing did not open. Download the file and attach it to a message.',
    'הקובץ יורד. תמצאו אותו בתיקיית ההורדות.': 'Downloading. You will find it in your downloads folder.',
    'לשלוח לחבר': 'Send to a friend',
    'להוריד את הקובץ': 'Download the file',
    'בדפדפן הזה מורידים את הקובץ ומצרפים אותו להודעה, למשל בוואטסאפ.': 'In this browser, download the file and attach it to a message, for example in WhatsApp.',
    'לשמירה בטלפון בוחרים "שמירה בקבצים" בחלון שנפתח.': 'To keep it on your phone, choose "Save to Files" in the window that opens.',
    'לחיצה על "לשלוח לחבר" פותחת את וואטסאפ, מייל וכל אפליקציה אחרת שמותקנת אצלכם.': '"Send to a friend" opens WhatsApp, mail and the other apps on your device.',
    'כאן מכינים קובץ שמע אחד, עם הקול שלכם, השקט בין השורות והפעמונים. החבר פשוט לוחץ ומקשיב, בלי להיכנס לאתר.': 'This makes one audio file with your voice, the silences between lines and the bells. Your friend just taps play, no need to visit the site.',
    'למדיטציה עצמה': 'Go to the meditation',
    'מילים': 'Words',
    'שיר': 'Poem',
    'כתיבה חופשית': 'Free writing',
    'איזו מילה אחת מתאימה לרגע הזה?': 'Which single word fits this moment?',
    'שלוש מילים על איך אתם מרגישים עכשיו.': 'Three words about how you feel right now.',
    'מילה שרציתם לשמוע, ומילה שרציתם להניח.': 'A word you wanted to hear, and a word you wanted to set down.',
    'כתבו כמה שורות על מה שעלה, בלי חרוזים ובלי לתקן.': 'Write a few lines about what came up, no rhymes, no fixing.',
    'שיר קצר על הנשימה, או על השקט שנשאר.': 'A short poem about the breath, or the quiet that remains.',
    'התחילו במשפט "עכשיו אני..." והמשיכו.': 'Start with "Right now I am..." and keep going.',
    'מה עלה בכם במדיטציה? כתבו בלי לעצור ובלי לתקן.': 'What came up during the meditation? Write without stopping or fixing.',
    'מה הרגשתם בגוף, ומה עבר בראש?': 'What did you feel in your body, and what passed through your mind?',
    'מכתב קצר לעצמכם, להיום.': 'A short letter to yourself, for today.',
    'הכתיבה שלכם': 'Your writing',
    'כותבים כאן…': 'Write here…',
    'סוג הכתיבה': 'Type of writing',
    'נשמר במכשיר הזה': 'Saved on this device',
    'הועתק, אפשר להדביק בכל מקום': 'Copied, you can paste it anywhere',
    'לא הצלחתי להעתיק': 'Could not copy',
    'מה עלה?': 'What came up?',
    'אחרי: ': 'After: ',
    'רעיון אחר': 'Another idea',
    'לשתף': 'Share',
    'להעתיק לשיתוף': 'Copy to share',
    'סיום': 'Done',
    'למחוק': 'Delete',
    'למחוק את הכתיבה הזו?': 'Delete this writing?',
    'אחרי מדיטציה אפשר לכתוב כאן מילים, שיר או כל מה שעלה. זה נשמר רק אצלכם.': 'After a meditation you can write words, a poem, or whatever came up. It stays only with you.',
    'כתיבה חדשה': 'New writing',
    'הכתיבה שלי': 'My writing',
    'לכתוב מה עלה': 'Write what came up',
    'תרגולים עדינים שמתחילים מהגוף. הם לא תחליף לטיפול. אם משהו מציף, אפשר לעצור בכל רגע, לפקוח עיניים ולהסתכל בחדר.': 'Gentle practices that start from the body. They are not a substitute for therapy. If anything feels overwhelming, you can stop at any time, open your eyes and look around the room.',
    'גפן': 'Gefen', 'נהר': 'Nahar', 'קול נשי רגוע, מוקלט מראש': 'A calm female voice, pre-recorded', 'קול גברי רגוע, מוקלט מראש': 'A calm male voice, pre-recorded',
    'רגע קטן של שקט. כמה דקות לעצמך?': 'A little moment of quiet. A few minutes for yourself?',
    'השעה שבחרתם: ': 'Your chosen time: ',
    'בחרו שעה והגדירו אותה גם בטלפון. אחרי השמירה, הטלפון יזכיר לכם גם כשהאתר סגור.': 'Pick a time and set it on your phone too. Once saved, your phone can remind you even when Ayin is closed.',
    'אייפון / אייפד': 'iPhone / iPad',
    'פתחו את ״תזכורות״, הוסיפו תזכורת למדיטציה, בחרו תאריך ושעה והגדירו חזרה בכל יום.': 'Open Reminders, add a meditation reminder, choose a date and time, and set it to repeat daily.',
    'ביומן Google צרו אירוע למדיטציה בשעה שבחרתם. בחרו חזרה בכל יום, הוסיפו התראה בזמן האירוע ושמרו.': 'In Google Calendar, create a meditation event at your chosen time. Set it to repeat daily, add a notification for when it starts, and save.',
    'כדי לשנות או לבטל את התזכורת, חזרו לאפליקציה שבה שמרתם אותה. אם לא מתקבלת התראה, בדקו שההתראות שלה מופעלות.': 'To edit or cancel, go back to the app where you saved the reminder. If you do not get an alert, check that notifications for that app are on.',
    'תזכורת יומית': 'Daily reminder', 'כבויה': 'Off', 'פעילה': 'On', 'שעת התזכורת': 'Reminder time', 'רגע של שקט מחכה לך': 'A quiet moment is waiting for you', 'התזכורת נקבעה לשעה ': 'Reminder set for ', 'התזכורת בוטלה.': 'Reminder turned off.', 'לא הצלחתי לקבוע תזכורת. אשרו התראות בהגדרות המכשיר.': 'Could not set the reminder. Allow notifications in your device settings.',
    'קול מובנה': 'Built-in voice', 'קול נשי': 'Female voice', 'קול גברי': 'Male voice', 'מדריך מוקלט מראש, קול עצבי רגוע': 'A pre-recorded guide with a calm neural voice', 'קול עצבי שנשמע אנושי, בלי הגדרות': 'A human-sounding voice, no setup', 'לא הצלחתי לטעון את הקול. בדקו חיבור לאינטרנט, או בחרו קול אחר.': 'Could not load the voice. Check your connection or pick another voice.',
    'קול של גוגל': 'Google voice', 'קול של גוגל (איכות גבוהה)': 'Google voice (high quality)', 'קול עצבי שנשמע אנושי': 'A neural voice that sounds human', 'דורש מפתח חינמי, פעם אחת': 'Needs a free key, set up once',
    'מפתח API של גוגל': 'Google API key', 'כדי לשמוע קול עצבי של גוגל צריך מפתח API של Google Cloud עם Text-to-Speech. המפתח נשמר רק במכשיר הזה, ולא נשלח לשום מקום חוץ מגוגל.': 'To hear a Google neural voice you need a Google Cloud API key with Text-to-Speech enabled. The key is kept only on this device and is sent nowhere except to Google.',
    'לפתוח את Google Cloud': 'Open Google Cloud', 'לשמור מפתח': 'Save key', 'טוען קולות…': 'Loading voices…', 'אישה': 'Female', 'גבר': 'Male', 'מכין דוגמה…': 'Preparing a sample…', 'מכין את הקול…': 'Preparing the voice…', 'להסיר את המפתח': 'Remove the key',
    'גוגל דחתה את המפתח. בדקו שה-API של Text-to-Speech פעיל ושהמפתח מתאים לו.': 'Google rejected the key. Check that the Text-to-Speech API is enabled and that the key allows it.', 'לא הצלחתי להתחבר לגוגל. בדקו את החיבור ונסו שוב.': 'Could not reach Google. Check your connection and try again.',
    /* audio.js */
    'קערה טיבטית': 'Singing bowl', 'פעמון מקדש': 'Temple bell', 'פעמוני רוח': 'Wind chimes', 'מפל': 'Waterfall', 'גלי ים': 'Ocean waves', 'יער, נחל וציפורים': 'Forest, stream and birds', 'גשם קל': 'Light rain', 'יוגה רגישה לטראומה': 'Trauma-sensitive yoga', 'תרגולים בשפה של הזמנה ובחירה, בהשראת יוגה רגישה לטראומה. הם לא תחליף לטיפול. אפשר לעצור בכל רגע, לפקוח עיניים, לזוז או לצאת מהחדר.': 'Practices in the language of invitation and choice, inspired by trauma-sensitive yoga. They are not a substitute for therapy. You can stop at any moment, open your eyes, move or leave the room.', 'גונג': 'Gong', 'הרמוניום': 'Harmonium', 'גלים מקרוב': 'Close waves', 'צרצרי לילה': 'Night crickets', 'הוואי: ציפורים וגשם': 'Hawaii: birds and rain', "ג'ונגל": 'Jungle', 'גשם': 'Rain', 'גלים': 'Waves', 'נחל': 'Stream',
    'רוח': 'Wind', 'מדורה': 'Campfire', 'לילה': 'Night', 'ציפורים': 'Birds', 'בורדון': 'Drone', 'שקט': 'Silence',
    /* index.html */
    'בית': 'Home', 'שעון': 'Timer', 'הקלטה': 'Record', 'ניווט': 'Navigation', 'מעבר בין מצב בהיר לכהה': 'Switch between light and dark',
    'אַיִן · מדיטציות מודרכות': 'Ayin · Guided meditations', 'מקום שקט להאט בו: מדיטציות מודרכות בעברית, הקלטה בקול שלכם, שעון ופעמון.': 'A quiet place to slow down: guided meditations, record your own voice, a timer and a bell.',
    'מקום שקט להאט בו.': 'A quiet place to slow down.',
    'הכול': 'All', 'הדרכה מלאה וארוכה': 'Full, long guidance', 'הדרכה קצרה ואוורירית': 'Short, airy guidance', 'סוג ההדרכה': 'Guidance type',
    'מה זה מדיטציה? הסבר קצר': 'What is meditation? A short guide',
    'מה זה מדיטציה?': 'What is meditation?',
    'תרגול פשוט של לשים לב: לנשימה, לגוף, לקולות או למילים של המדריך, ולחזור לשם בכל פעם שהמחשבה נודדת. לא מנסים להפסיק לחשוב ולא "להצליח". החזרה עצמה היא התרגול.': 'A simple practice of paying attention: to the breath, the body, sounds or the guide\'s words, and returning there each time the mind wanders. You are not trying to stop thinking or to "succeed". The returning is the practice.',
    'ואיך אומרים את זה בעברית?': 'And how do you say it in Hebrew?',
    'המילה "מדיטציה" היא הנפוצה. מילים קרובות בעברית: התבוננות, הרהור וישוב הדעת. במסורת היהודית והחסידית מדברים גם על התבודדות והשתוות.': 'The common word is "meditatsia" (מדיטציה). Close Hebrew words are hitbonenut (contemplation), hirhur (reflection) and yishuv hada\'at (settling the mind). Jewish and Hasidic tradition also speaks of hitbodedut (solitary time) and hishtavut (equanimity).',
    'למה זה טוב?': 'Why is it good?',
    'אנשים רבים מספרים על יותר רוגע, שינה טובה יותר, ריכוז, ויכולת לשים לב לרגשות לפני שהם משתלטים. מחקרים מצביעים על ירידה בלחץ אצל מי שמתרגל באופן קבוע. זה לא תחליף לטיפול רפואי או נפשי.': 'Many people report more calm, better sleep, focus, and noticing feelings before they take over. Studies point to lower stress in people who practice regularly. It is not a substitute for medical or mental health care.',
    'איך מתכוננים?': 'How do you prepare?',
    'מקום שקט ככל האפשר, ישיבה או שכיבה נוחה, גב ישר בלי מאמץ, עיניים עצומות או מבט מושפל. מעבירים את הטלפון למצב שקט, ואפשר להשתמש באוזניות. בהתחלה 3 עד 5 דקות מספיקות.': 'A place as quiet as possible, a comfortable seat or lying down, a straight back without strain, eyes closed or lowered. Put your phone on silent; headphones are fine. At first, 3 to 5 minutes is enough.',
    'מה חשוב לדעת?': 'What is worth knowing?',
    'מחשבות יעלו, וזה בסדר גמור. עדיף מעט כל יום מהרבה לעיתים רחוקות. אם משהו מציף או לא נעים, אפשר לעצור בכל רגע, לפקוח עיניים ולהסתכל בחדר. לא מתרגלים תוך כדי נהיגה או פעולה שדורשת ערנות.': 'Thoughts will come, and that is perfectly fine. A little every day beats a lot once in a while. If something feels overwhelming or unpleasant, you can stop at any moment, open your eyes and look around the room. Do not practice while driving or doing anything that needs alertness.', 'הנדפן': 'Handpan', 'להוסיף ליומן (אייפון, מק, אאוטלוק)': 'Add to calendar (iPhone, Mac, Outlook)', 'להוסיף ליומן Google': 'Add to Google Calendar', 'האירוע חוזר בכל יום ומקפיץ התראה בשעה שבחרתם.': 'The event repeats every day and alerts you at the time you chose.', 'זמן למדיטציה': 'Time to meditate', 'מכין את המדיטציה…': 'Preparing your meditation…', 'אפשר לנעול את הטלפון או לעבור לאפליקציה אחרת. המדיטציה והפעמונים ממשיכים להתנגן.': 'You can lock your phone or switch to another app. The meditation and bells keep playing.', 'קול המכשיר שלכם, זמין לכל מדיטציה': 'Your device voice, available for every meditation',
    'תרגולים בהשראת מחקר על חמלה עצמית וביקורת עצמית. הם לא תחליף לטיפול. אם זה יותר מדי, אפשר לעצור בכל רגע.': 'Practices inspired by research on self-compassion and self-criticism. They are not a substitute for therapy. If it is too much, you can stop at any moment.',
    'אם עברתם ילדות פוגעת או טראומה, או אם אתם בתקופה קשה, עדיף לעשות את התרגול הזה יחד עם איש או אשת טיפול.': 'If you had a hurtful childhood or trauma, or are going through a hard time, it is better to do this practice together with a therapist.',
    'זה תרגול שעושים בלב. אחרי כל שאלה יש שתיקה: חזרו על המילים בשקט, בלי לומר אותן בקול, כמה פעמים שמתאים לכם.': 'This practice is done silently. After each question there is a pause: repeat the words quietly within, not out loud, as many times as suits you.',
    'כתבו לי': 'Write to me', 'תודה': 'Thank you', 'מה אהבתי': 'What I liked', 'מה פחות אהבתי': 'What I liked less', 'מה חסר לי': 'What is missing', 'אחר': 'Other', 'ההודעה שלכם': 'Your message', 'שם (לא חובה)': 'Name (optional)', 'כתבו כמה מילים קודם.': 'Write a few words first.', 'תודה, רעיון, מה אהבתם ומה פחות. ההודעה נשלחת אליי בוואטסאפ.': 'A thank you, an idea, what you liked and what you did not. The message is sent to me on WhatsApp.', 'סוג ההודעה': 'Message type', 'לשלוח בוואטסאפ': 'Send on WhatsApp', 'פותח את וואטסאפ. שם לוחצים על שליחה.': 'Opening WhatsApp. Tap send there.', 'להעתיק את ההודעה': 'Copy the message', 'ההודעה הועתקה.': 'Message copied.', 'לא הצלחתי להעתיק.': 'Could not copy.'
  };
  window.LANG = lang;
  window.T = function (s) { return lang === 'en' && EN[s] !== undefined ? EN[s] : s; };
  window.setLang = function (l) {
    try { var p = JSON.parse(localStorage.getItem('kd.prefs') || '{}') || {}; p.lang = l; localStorage.setItem('kd.prefs', JSON.stringify(p)); } catch (e) {}
    location.reload();
  };
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'en' ? 'ltr' : 'rtl';
  window.applyLang = function () {
    if (lang !== 'en') return;
    var M = window.MEDITATIONS_EN || {};
    (window.MEDITATIONS || []).forEach(function (m) {
      var e = M[m.id]; if (!e) return;
      m.name = e[0]; m.sub = e[1];
      m.lines = m.lines.map(function (l, i) { return [e[2][i] !== undefined ? e[2][i] : l[0], l[1]]; });
    });
    var C = window.CATEGORIES_EN || {};
    window.CATEGORIES = (window.CATEGORIES || []).map(function (c) { return [c[0], C[c[0]] || c[1]]; });
  };
})();
