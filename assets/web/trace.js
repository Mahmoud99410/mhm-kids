/* Finger tracing: a hand shows how the letter/number is written, then the child follows the track. */
'use strict';
var Trace = (function () {
  var COLORS = ['#FF5C8A', '#3BA7F5', '#22B07D', '#FFB703', '#9B6BFF'];
  var svgHost;
  function samples(d) {
    if (!svgHost) {
      svgHost = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svgHost.setAttribute('style', 'position:absolute;width:0;height:0;visibility:hidden');
      document.body.appendChild(svgHost);
    }
    var p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', d); svgHost.appendChild(p);
    var len = p.getTotalLength(), pts = [];
    for (var s = 0; s <= len; s += 1.2) { var q = p.getPointAtLength(s); pts.push([q.x, q.y]); }
    var e = p.getPointAtLength(len); pts.push([e.x, e.y]);
    svgHost.removeChild(p);
    return pts;
  }

  function open(kind, ch, info) {
    var g = GLYPHS[ch];
    if (!g) { toast('قريباً'); return; }
    App.open({ title: '✍️ ' + (info.name || ch), key: kind, render: function (el) { build(el, kind, ch, info, g); } });
  }

  function build(el, kind, ch, info, g) {
    el.classList.add('noscroll');
    var girl = isGirl();
    el.innerHTML = '<div class="trace"><div class="bar"><img src="' + img(info.pic) + '"><div class="reps" id="reps"><span class="off">⭐</span><span class="off">⭐</span><span class="off">⭐</span></div></div>' +
      '<div id="tbox" style="position:relative"><canvas id="tc"></canvas><img id="hand" src="' + img('backhand_index_pointing_up') + '" style="position:absolute;width:78px;display:none;z-index:3;filter:drop-shadow(0 4px 4px rgba(0,0,0,.25))"></div>' +
      '<div class="hint" id="hint"></div>' +
      '<div class="btns"><button class="btn white" id="watch">👀 ' + (girl ? 'شاهدي' : 'شاهد') + '</button><button class="btn white" id="again">🔄</button><button class="btn white" id="snd">🔊</button></div></div>';
    var cv = $('#tc'), x = cv.getContext('2d'), hand = $('#hand'), hint = $('#hint');
    var items = (g.s || []).map(function (d) { return { t: 's', d: d, path: new Path2D(d), pts: samples(d) }; })
      .concat((g.d || []).map(function (p) { return { t: 'd', x: p[0], y: p[1] }; }));
    var W, sc, ox, oy, dpr = window.devicePixelRatio || 1;
    var cur = 0, prog = 0, mode = 'demo', reps = 0, touching = null, lastMove = Date.now(), my = token, alive = true;

    function layout() {
      var vw = el.clientWidth - 24, vh = el.clientHeight - 250;
      W = Math.max(240, Math.min(vw, vh, 620));
      cv.style.width = cv.style.height = W + 'px'; cv.width = cv.height = W * dpr;
      sc = W / 112; ox = oy = W * 6 / 112;
      draw();
    }
    function P(px, py) { return [ox + px * sc, oy + py * sc]; }
    function tf() { x.setTransform(sc * dpr, 0, 0, sc * dpr, ox * dpr, oy * dpr); }

    function poly(pts, n) { x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (var i = 1; i <= n && i < pts.length; i++) x.lineTo(pts[i][0], pts[i][1]); x.stroke(); }

    function draw() {
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height);
      tf(); x.lineCap = 'round'; x.lineJoin = 'round';
      // the road
      items.forEach(function (it) {
        if (it.t === 's') {
          x.strokeStyle = '#E2D5C1'; x.lineWidth = 17; x.stroke(it.path);
          x.strokeStyle = '#FBF6EE'; x.lineWidth = 13; x.stroke(it.path);
          x.setLineDash([2.5, 4]); x.strokeStyle = '#CDBBA2'; x.lineWidth = 1.2; x.stroke(it.path); x.setLineDash([]);
        } else {
          x.fillStyle = '#E2D5C1'; x.beginPath(); x.arc(it.x, it.y, 8.5, 0, 7); x.fill();
          x.fillStyle = '#FBF6EE'; x.beginPath(); x.arc(it.x, it.y, 6.5, 0, 7); x.fill();
        }
      });
      // what is already written
      items.forEach(function (it, i) {
        var col = COLORS[i % COLORS.length];
        if (i < cur) {
          if (it.t === 's') { x.strokeStyle = col; x.lineWidth = 11; x.stroke(it.path); }
          else { x.fillStyle = col; x.beginPath(); x.arc(it.x, it.y, 6.5, 0, 7); x.fill(); }
        } else if (i === cur && it.t === 's' && prog > 0) { x.strokeStyle = col; x.lineWidth = 11; poly(it.pts, prog); }
      });
      // start marks: next ones small, the current one big green with an arrow
      for (var i = items.length - 1; i >= cur; i--) {
        var it = items[i], sx = it.t === 's' ? it.pts[0][0] : it.x, sy = it.t === 's' ? it.pts[0][1] : it.y;
        if (i === cur && mode !== 'done') {
          if (it.t === 's') {
            var a = it.pts[Math.min(it.pts.length - 1, 14)], b = it.pts[Math.min(it.pts.length - 1, 9)];
            var ang = Math.atan2(a[1] - b[1], a[0] - b[0]);
            x.save(); x.translate(a[0], a[1]); x.rotate(ang); x.fillStyle = '#22B07D';
            x.beginPath(); x.moveTo(4, 0); x.lineTo(-3, -4); x.lineTo(-3, 4); x.closePath(); x.fill(); x.restore();
          }
          var pulse = 1 + 0.12 * Math.sin(Date.now() / 180);
          x.fillStyle = '#22B07D'; x.beginPath(); x.arc(sx, sy, 6.2 * pulse, 0, 7); x.fill();
          x.strokeStyle = '#fff'; x.lineWidth = 1.6; x.stroke();
        } else if (i > cur) {
          x.fillStyle = '#C9BBDD'; x.beginPath(); x.arc(sx, sy, 4.2, 0, 7); x.fill();
        }
      }
      if (touching) { x.fillStyle = 'rgba(255,183,3,.55)'; x.beginPath(); x.arc(touching[0], touching[1], 5, 0, 7); x.fill(); }
    }
    function anim() { if (!alive) return; if (mode === 'child') draw(); requestAnimationFrame(anim); }

    function placeHand(px, py, press) {
      var p = P(px, py);
      hand.style.display = 'block';
      hand.style.left = (p[0] - 36) + 'px'; hand.style.top = (p[1] - 6) + 'px';
      hand.style.transform = press ? 'scale(.86)' : 'none';
    }
    function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
    function moveAlong(it, drawIt, speed) {
      return new Promise(function (res) {
        if (it.t === 'd') {
          placeHand(it.x, it.y - 10); setTimeout(function () { if (drawIt && mode !== 'demo') return res(); placeHand(it.x, it.y, true); Sfx.tap(); setTimeout(res, 380); }, 300); return;
        }
        var t0 = performance.now(), n = it.pts.length, dur = n * 1.2 / speed * 1000;
        (function f(t) {
          if (!alive || (drawIt && mode !== 'demo')) return res();
          var k = Math.min(n - 1, Math.floor((t - t0) / dur * n));
          placeHand(it.pts[k][0], it.pts[k][1], true);
          if (drawIt) { prog = k; draw(); }
          if (k >= n - 1) return res();
          requestAnimationFrame(f);
        })(t0);
      });
    }
    function demo() {
      mode = 'demo'; cur = 0; prog = 0; draw();
      var mine = ++token; my = mine;
      hint.textContent = girl ? 'شاهدي الإصبع كيف يكتب 👀' : 'شاهد الإصبع كيف يكتب 👀';
      var p = Voice.say((girl ? 'شاهِدي' : 'شاهِدْ') + ' كَيْفَ نَكْتُب', 'ar').then(function () { return mine === token && Voice.say(info.say[0], info.say[1]); });
      var seq = p.then(function () { return wait(150); });
      items.forEach(function (it, i) {
        seq = seq.then(function () {
          if (mine !== token || mode !== 'demo') return;
          var s0 = it.t === 's' ? it.pts[0] : [it.x, it.y];
          placeHand(s0[0], s0[1]);
          return wait(350).then(function () { if (mine !== token || mode !== 'demo') return; return moveAlong(it, true, 75); }).then(function () { if (mine !== token || mode !== 'demo') return; cur = i + 1; prog = 0; draw(); return wait(220); });
        });
      });
      seq.then(function () {
        if (mine !== token || mode !== 'demo') return;
        hand.style.display = 'none';
        return wait(500).then(function () { if (mine !== token) return; start(); });
      });
    }
    function start() {
      mode = 'child'; cur = 0; prog = 0; lastMove = Date.now(); hand.style.display = 'none'; draw();
      hint.textContent = girl ? 'دورك الآن! ابدئي من النقطة الخضراء 🟢' : 'دورك الآن! ابدأ من النقطة الخضراء 🟢';
      talk([[girl ? 'الآنَ دَوْرُكِ! اِبْدَئي مِنَ النُّقْطَةِ الخَضْراء' : 'الآنَ دَوْرُكَ! اِبْدَأْ مِنَ النُّقْطَةِ الخَضْراء']]);
    }
    function idleHint() {
      if (!alive || mode !== 'child' || touching) return;
      if (Date.now() - lastMove > 7000) {
        lastMove = Date.now();
        var it = items[cur]; if (!it) return;
        var s0 = it.t === 's' ? it.pts[0] : [it.x, it.y];
        placeHand(s0[0], s0[1]); hand.style.opacity = '.75';
        moveAlong(it, false, 90).then(function () { hand.style.display = 'none'; hand.style.opacity = '1'; });
      }
    }
    var idleT = setInterval(idleHint, 1000);

    function local(e) { var r = cv.getBoundingClientRect(); return [((e.clientX - r.left) - ox) / sc, ((e.clientY - r.top) - oy) / sc]; }
    function d2(a, b) { var dx = a[0] - b[0], dy = a[1] - b[1]; return Math.sqrt(dx * dx + dy * dy); }
    function feed(pt) {
      var it = items[cur]; if (!it) return;
      touching = pt;
      if (it.t === 'd') { if (d2(pt, [it.x, it.y]) < 11) next(); return; }
      var best = -1, tol = 10, look = prog === 0 ? 8 : 16;
      for (var j = prog; j < Math.min(it.pts.length, prog + look); j++) if (d2(pt, it.pts[j]) < tol) best = j;
      if (best > prog) { prog = best; lastMove = Date.now(); }
      if (prog >= it.pts.length - 3) next();
    }
    function next() {
      cur++; prog = 0; Sfx.ding(); N && N.vibrate && N.vibrate(25);
      if (cur >= items.length) done();
    }
    function done() {
      mode = 'done'; touching = null; draw(); reps++;
      var key = trKey(kind, ch), p = window.prog();
      p.tr[key] = Math.max(p.tr[key] || 0, reps); save();
      var st = $$('#reps span')[reps - 1]; if (st) st.classList.remove('off');
      var r = cv.getBoundingClientRect(); Fx.burst(60, r.left + r.width / 2, r.top + r.height / 2, true); Sfx.star();
      var sticker = addStar(1);
      var after = function () {
        if (!alive) return;
        if (reps < 3) {
          hint.textContent = 'مرة أخرى 💪';
          talk([[praiseText()], 150, [girl ? 'هَيّا مَرَّةً أُخْرى' : 'هَيّا مَرَّةً أُخْرى']]).then(function (ok) { if (ok && alive) start(); });
        } else {
          hint.textContent = '🏆';
          talk([[praiseText()], 100, [(girl ? 'كَتَبْتِ ' : 'كَتَبْتَ ') + info.say[0] + ' ثَلاثَ مَرّات']]);
          celebrate(girl ? 'رائعة! 🎉' : 'رائع! 🎉', (girl ? 'كتبتِ ' : 'كتبتَ ') + (info.name || ch) + ' ٣ مرات', 'trophy', function () { if (sticker) stickerWin(sticker); });
          sticker = null;
        }
      };
      if (sticker && reps < 3) setTimeout(function () { stickerWin(sticker, after); }, 600);
      else setTimeout(after, 500);
    }
    cv.addEventListener('pointerdown', function (e) { if (mode !== 'child') return; cv.setPointerCapture(e.pointerId); feed(local(e)); });
    cv.addEventListener('pointermove', function (e) { if (mode !== 'child' || !touching) return; feed(local(e)); });
    var up = function () { touching = null; if (mode === 'child') draw(); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

    $('#watch').onclick = function () { Sfx.tap(); demo(); };
    $('#again').onclick = function () { Sfx.tap(); token++; Voice.stop(); hand.style.display = 'none'; start(); };
    $('#snd').onclick = function () { Sfx.tap(); talk([info.say]); };
    addEventListener('resize', layout);
    App.cleanup = function () { alive = false; clearInterval(idleT); removeEventListener('resize', layout); };
    requestAnimationFrame(function () { layout(); anim(); demo(); });
  }
  return { open: open };
})();
