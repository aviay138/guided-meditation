(function () {
  'use strict';
  var MEDS = window.MEDITATIONS;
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
  function mins(n) { return n === 1 ? 'דקה' : n + ' דקות'; }

  var prefs = Object.assign({ bell: 'bowl', ambient: 'none', volume: .5, minutes: 10, interval: 0, cat: 'all' }, read('kd.prefs', {}));
  if (!Array.isArray(prefs.ambient)) prefs.ambient = prefs.ambient && prefs.ambient !== 'none' ? [prefs.ambient] : [];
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
    var row = h('div', { class: 'chips', role: 'group', 'aria-label': 'צלילי רקע' });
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
      h('h3', {}, 'פעמון'),
      chips(bells, prefs.bell, function (v) { setPref('bell', v); Sound.bell(v, 0, 'start'); }, 'סוג הפעמון'),
      h('button', { type: 'button', class: 'link', onclick: function () { Sound.bell(prefs.bell, 0, 'end'); } }, 'לשמוע את פעמון הסיום'),
      h('h3', {}, 'צלילי רקע (אפשר לערבב)'), row,
      h('label', { class: 'range' }, 'עוצמת הרקע', h('input', { type: 'range', min: '0', max: '1', step: '.05', value: prefs.volume, oninput: function (e) {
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
  function closeButton(fn) { return h('button', { type: 'button', class: 'close', 'aria-label': 'סגירה', onclick: fn || closeLayer }, '✕'); }

  /* ---------- מסכים ---------- */
  var tab = 'home';
  var SCREENS = { home: home, timer: timerScreen, studio: studio, journal: journal };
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
    if (hr >= 5 && hr < 12) return ['בוקר טוב', 'modeh'];
    if (hr >= 12 && hr < 17) return ['צהריים שקטים', 'breathing'];
    if (hr >= 17 && hr < 21) return ['ערב טוב', 'candle'];
    return ['לילה טוב', 'sleep'];
  }

  var HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9-9.4C2 7.800 4.200 5 7.200 5c1.900 0 3.700 1 4.800 2.700C13.100 6 14.900 5 16.800 5c3 0 5.200 2.800 4.200 6.100-1.500 4.800-9 9.400-9 9.400Z"/></svg>';
  function isFav(id) { return (prefs.favs || []).indexOf(id) >= 0; }
  function favButton(m, cls, after) {
    var b = h('button', { type: 'button', class: cls, 'aria-pressed': String(isFav(m.id)), 'aria-label': 'מועדף: ' + m.name, html: HEART, onclick: function (e) {
      e.stopPropagation();
      var f = (prefs.favs || []).filter(function (x) { return x !== m.id; });
      if (!isFav(m.id)) f.push(m.id);
      setPref('favs', f); b.setAttribute('aria-pressed', String(isFav(m.id)));
      if (after) after();
    } });
    return b;
  }
  /* ---------- צורות: חלון קשת ונוף חתוך מנייר ---------- */
  var GLYPH = {
    calm: 'M20 14.5A8.5 8.5 0 1 1 9.5 4 7 7 0 0 0 20 14.5Z',
    heart: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z',
    focus: 'M3 9c3-3 5 3 9 0s6-3 9 0M3 15c3-3 5 3 9 0s6-3 9 0',
    body: 'M2.5 19 9 7l4.2 7.4 2.3-3.6L21.5 19Z',
    inner: 'M6 20V11a6 6 0 0 1 12 0v9Z',
    jewish: 'M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 2.5 2 2.5C11 9 11 6 12 3Z'
  };
  function tile(m, big) {
    var d = GLYPH[m.cat] || GLYPH.calm, line = m.cat === 'focus';
    return h('span', { class: 'tile' + (big ? ' big' : ''), 'aria-hidden': 'true',
      html: '<svg viewBox="0 0 24 24"><path d="' + d + '"' + (line ? ' fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"' : ' fill="currentColor"') + '/></svg>' });
  }
  var archN = 0;
  function arch(extra) {
    var id = 'ar' + (++archN);
    return '<svg class="arch ' + (extra || '') + '" viewBox="0 0 100 130" aria-hidden="true"><defs><clipPath id="' + id + '"><path d="M6 128V50a44 44 0 0 1 88 0v78Z"/></clipPath></defs>' +
      '<g clip-path="url(#' + id + ')"><rect class="a-sky" width="100" height="130"/><circle class="a-sun" cx="50" cy="70" r="17"/>' +
      '<path class="a-h1" d="M0 96c14-14 24-20 38-10 10 7 18 4 28-6 12-12 24-8 34 4V130H0Z"/>' +
      '<path class="a-h2" d="M0 108c16-8 28-8 42 0s30 8 58-4V130H0Z"/>' +
      '<g class="a-sea"><path d="M0 112c10-5 15 5 25 0s15-5 25 0 15 5 25 0 15-5 25 0V170H0Z"/><path class="a-w" d="M12 122h18M44 128h26M70 120h16"/></g></g>' +
      '<path class="a-edge" d="M6 128V50a44 44 0 0 1 88 0v78"/><path class="done" pathLength="100" d="M6 128V50a44 44 0 0 1 88 0v78"/></svg>';
  }
  function row(m, onClick, after) {
    return h('li', { class: 'item' }, h('button', { type: 'button', class: 'row', hue: m.hue, onclick: onClick },
      h('span', { class: 'row-min' }, h('b', {}, String(m.min)), h('i', {}, 'דק׳')),
      h('span', { class: 'row-text' }, h('strong', {}, m.name), h('small', {}, m.sub)),
      tile(m)), favButton(m, 'fav', after));
  }

  function home() {
    var g = greeting(), suggested = med(g[1]);
    var list = h('ul', { class: 'list' }), note = h('p', { class: 'note' });
    function fill(cat) {
      setPref('cat', cat); list.innerHTML = '';
      var shown = MEDS.filter(function (m) { return cat === 'all' || (cat === 'fav' ? isFav(m.id) : m.cat === cat); });
      shown.forEach(function (m) {
        list.append(row(m, function () { detail(m); }, cat === 'fav' ? function () { fill('fav'); } : null));
      });
      note.textContent = cat === 'fav' && !shown.length ? 'עוד אין מועדפים. לחצו על הלב ליד מדיטציה כדי לשמור אותה כאן.' : cat === 'jewish'
        ? 'תרגולים מהמסורת היהודית, בניסוח חדש. רובם בהשראת השיטות שתיאר אריה קפלן בספרו Jewish Meditation, ואינם ציטוט ממנו.'
        : '';
    }
    view.append(
      h('header', { class: 'hero' },
        h('p', { class: 'brand' }, h('span', { class: 'logo', 'aria-hidden': 'true', html: '<svg viewBox="0 0 28 28"><path d="M6 25V13a8 8 0 0 1 16 0v12M3 25h22"/></svg>' }), 'מרחב'),
        h('button', { type: 'button', class: 'scape', 'aria-label': 'להתחיל: ' + suggested.name, onclick: function () { detail(suggested); }, html: arch('hero') }),
        h('h1', {}, g[0]),
        h('p', {}, 'מתאים לעכשיו: ', h('button', { type: 'button', class: 'link', onclick: function () { detail(suggested); } }, suggested.name))),
      chips([window.CATEGORIES[0], ['fav', 'מועדפים']].concat(window.CATEGORIES.slice(1)), prefs.cat, fill, 'סינון'),
      list, note);
    fill(prefs.cat);
  }

  /* ---------- פרטי מדיטציה ---------- */
  function detail(m) {
    var minutes = m.min, voice = null;
    var voices = h('div', { class: 'voices' }, h('p', { class: 'muted' }, 'טוען הקלטות…'));
    var startBtn = h('button', { type: 'button', class: 'primary', onclick: function () { start(); } }, 'להתחיל');
    var status = h('p', { class: 'muted', role: 'status' });
    var closed = false;

    function renderVoices(list) {
      voices.innerHTML = '';
      function option(rec, title, meta) {
        var b = h('button', { type: 'button', class: 'voice', 'aria-pressed': String(voice === rec), onclick: function () {
          voice = rec; [].forEach.call(voices.querySelectorAll('.voice'), function (x) { x.setAttribute('aria-pressed', 'false'); });
          b.setAttribute('aria-pressed', 'true');
        } }, h('strong', {}, title), h('small', {}, meta));
        var line = h('div', { class: 'voice-line' }, b);
        if (rec && rec.mine) line.append(h('button', { type: 'button', class: 'del', onclick: function () {
          if (confirm('למחוק את ההקלטה של ' + rec.reader + '?')) Store.remove(rec).then(refresh, function () { status.textContent = 'המחיקה לא הצליחה. נסו שוב.'; });
        } }, 'מחיקה'));
        voices.append(line);
      }
      if (voice) voice = list.filter(function (r) { return r.id === voice.id; })[0] || null;
      if (!voice && list.length) voice = list[0];
      list.forEach(function (r) {
        option(r, 'בקולו של ' + r.reader, (r.where === 'cloud' ? 'משותף לכולם' : 'שמור במכשיר הזה') + ' · ' + new Date(r.created).toLocaleDateString('he-IL'));
      });
      option(null, 'בלי קול', 'הטקסט מופיע על המסך, שורה אחר שורה');
    }
    function refresh() { Store.list(m.id).then(function (l) { if (!closed) renderVoices(l); }); }

    function start() {
      Sound.reset(); var ctx = Sound.get();   /* בתוך הלחיצה, כדי שהדפדפן ירשה צליל */
      startBtn.disabled = true; status.textContent = voice ? 'מביא את ההקלטה…' : '';
      var load = voice
        ? Store.load(voice).then(function (blobs) {
            return Promise.all(blobs.map(function (b) {
              return b.arrayBuffer().then(function (a) { return new Promise(function (ok, no) { ctx.decodeAudioData(a, ok, no); }); });
            }));
          })
        : Promise.resolve(null);
      load.then(function (buffers) { if (!closed) player(m, minutes * 60, buffers, voice && voice.reader); },
        function () { startBtn.disabled = false; status.textContent = 'לא הצלחתי לנגן את ההקלטה הזו בדפדפן הזה. בחרו קול אחר או "בלי קול".'; });
    }

    var durations = [3, 5, 10, 12, 15, 20, 30];
    if (durations.indexOf(minutes) < 0) durations.push(minutes);
    durations.sort(function (a, b) { return a - b; });

    openLayer('sheet', m.hue, [
      closeButton(), favButton(m, 'close fav-top'),
      h('div', { class: 'sheet-body' },
        tile(m, true),
        h('h2', {}, m.name), h('p', { class: 'sub' }, m.sub),
        h('h3', {}, 'כמה זמן'),
        chips(durations.map(function (d) { return [d, d + ' דק׳']; }), minutes, function (v) { minutes = v; }, 'משך'),
        h('h3', {}, 'מי מקריא'), voices,
        h('button', { type: 'button', class: 'link', onclick: function () { recorder(m); } }, 'להקליט את המדיטציה בקולי'),
        soundControls(),
        h('details', {}, h('summary', {}, 'לקרוא את כל ההדרכה'), m.lines.map(function (l) { return h('p', { class: 'script' }, l[0]); })),
        h('div', { class: 'dock' }, status, startBtn))
    ]);
    cleanup = function () { closed = true; };
    refresh();
  }

  /* ---------- נגן ---------- */
  /* פורסים את השורות על פני הזמן שנבחר: זמן הדיבור קבוע, והשקט מתחלק לפי המשקלים */
  function plan(m, total, buffers) {
    var lead = 5;
    var speak = m.lines.map(function (l, i) { return buffers ? buffers[i].duration : Math.max(4, l[0].length / 11); });
    var weight = m.lines.reduce(function (s, l, i) { return s + (i < m.lines.length - 1 ? l[1] : 0); }, 0);
    var free = total - lead - speak.reduce(function (a, b) { return a + b; }, 0) - 3;
    var at = lead, cues = m.lines.map(function (l, i) {
      var cue = { at: at, text: l[0] };
      at += speak[i] + Math.max(2, free * l[1] / weight);
      return cue;
    });
    var last = cues[cues.length - 1];
    return { cues: cues, total: Math.max(total, last.at + speak[speak.length - 1] + 3) };
  }

  function candle() {
    return h('div', { class: 'candle', 'aria-hidden': 'true' }, h('div', { class: 'flame' }, h('i'), h('b')), h('div', { class: 'wick' }), h('div', { class: 'wax' }));
  }

  /* m = null עבור שעון מדיטציה */
  function player(m, seconds, buffers, reader) {
    var ctx = Sound.get();
    var p = m ? plan(m, seconds, buffers) : { cues: [], total: seconds };
    var t0 = ctx.currentTime + .15, total = p.total;
    var amb = Sound.ambient(prefs.ambient, prefs.volume);
    Sound.bell(prefs.bell, t0, 'start');
    if (buffers) p.cues.forEach(function (c, i) { Sound.play(buffers[i], t0 + c.at, 1, false); });
    if (!m && prefs.interval) for (var t = prefs.interval * 60; t < total - 20; t += prefs.interval * 60) Sound.bell(prefs.bell, t0 + t, 'interval');
    Sound.bell(prefs.bell, t0 + total, 'end');

    var time = h('div', { class: 'time', role: 'timer', dir: 'ltr' }, clock(total));
    var phase = h('div', { class: 'phase' });
    var line = h('p', { class: 'line', 'aria-live': 'polite' }, m ? '' : 'יושבים בשקט. הפעמון יקרא לכם.');
    var halo = h('div', { class: 'halo tide' });
    var isCandle = m && m.scene === 'candle';
    if (isCandle) halo = h('div', { class: 'halo plain' }, candle());
    var C = 100;
    var ring = h('div', { class: 'ring', html: arch(isCandle ? 'night' : '') });
    ring.querySelector('.done').setAttribute('stroke-dasharray', '100'); ring.querySelector('.done').setAttribute('stroke-dashoffset', '100');
    ring.append(halo);
    var toggle = h('button', { type: 'button', class: 'primary', onclick: function () {
      if (ctx.state === 'running') ctx.suspend().then(sync); else ctx.resume().then(sync);
    } }, 'להשהות');
    function sync() { toggle.textContent = ctx.state === 'running' ? 'להשהות' : 'להמשיך'; layer.classList.toggle('paused', ctx.state !== 'running'); }
    ctx.onstatechange = sync;

    openLayer('player', m ? m.hue : 262, [
      closeButton(function () { closeLayer(); }),
      h('header', {}, h('h2', {}, m ? m.name : 'שעון מדיטציה'), h('small', {}, reader ? 'בקולו של ' + reader : '')),
      ring, phase, time, line,
      h('div', { class: 'controls' }, toggle)
    ]);

    var lock = null;
    function awake() { if (navigator.wakeLock) navigator.wakeLock.request('screen').then(function (l) { lock = l; }, function () {}); }
    function vis() { if (document.visibilityState === 'visible') awake(); }
    awake(); document.addEventListener('visibilitychange', vis);

    var shown = -1, finished = false;
    var breath = m ? m.breath : [4, 0, 6], cycle = breath[0] + breath[1] + breath[2];
    var timer = setInterval(function () {
      var el = ctx.currentTime - t0;
      if (finished) return;
      if (el >= total) return finish();
      time.textContent = clock(total - Math.max(0, el));
      ring.querySelector('.done').setAttribute('stroke-dashoffset', C * (1 - Math.max(0, el) / total));
      var b = Math.max(0, el) % cycle;
      var label = b < breath[0] ? 'שאיפה' : b < breath[0] + breath[1] ? 'עצירה' : 'נשיפה';
      if (phase.textContent !== label) phase.textContent = label;
      var scale = b < breath[0] ? b / breath[0] : b < breath[0] + breath[1] ? 1 : 1 - (b - breath[0] - breath[1]) / breath[2];
      ring.style.setProperty('--breath', (.5 - Math.cos(Math.PI * scale) / 2).toFixed(3));
      var i = -1; p.cues.forEach(function (c, k) { if (el >= c.at) i = k; });
      if (i !== shown && i >= 0) {
        shown = i; line.classList.remove('in'); void line.offsetWidth; line.textContent = p.cues[i].text; line.classList.add('in');
      }
    }, 100);

    function finish() {
      finished = true; clearInterval(timer);
      var log = read('kd.log', []); log.push({ t: Date.now(), min: Math.round(total / 60), id: m ? m.id : 'timer' }); write('kd.log', log.slice(-1000));
      if (amb) amb.volume(0);
      time.textContent = '0:00'; phase.textContent = ''; line.textContent = 'סיימתם. הישארו עוד רגע עם השקט לפני שאתם קמים.'; line.classList.add('in');
      ring.querySelector('.done').setAttribute('stroke-dashoffset', 0);
      toggle.textContent = 'סיום'; toggle.onclick = null;
      var done = toggle.cloneNode(true); done.addEventListener('click', closeLayer); toggle.replaceWith(done);
    }

    cleanup = function () {
      clearInterval(timer); ctx.onstatechange = null; if (amb) amb.stop(); Sound.reset();
      document.removeEventListener('visibilitychange', vis); if (lock) lock.release().catch(function () {});
    };
  }

  /* ---------- שעון ---------- */
  function timerScreen() {
    var out = h('output', {}, mins(prefs.minutes));
    var dial = h('input', { type: 'range', min: '1', max: '60', value: prefs.minutes, 'aria-label': 'משך בדקות', oninput: function (e) {
      setPref('minutes', +e.target.value); out.textContent = mins(prefs.minutes);
    } });
    view.append(
      h('header', { class: 'page-head' }, h('h1', {}, 'שעון מדיטציה'), h('p', {}, 'פעמון לפתיחה, שקט, ופעמון מיוחד לסיום.')),
      h('div', { class: 'dial' }, out, dial),
      h('h3', {}, 'פעמון ביניים'),
      chips([[0, 'בלי'], [1, 'כל דקה'], [3, 'כל 3 דקות'], [5, 'כל 5 דקות'], [10, 'כל 10 דקות']], prefs.interval, function (v) { setPref('interval', v); }, 'פעמון ביניים'),
      h('div', {}, soundControls()),
      h('button', { type: 'button', class: 'primary', onclick: function () { Sound.reset(); Sound.get(); player(null, prefs.minutes * 60); } }, 'להתחיל לשבת'),
      h('p', { class: 'note' }, 'השאירו את המסך דולק. נעילה של הטלפון עלולה להשתיק את הפעמון.'));
  }

  /* ---------- אולפן ---------- */
  function studio() {
    view.append(
      h('header', { class: 'page-head' }, h('h1', {}, 'הקלטה בקול שלכם'), h('p', {}, 'בוחרים מדיטציה וקוראים שורה אחר שורה. את השקט בין השורות האתר מוסיף לבד, לפי הזמן שהמתרגל בוחר.')),
      h('p', { class: 'note' }, Store.shared ? 'הקלטה שתשמרו תהיה זמינה לכל מי שנכנס לאתר.' : 'כרגע הקלטה נשמרת רק במכשיר הזה. שיתוף לכולם עוד לא חובר.'),
      h('ul', { class: 'list' }, MEDS.map(function (m) { return row(m, function () { recorder(m); }); })));
  }

  function recorder(m) {
    if (!(navigator.mediaDevices && window.MediaRecorder)) {
      openLayer('sheet', m.hue, [closeButton(), h('div', { class: 'sheet-body' }, h('h2', {}, 'הדפדפן הזה לא יודע להקליט'), h('p', {}, 'פתחו את האתר ב־Safari או ב־Chrome עדכניים.'))]);
      return;
    }
    var blobs = [], durs = [], i = 0, stream = null, rec = null, since = 0, meterCtx = null, raf = 0, url = null, alive = true, limit = 0;
    var count = h('p', { class: 'muted' }), bar = h('div', { class: 'progress' }, m.lines.map(function () { return h('i'); }));
    var line = h('p', { class: 'line in' }), meter = h('div', { class: 'meter' }, h('i'));
    var audio = h('audio', { controls: true, hidden: true });
    var msg = h('p', { class: 'muted', role: 'status' }, 'שבו במקום שקט, קרוב למיקרופון, וקראו לאט ובנחת.');
    var recBtn = h('button', { type: 'button', class: 'rec', onclick: toggle }, 'להקליט');
    var prev = h('button', { type: 'button', class: 'ghost', onclick: function () { go(i - 1); } }, 'הקודמת');
    var next = h('button', { type: 'button', class: 'ghost', onclick: function () { if (i < m.lines.length - 1) go(i + 1); else finishScreen(); } }, 'הבאה');
    var body = h('div', { class: 'sheet-body studio' },
      h('h2', {}, m.name), count, bar, line, meter, recBtn, audio, msg, h('div', { class: 'pair' }, prev, next));

    function go(n) {
      i = n; count.textContent = 'שורה ' + (i + 1) + ' מתוך ' + m.lines.length; line.textContent = m.lines[i][0];
      [].forEach.call(bar.children, function (d, k) { d.className = blobs[k] ? 'got' : ''; if (k === i) d.classList.add('now'); });
      recBtn.textContent = blobs[i] ? 'להקליט מחדש' : 'להקליט';
      audio.hidden = !blobs[i];
      if (url) URL.revokeObjectURL(url);
      if (blobs[i]) { url = URL.createObjectURL(blobs[i]); audio.src = url; } else audio.removeAttribute('src');
      prev.disabled = i === 0; next.disabled = !blobs[i];
      next.textContent = i === m.lines.length - 1 ? 'לשמירה' : 'הבאה';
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
          if (blob.size > 950000) msg.textContent = 'השורה ארוכה מדי. הקליטו אותה שוב, בפחות מדקה וחצי.';
          else { blobs[index] = blob; durs[index] = Math.round((Date.now() - since) / 100) / 10; msg.textContent = 'נשמעת טוב? אפשר לשמוע, להקליט מחדש או להמשיך.'; }
          go(index);
        };
        rec.start(); since = Date.now(); limit = setTimeout(function () { if (rec.state === 'recording') rec.stop(); }, 90000);
        recBtn.disabled = false; recBtn.classList.add('on'); recBtn.textContent = 'לעצור'; prev.disabled = next.disabled = true; audio.hidden = true;
        msg.textContent = 'מקליט. קראו את השורה, ואז לחצו לעצור.';
      }).catch(function (err) {
        if (!alive) return;
        var n = err && err.name || 'Error';
        recBtn.disabled = false; stream = null;
        msg.textContent = (n === 'NotAllowedError' || n === 'SecurityError')
          ? 'המיקרופון חסום לאתר הזה. באייפון: הגדרות, Safari, מיקרופון, ובחרו "שאל". או לחצו על אAא בשורת הכתובת, הגדרות האתר, מיקרופון, אפשר. (' + n + ')'
          : n === 'NotFoundError' ? 'לא נמצא מיקרופון במכשיר. (' + n + ')'
          : 'ההקלטה לא התחילה. (' + n + (err && err.message ? ': ' + err.message : '') + ')';
      });
    }
    function finishScreen() {
      var name = h('input', { type: 'text', maxlength: '30', placeholder: 'השם שיוצג', value: read('kd.name', '') });
      var agree = h('input', { type: 'checkbox' });
      var status = h('p', { class: 'muted', role: 'status' });
      var save = h('button', { type: 'button', class: 'primary', onclick: function () {
        var reader = name.value.trim();
        if (!reader) { status.textContent = 'כתבו שם, כדי שידעו מי מקריא.'; return; }
        if (Store.shared && !agree.checked) { status.textContent = 'כדי לשתף, סמנו את תיבת ההסכמה.'; return; }
        write('kd.name', reader); save.disabled = true; status.textContent = 'שומר…';
        Store.save({ medId: m.id, reader: reader, lines: m.lines.length, durations: durs }, blobs).then(function () { detail(m); },
          function () { save.disabled = false; status.textContent = 'השמירה לא הצליחה. בדקו את החיבור או את המקום הפנוי ונסו שוב.'; });
      } }, Store.shared ? 'לשתף את ההקלטה' : 'לשמור במכשיר');
      body.innerHTML = '';
      body.append(h('h2', {}, 'ההקלטה מוכנה'), h('p', {}, m.name + ', ' + m.lines.length + ' שורות בקולכם.'),
        h('label', { class: 'field' }, 'שם המקריא', name),
        Store.shared ? h('label', { class: 'check' }, agree, 'אני מסכים שכל מי שנכנס לאתר יוכל לשמוע את ההקלטה.') : '',
        status, save);
    }
    openLayer('sheet', m.hue, [closeButton(function () {
      if (!blobs.length || confirm('לצאת? ההקלטה עוד לא נשמרה.')) closeLayer();
    }), body]);
    cleanup = function () {
      alive = false; clearTimeout(limit); cancelAnimationFrame(raf);
      if (rec && rec.state === 'recording') rec.stop();
      if (stream) stream.getTracks().forEach(function (t) { t.stop(); });
      if (meterCtx) meterCtx.close(); if (url) URL.revokeObjectURL(url);
    };
    go(0);
  }

  /* ---------- יומן ---------- */
  function journal() {
    var log = read('kd.log', []);
    function key(d) { return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate(); }
    var byDay = {}; log.forEach(function (e) { var k = key(new Date(e.t)); byDay[k] = (byDay[k] || 0) + e.min; });
    var streak = 0, d = new Date();
    if (!byDay[key(d)]) d.setDate(d.getDate() - 1);
    while (byDay[key(d)]) { streak++; d.setDate(d.getDate() - 1); }
    var total = log.reduce(function (s, e) { return s + e.min; }, 0);
    var month = h('div', { class: 'month', role: 'img', 'aria-label': 'ימי תרגול בארבעת השבועות האחרונים' });
    for (var i = 27; i >= 0; i--) {
      var day = new Date(); day.setDate(day.getDate() - i);
      var v = byDay[key(day)] || 0;
      month.append(h('i', { class: v ? 'lit' : '', style: v ? 'opacity:' + Math.min(1, .45 + v / 30) : null, title: day.toLocaleDateString('he-IL') + ': ' + mins(v) }));
    }
    view.append(
      h('header', { class: 'page-head' }, h('h1', {}, 'יומן'), h('p', {}, log.length ? 'כל נקודת אור היא יום שבו עצרתם.' : 'אחרי המדיטציה הראשונה תידלק כאן נקודת אור.')),
      h('dl', { class: 'stats' },
        h('div', {}, h('dt', {}, 'ימים ברצף'), h('dd', {}, String(streak))),
        h('div', {}, h('dt', {}, 'דקות בסך הכול'), h('dd', {}, String(total))),
        h('div', {}, h('dt', {}, 'ישיבות'), h('dd', {}, String(log.length)))),
      month,
      h('p', { class: 'note' }, 'היומן נשמר רק במכשיר הזה.'));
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
    document.documentElement.dataset.theme = t; if (meta) meta.content = t === 'dark' ? '#0a1b44' : '#f2fafc';
  }
  theme(document.documentElement.dataset.theme || 'light');
  document.getElementById('theme').addEventListener('click', function () {
    var t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; setPref('theme', t); theme(t);
  });
  show('home');
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(function () {});
})();
