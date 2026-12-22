/* מרנדר מדיטציה שלמה לקובץ שמע אחד (WAV), כדי שאפשר יהיה לנגן אותה בנגן רגיל.
   נגן רגיל ממשיך להשמיע כשהמסך נעול או כשעוברים לאפליקציה אחרת, ומופיע במסך הנעילה. */
window.Render = (function () {
  'use strict';
  var SR = 22050, LOOP = 96, XF = 4, TAIL = 26;

  function supported() { return !!(window.OfflineAudioContext || window.webkitOfflineAudioContext); }
  function tick() { return new Promise(function (ok) { setTimeout(ok, 0); }); }

  function wavHeader(samples) {
    var b = new ArrayBuffer(44), v = new DataView(b), n = samples * 2;
    function s(o, t) { for (var i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); }
    s(0, 'RIFF'); v.setUint32(4, 36 + n, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true);
    v.setUint16(22, 1, true); v.setUint32(24, SR, true); v.setUint32(28, SR * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    s(36, 'data'); v.setUint32(40, n, true);
    return b;
  }
  /* שניות של שקט, כדי "לפתוח" את הנגן בתוך הלחיצה של המשתמש (חובה באייפון) */
  function silentUrl() {
    return URL.createObjectURL(new Blob([wavHeader(SR / 2), new Int16Array(SR / 2)], { type: 'audio/wav' }));
  }

  /* מחזיר מערך Float32 חד-ערוצי ב-SR, מכל AudioBuffer (בכל קצב דגימה) */
  function mono(buf, off, dur) {
    var oc = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, Math.max(1, Math.ceil(dur * SR)), SR);
    var s = oc.createBufferSource(); s.buffer = buf; s.connect(oc.destination); s.start(0, off || 0, dur);
    return oc.startRendering().then(function (r) { return r.getChannelData(0); });
  }
  function fold(ab) {
    var a = ab.getChannelData(0), n = a.length, out = new Float32Array(n);
    if (ab.numberOfChannels > 1) { var b = ab.getChannelData(1); for (var i = 0; i < n; i++) out[i] = (a[i] + b[i]) * .5; } else out.set(a);
    return out;
  }

  /* לולאת רקע חלקה: מרנדרים LOOP שניות ומחברים את הסוף להתחלה בהצלבה */
  function ambientLoop(types) {
    if (!types || !types.length) return Promise.resolve(null);
    return Sound.offline(SR, LOOP, types, function () { Sound.ambient(types, 1, { noFade: true }); }).then(function (ab) {
      var d = fold(ab), x = XF * SR, n = d.length - x, out = new Float32Array(n);
      for (var i = 0; i < n; i++) out[i] = d[i];
      for (var j = 0; j < x; j++) { var u = j / x; out[j] = d[j] * Math.sin(u * Math.PI / 2) + d[n + j] * Math.cos(u * Math.PI / 2); }
      return out;
    });
  }
  function bellBuf(kind, mode, secs) {
    return Sound.offline(SR, secs, [], function () { Sound.bell(kind, .03, mode); }).then(fold);
  }

  function soft(x) { var a = x < 0 ? -x : x; if (a <= .8) return x; var y = .8 + .2 * Math.tanh((a - .8) / .2); return x < 0 ? -y : y; }

  /* o: { total, cues:[{at, i}], buffers, bell, ambient:[], volume, interval, onProgress } */
  function build(o) {
    var total = o.total, events = [], loop = null, bells = {};
    var kind = o.bell || 'bowl';
    return Sound.loadBells().then(function () { return Promise.all([
      ambientLoop(o.ambient),
      bellBuf(kind, 'start', 14), bellBuf(kind, 'end', TAIL),
      o.interval ? bellBuf(kind, 'interval', 14) : null,
      Promise.all((o.cues || []).map(function (c) {
        var b = o.buffers && o.buffers[c.i]; if (!b) return null;
        if (b.buf) return mono(b.buf, b.off, b.dur).then(function (d) { return { at: c.at, d: d }; });
        return mono(b, 0, b.duration).then(function (d) { return { at: c.at, d: d }; });
      }))
    ]); }).then(function (r) {
      loop = r[0]; var start = r[1], end = r[2], mid = r[3];
      var lead = .15;
      events.push({ at: lead, d: start });
      r[4].forEach(function (e) { if (e) events.push({ at: lead + e.at, d: e.d }); });
      if (mid) for (var t = o.interval * 60; t < total - 20; t += o.interval * 60) events.push({ at: lead + t, d: mid });
      events.push({ at: lead + total, d: end });
      var len = Math.ceil((lead + total + TAIL) * SR), CH = SR * 20, parts = [wavHeader(len)], done = 0;
      var vol = o.volume, fadeIn = 4 * SR, fadeOutAt = (lead + total) * SR, fadeOut = 6 * SR;
      function step() {
        if (done >= len) return null;
        var n = Math.min(CH, len - done), f = new Float32Array(n), a0 = done, a1 = done + n;
        if (loop) for (var i = 0; i < n; i++) {
          var p = a0 + i, g = vol;
          if (p < fadeIn) g *= p / fadeIn;
          if (p > fadeOutAt) g *= Math.max(0, 1 - (p - fadeOutAt) / fadeOut);
          if (g > 0) f[i] = loop[p % loop.length] * g;
        }
        events.forEach(function (e) {
          var s = Math.floor(e.at * SR), eEnd = s + e.d.length;
          if (eEnd <= a0 || s >= a1) return;
          var from = Math.max(s, a0), to = Math.min(eEnd, a1);
          for (var k = from; k < to; k++) f[k - a0] += e.d[k - s];
        });
        var out = new Int16Array(n);
        for (var q = 0; q < n; q++) { var y = soft(f[q]) * 32767; out[q] = y > 32767 ? 32767 : y < -32768 ? -32768 : y; }
        parts.push(out); done = a1;
        if (o.onProgress) o.onProgress(done / len);
        return tick().then(step);
      }
      return Promise.resolve(step()).then(function () {
        if (o.raw) return { pcm: parts.slice(1), duration: len / SR };
        return { url: URL.createObjectURL(new Blob(parts, { type: 'audio/wav' })), duration: len / SR };
      });
    });
  }
  /* תגית קטנה בתחילת ה-MP3, כדי שיופיעו שם המדיטציה והקורא */
  function id3(tags) {
    var frames = [];
    Object.keys(tags).forEach(function (k) {
      var t = tags[k], n = 3 + t.length * 2;
      frames.push(k.charCodeAt(0), k.charCodeAt(1), k.charCodeAt(2), k.charCodeAt(3), 0, 0, n >> 8, n & 255, 0, 0, 1, 255, 254);
      for (var i = 0; i < t.length; i++) { var c = t.charCodeAt(i); frames.push(c & 255, c >> 8); }
    });
    var z = frames.length;
    return new Uint8Array([73, 68, 51, 3, 0, 0, z >> 21 & 127, z >> 14 & 127, z >> 7 & 127, z & 127].concat(frames));
  }
  /* pcm: מערכי Int16. מחזיר { promise, stop } */
  function mp3(pcm, tags, onProgress) {
    var w = new Worker('mp3-worker.js'), stop = function () { w.terminate(); };
    var promise = new Promise(function (ok, no) {
      var i = 0;
      function next() {
        if (i >= pcm.length) { w.postMessage({ end: 1 }); return; }
        var a = pcm[i]; pcm[i] = null; i++; w.postMessage({ pcm: a, n: i }, [a.buffer]);
      }
      w.onerror = function (e) { stop(); no(e); };
      w.onmessage = function (e) {
        if (e.data.blob) { stop(); ok(new Blob([id3(tags), e.data.blob], { type: 'audio/mpeg' })); return; }
        if (onProgress) onProgress(e.data.done / pcm.length);
        next();
      };
      w.postMessage({ start: SR }); next();
    });
    return { promise: promise, stop: stop };
  }
  /* פענוח הקלטה בלי לפתוח את הרמקול */
  function decode(blob) {
    var OC = window.OfflineAudioContext || window.webkitOfflineAudioContext, oc = new OC(1, 1, 44100);
    return blob.arrayBuffer().then(function (a) { return new Promise(function (ok, no) { var p = oc.decodeAudioData(a, ok, no); if (p && p.catch) p.catch(no); }); });
  }
  return { mp3: mp3, mono: mono, decode: decode, supported: supported, build: build, silentUrl: silentUrl, SR: SR };
})();
