(function () {
  'use strict';
  if (window.applyLang) window.applyLang();
  var MEDS = window.MEDITATIONS;
  function rid(m) { return window.LANG === 'en' ? m.id + '@en' : m.id; }
  var LOC = window.LANG === 'en' ? 'en-US' : 'he-IL';
  var view = document.getElementById('view'), layer = document.getElementById('layer');

  /* ---------- כלים ---------- */
  function h(tag, attrs) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) continue;
      if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
      else if (k === 'html') e.innerHTML = v;
      else if (k === 'hue') e.style.setProperty('--hue', v);
      else e.setAttribute(k, v === true ? '' : v);
    }
    for (var i = 2; i < arguments.length; i++) [].concat(arguments[i]).forEach(function (c) {
      if (c !== null && c !== undefined && c !== false) e.append(c);
    });
    return e;
  }
  function read(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch (e) { return fallback; } }
  function write(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} }
  function med(id) { return MEDS.filter(function (m) { return m.id === id; })[0]; }
  function clock(s) { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  function mins(n) { return n === 1 ? T('דקה') : n + T(' דקות'); }

  var prefs = Object.assign({ bell: 'bowl', ambient: 'none', volume: .5, minutes: 10, interval: 0, cat: 'all', guide: 'all' }, read('kd.prefs', {}));
  /* הפעמונים והשמירה לשימוש בלי רשת נטענים רק אחרי שהעיצוב כבר על המסך (או ברגע שנוגעים במסך) */
  function loadBells() { if (window.Sound && Sound.loadBells) Sound.loadBells(); }
  addEventListener('pointerdown', loadBells, { once: true, passive: true });
  function afterDesign(fn, ms) { var go = function () { setTimeout(fn, ms); }; if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true }); }
  afterDesign(loadBells, 1200);
  if (!Array.isArray(prefs.ambient)) prefs.ambient = prefs.ambient && prefs.ambient !== 'none' ? [prefs.ambient] : [];
  /* הנדפן הוסר: מנקים אותו מהבחירות השמורות */
  var okAmb = Object.keys(Sound.AMBIENTS);
  if (prefs.ambient.some(function (x) { return okAmb.indexOf(x) < 0; })) { prefs.ambient = prefs.ambient.filter(function (x) { return okAmb.indexOf(x) >= 0; }); write('kd.prefs', prefs); }
  function setPref(k, v) { prefs[k] = v; write('kd.prefs', prefs); }

  function chips(options, current, onPick, label) {
    var row = h('div', { class: 'chips', role: 'group', 'aria-label': label });
    options.forEach(function (o) {
      var b = h('button', { type: 'button', 'aria-pressed': String(o[0] === current), onclick: function () {
        [].forEach.call(row.children, function (x) { x.setAttribute('aria-pressed', 'false'); });
        b.setAttribute('aria-pressed', 'true'); onPick(o[0]);
      } }, o[1]);
      row.append(b);
    });
    return row;
  }
  function soundControls() {
    var preview = null, previewTimer = 0;
    function stopPreview() { clearTimeout(previewTimer); if (preview) { preview.stop(); preview = null; } }
    var bells = Object.keys(Sound.BELLS).map(function (k) { return [k, Sound.BELLS[k].name]; });
    var row = h('div', { class: 'chips', role: 'group', 'aria-label': T('צלילי רקע') });
    Object.keys(Sound.AMBIENTS).forEach(function (k) {
      var b = h('button', { type: 'button', 'aria-pressed': String(prefs.ambient.indexOf(k) >= 0), onclick: function () {
        var on = prefs.ambient.indexOf(k) < 0;
        setPref('ambient', on ? prefs.ambient.concat(k) : prefs.ambient.filter(function (x) { return x !== k; }));
        b.setAttribute('aria-pressed', String(on));
        stopPreview(); preview = Sound.ambient(prefs.ambient, prefs.volume); previewTimer = setTimeout(stopPreview, 7000);
      } }, Sound.AMBIENTS[k]);
      row.append(b);
    });
    return [
      h('h3', {}, T('פעמון')),
      chips(bells, prefs.bell, function (v) { setPref('bell', v); Sound.bell(v, 0, 'preview'); }, T('סוג הפעמון')),
      h('button', { type: 'button', class: 'link', onclick: function () { Sound.bell(prefs.bell, 0, 'endpreview'); } }, T('לשמוע את פעמון הסיום')),
      h('h3', {}, T('צלילי רקע (אפשר לערבב)')), row,
      h('label', { class: 'range' }, T('עוצמת הרקע'), h('input', { type: 'range', min: '0', max: '1', step: '.05', value: prefs.volume, 'aria-label': T('עוצמת הרקע'), oninput: function (e) {
        setPref('volume', +e.target.value); if (preview) preview.volume(prefs.volume);
      } }))
    ];
  }

  /* ---------- שכבה (גיליון, נגן, אולפן) ---------- */
  var cleanup = null;
  function openLayer(cls, hue, children) {
    if (cleanup) { cleanup(); cleanup = null; }
    layer.className = 'layer ' + cls; layer.style.setProperty('--hue', hue);
    layer.innerHTML = ''; layer.append.apply(layer, children); layer.hidden = false; layer.scrollTop = 0;
    document.body.classList.add('locked');
  }
  function closeLayer() {
    if (cleanup) { cleanup(); cleanup = null; }
    layer.hidden = true; layer.innerHTML = ''; document.body.classList.remove('locked');
  }
  function closeButton(fn) { return h('button', { type: 'button', class: 'close', 'aria-label': T('סגירה'), onclick: fn || closeLayer }, '✕'); }

  /* ---------- מסכים ---------- */
  /* בכל כניסה לאתר המדיטציות ברשימה בסדר אחר */
  var ORDER = MEDS.slice();
  for (var oi = ORDER.length - 1; oi > 0; oi--) { var oj = Math.floor(Math.random() * (oi + 1)), ot = ORDER[oi]; ORDER[oi] = ORDER[oj]; ORDER[oj] = ot; }
  var tab = 'home';
  var SCREENS = { home: home, timer: timerScreen, studio: studio, journal: journal, contact: contact };
  function show(t) {
    tab = t; view.innerHTML = ''; SCREENS[t](); window.scrollTo(0, 0);
    [].forEach.call(document.querySelectorAll('#tabs button'), function (b) {
      if (b.dataset.tab === t) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
  }
  document.getElementById('tabs').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (b) show(b.dataset.tab);
  });

  function greeting() {
    var hr = new Date().getHours();
    if (hr >= 5 && hr < 12) return [T('בוקר טוב'), 'thanks'];
    if (hr >= 12 && hr < 17) return [T('צהריים שקטים'), 'breathing'];
    if (hr >= 17 && hr < 21) return [T('ערב טוב'), 'relax'];
    return [T('לילה טוב'), 'sleep'];
  }

  var HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9-9.4C2 7.800 4.200 5 7.200 5c1.900 0 3.700 1 4.800 2.700C13.100 6 14.900 5 16.800 5c3 0 5.200 2.800 4.200 6.100-1.500 4.800-9 9.400-9 9.400Z"/></svg>';
  function isFav(id) { return (prefs.favs || []).indexOf(id) >= 0; }
  function favButton(m, cls, after) {
    var b = h('button', { type: 'button', class: cls, 'aria-pressed': String(isFav(m.id)), 'aria-label': T('מועדף: ') + m.name, html: HEART, onclick: function (e) {
      e.stopPropagation();
      var f = (prefs.favs || []).filter(function (x) { return x !== m.id; });
      if (!isFav(m.id)) f.push(m.id);
      setPref('favs', f); b.setAttribute('aria-pressed', String(isFav(m.id)));
      if (after) after();
    } });
    return b;
  }
  /* ---------- קול עצבי של גוגל (המפתח נשמר רק במכשיר הזה) ---------- */
  var GOOGLE = { id: '__g', google: true, reader: T('קול של גוגל') };
  function gKey() { try { return localStorage.getItem('kd.gkey') || ''; } catch (e) { return ''; } }
  /* ---------- קול מובנה: הקראה שהופקה מראש בקול עצבי, בלי מפתח ובלי הגדרות ---------- */
  var BUILT = { id: '__b', built: true, reader: T('קול מובנה') };
  var BUILT_F = { id: '__bf', built: true, reader: T('גפן') };
  var BUILT_M = { id: '__bm', built: true, reader: T('נהר') };
  function builtDir(v) {
    if (v === BUILT) return 'voice/he';
    return 'voice/v2/' + (window.LANG === 'en' ? 'en' : 'he') + (v === BUILT_M ? '-m' : '-f');
  }
  /* קולות v2: קובץ שמע אחד למדיטציה + קובץ זמנים אחד לכל קול; מוצגים רק למדיטציות שיש להן קובץ */
  var v2off = {}, v2man = null, v2manP = null;
  function v2loadOffsets(dir) {
    return v2off[dir] || (v2off[dir] = fetch(dir + '/offsets.json').then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .catch(function (e) { delete v2off[dir]; throw e; }));
  }
  function v2manifest() {
    if (!v2manP) v2manP = fetch('voice/v2/manifest.json').then(function (r) { return r.ok ? r.json() : {}; }, function () { return {}; })
      .then(function (j) { v2man = j || {}; return v2man; });
    return v2manP;
  }
  function v2has(man, m) {
    var f = builtDir(BUILT_F).split('/').pop(), d = builtDir(BUILT_M).split('/').pop();
    return man && man[f] && man[f][m.id] && man[d] && man[d][m.id];
  }
  function v2file(man, dir, m) {
    var c = dir.split('/').pop();
    return man && man[c] && man[c][m.id];
  }
  function bLoad(m, ctx, onStep, v) {
    var dir = builtDir(v || BUILT);
    if (v && v !== BUILT) {
      return Promise.all([v2loadOffsets(dir), v2manifest()]).then(function (xx) {
        var offs = xx[0][m.id], name = v2file(xx[1], dir, m);
        if (!offs || offs.length !== m.lines.length || !name) throw new Error('bad offsets');
        return fetch(dir + '/' + name).then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); })
          .then(function (a) { return new Promise(function (y, n) { ctx.decodeAudioData(a, y, n); }); })
          .then(function (buf) {
            onStep(m.lines.length);
            return offs.map(function (se) { return { buf: buf, off: se[0], dur: se[1] - se[0], duration: se[1] - se[0] }; });
          });
      });
    }
    var done = 0, out = [], idx = 0;
    return new Promise(function (ok, no) {
      function next() {
        if (idx >= m.lines.length) { if (done === m.lines.length) ok(out); return; }
        var i = idx++;
        fetch(dir + '/' + m.id + '/' + i + '.mp3').then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); })
          .then(function (a) { return new Promise(function (y, n) { ctx.decodeAudioData(a, y, n); }); })
          .then(function (b) { out[i] = b; done++; onStep(done); next(); }, no);
      }
      for (var k = 0; k < 3; k++) next();
    });
  }
  var gVoiceCache = {};
  function gLang() { return window.LANG === 'en' ? 'en-US' : 'he-IL'; }
  function gVoices() {
    var lang = gLang();
    if (gVoiceCache[lang]) return gVoiceCache[lang];
    return (gVoiceCache[lang] = fetch('https://texttospeech.googleapis.com/v1/voices?languageCode=' + lang + '&key=' + encodeURIComponent(gKey()))
      .then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then(function (j) {
        function rank(n) { return /chirp3-hd/i.test(n) ? 6 : /chirp-hd/i.test(n) ? 5 : /studio/i.test(n) ? 4 : /neural2/i.test(n) ? 3 : /wavenet/i.test(n) ? 2 : 1; }
        return (j.voices || []).filter(function (v) { return !/polyglot/i.test(v.name); }).sort(function (x, y) { return rank(y.name) - rank(x.name) || (x.name < y.name ? -1 : 1); });
      }).catch(function (e) { delete gVoiceCache[lang]; throw e; }));
  }
  function gSynth(text, voiceName, ctx) {
    var lang = gLang(), id = 'https://gtts.local/' + encodeURIComponent(voiceName) + '/' + encodeURIComponent(text);
    function decode(ab) { return new Promise(function (ok, no) { ctx.decodeAudioData(ab.slice(0), ok, no); }); }
    var cache = window.caches ? caches.open('kd-gtts') : Promise.resolve(null);
    return cache.then(function (c) {
      return (c ? c.match(id) : Promise.resolve(null)).then(function (hit) {
        if (hit) return hit.arrayBuffer().then(decode);
        return fetch('https://texttospeech.googleapis.com/v1/text:synthesize?key=' + encodeURIComponent(gKey()), {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ input: { text: text }, voice: { languageCode: lang, name: voiceName }, audioConfig: { audioEncoding: 'MP3', speakingRate: .88, sampleRateHertz: 24000 } })
        }).then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.json(); }).then(function (j) {
          var bin = atob(j.audioContent), u = new Uint8Array(bin.length);
          for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
          if (c) c.put(id, new Response(u.buffer, { headers: { 'Content-Type': 'audio/mpeg' } }));
          return decode(u.buffer);
        });
      });
    });
  }
  /* ---------- קריינות אוטומטית (קול הדפדפן הכי טבעי שיש) ---------- */
  var AUTO = { id: '__auto', auto: true, reader: T('קריינות אוטומטית') };
  var canSpeak = !!(window.speechSynthesis && window.SpeechSynthesisUtterance);
  function ttsVoices() {
    if (!canSpeak) return [];
    var pre = window.LANG === 'en' ? 'en' : 'he';
    var all = speechSynthesis.getVoices().filter(function (v) { var l = (v.lang || '').toLowerCase().replace('_', '-'); return l.indexOf(pre) === 0 || (pre === 'he' && l.indexOf('iw') === 0); });
    function score(v) {
      var s = 0, n = v.name || '';
      if (/natural|neural|online|premium|enhanced|wavenet|studio|siri/i.test(n)) s += 10;
      if (/google/i.test(n)) s += 6;
      if (v.localService === false) s += 3;
      if (/compact|espeak|novelty|bad news|bells|whisper|zarvox|trinoids/i.test(n)) s -= 20;
      if (pre === 'en' && /en-(us|gb)/i.test(v.lang)) s += 1;
      return s;
    }
    return all.sort(function (x, y) { return score(y) - score(x); });
  }
  function ttsPick() {
    var l = ttsVoices(), want = prefs.ttsVoice;
    return l.filter(function (v) { return v.name === want; })[0] || l[0] || null;
  }
  function ttsSay(text, onend) {
    if (!canSpeak) return;
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(text), v = ttsPick();
    if (v) { u.voice = v; u.lang = v.lang; } else u.lang = window.LANG === 'en' ? 'en-US' : 'he-IL';
    u.rate = .85; u.pitch = 1; u.volume = 1;
    if (onend) u.onend = onend;
    speechSynthesis.speak(u);
  }
  function gErr(e) {
    var s = e && e.message;
    return s === '400' || s === '403' ? T('גוגל דחתה את המפתח. בדקו שה-API של Text-to-Speech פעיל ושהמפתח מתאים לו.') : T('לא הצלחתי להתחבר לגוגל. בדקו את החיבור ונסו שוב.');
  }
  function hills() {
    var el = h('div', { class: 'scene-hills', 'aria-hidden': 'true' });
    if (window.paintHills) window.paintHills(el);
    return el;
  }
  /* כתם הצבע ליד כל מדיטציה, לפי הקטגוריה */
  var DABS = { calm: 'sage', heart: 'camel', worth: 'camel', focus: 'mint', body: 'sea', inner: 'sea', somatic: 'mint', abundance: 'camel', tsy: 'sage' };
  function row(m, onClick, after) {
    return h('li', { class: 'item' }, h('button', { type: 'button', class: 'row', hue: m.hue, onclick: onClick },
      h('span', { class: 'dab', 'data-dab': DABS[m.cat] || 'sage', 'aria-hidden': 'true' }),
      h('span', { class: 'row-text' }, h('strong', {}, m.name, ' ', h('span', { class: 'row-dur' }, '· ' + m.min + ' ' + T('דק׳'))), h('small', {}, m.sub))), favButton(m, 'fav', after));
  }

  /* ---------- הסבר קצר: מה זה מדיטציה ---------- */
  function explainer() {
    var parts = [
      ['מה זה מדיטציה?', 'תרגול פשוט של לשים לב: לנשימה, לגוף, לקולות או למילים של המדריך, ולחזור לשם בכל פעם שהמחשבה נודדת. לא מנסים להפסיק לחשוב ולא "להצליח". החזרה עצמה היא התרגול.'],
      ['ואיך אומרים את זה בעברית?', 'המילה "מדיטציה" היא הנפוצה. מילים קרובות בעברית: התבוננות, הרהור וישוב הדעת. במסורת היהודית והחסידית מדברים גם על התבודדות והשתוות.'],
      ['למה זה טוב?', 'אנשים רבים מספרים על יותר רוגע, שינה טובה יותר, ריכוז, ויכולת לשים לב לרגשות לפני שהם משתלטים. מחקרים מצביעים על ירידה בלחץ אצל מי שמתרגל באופן קבוע. זה לא תחליף לטיפול רפואי או נפשי.'],
      ['איך מתכוננים?', 'מקום שקט ככל האפשר, ישיבה או שכיבה נוחה, גב ישר בלי מאמץ, עיניים עצומות או מבט מושפל. מעבירים את הטלפון למצב שקט, ואפשר להשתמש באוזניות. בהתחלה 3 עד 5 דקות מספיקות.'],
      ['מה חשוב לדעת?', 'מחשבות יעלו, וזה בסדר גמור. עדיף מעט כל יום מהרבה לעיתים רחוקות. אם משהו מציף או לא נעים, אפשר לעצור בכל רגע, לפקוח עיניים ולהסתכל בחדר. לא מתרגלים תוך כדי נהיגה או פעולה שדורשת ערנות.']
    ];
    return h('details', { class: 'about' }, h('summary', {}, T('מה זה מדיטציה? הסבר קצר')),
      [].concat.apply([], parts.map(function (x) { return [h('h3', {}, T(x[0])), h('p', {}, T(x[1]))]; })));
  }

  function openCatalogMeditation(m) {
    detail(m);
    // Built-in catalog items only, never recording links or player activity.
    if (window.ayinCountMeditationOpen && MEDS.indexOf(m) !== -1) window.ayinCountMeditationOpen(m.id);
  }

  function home() {
    var g = greeting();
    /* בכל שעה עגולה מוצעת מדיטציה אחרת, ועוברים על כולן לפי הסדר */
    var hourNo = Math.floor((Date.now() - new Date().getTimezoneOffset() * -60000) / 3600000), /* תרגולים עם הערת זהירות לא מוצעים מעצמם */ calmOnes = MEDS.filter(function (m) { return !m.care; }), suggested = calmOnes[((hourNo % calmOnes.length) + calmOnes.length) % calmOnes.length];
    var list = h('ul', { class: 'list' }), note = h('p', { class: 'note' });
    /* חיפוש לפי נושא: התוצאות מחליפות את הרשימה, והסינונים מוסתרים כל עוד מחפשים */
    function searchResults(q) {
      var res = window.AyinSearch ? AyinSearch.find(q, MEDS, ORDER) : [];
      list.innerHTML = ''; note.textContent = '';
      res.forEach(function (m) { list.append(row(m, function () { openCatalogMeditation(m); })); });
      return res;
    }
    function fill(cat) {
      setPref('cat', cat); list.innerHTML = '';
      var shown = ORDER.filter(function (m) {
        if (prefs.guide === 'full' && m.lines.length < 12) return false;
        if (prefs.guide === 'light' && m.lines.length >= 12) return false;
        return cat === 'all' || (cat === 'fav' ? isFav(m.id) : m.cat === cat);
      });
      shown.forEach(function (m) {
        list.append(row(m, function () { openCatalogMeditation(m); }, cat === 'fav' ? function () { fill('fav'); } : null));
      });
      note.textContent = cat === 'fav' && !shown.length ? T('עוד אין מועדפים. לחצו על הלב ליד מדיטציה כדי לשמור אותה כאן.')
        : cat === 'worth' ? T('תרגולים בהשראת מחקר על חמלה עצמית וביקורת עצמית. הם לא תחליף לטיפול. אם זה יותר מדי, אפשר לעצור בכל רגע.')
        : cat === 'tsy' ? T('תרגולים בשפה של הזמנה ובחירה, בהשראת יוגה רגישה לטראומה. הם לא תחליף לטיפול. אפשר לעצור בכל רגע, לפקוח עיניים, לזוז או לצאת מהחדר.')
        : cat === 'somatic' ? T('תרגולים עדינים שמתחילים מהגוף. הם לא תחליף לטיפול. אם משהו מציף, אפשר לעצור בכל רגע, לפקוח עיניים ולהסתכל בחדר.')
        : '';
    }
    var guideRow = chips([['all', T('הכול')], ['full', T('הדרכה מלאה וארוכה')], ['light', T('הדרכה קצרה ואוורירית')]], prefs.guide, function (v) { setPref('guide', v); fill(prefs.cat); }, T('סוג ההדרכה'));
    var catRow = chips([window.CATEGORIES[0], ['fav', T('מועדפים')]].concat(window.CATEGORIES.slice(1)), prefs.cat, fill, T('סינון'));
    var finder = window.AyinSearch ? AyinSearch.ui({
      onQuery: function (q) {
        guideRow.hidden = catRow.hidden = !!q;
        if (!q) { fill(prefs.cat); return []; }
        return searchResults(q);
      },
      onOpen: function (m) { openCatalogMeditation(m); }
    }) : null;
    view.append(
      h('header', { class: 'hero' },
        h('div', { class: 'scene' },
          h('button', { type: 'button', class: 'enso', 'aria-label': T('להתחיל: ') + suggested.name, onclick: function () { openCatalogMeditation(suggested); } },
            h('span', { class: 'enso-ring', 'aria-hidden': 'true' }), h('span', { class: 'enso-word' }, T('אַיִן'))),
          hills()),
        h('h1', {}, g[0]),
        h('p', {}, T('מתאים לעכשיו: '), h('button', { type: 'button', class: 'link', onclick: function () { openCatalogMeditation(suggested); } }, suggested.name))),
      h('div', { class: 'dict' },
        h('p', { class: 'dict-head' }, h('b', {}, T('אַיִן')), ' ', h('i', {}, T('שם עצם'))),
        h('p', { class: 'dict-def' }, h('b', {}, '1.'), ' ', T('היעדר, כלום, שקט בלי מילים.')),
        h('p', { class: 'dict-def' }, h('b', {}, '2.'), ' ', T('בקבלה ובחסידות: המקור הפתוח שממנו הכול נולד.'))),
      explainer(),
      finder,
      guideRow, catRow,
      list, note);
    fill(prefs.cat);
  }

  /* ---------- פרטי מדיטציה ---------- */
  function detail(m, want) {
    var minutes = m.min, voice = null, picked = false;
    var voices = h('div', { class: 'voices' }, h('p', { class: 'muted' }, T('טוען הקלטות…')));
    var startBtn = h('button', { type: 'button', class: 'primary', onclick: function () { start(); } }, T('להתחיל'));
    var status = h('p', { class: 'muted', role: 'status' });
    var closed = false;

    var lastList = [];
    function renderVoices(list) {
      lastList = list; voices.innerHTML = '';
      function option(rec, title, meta) {
        var b = h('button', { type: 'button', class: 'voice', 'aria-pressed': String(voice === rec), onclick: function () {
          voice = rec; picked = true; [].forEach.call(voices.querySelectorAll('.voice'), function (x) { x.setAttribute('aria-pressed', 'false'); });
          b.setAttribute('aria-pressed', 'true'); renderVoices(lastList);
        } }, h('strong', {}, title), h('small', {}, meta));
        var line = h('div', { class: 'voice-line' }, b);
        if (rec && rec.mine) line.append(h('div', { class: 'mine-actions' }, sendable(rec) ? h('button', { type: 'button', class: 'del send-one', onclick: function () { sendScreen(m, rec); } }, T('הורדה ושליחה')) : '', h('button', { type: 'button', class: 'del', onclick: function () {
          if (confirm(T('למחוק את ההקלטה של ') + rec.reader + '?' + (rec.share ? ' ' + T('גם הקישור ששלחתם יפסיק לעבוד.') : ''))) (rec.share && Share.on ? Share.remove(rec.share) : Promise.resolve()).then(function () { return Store.remove(rec); }).then(refresh, function () { status.textContent = T('המחיקה לא הצליחה. נסו שוב.'); });
        } }, T('מחיקה'))));
        voices.append(line);
      }
      if (voice && !voice.auto && !voice.google && !voice.built) voice = list.filter(function (r) { return r.id === voice.id; })[0] || null;
      if (!voice && want) { voice = list.filter(function (r) { return r.id === want; })[0] || null; want = null; }
      if (!voice && list.length) voice = list[0];
      if (!voice && !picked && window.LANG !== 'en' && !m.novoice) voice = BUILT;
      list.forEach(function (r) {
        option(r, T('בקולו של ') + r.reader, (r.where === 'cloud' ? T('משותף לכולם') : r.from ? T('הגיעה מחבר') : T('שמור במכשיר הזה')) + ' · ' + new Date(r.created).toLocaleDateString(LOC));
      });
      if (v2man === null) v2manifest().then(function () { if (!closed) renderVoices(lastList); });
      if (v2has(v2man, m)) {
        option(BUILT_F, T('גפן'), T('קול נשי רגוע, מוקלט מראש'));
        option(BUILT_M, T('נהר'), T('קול גברי רגוע, מוקלט מראש'));
      }
      option(null, T('בלי קול'), T('הטקסט מופיע על המסך, שורה אחר שורה'));
      if (window.LANG !== 'en' && !m.novoice) option(BUILT, T('קול מובנה'), T('קול עצבי שנשמע אנושי, בלי הגדרות'));
      if (canSpeak) option(AUTO, T('קריינות אוטומטית'), T('קול המכשיר שלכם, זמין לכל מדיטציה'));
    }
    function refresh() { Store.list(rid(m)).then(function (l) { if (!closed) renderVoices(l); }); }

    function start() {
      Sound.reset(); var ctx = Sound.get();   /* בתוך הלחיצה, כדי שהדפדפן ירשה צליל */
      unlockAudio();
      if (voice && voice.auto && canSpeak) { try { speechSynthesis.cancel(); speechSynthesis.speak(new SpeechSynthesisUtterance(' ')); } catch (e) {} }
      startBtn.disabled = true; status.textContent = voice && (voice.google || voice.built) ? T('מכין את הקול…') : voice && !voice.auto ? T('מביא את ההקלטה…') : '';
      var load = voice && voice.built
        ? bLoad(m, ctx, function (n) { status.textContent = T('מכין את הקול…') + ' ' + n + '/' + m.lines.length; }, voice)
        : voice && voice.google
        ? gVoices().then(function (vs) {
            var want = prefs['gVoice' + window.LANG], vn = (vs.filter(function (v) { return v.name === want; })[0] || vs[0] || {}).name, done = 0, out = [], idx = 0;
            if (!vn) throw new Error('403');
            return new Promise(function (ok, no) {
              function next() {
                if (idx >= m.lines.length) { if (done === m.lines.length) ok(out); return; }
                var i = idx++;
                gSynth(m.lines[i][0], vn, ctx).then(function (b) { out[i] = b; done++; status.textContent = T('מכין את הקול…') + ' ' + done + '/' + m.lines.length; next(); }, no);
              }
              for (var k = 0; k < 3; k++) next();
            });
          })
        : voice && !voice.auto
        ? Store.load(voice).then(function (blobs) {
            return Promise.all(blobs.map(function (b) {
              return b.arrayBuffer().then(function (a) { return new Promise(function (ok, no) { ctx.decodeAudioData(a, ok, no); }); });
            }));
          })
        : Promise.resolve(null);
      load.then(function (buffers) {
        if (closed) return;
        return launch(m, minutes * 60, buffers, voice && !voice.auto && voice.reader, !!(voice && voice.auto), function (t) { status.textContent = t; });
      }).then(null,
        function (e) { startBtn.disabled = false; status.textContent = voice && voice.built ? T('לא הצלחתי לטעון את הקול. בדקו חיבור לאינטרנט, או בחרו קול אחר.') : voice && voice.google ? gErr(e) : T('לא הצלחתי לנגן את ההקלטה הזו בדפדפן הזה. בחרו קול אחר או "בלי קול".'); });
    }

    var durations = [3, 5, 10, 12, 15, 20, 30];
    if (m.care) durations = durations.filter(function (d) { return d >= 15; });
    if (durations.indexOf(minutes) < 0) durations.push(minutes);
    durations.sort(function (a, b) { return a - b; });

    openLayer('sheet', m.hue, [
      closeButton(), favButton(m, 'close fav-top'),
      h('div', { class: 'sheet-body' },
        h('span', { class: 'moon big', 'aria-hidden': 'true' }),
        h('h2', {}, m.name), h('p', { class: 'sub' }, m.sub),
        m.care || m.hint ? h('p', { class: 'care' }, T(m.care || m.hint)) : '',
        h('h3', {}, T('כמה זמן')),
        chips(durations.map(function (d) { return [d, d + T(' דק׳')]; }), minutes, function (v) { minutes = v; }, T('משך')),
        h('h3', {}, T('מי מקריא')),
        h('div', { class: 'voice-line rec-line' }, h('button', { type: 'button', class: 'voice', onclick: function () { recorder(m); } }, h('strong', {}, T('להקליט את המדיטציה בקולי')), h('small', {}, T('הקול שלכם, נשמר במכשיר הזה')))),
        voices,
        h('details', { class: 'adjust' }, h('summary', {}, T('פעמון וצלילי רקע')), soundControls()),
        h('details', {}, h('summary', {}, T('לקרוא את כל ההדרכה')), m.lines.map(function (l) { return h('p', { class: 'script' }, l[0]); })),
        h('div', { class: 'dock' }, status, startBtn))
    ]);
    cleanup = function () { closed = true; };
    refresh();
    if (window.LANG !== 'en' && !m.novoice) m.lines.forEach(function (l, i) { fetch('voice/he/' + m.id + '/' + i + '.mp3').catch(function () {}); });
    else if (v2has(v2man, m)) { v2loadOffsets(builtDir(BUILT_F)).catch(function () {}); fetch(builtDir(BUILT_F) + '/' + v2file(v2man, builtDir(BUILT_F), m)).catch(function () {}); }
  }

  /* ---------- נגן ---------- */
  /* פורסים את השורות על פני הזמן שנבחר: זמן הדיבור קבוע, והשקט מתחלק לפי המשקלים */
  function plan(m, total, buffers, tts) {
    var lead = 5;
    var speak = m.lines.map(function (l, i) { return buffers ? (buffers[i].buf ? buffers[i].dur : buffers[i].duration) : Math.max(4, l[0].length / ((window.LANG === 'en' ? 14 : 11) * (tts ? .8 : 1))); });
    var weight = m.lines.reduce(function (s, l, i) { return s + (i < m.lines.length - 1 ? l[1] : 0); }, 0);
    var free = total - lead - speak.reduce(function (a, b) { return a + b; }, 0) - 3;
    var at = lead, cues = m.lines.map(function (l, i) {
      var cue = { at: at, text: l[0], i: i };
      at += speak[i] + Math.max(2, free * l[1] / weight);
      return cue;
    });
    var last = cues[cues.length - 1];
    return { cues: cues, total: Math.max(total, last.at + speak[speak.length - 1] + 3) };
  }

  function candle() {
    return h('div', { class: 'candle', 'aria-hidden': 'true' }, h('div', { class: 'flame' }, h('i'), h('b')), h('div', { class: 'wick' }), h('div', { class: 'wax' }));
  }

  /* ---------- נגן שמע רגיל: ממשיך כשהמסך נעול ובאפליקציות אחרות ---------- */
  var AUDIO = null;
  function audioEl() {
    if (!AUDIO) { AUDIO = new Audio(); AUDIO.preload = 'auto'; AUDIO.setAttribute('playsinline', ''); }
    return AUDIO;
  }
  /* חייב לרוץ בתוך לחיצה: באייפון רק כך הנגן יורשה לנגן אחרי שההכנה מסתיימת */
  function unlockAudio() {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; var a = audioEl(); a.src = Render.silentUrl(); var pr = a.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (e) {}
  }
  function launch(m, seconds, buffers, reader, tts, say) {
    if (tts || !window.Render || !Render.supported()) { player(m, seconds, buffers, reader, tts); return Promise.resolve(); }
    var p = m ? plan(m, seconds, buffers, tts) : { cues: [], total: seconds };
    say(T('מכין את המדיטציה…'));
    var built;
    try {
      built = Render.build({
        total: p.total, cues: p.cues, buffers: buffers, bell: prefs.bell, ambient: prefs.ambient, volume: prefs.volume, interval: m ? 0 : prefs.interval,
        onProgress: function (x) { say(T('מכין את המדיטציה…') + ' ' + Math.round(x * 100) + '%'); }
      });
    } catch (e) { built = Promise.reject(e); }
    return built.then(function (r) { player(m, seconds, buffers, reader, false, { audio: audioEl(), url: r.url, plan: p }); },
      function () { player(m, seconds, buffers, reader, tts); });
  }

  /* m = null עבור שעון מדיטציה. rendered: מדיטציה שכבר רונדרה לקובץ שמע */
  function player(m, seconds, buffers, reader, tts, rendered) {
    var A = rendered ? rendered.audio : null;
    var ctx = A ? null : Sound.get();
    var p = rendered ? rendered.plan : m ? plan(m, seconds, buffers, tts) : { cues: [], total: seconds };
    var t0 = A ? 0 : ctx.currentTime + .15, total = p.total, amb = null;
    if (!A) {
      amb = Sound.ambient(prefs.ambient, prefs.volume);
      Sound.bell(prefs.bell, t0, 'start');
      if (buffers) p.cues.forEach(function (c) { var b = buffers[c.i]; if (b.buf) Sound.play(b.buf, t0 + c.at, 1, false, b.off, b.dur); else Sound.play(b, t0 + c.at, 1, false); });
      if (!m && prefs.interval) for (var t = prefs.interval * 60; t < total - 20; t += prefs.interval * 60) Sound.bell(prefs.bell, t0 + t, 'interval');
      Sound.bell(prefs.bell, t0 + total, 'end');
    }
    function now() { return A ? A.currentTime - .15 : ctx.currentTime - t0; }
    function running() { return A ? !A.paused && !A.ended : ctx.state === 'running'; }

    var time = h('div', { class: 'time', role: 'timer', dir: 'ltr' }, clock(total));
    var phase = h('div', { class: 'phase' });
    var line = h('p', { class: 'line', 'aria-live': 'polite' }, m ? '' : T('יושבים בשקט. הפעמון יקרא לכם.'));
    var halo = h('div', { class: 'halo' }, h('span', { class: 'orb-core' }));
    if (m && m.scene === 'candle') halo = h('div', { class: 'halo plain' }, candle());
    var R = 47, C = 2 * Math.PI * R;
    var ring = h('div', { class: 'ring', html: '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="47"/><circle class="done" cx="50" cy="50" r="47" transform="rotate(-90 50 50)" stroke-dasharray="' + C + '" stroke-dashoffset="' + C + '"/></svg>' });
    ring.append(halo);
    var toggle = h('button', { type: 'button', class: 'primary', onclick: function () {
      if (A) { if (A.paused) { var pr = A.play(); if (pr && pr.catch) pr.catch(function () {}); } else A.pause(); return; }
      if (ctx.state === 'running') { if (tts && canSpeak) speechSynthesis.pause(); ctx.suspend().then(sync); } else { if (tts && canSpeak) speechSynthesis.resume(); ctx.resume().then(sync); }
    } }, T('להשהות'));
    function sync() { toggle.textContent = running() ? T('להשהות') : T('להמשיך'); layer.classList.toggle('paused', !running()); }
    if (A) { A.onplay = A.onpause = sync; A.onended = function () { sync(); if (!finished) finish(); }; } else ctx.onstatechange = sync;

    openLayer('player', m ? m.hue : 262, [
      closeButton(function () { if (finished || now() < 20 || confirm(T('לסיים את המדיטציה עכשיו?'))) closeLayer(); }),
      h('header', {}, h('h2', {}, m ? m.name : T('שעון מדיטציה')), h('small', {}, reader ? T('בקולו של ') + reader : '')),
      ring, phase, time, line,
      h('div', { class: 'controls' }, toggle)
    ]);

    try {
      if (navigator.mediaSession) {
        navigator.mediaSession.metadata = new MediaMetadata({ title: m ? m.name : T('שעון מדיטציה'), artist: T('אַיִן'), artwork: [{ src: 'icon-512.png', sizes: '512x512', type: 'image/png' }] });
        navigator.mediaSession.setActionHandler('pause', function () { if (running()) toggle.click(); });
        navigator.mediaSession.setActionHandler('play', function () { if (!running()) toggle.click(); });
      }
    } catch (e) {}
    var lock = null;
    /* עם נגן שמע רגיל אין צורך להשאיר את המסך דלוק, אפשר לנעול והשמע ממשיך */
    function awake() { if (!A && navigator.wakeLock) navigator.wakeLock.request('screen').then(function (l) { lock = l; }, function () {}); }
    function vis() { if (document.visibilityState === 'visible') { awake(); if (A && !finished && now() >= total) finish(); } }
    awake(); document.addEventListener('visibilitychange', vis);
    if (A) {
      A.src = rendered.url; A.currentTime = 0;
      var pr0 = A.play(); if (pr0 && pr0.then) pr0.then(sync, sync);
      try { if (navigator.mediaSession) navigator.mediaSession.playbackState = 'playing'; } catch (e) {}
    }

    var shown = -1, finished = false;
    var breath = m ? m.breath : [4, 0, 6], cycle = breath[0] + breath[1] + breath[2];
    var timer = setInterval(function () {
      var el = now();
      if (finished) return;
      if (A) { try { if (navigator.mediaSession && navigator.mediaSession.setPositionState && isFinite(A.duration)) navigator.mediaSession.setPositionState({ duration: A.duration, position: Math.min(A.currentTime, A.duration), playbackRate: 1 }); } catch (e) {} }
      if (el >= total) return finish();
      time.textContent = clock(total - Math.max(0, el));
      ring.querySelector('.done').setAttribute('stroke-dashoffset', C * (1 - Math.max(0, el) / total));
      var b = Math.max(0, el) % cycle;
      var label = b < breath[0] ? T('שאיפה') : b < breath[0] + breath[1] ? T('עצירה') : T('נשיפה');
      if (phase.textContent !== label) phase.textContent = label;
      var scale = b < breath[0] ? b / breath[0] : b < breath[0] + breath[1] ? 1 : 1 - (b - breath[0] - breath[1]) / breath[2];
      halo.style.setProperty('--breath', (.5 - Math.cos(Math.PI * scale) / 2).toFixed(3));
      var i = -1; p.cues.forEach(function (c, k) { if (el >= c.at) i = k; });
      if (i !== shown && i >= 0) {
        shown = i; if (tts) ttsSay(p.cues[i].text); line.classList.remove('in'); void line.offsetWidth; line.textContent = p.cues[i].text; line.classList.add('in');
      }
    }, 100);

    function finish() {
      finished = true; clearInterval(timer); if (tts && canSpeak) setTimeout(function () { speechSynthesis.cancel(); }, 6000);
      var log = read('kd.log', []); log.push({ t: Date.now(), min: Math.round(total / 60), id: m ? m.id : 'timer' }); write('kd.log', log.slice(-1000));
      if (amb) amb.volume(0);
      time.textContent = '0:00'; phase.textContent = ''; line.textContent = T('סיימתם. הישארו עוד רגע עם השקט לפני שאתם קמים.'); line.classList.add('in');
      ring.querySelector('.done').setAttribute('stroke-dashoffset', 0);
      toggle.textContent = T('סיום'); toggle.onclick = null;
      var done = toggle.cloneNode(true); done.addEventListener('click', closeLayer); toggle.replaceWith(done);
      done.parentNode.append(h('button', { type: 'button', class: 'ghost write-after', onclick: function () { writer(null, m ? m.name : '', m ? m.hue : 262); } }, T('לכתוב מה עלה')));
    }

    cleanup = function () {
      clearInterval(timer); if (canSpeak) speechSynthesis.cancel(); if (ctx) ctx.onstatechange = null; if (amb) amb.stop(); Sound.reset();
      if (A) {
        A.onplay = A.onpause = A.onended = null; A.pause(); A.removeAttribute('src'); try { A.load(); } catch (e) {} URL.revokeObjectURL(rendered.url);
        try { if (navigator.mediaSession) { navigator.mediaSession.playbackState = 'none'; navigator.mediaSession.setActionHandler('play', null); navigator.mediaSession.setActionHandler('pause', null); } } catch (e) {}
      }
      document.removeEventListener('visibilitychange', vis); if (lock) lock.release().catch(function () {});
    };
  }

  /* ---------- שעון ---------- */
  /* ---------- תזכורת יומית (באפליקציה המותקנת בלבד) ---------- */
  var Native = (function () {
    var C = window.Capacitor, LN = C && C.Plugins && C.Plugins.LocalNotifications;
    return { ok: !!(C && C.isNativePlatform && C.isNativePlatform() && LN), LN: LN };
  })();
  function reminderBlock() {
    if (!Native.ok) return '';
    var r = prefs.reminder || { on: false, time: '20:30' };
    var msg = h('p', { class: 'muted' }, r.on ? T('התזכורת נקבעה לשעה ') + r.time : '');
    var time = h('input', { type: 'time', class: 'time-input', value: r.time, 'aria-label': T('שעת התזכורת'), onchange: function (e) { r = { on: r.on, time: e.target.value || '20:30' }; setPref('reminder', r); if (r.on) apply(); } });
    function apply() {
      var hm = r.time.split(':'), LN = Native.LN;
      var off = function () { return LN.cancel({ notifications: [{ id: 1 }] }).catch(function () {}); };
      if (!r.on) { off().then(function () { msg.textContent = T('התזכורת בוטלה.'); }); return; }
      LN.requestPermissions().then(function (p) {
        if (p.display !== 'granted') { r = { on: false, time: r.time }; setPref('reminder', r); show('timer'); return; }
        return off().then(function () {
          return LN.schedule({ notifications: [{ id: 1, title: T('אַיִן'), body: T('רגע של שקט מחכה לך'), schedule: { on: { hour: +hm[0], minute: +hm[1] }, allowWhileIdle: true } }] });
        }).then(function () { msg.textContent = T('התזכורת נקבעה לשעה ') + r.time; });
      }).catch(function () { msg.textContent = T('לא הצלחתי לקבוע תזכורת. אשרו התראות בהגדרות המכשיר.'); });
    }
    return h('section', { class: 'reminder' },
      h('h3', {}, T('תזכורת יומית')),
      chips([[0, T('כבויה')], [1, T('פעילה')]], r.on ? 1 : 0, function (v) { r = { on: !!v, time: r.time }; setPref('reminder', r); apply(); }, T('תזכורת יומית')),
      h('label', { class: 'range' }, T('שעת התזכורת'), time), msg);
  }

  function webReminderBlock() {
    var summary = h('summary', {}, T('תזכורת יומית'));
    var time = h('input', { type: 'time', class: 'time-input', dir: 'ltr', value: prefs.webReminderTime || '' });
    var when = h('bdi', { 'aria-live': 'polite' });
    var hint = h('p', { class: 'muted' }, when);
    function updateTime() {
      when.textContent = time.value ? T('השעה שבחרתם: ') + time.value : '';
      hint.hidden = !time.value;
    }
    time.addEventListener('input', function () { setPref('webReminderTime', time.value); updateTime(); });
    updateTime();
    /* הוספה ליומן עם חזרה יומית והתראה: קובץ יומן (אייפון, מק, אאוטלוק) וקישור ליומן Google */
    function when2() { var hm = (time.value || '20:30').split(':'), d = new Date(); return { y: d.getFullYear(), mo: d.getMonth() + 1, d: d.getDate(), h: +hm[0], mi: +hm[1] }; }
    function pad(n) { return String(n).padStart(2, '0'); }
    function stamp(w, plus) { var t = w.h * 60 + w.mi + (plus || 0); return '' + w.y + pad(w.mo) + pad(w.d) + 'T' + pad(Math.floor(t / 60) % 24) + pad(t % 60) + '00'; }
    var TITLE = T('אַיִן') + ': ' + T('זמן למדיטציה'), LINK = 'https://ayin.avihaydigital.com/';
    function addIcs() {
      var w = when2(), now = new Date(), z = now.getUTCFullYear() + pad(now.getUTCMonth() + 1) + pad(now.getUTCDate()) + 'T' + pad(now.getUTCHours()) + pad(now.getUTCMinutes()) + pad(now.getUTCSeconds()) + 'Z';
      var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Merhav//Meditation//HE', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT', 'UID:merhav-daily-meditation@aviay138.github.io', 'DTSTAMP:' + z,
        'DTSTART:' + stamp(w), 'DTEND:' + stamp(w, 10), 'RRULE:FREQ=DAILY', 'SUMMARY:' + TITLE, 'DESCRIPTION:' + LINK,
        'BEGIN:VALARM', 'TRIGGER:PT0S', 'ACTION:DISPLAY', 'DESCRIPTION:' + TITLE, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
      var a = h('a', { href: URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' })), download: 'merhav-reminder.ics' });
      document.body.append(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
    }
    function googleUrl() {
      var w = when2();
      return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(TITLE) + '&details=' + encodeURIComponent(LINK) +
        '&dates=' + stamp(w) + '/' + stamp(w, 10) + '&recur=' + encodeURIComponent('RRULE:FREQ=DAILY');
    }
    return h('details', { class: 'reminder web-reminder', open: true }, summary,
      h('p', {}, T('רגע קטן של שקט. כמה דקות לעצמך?')),
      h('label', { class: 'range' }, T('שעת התזכורת'), time), hint,
      h('button', { type: 'button', class: 'primary', onclick: addIcs }, T('להוסיף ליומן (אייפון, מק, אאוטלוק)')),
      h('button', { type: 'button', class: 'ghost', onclick: function () { window.open(googleUrl(), '_blank', 'noopener'); } }, T('להוסיף ליומן Google')),
      h('p', { class: 'muted' }, T('האירוע חוזר בכל יום ומקפיץ התראה בשעה שבחרתם.')),
      h('p', {}, T('בחרו שעה והגדירו אותה גם בטלפון. אחרי השמירה, הטלפון יזכיר לכם גם כשהאתר סגור.')),
      h('div', { class: 'web-reminder-how' },
        h('p', {}, h('strong', {}, T('אייפון / אייפד')), h('br'), T('פתחו את ״תזכורות״, הוסיפו תזכורת למדיטציה, בחרו תאריך ושעה והגדירו חזרה בכל יום.')),
        h('p', {}, h('strong', {}, 'Android'), h('br'), T('ביומן Google צרו אירוע למדיטציה בשעה שבחרתם. בחרו חזרה בכל יום, הוסיפו התראה בזמן האירוע ושמרו.'))),
      h('p', { class: 'muted' }, T('כדי לשנות או לבטל את התזכורת, חזרו לאפליקציה שבה שמרתם אותה. אם לא מתקבלת התראה, בדקו שההתראות שלה מופעלות.')));
  }

  function timerScreen() {
    var st = h('p', { class: 'muted', role: 'status' });
    var out = h('output', {}, mins(prefs.minutes));
    var dial = h('input', { type: 'range', min: '1', max: '60', value: prefs.minutes, 'aria-label': T('משך בדקות'), oninput: function (e) {
      setPref('minutes', +e.target.value); out.textContent = mins(prefs.minutes);
    } });
    view.append(
      h('header', { class: 'page-head' }, h('h1', {}, T('שעון מדיטציה')), h('p', {}, T('פעמון לפתיחה, שקט, ופעמון מיוחד לסיום.'))),
      h('div', { class: 'dial' }, out, dial),
      h('h3', {}, T('פעמון ביניים')),
      chips([[0, T('בלי')], [1, T('כל דקה')], [3, T('כל 3 דקות')], [5, T('כל 5 דקות')], [10, T('כל 10 דקות')]], prefs.interval, function (v) { setPref('interval', v); }, T('פעמון ביניים')),
      h('div', {}, soundControls()),
      Native.ok ? reminderBlock() : webReminderBlock(),
      h('button', { type: 'button', class: 'primary', onclick: function () {
        Sound.reset(); Sound.get(); unlockAudio();
        launch(null, prefs.minutes * 60, null, null, false, function (t) { st.textContent = t; });
      } }, T('להתחיל לשבת')), st,
      h('p', { class: 'note' }, T('אפשר לנעול את הטלפון או לעבור לאפליקציה אחרת. המדיטציה והפעמונים ממשיכים להתנגן.')));
  }

  /* ---------- פניות: תודה, מה אהבתם, מה חסר. נשלח בוואטסאפ ---------- */
  var WA_NUMBER = '972527731544';
  function contact() {
    var kinds = [['thanks', T('תודה')], ['liked', T('מה אהבתי')], ['disliked', T('מה פחות אהבתי')], ['idea', T('מה חסר לי')], ['other', T('אחר')]], kind = 'thanks';
    var ta = h('textarea', { class: 'write', rows: '5', 'aria-label': T('ההודעה שלכם'), placeholder: T('כותבים כאן…') });
    var who = h('input', { type: 'text', class: 'name-input', 'aria-label': T('שם (לא חובה)'), placeholder: T('שם (לא חובה)'), maxlength: '60' });
    var st = h('p', { class: 'muted', role: 'status' });
    var kindRow = chips(kinds, kind, function (v) { kind = v; }, T('סוג ההודעה')); kindRow.classList.add('wrap');
    function text() {
      var label = kinds.filter(function (k) { return k[0] === kind; })[0][1];
      return T('אַיִן') + ' · ' + label + '\n\n' + ta.value.trim() + (who.value.trim() ? '\n\n— ' + who.value.trim() : '');
    }
    function ok() { if (ta.value.trim()) return true; st.textContent = T('כתבו כמה מילים קודם.'); return false; }
    view.append(
      h('header', { class: 'page-head' }, h('h1', {}, T('כתבו לי')), h('p', {}, T('תודה, רעיון, מה אהבתם ומה פחות. ההודעה נשלחת אליי בוואטסאפ.'))),
      kindRow, ta, who,
      h('button', { type: 'button', class: 'primary', onclick: function () {
        if (!ok()) return;
        st.textContent = T('פותח את וואטסאפ. שם לוחצים על שליחה.');
        window.open('https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(text()), '_blank', 'noopener');
      } }, T('לשלוח בוואטסאפ')),
      h('button', { type: 'button', class: 'ghost', onclick: function () {
        if (!ok()) return;
        if (navigator.clipboard) navigator.clipboard.writeText(text()).then(function () { st.textContent = T('ההודעה הועתקה.'); }, function () { st.textContent = T('לא הצלחתי להעתיק.'); });
      } }, T('להעתיק את ההודעה')),
      st,
      h('p', { class: 'muted' }, h('a', { href: T('legal.html') }, T('נגישות ותנאים')), ' · ', h('a', { href: 'privacy.html' }, T('מדיניות פרטיות'))));
  }

  /* ---------- אולפן ---------- */
  function studio() {
    var mine = h('section', { class: 'mine' }), allHead = h('h3', { hidden: true }, T('כל המדיטציות'));
    view.append(
      h('header', { class: 'page-head' }, h('h1', {}, T('הקלטה בקול שלכם')), h('p', {}, T('בוחרים מדיטציה וקוראים שורה אחר שורה. את השקט בין השורות האתר מוסיף לבד, לפי הזמן שהמתרגל בוחר.'))),
      h('p', { class: 'note' }, Store.shared ? T('הקלטה שתשמרו תהיה זמינה לכל מי שנכנס לאתר.') : T('ההקלטות נשמרות במכשיר הזה. רק אתם שומעים אותן, אלא אם תבחרו לשלוח.')),
      Share.on ? gotLink() : '', mine, allHead,
      h('ul', { class: 'list all' }, MEDS.map(function (m) { return row(m, function () { recorder(m); }); })));
    Promise.all(MEDS.map(function (m) { return Store.list(rid(m)).then(function (l) { return [m, l]; }, function () { return [m, []]; }); })).then(function (all) {
      var got = all.filter(function (x) { return x[1].length; });
      if (!got.length || !mine.isConnected) return;
      mine.append(h('h3', {}, T('ההקלטות שלי')), h('ul', { class: 'list' }, got.map(function (x) {
        var r = row(x[0], function () { recorder(x[0]); });
        r.querySelector('small').textContent = x[1].length + ' ' + T('הקלטות') + ' · ' + new Date(x[1][0].created).toLocaleDateString(LOC);
        var last = x[1].filter(sendable)[0];
        if (sendable(last)) { r.classList.add('has-send'); r.append(h('button', { type: 'button', class: 'ghost send-row', onclick: function () { sendScreen(x[0], last); } }, T('להוריד או לשלוח לחבר'))); }
        return r;
      })));
      allHead.hidden = false;
      [].forEach.call(view.querySelectorAll('.all .item'), function (li, i) {
        if (all[i][1].length) li.querySelector('strong').append(h('em', { class: 'badge' }, T('הוקלט')));
      });
    });
  }

  function recorder(m) {
    if (!(navigator.mediaDevices && window.MediaRecorder)) {
      openLayer('sheet', m.hue, [closeButton(), h('div', { class: 'sheet-body' }, h('h2', {}, T('הדפדפן הזה לא יודע להקליט')), h('p', {}, T('פתחו את האתר ב־Safari או ב־Chrome עדכניים.')))]);
      return;
    }
    var blobs = [], durs = [], i = 0, stream = null, rec = null, since = 0, meterCtx = null, raf = 0, url = null, alive = true, limit = 0;
    var count = h('p', { class: 'muted' }), bar = h('div', { class: 'progress' }, m.lines.map(function () { return h('i'); }));
    var line = h('p', { class: 'line in' }), meter = h('div', { class: 'meter' }, h('i'));
    var audio = h('audio', { controls: true, hidden: true });
    var msg = h('p', { class: 'muted', role: 'status' }, T('שבו במקום שקט, קרוב למיקרופון, וקראו לאט ובנחת.'));
    var recBtn = h('button', { type: 'button', class: 'rec', onclick: toggle }, T('להקליט'));
    var prev = h('button', { type: 'button', class: 'ghost', onclick: function () { go(i - 1); } }, T('הקודמת'));
    var next = h('button', { type: 'button', class: 'ghost', onclick: function () { if (i < m.lines.length - 1) go(i + 1); else finishScreen(); } }, T('הבאה'));
    var body = h('div', { class: 'sheet-body studio' },
      h('h2', {}, m.name), count, bar, line, meter, recBtn, audio, msg, h('div', { class: 'pair' }, prev, next));

    function go(n) {
      i = n; count.textContent = T('שורה ') + (i + 1) + T(' מתוך ') + m.lines.length; line.textContent = m.lines[i][0];
      [].forEach.call(bar.children, function (d, k) { d.className = blobs[k] ? 'got' : ''; if (k === i) d.classList.add('now'); });
      recBtn.textContent = blobs[i] ? T('להקליט מחדש') : T('להקליט');
      audio.hidden = !blobs[i];
      if (url) URL.revokeObjectURL(url);
      if (blobs[i]) { url = URL.createObjectURL(blobs[i]); audio.src = url; } else audio.removeAttribute('src');
      prev.disabled = i === 0; next.disabled = !blobs[i];
      next.textContent = i === m.lines.length - 1 ? T('לשמירה') : T('הבאה');
    }
    function level() {
      var an = meterCtx.createAnalyser(), data;
      an.fftSize = 512; data = new Uint8Array(an.fftSize);
      meterCtx.createMediaStreamSource(stream).connect(an);
      (function loop() {
        an.getByteTimeDomainData(data);
        var peak = 0; for (var k = 0; k < data.length; k++) peak = Math.max(peak, Math.abs(data[k] - 128));
        meter.firstChild.style.transform = 'scaleX(' + (rec && rec.state === 'recording' ? Math.min(1, peak / 70) : 0) + ')';
        raf = requestAnimationFrame(loop);
      })();
    }
    function toggle() {
      if (rec && rec.state === 'recording') { rec.stop(); return; }
      recBtn.disabled = true; audio.pause();
      try { if (navigator.audioSession) navigator.audioSession.type = 'play-and-record'; } catch (e) {}
      var ready = stream ? Promise.resolve() : navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }).then(function (s) {
        if (!alive) { s.getTracks().forEach(function (t) { t.stop(); }); throw new Error('closed'); }
        stream = s;
        try { meterCtx = new (window.AudioContext || window.webkitAudioContext)(); meterCtx.resume(); level(); } catch (e) { meterCtx = null; }
      });
      ready.then(function () {
        var type = ['audio/mp4;codecs=mp4a.40.2', 'audio/webm;codecs=opus', 'audio/mp4', 'audio/webm'].filter(function (t) { return MediaRecorder.isTypeSupported(t); })[0];
        var chunks = [], index = i;
        try { rec = new MediaRecorder(stream, type ? { mimeType: type } : {}); } catch (e) { rec = new MediaRecorder(stream); }
        rec.ondataavailable = function (e) { if (e.data.size) chunks.push(e.data); };
        rec.onstop = function () {
          clearTimeout(limit);
          if (!alive) return;
          var blob = new Blob(chunks, { type: rec.mimeType });
          recBtn.classList.remove('on'); prev.disabled = false;
          if (blob.size > 950000) msg.textContent = T('השורה ארוכה מדי. הקליטו אותה שוב, בפחות מדקה וחצי.');
          else { blobs[index] = blob; durs[index] = Math.round((Date.now() - since) / 100) / 10; msg.textContent = T('נשמעת טוב? אפשר לשמוע, להקליט מחדש או להמשיך.'); }
          go(index);
        };
        rec.start(); since = Date.now(); limit = setTimeout(function () { if (rec.state === 'recording') rec.stop(); }, 90000);
        recBtn.disabled = false; recBtn.classList.add('on'); recBtn.textContent = T('לעצור'); prev.disabled = next.disabled = true; audio.hidden = true;
        msg.textContent = T('מקליט. קראו את השורה, ואז לחצו לעצור.');
      }).catch(function (err) {
        if (!alive) return;
        var n = err && err.name || 'Error';
        recBtn.disabled = false; stream = null;
        msg.textContent = (n === 'NotAllowedError' || n === 'SecurityError')
          ? T('המיקרופון חסום לאתר הזה. באייפון: הגדרות, Safari, מיקרופון, ובחרו "שאל". או לחצו על אAא בשורת הכתובת, הגדרות האתר, מיקרופון, אפשר. (') + n + ')'
          : n === 'NotFoundError' ? T('לא נמצא מיקרופון במכשיר. (') + n + ')'
          : T('ההקלטה לא התחילה. (') + n + (err && err.message ? ': ' + err.message : '') + ')';
      });
    }
    function finishScreen() {
      var name = h('input', { type: 'text', maxlength: '30', placeholder: T('השם שיוצג'), value: read('kd.name', '') });
      var agree = h('input', { type: 'checkbox' });
      var status = h('p', { class: 'muted', role: 'status' });
      var save = h('button', { type: 'button', class: 'primary', onclick: function () {
        var reader = name.value.trim();
        if (!reader) { status.textContent = T('כתבו שם, כדי שידעו מי מקריא.'); return; }
        if (Store.shared && !agree.checked) { status.textContent = T('כדי לשתף, סמנו את תיבת ההסכמה.'); return; }
        write('kd.name', reader); save.disabled = true; status.textContent = T('שומר…');
        Store.save({ medId: rid(m), reader: reader, lines: m.lines.length, durations: durs }, blobs).then(function () { return Store.list(rid(m)); }).then(function (l) { var r = l.filter(sendable)[0]; if (r) sendScreen(m, r, true); else detail(m); },
          function () { save.disabled = false; status.textContent = T('השמירה לא הצליחה. בדקו את החיבור או את המקום הפנוי ונסו שוב.'); });
      } }, Store.shared ? T('לשתף את ההקלטה') : T('לשמור במכשיר'));
      body.innerHTML = '';
      body.append(h('h2', {}, T('ההקלטה מוכנה')), h('p', {}, m.name + ', ' + m.lines.length + T(' שורות בקולכם.')),
        h('label', { class: 'field' }, T('שם המקריא'), name),
        Store.shared ? h('label', { class: 'check' }, agree, T('אני מסכים שכל מי שנכנס לאתר יוכל לשמוע את ההקלטה.')) : '',
        status, save);
    }
    openLayer('sheet', m.hue, [closeButton(function () {
      if (!blobs.length || confirm(T('לצאת? ההקלטה עוד לא נשמרה.'))) closeLayer();
    }), body]);
    cleanup = function () {
      alive = false; clearTimeout(limit); cancelAnimationFrame(raf);
      if (rec && rec.state === 'recording') rec.stop();
      if (stream) stream.getTracks().forEach(function (t) { t.stop(); });
      if (meterCtx) meterCtx.close(); if (url) URL.revokeObjectURL(url);
    };
    go(0);
  }

  /* ---------- קישור לחבר ---------- */
  function copyText(text, status) {
    (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { status.textContent = T('הקישור הועתק.'); }, function () { status.textContent = T('לא הצלחתי להעתיק. לחצו לחיצה ארוכה על הקישור.'); });
  }
  function linkBox(m, rec) {
    var box = h('div', { class: 'link-box' });
    function idle(text) {
      var status = h('p', { class: 'muted', role: 'status' }, text || ''), busy = false;
      var make = h('button', { type: 'button', class: 'primary', onclick: function () {
        if (busy) return; busy = true; make.disabled = true;
        Store.load(rec).then(function (blobs) {
          return Share.upload({ medId: rid(m), reader: rec.reader, lines: m.lines.length, durations: rec.durations }, blobs, function (x) { status.textContent = T('מכין את הקישור…') + ' ' + Math.round(x * 100) + '%'; });
        }).then(function (id) { return Store.setShare(rec, id); }).then(done, function (e) {
          busy = false; make.disabled = false;
          status.textContent = e && e.code === 'size' ? T('ההקלטה גדולה מדי לקישור. אפשר לשלוח אותה כקובץ.') : T('הקישור לא נוצר. בדקו את החיבור לאינטרנט ונסו שוב.');
        });
      } }, T('ליצור קישור'));
      box.innerHTML = '';
      box.append(h('h3', {}, T('קישור לחבר')),
        h('p', {}, T('החבר פותח את הקישור, וההקלטה נשמרת אצלו באַיִן, בקול שלכם.')),
        h('p', { class: 'muted' }, T('כדי שזה יעבוד, ההקלטה עולה לענן. כל מי שיש לו את הקישור יכול לשמוע אותה, ואפשר לבטל בכל רגע.')), status, make);
    }
    function done() {
      var url = Share.link(rec.share), text = T('הקלטתי לך מדיטציה: ') + m.name;
      var status = h('p', { class: 'muted', role: 'status' });
      var cancel = h('button', { type: 'button', class: 'link', onclick: function () {
        if (!confirm(T('לבטל את הקישור? מי שכבר שמר את ההקלטה אצלו ימשיך לשמוע אותה.'))) return;
        cancel.disabled = true; status.textContent = T('מבטל…');
        Share.remove(rec.share).then(function () { return Store.setShare(rec, null); }).then(function () { idle(T('הקישור בוטל, וההקלטה נמחקה מהענן.')); },
          function () { cancel.disabled = false; status.textContent = T('הביטול לא הצליח. בדקו את החיבור ונסו שוב.'); });
      } }, T('לבטל את הקישור'));
      box.innerHTML = '';
      box.append(h('h3', {}, T('הקישור מוכן')), h('p', { class: 'share-url', dir: 'ltr' }, url),
        h('div', { class: 'row-actions' },
          navigator.share ? h('button', { type: 'button', class: 'primary', onclick: function () { navigator.share({ title: m.name, text: text, url: url }).catch(function (e) { if (e && e.name !== 'AbortError') copyText(url, status); }); } }, T('לשלוח לחבר')) : '',
          h('button', { type: 'button', class: navigator.share ? 'ghost' : 'primary', onclick: function () { copyText(url, status); } }, T('להעתיק את הקישור'))),
        status, cancel);
    }
    if (rec.share) done(); else idle();
    return box;
  }
  /* מי שהתקין את אַיִן במסך הבית באייפון מדביק כאן, כי קישורים נפתחים שם בספארי */
  function gotLink() {
    var inp = h('input', { type: 'text', dir: 'ltr', 'aria-label': T('הקישור שקיבלתם'), placeholder: 'https://', autocomplete: 'off' }), st = h('p', { class: 'muted', role: 'status' });
    return h('details', { class: 'got-link' }, h('summary', {}, T('קיבלתם הקלטה מחבר?')),
      h('label', { class: 'field' }, T('הדביקו כאן את הקישור'), inp), st,
      h('button', { type: 'button', class: 'primary', onclick: function () { var id = Share.parse(inp.value); if (id) openShared(id); else st.textContent = T('זה לא נראה כמו קישור להקלטה. העתיקו את כל הקישור ונסו שוב.'); } }, T('לפתוח את ההקלטה')));
  }
  function clearHash() { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} }
  function openShared(id) {
    var alive = true, status = h('p', { class: 'muted', role: 'status' }, T('מביא את ההקלטה…')), body = h('div', { class: 'sheet-body send' }, h('h2', {}, T('הקלטה מחבר')), status);
    openLayer('sheet', 190, [closeButton(function () { clearHash(); closeLayer(); }), body]);
    cleanup = function () { alive = false; };
    function langOf(x) { return /@en$/.test(x.medId) ? 'en' : 'he'; }
    /* ההקלטה בשפה אחת, והאתר אולי פתוח בשפה השנייה. הקישור נשאר בכתובת עד אחרי המעבר */
    function enter(x) {
      if (langOf(x) !== (window.LANG === 'en' ? 'en' : 'he')) {
        try { history.replaceState(null, '', '#r=' + id); } catch (e) {}
        window.setLang(langOf(x)); return;
      }
      clearHash();
      var m = med(x.medId.replace(/@en$/, ''));
      if (m) detail(m, 's' + id);
    }
    function error(e) {
      if (!alive) return;
      var gone = e && (e.code === 404 || e.code === 403);
      status.textContent = gone ? T('הקישור הזה כבר לא פעיל. בקשו מהחבר לשלוח קישור חדש.') : e && e.code === 'old' ? T('ההקלטה לא מתאימה לגרסה הזאת של המדיטציה. רעננו את הדף ונסו שוב.') : T('ההקלטה לא נטענה. בדקו את החיבור לאינטרנט ונסו שוב.');
      if (!gone) body.append(h('button', { type: 'button', class: 'primary', onclick: function () { openShared(id); } }, T('לנסות שוב')));
    }
    Store.received(id).catch(function () { return null; }).then(function (have) {
      if (!alive) return;
      if (have) { enter(have); return; }
      return Share.info(id).then(function (x) {
        if (!alive) return;
        var bare = x.medId.replace(/@en$/, ''), m = med(bare), en = (window.MEDITATIONS_EN || {})[bare], he = window.LANG === 'en' ? null : m;
        if (!m || m.lines.length !== x.lines) { var e = new Error('old'); e.code = 'old'; throw e; }
        var name = langOf(x) === 'en' && en ? en[0] : (he || m).name;
        status.textContent = '';
        var ios = /iP(hone|ad|od)/.test(navigator.userAgent) && navigator.standalone === false;
        var go = h('button', { type: 'button', class: 'primary', onclick: function () {
          go.disabled = true;
          Share.download(x, function (p) { if (alive) status.textContent = T('שומר…') + ' ' + Math.round(p * 100) + '%'; }).then(function (blobs) { return Store.receive(x, blobs); })
            .then(function () { if (alive) enter(x); }, function (e) { go.remove(); error(e); });
        } }, T('לשמור ולהקשיב'));
        body.innerHTML = '';
        body.append(h('span', { class: 'moon big', 'aria-hidden': 'true' }), h('h2', {}, name), h('p', { class: 'sub' }, T('בקולו של ') + x.reader),
          h('p', {}, T('מישהו הקליט ושלח לכם מדיטציה. היא תישמר במכשיר הזה, ותמצאו אותה בתוך המדיטציה, תחת "מי מקריא".')),
          status, go,
          ios ? h('details', { class: 'got-link' }, h('summary', {}, T('אַיִן מותקנת אצלכם במסך הבית?')), h('p', {}, T('העתיקו את הקישור, פתחו את אַיִן ממסך הבית, ובלשונית "הקלטה" הדביקו אותו תחת "קיבלתם הקלטה מחבר?".')),
            h('button', { type: 'button', class: 'ghost', onclick: function () { copyText(Share.link(id), status); } }, T('להעתיק את הקישור'))) : '');
      });
    }).then(null, error);
  }
  function checkLink() { var id = Share.on && Share.parse(location.hash); if (id) openShared(id); }
  addEventListener('hashchange', checkLink);

  /* ---------- הורדה ושליחה של הקלטה אישית ---------- */
  function sendable(rec) { return rec && rec.mine && !rec.from && window.Render && Render.supported() && window.Worker; }
  function sendScreen(m, rec, fresh) {
    var minutes = m.min, alive = true, job = null, url = null, run = 0;
    var durations = [3, 5, 10, 15, 20, 30].filter(function (d) { return !m.care || d >= 15; });
    if (durations.indexOf(minutes) < 0) durations.push(minutes);
    durations.sort(function (a, b) { return a - b; });
    var status = h('p', { class: 'muted', role: 'status' }), out = h('div', { class: 'send-out' });
    var make = h('button', { type: 'button', class: 'primary', onclick: prepare }, T('להכין את הקובץ'));
    function drop() { run++; if (job) { job.stop(); job = null; } if (url) { URL.revokeObjectURL(url); url = null; } out.innerHTML = ''; status.textContent = ''; make.hidden = false; make.disabled = false; }
    function say(x) { status.textContent = T('מכין את הקובץ…') + ' ' + Math.round(x * 100) + '%'; }
    function prepare() {
      drop(); var me = run; function stale() { return !alive || me !== run; }
      make.disabled = true; say(0);
      var len = 0;
      Store.load(rec).then(function (blobs) { return Promise.all(blobs.map(Render.decode)); }).then(function (buffers) {
        if (stale()) return null;
        var p = plan(m, minutes * 60, buffers, false);
        return Render.build({ raw: true, total: p.total, cues: p.cues, buffers: buffers, bell: prefs.bell, ambient: prefs.ambient, volume: prefs.volume, interval: 0, onProgress: function (x) { if (!stale()) say(x * .4); } });
      }).then(function (r) {
        if (!r || stale()) return null;
        len = r.duration;
        job = Render.mp3(r.pcm, { TIT2: m.name, TPE1: rec.reader, TALB: T('אַיִן') }, function (x) { if (!stale()) say(.4 + x * .6); });
        return job.promise;
      }).then(function (blob) {
        if (!blob || stale()) return;
        job = null; ready(blob, len);
      }).then(null, function () { if (!stale()) { make.disabled = false; status.textContent = T('לא הצלחתי להכין את הקובץ. נסו שוב, או בחרו זמן קצר יותר.'); } });
    }
    function ready(blob, len) {
      var fname = (m.name + ' - ' + rec.reader).replace(/[\\/:*?"<>|\u0000-\u001f]/g, '').trim() + '.mp3';
      var file = null, can = false;
      try { file = new File([blob], fname, { type: 'audio/mpeg' }); can = !!(navigator.share && navigator.canShare && navigator.canShare({ files: [file] })); } catch (e) {}
      url = URL.createObjectURL(blob); make.hidden = true;
      status.textContent = T('הקובץ מוכן: ') + clock(len) + T(' דקות, ') + (blob.size / 1048576).toFixed(1) + ' MB';
      function share() {
        navigator.share({ files: [file], title: m.name }).catch(function (e) {
          if (e && e.name !== 'AbortError') status.textContent = T('השליחה לא נפתחה. הורידו את הקובץ וצרפו אותו להודעה.');
        });
      }
      /* באפליקציה מותקנת באייפון אין הורדה רגילה, ושומרים דרך חלון השיתוף */
      var app = navigator.standalone === true || !!window.Capacitor;
      function save() {
        if (app && can) { share(); return; }
        var a = h('a', { href: url, download: fname }); document.body.append(a); a.click(); a.remove();
        status.textContent = T('הקובץ יורד. תמצאו אותו בתיקיית ההורדות.');
      }
      var sendBtn = can ? h('button', { type: 'button', class: 'primary', onclick: share }, T('לשלוח לחבר')) : '';
      out.append(h('audio', { controls: true, src: url }),
        h('div', { class: 'row-actions' }, sendBtn, h('button', { type: 'button', class: can ? 'ghost' : 'primary', onclick: save }, T('להוריד את הקובץ'))),
        h('p', { class: 'muted' }, !can ? T('בדפדפן הזה מורידים את הקובץ ומצרפים אותו להודעה, למשל בוואטסאפ.')
          : app ? T('לשמירה בטלפון בוחרים "שמירה בקבצים" בחלון שנפתח.') : T('לחיצה על "לשלוח לחבר" פותחת את וואטסאפ, מייל וכל אפליקציה אחרת שמותקנת אצלכם.')));
      if (sendBtn) sendBtn.focus({ preventScroll: true });
    }
    openLayer('sheet', m.hue, [closeButton(), h('div', { class: 'sheet-body send' },
      h('h2', {}, fresh ? T('ההקלטה נשמרה') : T('להוריד או לשלוח')),
      h('p', { class: 'sub' }, m.name + ' · ' + T('בקולו של ') + rec.reader),
      Share.on ? linkBox(m, rec) : '', Share.on ? h('h3', {}, T('או כקובץ שמע')) : '',
      h('p', {}, T('כאן מכינים קובץ שמע אחד, עם הקול שלכם, השקט בין השורות והפעמונים. החבר פשוט לוחץ ומקשיב, בלי להיכנס לאתר.')),
      h('h3', {}, T('כמה זמן')),
      chips(durations.map(function (d) { return [d, d + T(' דק׳')]; }), minutes, function (v) { minutes = v; drop(); }, T('משך')),
      h('details', { class: 'adjust', onchange: drop, onclick: function (e) { if (e.target.closest('.chips')) drop(); } }, h('summary', {}, T('פעמון וצלילי רקע')), soundControls()),
      status, make, out,
      h('button', { type: 'button', class: 'link', onclick: function () { detail(m); } }, T('למדיטציה עצמה')))]);
    cleanup = function () { alive = false; if (job) job.stop(); if (url) URL.revokeObjectURL(url); };
  }

  /* ---------- יומן ---------- */
  /* ---------- כתיבה אישית אחרי מדיטציה (נשמרת רק במכשיר) ---------- */
  var KINDS = [['words', T('מילים')], ['poem', T('שיר')], ['free', T('כתיבה חופשית')]];
  var PROMPTS = {
    words: [T('איזו מילה אחת מתאימה לרגע הזה?'), T('שלוש מילים על איך אתם מרגישים עכשיו.'), T('מילה שרציתם לשמוע, ומילה שרציתם להניח.')],
    poem: [T('כתבו כמה שורות על מה שעלה, בלי חרוזים ובלי לתקן.'), T('שיר קצר על הנשימה, או על השקט שנשאר.'), T('התחילו במשפט "עכשיו אני..." והמשיכו.')],
    free: [T('מה עלה בכם במדיטציה? כתבו בלי לעצור ובלי לתקן.'), T('מה הרגשתם בגוף, ומה עבר בראש?'), T('מכתב קצר לעצמכם, להיום.')]
  };
  function getNotes() { return read('kd.notes', []); }
  function putNote(n) {
    var all = getNotes().filter(function (x) { return x.id !== n.id; });
    if (n.text.trim()) all.unshift(n);
    write('kd.notes', all.slice(0, 2000));
  }
  function dropNote(id) { write('kd.notes', getNotes().filter(function (x) { return x.id !== id; })); }
  function writer(existing, medName, hue) {
    var note = existing ? Object.assign({}, existing) : { id: 'n' + Date.now(), t: Date.now(), kind: 'free', text: '', med: medName || '' };
    var pi = 0, deleted = false;
    var prompt = h('p', { class: 'prompt' });
    var ta = h('textarea', { class: 'write', rows: '9', 'aria-label': T('הכתיבה שלכם'), placeholder: T('כותבים כאן…'), oninput: function () { note.text = ta.value; save(); } });
    ta.value = note.text;
    var status = h('p', { class: 'note', role: 'status' });
    var kindRow = chips(KINDS, note.kind, function (v) { note.kind = v; pi = 0; setPrompt(); save(); }, T('סוג הכתיבה'));
    function setPrompt() { prompt.textContent = PROMPTS[note.kind][pi % 3]; }
    function save() { if (!deleted) { putNote(note); status.textContent = note.text.trim() ? T('נשמר במכשיר הזה') : ''; } }
    function leave() { save(); closeLayer(); if (tab === 'journal' || !existing) show('journal'); }
    function shareText() {
      return (note.text.trim() + '\n\n— ' + T('אַיִן') + (note.med ? ' · ' + note.med : '') + ' · ' + new Date(note.t).toLocaleDateString(LOC));
    }
    function share() {
      if (!note.text.trim()) return;
      var text = shareText();
      if (navigator.share) navigator.share({ text: text }).catch(function () {});
      else if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { status.textContent = T('הועתק, אפשר להדביק בכל מקום'); }, function () { status.textContent = T('לא הצלחתי להעתיק'); });
    }
    setPrompt();
    openLayer('sheet', hue || 262, [
      closeButton(leave),
      h('div', { class: 'sheet-body' },
        h('h2', {}, T('מה עלה?')),
        h('p', { class: 'sub' }, note.med ? T('אחרי: ') + note.med : new Date(note.t).toLocaleDateString(LOC)),
        kindRow, prompt,
        h('button', { type: 'button', class: 'link', onclick: function () { pi++; setPrompt(); } }, T('רעיון אחר')),
        ta, status,
        h('div', { class: 'row-actions' },
          h('button', { type: 'button', class: 'primary', onclick: share }, navigator.share ? T('לשתף') : T('להעתיק לשיתוף')),
          h('button', { type: 'button', class: 'ghost', onclick: leave }, T('סיום'))),
        existing ? h('button', { type: 'button', class: 'link', onclick: function () {
          if (confirm(T('למחוק את הכתיבה הזו?'))) { deleted = true; dropNote(note.id); closeLayer(); show('journal'); }
        } }, T('למחוק')) : null)
    ]);
    setTimeout(function () { if (!existing) ta.focus(); }, 300);
  }

  function notesList() {
    var all = getNotes(), kinds = {}; KINDS.forEach(function (k) { kinds[k[0]] = k[1]; });
    if (!all.length) return h('p', { class: 'note' }, T('אחרי מדיטציה אפשר לכתוב כאן מילים, שיר או כל מה שעלה. זה נשמר רק אצלכם.'));
    return h('ul', { class: 'notes' }, all.map(function (n) {
      return h('li', {}, h('button', { type: 'button', class: 'note-card', onclick: function () { writer(n, n.med, 262); } },
        h('small', {}, new Date(n.t).toLocaleDateString(LOC) + ' · ' + kinds[n.kind] + (n.med ? ' · ' + n.med : '')),
        h('span', {}, n.text)));
    }));
  }
  function journal() {
    var log = read('kd.log', []);
    function key(d) { return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate(); }
    var byDay = {}; log.forEach(function (e) { var k = key(new Date(e.t)); byDay[k] = (byDay[k] || 0) + e.min; });
    var streak = 0, d = new Date();
    if (!byDay[key(d)]) d.setDate(d.getDate() - 1);
    while (byDay[key(d)]) { streak++; d.setDate(d.getDate() - 1); }
    var total = log.reduce(function (s, e) { return s + e.min; }, 0);
    var month = h('div', { class: 'month', role: 'img', 'aria-label': T('ימי תרגול בארבעת השבועות האחרונים') });
    for (var i = 27; i >= 0; i--) {
      var day = new Date(); day.setDate(day.getDate() - i);
      var v = byDay[key(day)] || 0;
      month.append(h('i', { class: v ? 'lit' : '', style: v ? 'opacity:' + Math.min(1, .45 + v / 30) : null, title: day.toLocaleDateString(LOC) + ': ' + mins(v) }));
    }
    view.append(
      h('header', { class: 'page-head' }, h('h1', {}, T('יומן')), h('p', {}, log.length ? T('כל נקודת אור היא יום שבו עצרתם.') : T('אחרי המדיטציה הראשונה תידלק כאן נקודת אור.'))),
      h('dl', { class: 'stats' },
        h('div', {}, h('dt', {}, T('ימים ברצף')), h('dd', {}, String(streak))),
        h('div', {}, h('dt', {}, T('דקות בסך הכול')), h('dd', {}, String(total))),
        h('div', {}, h('dt', {}, T('ישיבות')), h('dd', {}, String(log.length)))),
      h('button', { type: 'button', class: 'primary write-new', onclick: function () { writer(null, '', 262); } }, T('כתיבה חדשה')),
      h('h3', {}, T('הכתיבה שלי')), notesList(),
      h('h3', {}, T('28 הימים האחרונים')), month,
      h('p', { class: 'note' }, (log.length ? '' : T('כל יום שתתרגלו יידלק כאן בעיגול. ')) + T('היומן נשמר רק במכשיר הזה.')));
  }

  /* ---------- שמיים ---------- */
  (function sky() {
    var c = document.getElementById('stars'), g = c.getContext('2d'), stars = [], still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    function size() {
      c.width = innerWidth; c.height = innerHeight; stars = [];
      for (var i = 0; i < Math.min(60, innerWidth / 10); i++) stars.push([Math.random() * c.width, Math.random() * c.height * .8, Math.random() * 2.2 + .6, Math.random() * 6]);
      draw(0);
    }
    function draw(t) {
      g.clearRect(0, 0, c.width, c.height); g.fillStyle = '#ffffff';
      stars.forEach(function (s) { g.globalAlpha = .25 + .6 * (1 + Math.sin(t / 1600 + s[3])) / 2; g.beginPath(); g.arc(s[0], s[1], s[2], 0, 7); g.fill(); });
    }
    addEventListener('resize', size); size();
    if (!still) setInterval(function () { if (!document.hidden) draw(performance.now()); }, 90);
  })();

  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !layer.hidden) { var x = layer.querySelector('.close'); if (x) x.click(); } });
  var meta = document.querySelector('meta[name=theme-color]');
  function theme(t) {
    document.documentElement.dataset.theme = t; if (meta) meta.content = t === 'dark' ? '#1b2724' : '#f4efe3';
  }
  theme(document.documentElement.dataset.theme || 'light');
  document.getElementById('theme').addEventListener('click', function () {
    var t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; setPref('theme', t); theme(t);
  });
  show('home');
  checkLink();
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) afterDesign(function () { navigator.serviceWorker.register('sw.js').catch(function () {}); }, 2500);

  /* ---------- שפה ---------- */
  (function () {
    var en = window.LANG === 'en';
    [].forEach.call(document.querySelectorAll('#tabs span'), function (s) { s.textContent = T(s.textContent); });
    document.getElementById('tabs').setAttribute('aria-label', T('ניווט'));
    var th = document.getElementById('theme'); th.setAttribute('aria-label', T('מעבר בין מצב בהיר לכהה'));
    document.title = T('אַיִן · מדיטציות מודרכות');
    var d = document.querySelector('meta[name=description]'); if (d) d.content = T('מקום שקט להאט בו: מדיטציות מודרכות בעברית, הקלטה בקול שלכם, שעון ופעמון.');
    var lb = document.getElementById('lang'); lb.textContent = en ? 'עב' : 'EN'; lb.setAttribute('aria-label', en ? 'עברית' : 'English'); lb.lang = en ? 'he' : 'en';
    lb.addEventListener('click', function () { window.setLang(en ? 'he' : 'en'); });
  })();
})();
