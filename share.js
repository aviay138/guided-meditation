/* שיתוף הקלטה עם חבר דרך קישור. עובד ישירות מול Firebase בלי ספרייה חיצונית.
   הקלטה = מסמך shares/{id} עם הפרטים, ותחתיו parts/0,1,2... עם השמע עצמו בחתיכות. */
window.Share = (function () {
  'use strict';
  var cfg = window.FIREBASE_CONFIG, on = !!(cfg && cfg.apiKey && cfg.projectId), CHUNK = 900000, KEY = 'kd.share';
  var AUTH = (cfg && cfg.authUrl) || 'https://identitytoolkit.googleapis.com/v1', TOKEN = (cfg && cfg.tokenUrl) || 'https://securetoken.googleapis.com/v1';
  var STORE = (cfg && cfg.storeUrl) || 'https://firestore.googleapis.com/v1';
  var SITE = 'https://ayin.avihaydigital.com/';
  var me = null;

  function fail(code) { var e = new Error(String(code)); e.code = code; return e; }
  /* ניסיון חוזר רק כשהרשת נפלה או שהשרת עמוס */
  function call(url, opt, okCodes, tries) {
    tries = tries || 0;
    function again(e) {
      if (tries >= 2) throw e;
      return new Promise(function (ok) { setTimeout(ok, 700 * (tries + 1)); }).then(function () { return call(url, opt, okCodes, tries + 1); });
    }
    return fetch(url, opt).then(function (r) {
      if (r.ok) return r.json();
      if ((okCodes || []).indexOf(r.status) >= 0 && (r.status !== 409 || tries > 0)) return null;
      if (r.status >= 500 || r.status === 429) return again(fail(r.status));
      throw fail(r.status);
    }, function () { return again(fail('net')); });
  }
  function keep(id, token, refresh, secs) {
    me = { uid: id, token: token, until: Date.now() + (Number(secs) - 120) * 1000 };
    try { localStorage.setItem(KEY, refresh); } catch (e) {}
    return me;
  }
  function signUp() {
    return call(AUTH + '/accounts:signUp?key=' + encodeURIComponent(cfg.apiKey), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"returnSecureToken":true}' })
      .then(function (j) { return keep(j.localId, j.idToken, j.refreshToken, j.expiresIn); });
  }
  /* זהות אנונימית של המכשיר הזה, כדי שרק מי ששיתף יוכל לבטל */
  function auth() {
    if (me && me.until > Date.now()) return Promise.resolve(me);
    var old = null; try { old = localStorage.getItem(KEY); } catch (e) {}
    if (!old) return signUp();
    return call(TOKEN + '/token?key=' + encodeURIComponent(cfg.apiKey), { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(old) })
      .then(function (j) { return keep(j.user_id, j.id_token, j.refresh_token, j.expires_in); }, function (e) { if (e.code === 400) return signUp(); throw e; });
  }
  function docs(path) { return STORE + '/projects/' + encodeURIComponent(cfg.projectId) + '/databases/(default)/documents/shares' + path; }
  function q(path) { return docs(path) + (path.indexOf('?') < 0 ? '?' : '&') + 'key=' + encodeURIComponent(cfg.apiKey); }
  function head(u) { return { 'Content-Type': 'application/json', Authorization: 'Bearer ' + u.token }; }
  function newId() {
    var a = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789', b = crypto.getRandomValues(new Uint8Array(24)), s = '';
    for (var i = 0; i < b.length; i++) s += a[b[i] % a.length];
    return s;
  }
  function to64(u8) {
    return new Promise(function (ok, no) {
      var r = new FileReader(); r.onerror = no; r.onload = function () { ok(r.result.slice(r.result.indexOf(',') + 1)); }; r.readAsDataURL(new Blob([u8]));
    });
  }
  function from64(s) {
    var b = atob(s.replace(/-/g, '+').replace(/_/g, '/')), u = new Uint8Array(b.length);
    for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
    return u;
  }
  function str(v) { return { stringValue: v }; }
  function int(v) { return { integerValue: String(v) }; }
  function arr(l, f) { return { arrayValue: { values: l.map(f) } }; }

  /* לא כל מכשיר יודע לפתוח WebM, אז ממירים ל-MP3 לפני ששולחים */
  function portable(blob) {
    if (/mp4|mpeg|aac/.test(blob.type)) return Promise.resolve(blob);
    return Render.decode(blob).then(function (b) { return Render.mono(b, 0, b.duration); }).then(function (f) {
      var o = new Int16Array(f.length);
      for (var i = 0; i < o.length; i++) o[i] = Math.max(-1, Math.min(1, f[i])) * 32767;
      return Render.mp3([o], {}).promise;
    });
  }
  function eachInTurn(list, fn) { return list.reduce(function (p, x, i) { return p.then(function (out) { return fn(x, i).then(function (r) { out.push(r); return out; }); }); }, Promise.resolve([])); }

  /* עד ארבע חתיכות במקביל, כדי שהמשתמש לא יחכה */
  function pool(list, fn, onDone) {
    var out = [], at = 0, done = 0;
    function run() {
      if (at >= list.length) return Promise.resolve();
      var i = at++;
      return fn(list[i], i).then(function (r) { out[i] = r; done++; onDone(done); return run(); }, function (e) { at = list.length; throw e; });
    }
    var runs = [run(), run(), run(), run()];
    /* גם אם אחת נכשלה, מחכים שכולן ייגמרו לפני שמנקים */
    return Promise.all(runs.map(function (p) { return p.then(function () { return null; }, function (e) { return e; }); })).then(function (errs) {
      var bad = errs.filter(Boolean)[0]; if (bad) throw bad;
      return out;
    });
  }

  /* rec: {medId, reader, lines, durations}. מחזיר את מזהה הקישור */
  function upload(rec, blobs, onProgress) {
    var id = newId(), u, made = false;
    onProgress(0);
    return eachInTurn(blobs, portable).then(function (ready) {
      return Promise.all(ready.map(function (b) { return b.arrayBuffer(); })).then(function (bufs) {
        var total = bufs.reduce(function (s, b) { return s + b.byteLength; }, 0), all = new Uint8Array(total), at = 0, parts = [];
        bufs.forEach(function (b) { all.set(new Uint8Array(b), at); at += b.byteLength; });
        for (var i = 0; i < total; i += CHUNK) parts.push(all.subarray(i, i + CHUNK));
        if (!parts.length || parts.length > 40) throw fail('size');
        onProgress(.1);
        return auth().then(function (x) {
          u = x;
          return call(docs('?documentId=' + id), { method: 'POST', headers: head(u), body: JSON.stringify({ fields: {
            uid: str(u.uid), medId: str(rec.medId), reader: str(rec.reader), lines: int(rec.lines), durations: arr(rec.durations, function (d) { return { doubleValue: d }; }),
            sizes: arr(bufs, function (b) { return int(b.byteLength); }), types: arr(ready, function (b) { return str(b.type); }), chunks: int(parts.length), created: int(Date.now()), ready: { booleanValue: false } } }) }, [409]);
        }).then(function () {
          made = true;
          return pool(parts, function (p, i) {
            return to64(p).then(function (s) { return call(docs('/' + id + '/parts?documentId=' + i), { method: 'POST', headers: head(u), body: JSON.stringify({ fields: { data: { bytesValue: s } } }) }, [409]); });
          }, function (n) { onProgress(.1 + .88 * n / parts.length); });
        });
      });
    }).then(function () {
      return call(docs('/' + id + '?updateMask.fieldPaths=ready'), { method: 'PATCH', headers: head(u), body: '{"fields":{"ready":{"booleanValue":true}}}' });
    }).then(function () { onProgress(1); return id; }, function (e) {
      if (made) remove(id).catch(function () {});
      throw e;
    });
  }
  function info(id) {
    return call(q('/' + id), {}).then(function (j) {
      var f = j.fields;
      if (!f.ready.booleanValue) throw fail(404);
      function list(x, k) { return (x.arrayValue.values || []).map(function (v) { return k ? v[k] : Number(v.doubleValue !== undefined ? v.doubleValue : v.integerValue); }); }
      return { id: id, medId: f.medId.stringValue, reader: f.reader.stringValue, lines: Number(f.lines.integerValue), durations: list(f.durations), sizes: list(f.sizes), types: list(f.types, 'stringValue'), chunks: Number(f.chunks.integerValue) };
    });
  }
  function download(x, onProgress) {
    var n = []; for (var i = 0; i < x.chunks; i++) n.push(i);
    return pool(n, function (k) {
      return call(q('/' + x.id + '/parts/' + k), {}).then(function (j) { return from64(j.fields.data.bytesValue); });
    }, function (d) { onProgress(d / x.chunks); }).then(function (parts) {
      var all = new Blob(parts), at = 0, want = x.sizes.reduce(function (s, v) { return s + v; }, 0);
      if (all.size !== want || x.sizes.length !== x.lines) throw fail('broken');
      return x.sizes.map(function (s, i) { var b = all.slice(at, at + s, /^audio\//.test(x.types[i]) ? x.types[i] : 'audio/mpeg'); at += s; return b; });
    });
  }
  /* קודם סוגרים את הקישור לקריאה, אחר כך מוחקים את כל חלקי השמע, ובסוף את הפרטים.
     אם הרשת נפלה באמצע, הפרטים נשארים ואפשר לנסות שוב. קישור שכבר לא קיים נחשב מבוטל */
  function remove(id) {
    return auth().then(function (u) {
      return call(docs('/' + id), { headers: head(u) }, [404, 403]).then(function (j) {
        if (!j) return;
        var n = Number(j.fields.chunks.integerValue), list = []; for (var i = 0; i < n; i++) list.push(i);
        return call(docs('/' + id + '?updateMask.fieldPaths=ready&currentDocument.exists=true'), { method: 'PATCH', headers: head(u), body: '{"fields":{"ready":{"booleanValue":false}}}' })
          .then(function () { return eachInTurn(list, function (k) { return call(docs('/' + id + '/parts/' + k), { method: 'DELETE', headers: head(u) }, [404]); }); })
          .then(function () { return call(docs('/' + id), { method: 'DELETE', headers: head(u) }, [404]); });
      });
    });
  }
  function link(id) {
    var web = /^https?:$/.test(location.protocol) && !window.Capacitor && location.hostname !== 'aviay138.github.io'; /* הכתובת הישנה משתפת עם הדומיין */
    return (web ? location.origin + location.pathname.replace(/index\.html$/, '') : SITE) + '#r=' + id;
  }
  /* מזהה מתוך קישור מלא, או מתוך הודעה שיש בה קישור */
  function parse(text) { var m = /#r=([A-Za-z0-9]{20,40})/.exec(text || ''); return m ? m[1] : null; }
  return { on: on, upload: upload, info: info, download: download, remove: remove, link: link, parse: parse };
})();
