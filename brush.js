/* משיכות מכחול חיות על הגבעות: מכחול יבש שממשיך לצבוע לאורך קווי הרכס, בכל השכבות במקביל.
   הנוסחאות זהות לאלה שבהן צוירו התמונות art/hills-*.webp, ולכן המשיכות יושבות בדיוק על הגבעות. */
(function () {
  'use strict';
  var L = [[62, 20, .4, 5.2], [100, 18, 2.6, 5.8], [132, 15, .2, 6.4], [172, 13, 3.1, 5.4]];
  var DAY = [['#dbe7d6', '#9dbaa4', '#c9d8c4'], ['#ead6b2', '#b8925f', '#dcc49c'], ['#9cc3b0', '#4f8470', '#86b09a'], ['#4b8a74', '#1a4538', '#3f806b']];
  var NIGHT = [['#4c6b62', '#2a413b', '#58786e'], ['#a08a65', '#5f4f37', '#94805e'], ['#47806c', '#224a3e', '#3f7462'], ['#2a5c4c', '#0f2821', '#255244']];
  var TREES = [[62, 112, 44], [80, 116, 30], [322, 128, 50], [341, 130, 33]];
  var TREES_WIDE = [[500, 96, 46], [522, 100, 31], [1330, 122, 50], [1352, 124, 33], [1640, 98, 38]];
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function ridge(l, x, d, wide) {
    var u = x / 390 * l[3] * (wide ? .62 : 1);
    return l[0] + d - l[1] * Math.sin(u + l[2]) * (1 - d / 260) - l[1] * .35 * Math.sin(u * 2.3 + l[2] * 2) * (1 - d / 200);
  }
  window.paintHills = function (box) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var c = document.createElement('canvas'), g = c.getContext('2d'), W = 0, wide = false, strokes = [], seen = true, last = 0, started = false;
    if (!g) return;
    c.setAttribute('aria-hidden', 'true');
    box.appendChild(c);
    function size() {
      var w = box.clientWidth;
      if (!w || w === W) return;
      W = w; wide = innerWidth >= 560;
      var r = Math.min(devicePixelRatio || 1, 2);
      c.width = Math.round(w * r); c.height = Math.round(230 * r);
      g.setTransform(r, 0, 0, r, 0, 0); g.lineCap = g.lineJoin = 'round';
      strokes = [];
      var per = Math.max(11, Math.min(26, Math.round(w / 34)));
      for (var k = 0; k < 4; k++) for (var i = 0; i < per; i++) strokes.push(make(k, true));
    }
    /* מעבר בין פיקסלים על המסך לבין היחידות של הציור */
    function ux(px) { return wide ? px - W / 2 + 960 : px * 390 / W; }
    function make(k, first) {
      var n = 7, b = [], w = rnd(6, 11), life = rnd(9, 15);
      for (var i = 0; i < n; i++) b.push({ o: (i / (n - 1) - .5) * w, w: rnd(.7, 1.8), a: rnd(.35, .8), s: rnd(0, .22), e: rnd(0, .3), c: Math.floor(rnd(0, 3)) });
      /* בוחרים מקום גלוי על הגבעה, לא מאחורי הגבעה שלפניה */
      var d, x, len = rnd(130, 250), tries = 0;
      do { d = rnd(5, k === 3 ? 44 : 60); x = rnd(-.3, .95) * W; } while (++tries < 12 && hidden(k, ux(x + len / 2), ridge(L[k], ux(x + len / 2), d, wide)));
      return { k: k, d: d, x: x, len: len, dir: Math.random() < .6 ? -1 : 1, life: life, t: first ? rnd(0, life) : -rnd(0, 1.5), b: b };
    }
    function hidden(k, x, y) {
      if (y > 219) return true;
      for (var j = k + 1; j < 4; j++) if (y > ridge(L[j], x, -5, wide)) return true;
      var T = wide ? TREES_WIDE : TREES;
      for (var i = 0; i < T.length; i++) if (Math.abs(x - T[i][0]) < T[i][2] * .19 + 2 && y < T[i][1] + 2 && y > T[i][1] - T[i][2] * 1.06) return true;
      return false;
    }
    function ease(v) { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); }
    function draw(s, pal) {
      var p = s.t / s.life;
      if (p <= 0) return;
      var head = ease(p / .6), tail = ease((p - .45) / .55), fade = Math.min(1, p / .08, (1 - p) / .25);
      for (var i = 0; i < s.b.length; i++) {
        var q = s.b[i], a = q.s * .6 + tail * (1 - q.s * .6) * (.7 + q.e), z = head * (1 - q.e);
        if (z - a < .02) continue;
        g.strokeStyle = pal[s.k][q.c]; g.lineWidth = q.w; g.globalAlpha = q.a * fade;
        g.beginPath();
        var pen = false, steps = Math.max(3, Math.ceil((z - a) * s.len / 6));
        for (var j = 0; j <= steps; j++) {
          var f = a + (z - a) * j / steps, px = s.x + (s.dir > 0 ? f : 1 - f) * s.len, x = ux(px), y = ridge(L[s.k], x, s.d + q.o, wide);
          if (hidden(s.k, x, y)) { pen = false; continue; }
          if (pen) g.lineTo(px, y); else { g.moveTo(px, y); pen = true; }
        }
        g.stroke();
      }
    }
    function frame(now) {
      if (!c.isConnected) { if (started) { if (io) io.disconnect(); return; } }
      else started = true;
      requestAnimationFrame(frame);
      if (now - last < 32 || !seen || !started) return;
      var dt = Math.min(.1, (now - last) / 1000); last = now;
      if (document.querySelector('.layer:not([hidden])')) return;
      size();
      g.clearRect(0, 0, W, 230);
      var pal = document.documentElement.dataset.theme === 'dark' ? NIGHT : DAY;
      for (var i = 0; i < strokes.length; i++) {
        var s = strokes[i]; s.t += dt;
        if (s.t >= s.life) s = strokes[i] = make(s.k);
        draw(s, pal);
      }
      g.globalAlpha = 1;
    }
    var io = window.IntersectionObserver && new IntersectionObserver(function (e) { seen = e[e.length - 1].isIntersecting; });
    if (io) io.observe(c);
    requestAnimationFrame(frame);
  };
})();
