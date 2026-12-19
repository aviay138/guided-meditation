/* פעמונים וצלילי רקע, נוצרים בדפדפן */
window.Sound = (function () {
  'use strict';
  var ctx = null, master = null, verb = null, cache = {};

  function get() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
      wire();
    }
    if (ctx.state !== 'running' && !ctx.startRendering) ctx.resume();
    return ctx;
  }
  function wire() {
    master = ctx.createGain(); master.connect(ctx.destination);
    var len = Math.floor(ctx.sampleRate * 3.2), ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (var c = 0; c < 2; c++) {
      var d = ir.getChannelData(c);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
    }
    verb = ctx.createConvolver(); verb.buffer = ir;
    var wet = ctx.createGain(); wet.gain.value = 0.28; verb.connect(wet); wet.connect(master);
  }
  /* סוגרים את ההקשר בסוף תרגול, כדי שכל מה שתוזמן ייעלם */
  function reset() { if (ctx) { try { ctx.close(); } catch (e) {} } ctx = null; }

  /* פעמון: חלקים לא הרמוניים, פעימה עדינה בין שני תדרים קרובים, ומכת פטיש */
  var BELLS = {
    bowl:   { name: T('קערה טיבטית'), f: 216, len: 11, p: [[1,1,9],[2.71,.55,6],[5.04,.28,3.6],[7.9,.12,2],[11.2,.05,1.1]], beat: .9 },
    temple: { name: T('פעמון מקדש'),  f: 164, len: 12, p: [[.5,.5,10],[1,1,8],[1.19,.45,6],[1.5,.3,5],[2,.5,4],[2.66,.22,2.6],[3.0,.18,2]], beat: .6 },
    chime:  { name: T('פעמוני רוח'),  f: 587, len: 6,  p: [[1,1,4],[2.76,.35,1.8],[5.4,.12,.8]], beat: 1.6 },
    gong:   { name: T('גונג'),        f: 110, len: 12, p: [[1,1,9],[1.47,.6,7],[2.09,.45,5],[2.8,.3,3.5],[4.1,.15,2]], beat: .5 }
  };
  /* הקלטות אמיתיות של פעמונים. עד שהן נטענות (או אם נכשלו) משמיעים את הפעמון שנוצר בדפדפן */
  var BELL_FILES = { bowl: 'sounds/bell-bowl.mp3', temple: 'sounds/bell-temple.mp3', chime: 'sounds/bell-chime.mp3', gong: 'sounds/bell-gong.mp3' }, bellBuf = {}, bellLoad = null;
  function loadBells() {
    if (bellLoad) return bellLoad;
    var OC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!OC) return (bellLoad = Promise.resolve());
    var dc = new OC(2, 1, 44100);
    return (bellLoad = Promise.all(Object.keys(BELL_FILES).map(function (k) {
      return fetch(BELL_FILES[k]).then(function (r) { if (!r.ok) throw new Error('missing'); return r.arrayBuffer(); })
        .then(function (a) { return new Promise(function (ok, no) { var p = dc.decodeAudioData(a, ok, no); if (p && p.catch) p.catch(no); }); })
        .then(function (b) { bellBuf[k] = b; }, function () {});
    })));
  }
  function strike(buf, at, gain, maxDur) {
    var s = ctx.createBufferSource(), g = ctx.createGain(), d = Math.min(maxDur, buf.duration);
    s.buffer = buf; g.gain.setValueAtTime(gain, at); g.gain.setValueAtTime(gain, at + Math.max(0, d - 3)); g.gain.linearRampToValueAtTime(0, at + d);
    s.connect(g); g.connect(master); g.connect(verb); s.start(at, 0, d);
  }
  function strikeBuffer(kind, mult) {
    var key = kind + mult + ctx.sampleRate;
    if (cache[key]) return cache[key];
    var b = BELLS[kind], sr = ctx.sampleRate, len = Math.floor(sr * b.len);
    var buf = ctx.createBuffer(2, len, sr);
    for (var c = 0; c < 2; c++) {
      var d = buf.getChannelData(c);
      b.p.forEach(function (p) {
        var f = b.f * mult * p[0], k = Math.exp(-6.9 / (p[2] * sr)), env = p[1];
        var w1 = 2 * Math.PI * f / sr, w2 = 2 * Math.PI * (f + b.beat * (c ? 1.15 : 1)) / sr;
        for (var i = 0; i < len; i++) { d[i] += env * (Math.sin(w1 * i) + .6 * Math.sin(w2 * i)) * .11; env *= k; }
      });
      var att = Math.floor(sr * .006), fade = Math.floor(sr * .4), n = 0;
      for (var j = 0; j < len; j++) {
        if (j < sr * .05) { n = n * .6 + (Math.random() * 2 - 1) * .4; d[j] += n * .12 * (1 - j / (sr * .05)); }
        if (j < att) d[j] *= j / att;
        if (j > len - fade) d[j] *= (len - j) / fade;
      }
    }
    return (cache[key] = buf);
  }
  function play(buffer, at, gain, wet, off, dur) {
    var s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = buffer; g.gain.value = gain;
    s.connect(g); g.connect(master); if (wet) g.connect(verb);
    if (off !== undefined) s.start(at, off, dur); else s.start(at); return s;
  }
  /* kind: סוג הפעמון. mode: start | interval | end */
  function bell(kind, at, mode) {
    get(); at = at || ctx.currentTime + .03;
    if (bellBuf[kind]) {
      var fb = bellBuf[kind];
      if (mode === 'end') { strike(fb, at, .9, 24); strike(fb, at + 7, .6, 18); }
      else if (mode === 'preview') strike(fb, at, .8, 4);
      else if (mode === 'endpreview') strike(fb, at, .9, 8);
      else strike(fb, at, mode === 'interval' ? .45 : .8, 12);
      return;
    }
    if (mode === 'endpreview') mode = 'end';
    if (mode === 'end') {
      play(strikeBuffer(kind, 1), at, .8, true);
      play(strikeBuffer(kind, 1), at + 3.2, .65, true);
      play(strikeBuffer(kind, kind === 'chime' ? 1.5 : .75), at + 6.6, .85, true);
      [1.5, 1.875, 2.25].forEach(function (m, i) { play(strikeBuffer('chime', kind === 'chime' ? m / 1.5 : m / 3), at + 9 + i * .55, .22, true); });
    } else {
      play(strikeBuffer(kind, 1), at, mode === 'interval' ? .35 : .6, true);
    }
  }

  /* צלילי רקע: אפשר לערבב כמה יחד. הקלטות אמיתיות (מפל, ג'ונגל) וצלילים שנוצרים בדפדפן */
  var AMBIENTS = {
    waterfall: T('מפל'), jungle: T("ג'ונגל"), campfire: T('מדורה'), oceanwaves: T('גלי ים'), forestbirds: T('יער, נחל וציפורים'), lightrain: T('גשם קל'), waves: T('גלים מקרוב'), night: T('צרצרי לילה'), stream: T('נחל'), hawaii: T('הוואי: ציפורים וגשם'),
    rain: T('גשם'), wind: T('רוח'), drone: T('בורדון'), harmonium: T('הרמוניום')
  };
  var FILES = { waterfall: 'sounds/waterfall.mp3', jungle: 'sounds/jungle.mp3', campfire: 'sounds/campfire.mp3', oceanwaves: 'sounds/oceanwaves.mp3', forestbirds: 'sounds/forestbirds.mp3', lightrain: 'sounds/lightrain.mp3', hawaii: 'sounds/hawaii.mp3', waves: 'sounds/waves.mp3', night: 'sounds/night.mp3', stream: 'sounds/stream.mp3', rain: 'sounds/rain.mp3', wind: 'sounds/wind.mp3', harmonium: 'sounds/drone.mp3' }, decoded = {}, ready = {};
  function loadFile(type) {
    if (decoded[type]) return decoded[type];
    var dc = ctx;
    return (decoded[type] = fetch(FILES[type]).then(function (r) { if (!r.ok) throw new Error('missing'); return r.arrayBuffer(); })
      .then(function (a) { return new Promise(function (ok, no) { dc.decodeAudioData(a, ok, no); }); })
      .then(function (b) { ready[type] = b; return b; })
      .catch(function (e) { delete decoded[type]; throw e; }));
  }
  function noise(seconds, brown) {
    var sr = ctx.sampleRate, len = sr * seconds, buf = ctx.createBuffer(2, len, sr);
    for (var c = 0; c < 2; c++) {
      var d = buf.getChannelData(c), last = 0;
      for (var i = 0; i < len; i++) {
        var w = Math.random() * 2 - 1;
        if (brown) { last = (last + .02 * w) / 1.02; d[i] = last * 3.2; } else d[i] = w * .5;
      }
      var x = sr / 2;
      for (var j = 0; j < x; j++) d[j] = d[j] * (j / x) + d[len - x + j] * (1 - j / x);
    }
    return { buf: buf, loopEnd: seconds - .5 };
  }
  /* מחולל מחזורי: fn(מדגם, זמן בשניות) לכל ערוץ. הלולאה נסגרת בעזרת מעבר חלק בקצה */
  function synth(seconds, fn) {
    var sr = ctx.sampleRate, len = sr * seconds, buf = ctx.createBuffer(2, len, sr);
    for (var c = 0; c < 2; c++) {
      var d = buf.getChannelData(c); fn(d, sr, c);
      var x = Math.floor(sr * .6);
      for (var j = 0; j < x; j++) d[j] = d[j] * (j / x) + d[len - x + j] * (1 - j / x);
    }
    return { buf: buf, loopEnd: seconds - .6 };
  }
  function crackle() {
    return synth(12, function (d, sr) {
      var last = 0;
      for (var i = 0; i < d.length; i++) { last = (last + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * .9; }
      for (var n = 0; n < 55; n++) {
        var at = Math.floor(Math.random() * (d.length - sr * .1)), amp = .2 + Math.random() * .8, tau = sr * (.002 + Math.random() * .01);
        for (var k = 0; k < sr * .06; k++) d[at + k] += (Math.random() * 2 - 1) * amp * .8 * Math.exp(-k / tau);
      }
    });
  }
  function crickets() {
    return synth(10, function (d, sr, c) {
      [[4300, .55, 0], [5100, .7, .17], [3700, .43, .3]].forEach(function (cr) {
        var f = cr[0] + c * 40, w = 2 * Math.PI * f / sr;
        for (var t0 = cr[2]; t0 < 9.4; t0 += cr[1]) {
          for (var p = 0; p < 4; p++) {
            var a = Math.floor((t0 + p * .075) * sr), n = Math.floor(sr * .045);
            for (var k = 0; k < n && a + k < d.length; k++) d[a + k] += Math.sin(w * k) * Math.sin(Math.PI * k / n) * .07;
          }
        }
      });
      var last = 0; for (var i = 0; i < d.length; i++) { last = (last + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] += last * .35; }
    });
  }
  function chirps() {
    return synth(24, function (d, sr, c) {
      for (var g = 0; g < 14; g++) {
        var t = Math.random() * 22, base = 2200 + Math.random() * 2400, notes = 2 + Math.floor(Math.random() * 4), amp = .05 + Math.random() * .08;
        for (var n = 0; n < notes; n++) {
          var len = Math.floor(sr * (.07 + Math.random() * .12)), a = Math.floor((t + n * .17) * sr), up = Math.random() > .5, ph = 0;
          for (var k = 0; k < len && a + k < d.length; k++) {
            var u = k / len, f = base * (up ? 1 + u * .4 : 1.4 - u * .4); ph += 2 * Math.PI * f / sr;
            d[a + k] += Math.sin(ph) * Math.sin(Math.PI * u) * amp * (c ? .8 : 1);
          }
        }
      }
    });
  }
  var amb = null;
  function ambient(types, volume, opts) {
    types = [].concat(types || []).filter(function (t) { return AMBIENTS[t]; });
    if (!types.length) return null;
    get();
    var out = ctx.createGain(), nodes = [], dead = false;
    if (opts && opts.noFade) out.gain.setValueAtTime(volume, 0);
    else { out.gain.setValueAtTime(0, ctx.currentTime); out.gain.linearRampToValueAtTime(volume, ctx.currentTime + 4); }
    out.connect(master);
    function src(n, filterType, freq, gain) {
      var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = n.buf; s.loop = true; s.loopEnd = n.loopEnd;
      f.type = filterType; f.frequency.value = freq; g.gain.value = gain;
      s.connect(f); f.connect(g); g.connect(out); s.start(); nodes.push(s); return { g: g, f: f };
    }
    function lfo(param, rate, depth) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = rate; g.gain.value = depth; o.connect(g); g.connect(param); o.start(); nodes.push(o);
    }
    var share = 1 / Math.sqrt(types.length);
    types.forEach(function (type) {
      if (FILES[type]) {
        var c = ctx;
        function use(buf) {
          if (dead) return;
          var s = c.createBufferSource(), g = c.createGain(); s.buffer = buf; s.loop = true; g.gain.value = share * 1.4;
          s.connect(g); g.connect(out); s.start(); nodes.push(s);
        }
        if (ready[type]) use(ready[type]); else loadFile(type).then(use, function () {});
      } else if (type === 'rain') { src(noise(6), 'lowpass', 2600, .22 * share); src(noise(5, true), 'lowpass', 500, .25 * share); }
      else if (type === 'waves') { var a = src(noise(9, true), 'lowpass', 700, .4 * share); lfo(a.g.gain, .085, .34 * share); var b = src(noise(7), 'lowpass', 1500, .06 * share); lfo(b.g.gain, .085, .055 * share); }
      else if (type === 'wind') { var w = src(noise(10, true), 'bandpass', 500, .7 * share); lfo(w.f.frequency, .07, 260); lfo(w.g.gain, .05, .3 * share); }
      else if (type === 'stream') { src(noise(5), 'bandpass', 2400, .18 * share); var q = src(noise(7), 'highpass', 4200, .035 * share); lfo(q.g.gain, .4, .02 * share); src(noise(8, true), 'lowpass', 400, .18 * share); }
      else if (type === 'fire') { src(crackle(), 'lowpass', 6500, .55 * share); }
      else if (type === 'night') { src(crickets(), 'highpass', 800, .8 * share); }
      else if (type === 'birds') { src(chirps(), 'highpass', 1200, .9 * share); }
      else if (type === 'drone') {
        [[73.42, .2], [110, .11], [146.83, .09], [147.4, .07], [220.3, .035], [293.66, .015]].forEach(function (p, i) {
          var o = ctx.createOscillator(), g = ctx.createGain();
          o.frequency.value = p[0]; o.type = i < 2 ? 'sine' : 'triangle'; g.gain.value = p[1] * share;
          o.connect(g); g.connect(out); o.start(); nodes.push(o); lfo(g.gain, .05 + i * .021, p[1] * .45 * share);
        });
      }
    });
    return {
      volume: function (v) { out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(v, ctx.currentTime, .1); },
      stop: function () { dead = true; nodes.forEach(function (n) { try { n.stop(); } catch (e) {} }); out.disconnect(); }
    };
  }

  /* מרנדרים בלי להשמיע: מחליפים זמנית את ההקשר, בונים את הגרף ומחזירים AudioBuffer.
     build(): מתזמן פעמונים או רקע על ההקשר הנוכחי. types: צלילי רקע שדורשים קבצים */
  function offline(sr, seconds, types, build) {
    var OC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!OC) return Promise.reject(new Error('no offline'));
    var saved = [ctx, master, verb], oc = new OC(2, Math.ceil(sr * seconds), sr);
    function swapIn() { saved = [ctx, master, verb]; ctx = oc; wire(); }
    function swapOut() { ctx = saved[0]; master = saved[1]; verb = saved[2]; }
    swapIn();
    var files;
    try { files = (types || []).filter(function (t) { return FILES[t]; }).map(loadFile); } finally { swapOut(); }
    return Promise.all(files).then(function () {
      swapIn();
      try { build(oc); return oc.startRendering(); } finally { swapOut(); }
    });
  }

  return { get: get, reset: reset, loadBells: loadBells, bell: bell, play: play, ambient: ambient, offline: offline, BELLS: BELLS, AMBIENTS: AMBIENTS };
})();
