/* חיפוש לפי נושא: כותבים מילה כמו "ריכוז" או "עייפות", ומקבלים את המדיטציות שמתאימות.
   הקובץ עומד בפני עצמו: מילון הנושאים, הדירוג, ושורת החיפוש עצמה. */
window.AyinSearch = (function () {
  'use strict';

  /* מתי כל מדיטציה מתאימה: המילים שבגללן כדאי למצוא אותה, בעברית ובאנגלית.
     השם והתיאור של כל מדיטציה מחפשים מעצמם; כאן מוסיפים את מה שלא כתוב בהם. */
  var TOPICS = {
    'breathing': 'נשימה נשימות לנשום breathing breath ריכוז focus הרגעה calm להתחיל start בסיסי concentration',
    'body-scan': 'סריקת גוף body scan גוף body הרפיה relaxation מתח stress כאב pain שינה sleep להרגע unwind',
    mindfulness: 'מיינדפולנס קשיבות mindfulness נוכחות presence מחשבות thoughts רגע נוכח',
    'loving-kindness': 'חמלה compassion אהבה love לב heart ברכה blessing נתינה giving בדידות loneliness זוגיות partner כעס anger חברות friendship עצב sadness',
    sleep: 'שינה sleep להירדם נדודי שינה insomnia לילה night עייפות tired עייף להרדם',
    'relax': 'הרפיה relaxation מתח stress שרירים muscles עייפות fatigue שחרור release כאב pain לשחרר שחיקה burnout',
    thanks: 'תודה gratitude הכרת תודה אופטימיות optimism מצב רוח mood דיכאון depression שפע abundance',
    compass: 'כיוון direction ערכים values בלבול confusion החלטה decision משמעות meaning',
    infinite: 'אינסוף infinity רוחני spiritual התעלות מרחב space קבלה acceptance',
    'quiet': 'מחשבות טורדנות ראש עמוס busy mind חרדה anxiety עומס overload להשתיק שקט quiet שחיקה burnout',
    accept: 'קבלה עצמית self-acceptance ביקורת עצמית self-criticism ערך עצמי self-worth בושה shame שנאה עצמית',
    'pause3': 'הפסקה break קצר short שלוש דקות עבודה work אמצע היום midday להתאפס reset concentration שחיקה burnout',
    'morning': 'בוקר morning התחלה start אנרגיה energy לקום waking שחיקה burnout',
    grounding: 'קרקוע grounding חרדה anxiety התקף חרדה panic חמישה חושים senses להתאפס דיסוציאציה ניתוק',
    'box': 'נשימת קופסה box breathing ריכוז focus לחץ stress חרדה anxiety ויסות regulation עצבנות עצבני irritation concentration',
    '478': 'נשימה לשינה 478 שינה sleep להירדם לחץ stress עצבנות nervousness הרגעה עצבנות עצבני irritation',
    'breathcount': 'ספירת נשימות counting ריכוז focus קשב attention לימודים study מבחן exam concentration',
    'walking': 'הליכה walking תנועה movement בחוץ outside עצבנות restlessness אי שקט עצבנות ריצה running ספורט sport',
    eating: 'אכילה eating אוכל food אכילה רגשית emotional eating מודעות awareness',
    shoulders: 'צוואר neck כתפיים shoulders כאב pain מסך screen מחשב computer יציבה posture',
    pmr: 'כיווץ ושחרור הרפיית שרירים progressive muscle relaxation מתח שרירים כאב שינה',
    safe: 'מקום בטוח safe place ביטחון safety חרדה פחד fear דמיון imagination',
    beach: 'חוף beach ים sea חופש freedom הרפיה דמיון',
    forest: 'יער forest טבע nature הליכה הרפיה',
    mountain: 'הר mountain יציבות stability ביטחון חוסן resilience',
    stars: 'כוכבים stars לילה night שינה פליאה wonder',
    closeday: 'סוף יום end of day ערב evening סיכום review שינה לילה',
    'anxiety': 'חרדה anxiety לחץ stress דופק heart racing התקף חרדה panic פחד עצבנות עצבנות עצבני irritation',
    'anger': 'כעס anger עצבים עצבנות irritation רוגז להתפוצץ סבלנות patience מריבה עצבנות עצבני irritation זוגיות partner',
    'forgive': 'סליחה forgiveness מחילה טינה resentment כאב שחרור הורים parents זוגיות כעס anger חברות friendship',
    'hard': 'קושי difficulty עצב sadness אבל grief בכי crying כאב רגשי געגוע longing זוגיות partner כעס anger עצב sadness',
    'work': 'ריכוז focus עבודה work לימודים study מבחן exam משימה task פרודוקטיביות concentration',
    open: 'יצירתיות creativity כתיבה writing חסימה block רעיונות ideas',
    'lunch': 'הפסקה break צהריים noon אנרגיה energy עייפות שחיקה burnout',
    'talk': 'שיחה קשה difficult conversation ויכוח argument הכנה preparation שיחה זוגיות partner כעס anger חברות friendship',
    decision: 'החלטה decision התלבטות בחירה choice בלבול',
    intention: 'כוונה intention מטרה goal בוקר התכוונות',
    'listen': 'הקשבה listening שיחה חברות friendship חברים friends קשרים relationship נוכחות זוגיות partner',
    'space': 'גבולות boundaries מרחב אישי קשרים תלות independence חברות זוגיות partner',
    steady: 'ביטחון עצמי confidence ראיון interview הופעה performance אירוע מתח',
    cloud: 'קבלה מרחק מחשבות רוגע',
    between: 'נשימה ריכוז עדינות שקט',
    'release': 'שחרור letting go מטען burden עבר past סליחה געגוע longing',
    'hope': 'תקווה hope דיכאון depression עצב אפור מוטיבציה motivation געגוע longing',
    countdown: 'ספירה לאחור שינה sleep להירדם לילה',
    'sounds': 'צלילים sounds הקשבה ריכוז שקט concentration',
    'compassion': 'חמלה compassion לב נשימה טוב לב kindness בדידות loneliness כעס anger חברות friendship אהבה love',
    'scan-kind': 'סריקת גוף חמלה גוף טוב לב אהבה love',
    'transit': 'נסיעה commute תחבורה אוטובוס רכבת המתנה waiting ריצה running ספורט sport',
    chore: 'מטלות chores בית כלים כביסה שגרה routine',
    intro: 'התחלה beginners מתחילים מה זה מדיטציה ראשון',
    'som-orient': 'התמצאות orientation חרדה דיסוציאציה ביטחון טראומה trauma',
    'som-feet': 'עיגון anchoring קרקוע רגליים feet יציבות',
    'som-hug': 'חיבוק עצמי self hug נחמה comfort בדידות loneliness מגע touch געגוע longing טראומה trauma',
    'som-shake': 'ניעור shaking אנרגיה אי שקט עצבנות שחרור עצבנות עצבני irritation ריצה running ספורט sport',
    'som-hum': 'פזמום humming נשיפה הרגעה לחץ רטט עצבנות עצבני irritation',
    'som-pend': 'ויסות regulation בין נוח למתוח',
    'som-sense': 'תחושה sensation הקשבה לגוף מיפוי',
    'long-sleep': 'שינה sleep ארוך long להירדם',
    'long-kind': 'חמלה compassion ארוך long הורים parents בדידות loneliness אהבה love',
    'long-sit': 'ישיבה שקט ארוך long ריכוז concentration',
    'long-body': 'סריקת גוף ארוך long',
    'long-inner': 'פנימי שאלה ארוך long',
    'long-som': 'סומטי ארוך long טראומה trauma',
    'long-release': 'מתח שחרור ארוך long כאב',
    'ab-grat': 'תודה gratitude שפע abundance שחיקה burnout כסף money',
    'ab-life': 'שפע עתיד דמיון תקווה abundance',
    'ab-money': 'כסף money פרנסה income חרדת כסף שפע',
    'ab-worth': 'ראויים לקבל ערך עצמי אשמה guilt קבלה כסף money פרנסה אהבה love',
    'ab-flow': 'נתינה וקבלה giving receiving שפע חברות בדידות loneliness',
    'ab-morning': 'בוקר שפע תודה',
    'tsy-arrive': 'עדינות התמצאות בחירה טראומה trauma טראומה trauma',
    'tsy-anchor': 'עוגן עיגון בחירה טראומה trauma',
    'tsy-choice': 'בחירה שליטה control טראומה trauma',
    'tsy-hands': 'מגע ידיים טראומה trauma',
    'tsy-rhythm': 'קצב rhythm גוף טראומה trauma',
    'tsy-slow': 'לאט slow לחץ טראומה trauma',
    'tsy-rest': 'מנוחה rest עייפות שחיקה burnout טראומה trauma',
    'tsy-space': 'מרחב גבולות טראומה trauma',
    'anapana': 'נשימה ריכוז קשב concentration',
    'anapana-short': 'נשימה קצר ריכוז',
    'worth-critic': 'ביקורת עצמית קול מבקר inner critic ערך עצמי אשמה בושה',
    'worth-child': 'ילד פנימי inner child ילדות childhood ריפוי healing עבר'
  };

  var FIN = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
  var PRE = ['וכש', 'כשה', 'שב', 'מב', 'מה', 'לה', 'בה', 'כש', 'ש', 'ב', 'ל', 'מ', 'ה', 'ו', 'כ', 'י'];
  var SUF = ['יות', 'ים', 'ות', 'ית', 'ה', 'י', 'ing', 'ed', 'es', 's'];

  /* אותיות סופיות, ניקוד וסימנים יורדים, כדי ש"שינה" ו"לשינה" ייפגשו */
  function norm(s) {
    return String(s || '').toLowerCase()
      .replace(/[\u0591-\u05c7]/g, '')
      .replace(/[ךםןףץ]/g, function (c) { return FIN[c]; })
      .replace(/[^0-9a-z\u05d0-\u05ea]+/g, ' ')
      .replace(/^\s+|\s+$/g, '');
  }

  /* צורות אפשריות של מילה: כמו שהיא, בלי אות שימוש בהתחלה, בלי סיומת */
  function variants(w) {
    var seen = {}, cur = [w], out = [];
    seen[w] = 1; out.push(w);
    for (var round = 0; round < 2; round++) {
      var next = [];
      cur.forEach(function (x) {
        PRE.forEach(function (p) {
          var y = x.slice(p.length);
          if (x.length - p.length >= 3 && x.slice(0, p.length) === p && !seen[y]) { seen[y] = 1; out.push(y); next.push(y); }
        });
        SUF.forEach(function (p) {
          var y = x.slice(0, x.length - p.length);
          if (x.length - p.length >= 3 && x.slice(-p.length) === p && !seen[y]) { seen[y] = 1; out.push(y); next.push(y); }
        });
      });
      cur = next;
    }
    return out;
  }

  /* כמה טוב הזוג דומה: אותה מילה, תחילת מילה, או אותו שורש באמצע.
     מילה זהה שווה את כל המשקל; התחלת מילה חלק ממנו, כדי ש"מתח" לא ימצא את "מתחילים". */
  function alike(a, b) {
    if (a === b) return 1;
    if (a.length < 4 || b.length < 4) return 0;
    if (a.indexOf(b) === 0 || b.indexOf(a) === 0) return .6;
    if (a.indexOf(b) > 0 || b.indexOf(a) > 0) return .35;
    return 0;
  }

  /* אינדקס לכל מדיטציה, מחושב פעם אחת ונשמר */
  var CACHE = typeof WeakMap === 'function' ? new WeakMap() : null;
  function index(m) {
    var hit = CACHE && CACHE.get(m);
    if (hit) return hit;
    var fields = [];
    function add(text, weight) {
      norm(text).split(' ').forEach(function (w) {
        if (w.length > 1) fields.push({ w: w, v: variants(w), wt: weight });
      });
    }
    add(m.name, 8);
    add(TOPICS[m.id] || '', 6);
    add(m.sub, 4);
    (m.lines || []).forEach(function (l) { add(l[0], 1); });
    var rec = { fields: fields, name: norm(m.name), sub: norm(m.sub) };
    if (CACHE) CACHE.set(m, rec);
    return rec;
  }

  function score(m, query) {
    var rec = index(m), toks = query.split(' ').filter(function (t) { return t.length > 1; });
    if (!toks.length) return 0;
    var total = 0, hit = 0;
    toks.forEach(function (t) {
      var vs = variants(t), best = 0;
      for (var i = 0; i < rec.fields.length && best < rec.fields[i].wt; i++) {
        var f = rec.fields[i], fit = 0;
        for (var j = 0; j < vs.length; j++) {
          for (var k = 0; k < f.v.length; k++) {
            var q = alike(f.v[k], vs[j]);
            if (q > fit) fit = q;
            if (fit === 1) break;
          }
          if (fit === 1) break;
        }
        if (f.wt * fit > best) best = f.wt * fit;
      }
      if (best) { total += best; hit++; }
    });
    if (!hit) return 0;
    /* כל מילות החיפוש יחד עדיפות, אבל מילה אחת שנתפסה כבר מצדיקה מקום ברשימה */
    var s = total * (hit / toks.length) * (hit / toks.length);
    if (rec.name === query) s += 60;
    else if (rec.name.indexOf(query) === 0) s += 40;
    else if (rec.sub.indexOf(query) === 0) s += 10;
    return s;
  }

  function find(q, meds, order) {
    var query = norm(q);
    if (!query) return [];
    var pos = {};
    (order || []).forEach(function (m, i) { pos[m.id] = i; });
    var scored = [];
    (meds || []).forEach(function (m) {
      var s = score(m, query);
      if (s >= 2) scored.push({ m: m, s: s, p: pos[m.id] === undefined ? 999 : pos[m.id] });
    });
    scored.sort(function (a, b) { return b.s - a.s || a.p - b.p; });
    return scored.slice(0, 10).map(function (x) { return x.m; });
  }

  /* שורת החיפוש עצמה */
  function ui(o) {
    var en = window.LANG === 'en';
    function L(he, tx) { return en ? tx : he; }

    var input = document.createElement('input');
    input.type = 'search';
    input.id = 'find-q';
    input.className = 'find-input';
    input.setAttribute('autocomplete', 'off');
    input.setAttribute('dir', 'auto');
    input.setAttribute('autocapitalize', 'off');
    input.setAttribute('spellcheck', 'false');
    input.setAttribute('enterkeyhint', 'search');
    input.setAttribute('placeholder', L('ריכוז, עייפות, מתח, עצבנות…', 'focus, tired, stress, nervous…'));

    var clear = document.createElement('button');
    clear.type = 'button';
    clear.className = 'find-clear';
    clear.hidden = true;
    clear.setAttribute('aria-label', L('ניקוי החיפוש', 'Clear the search'));
    clear.textContent = '✕';

    var field = document.createElement('div');
    field.className = 'find-field';
    field.innerHTML = '<svg class="find-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.4"/><path d="M15.6 15.6 20 20"/></svg>';
    field.append(input, clear);

    var label = document.createElement('label');
    label.className = 'find-label';
    label.setAttribute('for', 'find-q');
    label.textContent = L('חיפוש לפי נושא', 'Search by topic');

    var status = document.createElement('p');
    status.className = 'find-status';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    status.hidden = true;

    var wrap = document.createElement('div');
    wrap.className = 'find';
    wrap.setAttribute('role', 'search');
    wrap.append(label, field, status);

    var results = [];
    function run() {
      var q = input.value.trim();
      clear.hidden = !q;
      wrap.classList.toggle('find-on', !!q);
      results = q ? (o.onQuery(q) || []) : (o.onQuery('') || []);
      if (!q) { status.hidden = true; status.textContent = ''; return; }
      status.hidden = false;
      status.textContent = results.length
        ? (en ? (results.length === 1 ? 'One meditation' : results.length + ' meditations') : (results.length === 1 ? 'מדיטציה אחת' : results.length + ' מדיטציות'))
        : L('לא מצאתי משהו מתאים ל־' + q + '. נסו מילה אחרת, כמו ריכוז, שינה או מתח.',
            'Nothing matched “' + q + '”. Try another word, like focus, sleep or stress.');
    }
    input.addEventListener('input', run);
    input.addEventListener('search', run);
    clear.addEventListener('click', function () { input.value = ''; run(); input.focus(); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && results.length) { e.preventDefault(); if (o.onOpen) o.onOpen(results[0]); }
      if (e.key === 'Escape' && input.value) { e.preventDefault(); input.value = ''; run(); }
    });
    return wrap;
  }

  return { find: find, ui: ui };
})();
