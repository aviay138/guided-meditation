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
    if (ctx.state !== 'running') ctx.resume();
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
    bowl:   { name: 'קערה טיבטית', f: 216, len: 11, p: [[1,1,9],[2.71,.55,6],[5.04,.28,3.6],[7.9,.12,2],[11.2,.05,1.1]], beat: .9 },
    temple: { name: 'פעמון מקדש',  f: 164, len: 12, p: [[.5,.5,10],[1,1,8],[1.19,.45,6],[1.5,.3,5],[2,.5,4],[2.66,.22,2.6],[3.0,.18,2]], beat: .6 },
    chime:  { name: 'פעמוני רוח',  f: 587, len: 6,  p: [[1,1,4],[2.76,.35,1.8],[5.4,.12,.8]], beat: 1.6 }
  };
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
  function play(buffer, at, gain, wet) {
    var s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = buffer; g.gain.value = gain;
    s.connect(g); g.connect(master); if (wet) g.connect(verb);
    s.start(at); return s;
  }
  /* kind: סוג הפעמון. mode: start | interval | end */
  function bell(kind, at, mode) {
    get(); at = at || ctx.currentTime + .03;
    if (mode === 'end') {
      play(strikeBuffer(kind, 1), at, .8, true);
      play(strikeBuffer(kind, 1), at + 3.2, .65, true);
      play(strikeBuffer(kind, kind === 'chime' ? 1.5 : .75), at + 6.6, .85, true);
      [1.5, 1.875, 2.25].forEach(function (m, i) { play(strikeBuffer('chime', kind === 'chime' ? m / 1.5 : m / 3), at + 9 + i * .55, .22, true); });
    } else {
      play(strikeBuffer(kind, 1), at, mode === 'interval' ? .35 : .6, true);
    }
  }

  var AMBIENTS = { none: 'שקט', rain: 'גשם', waves: 'גלים', drone: 'בורדון' };
  function noise(seconds, brown) {
    var sr = ctx.sampleRate, len = sr * seconds, buf = ctx.createBuffer(2, len, sr);
    for (var c = 0; c < 2; c++) {
      var d = buf.getChannelData(c), last = 0;
      for (var i = 0; i < len; i++) {
        var w = Math.random() * 2 - 1;
        if (brown) { last = (last + .02 * w) / 1.02; d[i] = last * 3.2; } else d[i] = w * .5;
      }
      var x = sr / 2; /* תפר חלק בלולאה */
      for (var j = 0; j < x; j++) d[j] = d[j] * (j / x) + d[len - x + j] * (1 - j / x);
    }
    return { buf: buf, loopEnd: seconds - .5 };
  }
  function ambient(type, volume) {
    if (type === 'none') return null;
    get();
    var out = ctx.createGain(), nodes = [];
    out.gain.setValueAtTime(0, ctx.currentTime);
    out.gain.linearRampToValueAtTime(volume, ctx.currentTime + 4);
    out.connect(master);
    function loop(n, filterType, freq, gain) {
      var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = n.buf; s.loop = true; s.loopEnd = n.loopEnd;
      f.type = filterType; f.frequency.value = freq; g.gain.value = gain;
      s.connect(f); f.connect(g); g.connect(out); s.start(); nodes.push(s); return g;
    }
    function lfo(param, rate, depth) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = rate; g.gain.value = depth; o.connect(g); g.connect(param); o.start(); nodes.push(o);
    }
    if (type === 'rain') {
      loop(noise(6), 'lowpass', 2600, .22); loop(noise(5, true), 'lowpass', 500, .25);
    } else if (type === 'waves') {
      var a = loop(noise(9, true), 'lowpass', 700, .4); lfo(a.gain, .085, .34);
      var b = loop(noise(7), 'lowpass', 1500, .06); lfo(b.gain, .085, .055);
    } else {
      [[73.42, .2], [110, .11], [146.83, .09], [147.4, .07], [220.3, .035], [293.66, .015]].forEach(function (p, i) {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.value = p[0]; o.type = i < 2 ? 'sine' : 'triangle'; g.gain.value = p[1];
        o.connect(g); g.connect(out); o.start(); nodes.push(o);
        lfo(g.gain, .05 + i * .021, p[1] * .45);
      });
    }
    return {
      volume: function (v) { out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(v, ctx.currentTime, .1); },
      stop: function () { nodes.forEach(function (n) { try { n.stop(); } catch (e) {} }); out.disconnect(); }
    };
  }

  return { get: get, reset: reset, bell: bell, play: play, ambient: ambient, BELLS: BELLS, AMBIENTS: AMBIENTS };
})();
