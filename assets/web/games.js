/* Games: find the picture, pop the balloon, count and choose */
'use strict';
var Games = (function () {
  var ROUND = 8;
  function menu() {
    var T = [
      ['find:animals', 'أين الحيوان؟', 'lion', 'animals'], ['find:fruits', 'أين الفاكهة؟', 'grapes', 'fruits'],
      ['find:veg', 'أين الخضار؟', 'carrot', 'veg'], ['find:vehicles', 'أين المركبة؟', 'bus', 'vehicles'],
      ['find:ar', 'بأي حرف تبدأ؟', '<div class="big">ب؟</div>', 'ar'], ['find:en', 'Starts with?', '<div class="big" dir="ltr">B?</div>', 'en'],
      ['pop:colors', 'بالونات الألوان', 'balloon', 'colors'], ['pop:ar', 'بالونات الحروف', '<div class="big">أ ب</div>', 'ar'],
      ['pop:en', 'Letter balloons', '<div class="big" dir="ltr">A B</div>', 'en'], ['pop:nar', 'بالونات الأرقام', '<div class="big">١ ٢</div>', 'nar'],
      ['count:ar', 'عُدّ واختر', 'abacus', 'nar'], ['count:en', 'Count & choose', 'input_numbers', 'nen']
    ];
    App.open({ title: 'ألعاب', key: 'games', render: function (el) {
      el.innerHTML = '<div class="tiles gpick">' + T.map(function (t, i) {
        var pic = t[2].charAt(0) === '<' ? t[2] : '<img src="' + img(t[2]) + '">';
        return '<button class="tile" data-g="' + t[0] + '" style="' + cvars(t[3]) + ';animation-delay:' + (i * 30) + 'ms">' + pic + '<b>' + t[1] + '</b></button>';
      }).join('') + '</div>';
      $$('.tile', el).forEach(function (b) {
        b.onclick = function () {
          Sfx.tap(); var g = b.dataset.g.split(':');
          if (g[0] === 'find') find(g[1]); else if (g[0] === 'pop') pop(g[1]); else count(g[1]);
        };
      });
    } });
  }

  function roundDone(el, again) {
    var sticker = addStar(1);
    celebrate(isGirl() ? 'أحسنتِ! 🎉' : 'أحسنت! 🎉', 'ربحت نجمة ⭐', 'glowing_star', function () { if (sticker) stickerWin(sticker); });
    talk([[praiseText()]]);
    el.querySelector('.again') && (el.querySelector('.again').onclick = again);
  }

  /* ---- find the picture ---- */
  function find(key) {
    var pool, q, title, color = key, lang = 'ar', g = isGirl();
    if (key === 'ar') { pool = DATA.ar.map(function (l) { return { ar: l.w, img: l.img, ch: l.ch, name: l.name }; }); title = 'بأي حرف تبدأ؟'; }
    else if (key === 'en') { pool = DATA.en.map(function (l) { return { en: l.w, img: l.img, ch: l.ch }; }); title = 'Starts with?'; lang = 'en'; }
    else { pool = DATA.sections[key].items; title = DATA.sections[key].ar; }
    var n = 0, right = 0, target, opts;
    App.open({ title: '🎯 ' + title, key: color === 'ar' || color === 'en' ? color : key, render: function (el) {
      function ask() {
        if (n >= ROUND) { el.innerHTML = '<div class="empty"><img src="' + img('trophy') + '">' + east(right) + ' / ' + east(ROUND) + '</div><div class="btns"><button class="btn big again">🔄 مرة أخرى</button></div>'; roundDone(el, function () { Sfx.tap(); find(key); }); return; }
        target = rnd(pool);
        opts = shuffle([target].concat(shuffle(pool.filter(function (p) { return p !== target && p.img !== target.img; })).slice(0, 2)));
        var head = key === 'ar' || key === 'en' ? '<div class="bigch" style="font-size:90px;text-align:center">' + target.ch + '</div>' : '';
        el.innerHTML = '<div class="score">' + '⭐'.repeat(right) + '<span style="opacity:.25">' + '⭐'.repeat(ROUND - n) + '</span></div>' + head +
          '<div class="gq"><button class="btn white" id="rep">🔊 ' + (key === 'ar' || key === 'en' ? '' : esc(plain(target.ar)) + ' <small style="color:var(--soft)">' + esc(target.en) + '</small>') + '</button></div><div class="choices" style="grid-template-columns:repeat(3,1fr)">' +
          opts.map(function (o, i) { return '<button class="choice" data-i="' + i + '"><img src="' + img(o.img) + '"></button>'; }).join('') + '</div>';
        var q = question();
        $('#rep').onclick = function () { Sfx.tap(); talk(q); };
        talk(q);
        var tries = 0;
        $$('.choice', el).forEach(function (b) {
          b.onclick = function () {
            var o = opts[+b.dataset.i];
            if (o === target) {
              b.classList.add('right'); Sfx.ding(); if (!tries) right++; n++;
              var r = b.getBoundingClientRect(); Fx.burst(35, r.left + r.width / 2, r.top + r.height / 2);
              talk([[praiseText()]]).then(function (ok) { if (ok) ask(); });
              $$('.choice', el).forEach(function (c) { c.onclick = null; });
            } else {
              tries++; b.classList.remove('wrong'); void b.offsetWidth; b.classList.add('wrong'); Sfx.wrong();
              talk(lang === 'en' ? [[o.en, 'en'], 200, [tryText()]] : [[o.ar || o.en], 200, [tryText()]]);
            }
          };
        });
      }
      function question() {
        if (key === 'ar') return [[(g ? 'أَيُّ صورَةٍ تَبْدَأُ بِحَرْفِ ' : 'أَيُّ صورَةٍ تَبْدَأُ بِحَرْفِ ') + target.name + '؟']];
        if (key === 'en') return [['Which picture starts with ' + target.ch + '?', 'en']];
        return [[(g ? 'اِضْغَطي عَلى ' : 'اِضْغَطْ عَلى ') + target.ar], 200, [target.en, 'en']];
      }
      ask();
    } });
  }

  /* ---- balloons ---- */
  function pop(mode) {
    var g = isGirl(), set;
    if (mode === 'colors') set = DATA.colors.filter(function (c) { return c.hex !== '#FAFAFA'; }).map(function (c) { return { hex: c.hex, say: [c.ar, 'ar'], en: c.en, lbl: '' }; });
    else if (mode === 'ar') set = DATA.ar.map(function (l) { return { lbl: l.ch, say: [l.name, 'ar'] }; });
    else if (mode === 'en') set = DATA.en.map(function (l) { return { lbl: l.ch, say: [l.ch, 'en'] }; });
    else set = DATA.num.slice(1).map(function (n) { return { lbl: east(n.n), say: [n.ar, 'ar'] }; });
    var palette = ['#FF5C8A', '#3BA7F5', '#22B07D', '#FFB703', '#9B6BFF', '#FF7A45', '#1FB5A8'];
    App.open({ title: '🎈 ' + (mode === 'en' ? 'Pop the balloon' : 'افقع البالون'), key: mode === 'colors' ? 'colors' : mode, render: function (el) {
      el.classList.add('noscroll');
      el.innerHTML = '<div class="gq" style="display:flex;gap:10px;align-items:center;justify-content:center"><button class="btn white" id="rep">🔊</button><span id="tgt"></span></div><div class="sky" id="sky"></div><div class="score" id="sc"></div>';
      var sky = $('#sky'), live = [], target, hits = 0, alive = true, last = 0, lastSpawn = 0;
      var subset = shuffle(set).slice(0, mode === 'colors' ? set.length : 6);
      function q() {
        if (mode === 'colors') return [[(g ? 'اِفْقَعي' : 'اِفْقَعْ') + ' البالونَ ' + target.say[0]]];
        if (mode === 'en') return [['Pop the letter ' + target.lbl, 'en']];
        return [[(g ? 'اِفْقَعي' : 'اِفْقَعْ') + ' بالونَ ' + (mode === 'ar' ? 'حَرْفِ ' : 'الرَّقَم ') + target.say[0]]];
      }
      function pick() {
        target = rnd(subset);
        $('#tgt').innerHTML = mode === 'colors' ? '<span style="display:inline-block;width:44px;height:44px;border-radius:50%;background:' + target.hex + ';vertical-align:middle"></span>' : '<span class="bigch" style="font-size:54px">' + target.lbl + '</span>';
        $('#sc').textContent = '⭐'.repeat(hits) + ' ';
        talk(q());
      }
      function spawn() {
        var it = Math.random() < 0.4 ? target : rnd(subset);
        var b = document.createElement('div'); b.className = 'bl';
        var col = it.hex || rnd(palette);
        b.innerHTML = balloonSvg(col) + '<span>' + (it.lbl || '') + '</span>';
        var w = sky.clientWidth, bw = Math.min(130, Math.max(90, w * 0.22));
        b.style.left = Math.random() * (w - bw) + 'px';
        sky.appendChild(b);
        var o = { el: b, it: it, y: 0, v: 55 + Math.random() * 45 + hits * 3, wob: Math.random() * 6 };
        live.push(o);
        b.addEventListener('pointerdown', function (e) {
          e.preventDefault(); if (!o.el) return;
          if (o.it === target) {
            Sfx.pop(); var r = b.getBoundingClientRect(); Fx.burst(30, r.left + r.width / 2, r.top + r.height / 3);
            b.remove(); o.el = null; hits++;
            if (hits >= ROUND) { alive = false; live.forEach(function (l) { l.el && l.el.remove(); }); talk([[praiseText()]]); roundDone(el); setTimeout(function () { if (App.stack[App.stack.length - 1].title.indexOf('🎈') === 0) App.pop(); }, 400); return; }
            talk([[praiseText()]]).then(function (ok) { if (ok) pick(); });
          } else {
            Sfx.wrong(); b.animate([{ transform: 'translateX(-8px)' }, { transform: 'translateX(8px)' }, { transform: 'none' }], { duration: 300 });
            talk([o.it.say, 200, [tryText()]]);
          }
        });
      }
      function frame(t) {
        if (!alive || !document.body.contains(sky)) return;
        var dt = last ? (t - last) / 1000 : 0; last = t;
        if (t - lastSpawn > 1100 && live.filter(function (l) { return l.el; }).length < 6) { spawn(); lastSpawn = t; }
        var H = sky.clientHeight + 200;
        live.forEach(function (o) {
          if (!o.el) return;
          o.y += o.v * dt;
          o.el.style.transform = 'translate(' + Math.sin(t / 600 + o.wob) * 10 + 'px,' + (-o.y) + 'px)';
          if (o.y > H + 40) { o.el.remove(); o.el = null; }
        });
        live = live.filter(function (o) { return o.el; });
        requestAnimationFrame(frame);
      }
      $('#rep').onclick = function () { Sfx.tap(); talk(q()); };
      App.cleanup = function () { alive = false; };
      pick(); requestAnimationFrame(frame);
    } });
  }

  /* ---- count and choose ---- */
  function count(lang) {
    var ar = lang === 'ar', n = 0, right = 0, g = isGirl();
    App.open({ title: ar ? '🔢 عُدّ واختر' : '🔢 Count & choose', key: ar ? 'nar' : 'nen', render: function (el) {
      function ask() {
        if (n >= ROUND) { el.innerHTML = '<div class="empty"><img src="' + img('trophy') + '">' + east(right) + ' / ' + east(ROUND) + '</div><div class="btns"><button class="btn big again">🔄</button></div>'; roundDone(el, function () { Sfx.tap(); count(lang); }); return; }
        var k = 1 + Math.floor(Math.random() * 10), pic = rnd(DATA.num.slice(1)).img;
        var opts = [k]; while (opts.length < 3) { var c = 1 + Math.floor(Math.random() * 10); if (opts.indexOf(c) < 0) opts.push(c); }
        opts = shuffle(opts);
        var its = ''; for (var i = 0; i < k; i++) its += '<button class="it"><img src="' + img(pic) + '"></button>';
        el.innerHTML = '<div class="score">' + '⭐'.repeat(right) + '</div><div class="gq">' + (ar ? 'كم عددها؟' : 'How many?') + ' <button class="btn white" id="rep">🔊</button></div>' +
          '<div class="count" style="margin:0 auto 14px"' + (ar ? '' : ' dir="ltr"') + '>' + its + '</div><div class="choices" style="grid-template-columns:repeat(3,1fr)"' + (ar ? '' : ' dir="ltr"') + '>' +
          opts.map(function (o) { return '<button class="choice" data-n="' + o + '" style="aspect-ratio:auto;height:110px">' + (ar ? east(o) : o) + '</button>'; }).join('') + '</div>';
        var q = ar ? [[g ? 'كَمْ عَدَدُها؟ عُدّي مَعي' : 'كَمْ عَدَدُها؟ عُدَّ مَعي']] : [['How many? Let\'s count!', 'en']];
        talk(q); $('#rep').onclick = function () { Sfx.tap(); talk(q); };
        var c = 0;
        $$('.it', el).forEach(function (b) {
          b.onclick = function () { if (b.classList.contains('on')) return; c++; b.classList.add('on'); b.insertAdjacentHTML('beforeend', '<b>' + (ar ? east(c) : c) + '</b>'); Sfx.pop(); talk([[ar ? AR_COUNT[c] : EN_COUNT[c], ar ? 'ar' : 'en']]); };
        });
        var tries = 0;
        $$('.choice', el).forEach(function (b) {
          b.onclick = function () {
            var v = +b.dataset.n;
            if (v === k) {
              b.classList.add('right'); Sfx.ding(); if (!tries) right++; n++;
              talk([[ar ? AR_COUNT[k] : EN_COUNT[k], ar ? 'ar' : 'en'], 150, [praiseText()]]).then(function (ok) { if (ok) ask(); });
              $$('.choice', el).forEach(function (x) { x.onclick = null; });
            } else { tries++; b.classList.remove('wrong'); void b.offsetWidth; b.classList.add('wrong'); Sfx.wrong(); talk([[tryText()]]); }
          };
        });
      }
      ask();
    } });
  }
  return { menu: menu, find: find, pop: pop, count: count };
})();
