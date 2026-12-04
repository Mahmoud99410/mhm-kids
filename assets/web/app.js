/* حروفي وأرقامي — core: storage, voice, sounds, rewards, navigation and the learning screens */
'use strict';
var N = window.Native || null;
var $ = function (s, r) { return (r || document).querySelector(s); };
var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
var EAST = '٠١٢٣٤٥٦٧٨٩';
function east(n) { return String(n).replace(/\d/g, function (d) { return EAST[d]; }); }
function rnd(a) { return a[Math.floor(Math.random() * a.length)]; }
function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function plain(s) { return String(s).replace(/[ً-ْٰ]/g, ''); }
function img(k) { return 'img/' + k + '.webp'; }
/* pictures of things: a real photo when there is one (parent can switch to drawings) */
var PHSET = {}; (window.PHOTOS || []).forEach(function (p) { PHSET[p.k] = p; });
function pic(k) { return (S.set.photos !== false && PHSET[k]) ? 'photo/' + k + '.webp' : img(k); }
function today() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }

/* section colours: main, light, shadow */
var SEC = {
  ar: ['#FF7A45', '#FFA477', '#D95A28'], en: ['#3BA7F5', '#74C3FF', '#1F7FC4'],
  nar: ['#22B07D', '#4FD3A0', '#168660'], nen: ['#9B6BFF', '#BC9BFF', '#7445DB'],
  colors: ['#FF5C8A', '#FFC15E', '#D9436E'], animals: ['#F5A300', '#FFC94D', '#C98400'],
  fruits: ['#F2546F', '#FF8FA2', '#C73651'], veg: ['#4CAF50', '#7DD181', '#358A39'],
  food: ['#FF8A3D', '#FFB27A', '#D9691F'], vehicles: ['#1FB5A8', '#5ADBCF', '#138B80'],
  body: ['#EF6FA6', '#FF9DC6', '#C94D84'], shapes: ['#6F7FE6', '#9CA8FF', '#4F5EC2'],
  games: ['#FF6B6B', '#FF9E80', '#D94848'], songs: ['#A66CFF', '#C9A3FF', '#7F45DB'],
  videos: ['#E63946', '#FF7782', '#B5202C'], stickers: ['#FFB703', '#FFD45C', '#D99600'],
  parent: ['#6C4AB6', '#9B7BE0', '#4B3184']
};
function cvars(k) { var c = SEC[k] || SEC.ar; return '--c:' + c[0] + ';--c2:' + c[1] + ';--c3:' + c[2]; }

/* ---------------- storage ---------------- */
var S = (function () {
  var d;
  try { d = JSON.parse(localStorage.getItem('mhmkids') || 'null'); } catch (e) { d = null; }
  d = d || {};
  d.kids = d.kids || [];
  d.set = Object.assign({ rate: 0.8, pitch: 1.12, session: 15, rest: 5, lock: false, wl: 'both', cloud: false }, d.set || {});
  d.prog = d.prog || {};
  d.videos = d.videos || [];
  d.play = d.play || 0;
  d.restUntil = d.restUntil || 0;
  return d;
})();
function save() { try { localStorage.setItem('mhmkids', JSON.stringify(S)); } catch (e) { } }
function kid() { return S.kids.filter(function (k) { return k.id === S.cur; })[0] || S.kids[0] || null; }
function prog() {
  var k = kid(); if (!k) return { tr: {}, stars: 0, stickers: 0, days: {} };
  var p = S.prog[k.id] = S.prog[k.id] || {};
  p.tr = p.tr || {}; p.stars = p.stars || 0; p.stickers = p.stickers || 0; p.days = p.days || {}; p.seen = p.seen || {};
  return p;
}
function isGirl() { var k = kid(); return k && k.g === 'f'; }
function kname() { var k = kid(); return k ? k.name : ''; }

/* ---------------- voice ---------------- */
var Voice = (function () {
  var seq = 0, wait = {};
  function finish(id) { var w = wait[id]; if (w) { delete wait[id]; clearTimeout(w.t); w.res(); } }
  function say(text, lang, flush, mode) {
    lang = lang || 'ar';
    return new Promise(function (res) {
      var id = 'u' + (++seq);
      var guard = Math.max(2500, plain(text).length * 260 / S.set.rate + 1500);
      wait[id] = { res: res, t: setTimeout(function () { finish(id); }, guard) };
      if ((mode ? mode === 'cloud' : S.set.cloud) && N && N.cloudSpeak) { clearTimeout(wait[id].t); wait[id].t = setTimeout(function () { finish(id); }, guard + 12000); if (N.cloudSpeak(id, text, lang, !!flush)) return; }
      if (N && N.speak) { N.speak(id, text, lang, !!flush, S.set.rate, S.set.pitch); return; }
      if (window.speechSynthesis) {
        if (flush) speechSynthesis.cancel();
        var u = new SpeechSynthesisUtterance(text);
        u.lang = lang === 'ar' ? 'ar-SA' : 'en-US'; u.rate = S.set.rate; u.pitch = S.set.pitch;
        u.onend = u.onerror = function () { finish(id); };
        speechSynthesis.speak(u);
      } else finish(id);
    });
  }
  function stop() {
    if (N && N.stopSpeak) N.stopSpeak(); else if (window.speechSynthesis) speechSynthesis.cancel();
    Object.keys(wait).forEach(finish);
  }
  return { say: say, stop: stop, done: function (id, end) { if (end) finish(id); } };
})();
var token = 0; // increases when the screen changes, so old speech chains stop
function talk(parts, el) {
  var my = ++token;
  Voice.stop();
  if (el) el.classList.add('speaking');
  var p = Promise.resolve();
  parts.forEach(function (x) {
    p = p.then(function () {
      if (my !== token) return;
      if (typeof x === 'number') return new Promise(function (r) { setTimeout(r, x); });
      return Voice.say(x[0], x[1] || 'ar', false, x[2]);
    });
  });
  return p.then(function () { if (el) el.classList.remove('speaking'); return my === token; });
}

/* ---------------- sounds (synthesised, no files) ---------------- */
var Sfx = (function () {
  var ctx;
  function ac() { if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } } if (ctx && ctx.state === 'suspended') ctx.resume(); return ctx; }
  function tone(f, t0, dur, type, vol, slide) {
    var c = ac(); if (!c) return;
    var o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, c.currentTime + t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, c.currentTime + t0 + dur);
    g.gain.setValueAtTime(0.0001, c.currentTime + t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.25, c.currentTime + t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + t0 + dur);
    o.connect(g); g.connect(c.destination); o.start(c.currentTime + t0); o.stop(c.currentTime + t0 + dur + 0.05);
  }
  return {
    ac: ac, tone: tone,
    tap: function () { tone(660, 0, 0.08, 'triangle', 0.15); },
    pop: function () { tone(500, 0, 0.12, 'square', 0.12, 1400); tone(1600, 0.03, 0.06, 'sine', 0.1); },
    ding: function () { tone(988, 0, 0.25, 'sine', 0.22); tone(1319, 0.08, 0.35, 'sine', 0.18); },
    wrong: function () { tone(300, 0, 0.18, 'triangle', 0.18, 220); },
    win: function () { [523, 659, 784, 1047, 1319].forEach(function (f, i) { tone(f, i * 0.09, 0.3, 'triangle', 0.18); }); },
    star: function () { [1047, 1319, 1568, 2093].forEach(function (f, i) { tone(f, i * 0.06, 0.25, 'sine', 0.14); }); }
  };
})();

/* ---------------- confetti ---------------- */
var Fx = (function () {
  var cv = $('#fx'), x = cv.getContext('2d'), parts = [], run = false;
  function size() { cv.width = innerWidth * devicePixelRatio; cv.height = innerHeight * devicePixelRatio; }
  addEventListener('resize', size); size();
  var cols = ['#FF5C8A', '#FFB703', '#3BA7F5', '#22B07D', '#9B6BFF', '#FF7A45'];
  function loop() {
    x.clearRect(0, 0, cv.width, cv.height);
    parts = parts.filter(function (p) { return p.life > 0; });
    parts.forEach(function (p) {
      p.x += p.vx; p.y += p.vy; p.vy += 0.25 * devicePixelRatio; p.rot += p.vr; p.life--;
      x.save(); x.translate(p.x, p.y); x.rotate(p.rot); x.globalAlpha = Math.min(1, p.life / 30); x.fillStyle = p.c;
      if (p.star) { x.font = (22 * devicePixelRatio) + 'px sans-serif'; x.fillText('⭐', 0, 0); } else x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
      x.restore();
    });
    if (parts.length) requestAnimationFrame(loop); else { run = false; x.clearRect(0, 0, cv.width, cv.height); }
  }
  function burst(n, ox, oy, stars) {
    var d = devicePixelRatio;
    ox = (ox == null ? innerWidth / 2 : ox) * d; oy = (oy == null ? innerHeight / 3 : oy) * d;
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, v = (4 + Math.random() * 9) * d;
      parts.push({ x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 6 * d, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4,
        s: (8 + Math.random() * 10) * d, c: rnd(cols), life: 70 + Math.random() * 50, star: stars && Math.random() < 0.3 });
    }
    if (!run) { run = true; loop(); }
  }
  return { burst: burst };
})();

/* ---------------- praise ---------------- */
var PRAISE_M = ['أَحْسَنْتَ يا {n}!', 'رائِعٌ يا {n}!', 'شاطِرٌ يا {n}!', 'يا سَلام يا {n}! مُمْتاز', 'أَنْتَ بَطَلٌ يا {n}!', 'بِرافو يا {n}!'];
var PRAISE_F = ['أَحْسَنْتِ يا {n}!', 'رائِعَةٌ يا {n}!', 'شاطْرَةٌ يا {n}!', 'يا سَلام يا {n}! مُمْتازَة', 'أَنْتِ بَطَلَةٌ يا {n}!', 'بِرافو يا {n}!'];
var TRY_M = ['حاوِلْ مَرَّةً أُخْرى يا {n}', 'قَريبٌ جِدّاً، حاوِلْ ثانِيَةً'];
var TRY_F = ['حاوِلي مَرَّةً أُخْرى يا {n}', 'قَريبٌ جِدّاً، حاوِلي ثانِيَةً'];
/* fixed sentences in one place, so the natural voice can download all of them ahead of time */
var SAY = {
  sticker: function (g) { return g ? 'مَبْروك! حَصَلْتِ عَلى مُلْصَقٍ جَديد' : 'مَبْروك! حَصَلْتَ عَلى مُلْصَقٍ جَديد'; },
  rest: function (g) { return g ? 'وَقْتُ الرّاحَة يا حَبيبَتي. اِشْرَبي ماءً، وَالْعَبي قَليلاً، ثُمَّ نَعودُ لِنَتَعَلَّمَ مَعاً' : 'وَقْتُ الرّاحَة يا حَبيبي. اِشْرَبْ ماءً، وَالْعَبْ قَليلاً، ثُمَّ نَعودُ لِنَتَعَلَّمَ مَعاً'; },
  back: function (g) { return g ? 'أَهْلاً بِعَوْدَتِكِ! هَيّا نَتَعَلَّم' : 'أَهْلاً بِعَوْدَتِكَ! هَيّا نَتَعَلَّم'; },
  watch: function (g) { return g ? 'شاهِدي كَيْفَ نَكْتُب' : 'شاهِدْ كَيْفَ نَكْتُب'; },
  turn: function (g) { return g ? 'الآنَ دَوْرُكِ! اِبْدَئي مِنَ النُّقْطَةِ الخَضْراء' : 'الآنَ دَوْرُكَ! اِبْدَأْ مِنَ النُّقْطَةِ الخَضْراء'; },
  again: function () { return 'هَيّا مَرَّةً أُخْرى'; },
  wrote: function (g) { return g ? 'كَتَبْتِها ثَلاثَ مَرّات! أَنْتِ بَطَلَة' : 'كَتَبْتَها ثَلاثَ مَرّات! أَنْتَ بَطَل'; },
  press: function (g) { return g ? 'اِضْغَطي عَلى' : 'اِضْغَطْ عَلى'; },
  starts: function () { return 'أَيُّ صورَةٍ تَبْدَأُ بِحَرْف'; },
  popColor: function (g) { return g ? 'اِفْقَعي البالونَ اللَّوْن' : 'اِفْقَعْ البالونَ اللَّوْن'; },
  popLetter: function (g) { return g ? 'اِفْقَعي بالونَ حَرْف' : 'اِفْقَعْ بالونَ حَرْف'; },
  popNum: function (g) { return g ? 'اِفْقَعي بالونَ الرَّقَم' : 'اِفْقَعْ بالونَ الرَّقَم'; },
  count: function (g) { return g ? 'كَمْ عَدَدُها؟ عُدّي مَعي' : 'كَمْ عَدَدُها؟ عُدَّ مَعي'; },
  welcome: function (n, g) { return 'أَهْلاً يا ' + n + '! ' + (g ? 'هَيّا نَتَعَلَّمُ وَنَلْعَبُ مَعاً يا حُلْوَة' : 'هَيّا نَتَعَلَّمُ وَنَلْعَبُ مَعاً يا بَطَل'); },
  sampleAr: 'مَرْحَباً! أَنا صَديقَتُكَ، هَيّا نَتَعَلَّمُ الحُروفَ مَعاً. باء، بَطَّة',
  sampleEn: 'Hello! Let\'s learn the A B C together. B is for Banana.',
  fixedEn: ['Where is the', 'Which picture starts with', 'Pop the letter', 'How many? Let\'s count!', 'is for']
};
/* every sentence the app can say (used to download the natural voice for offline use) */
function allTexts() {
  var L = [], seen = {};
  function add(t, l) { l = l || 'ar'; var k = l + '|' + t; if (!seen[k]) { seen[k] = 1; L.push([t, l]); } }
  DATA.ar.forEach(function (x) { add(x.name); add(x.snd + '، ' + x.w); add(x.w); });
  DATA.en.forEach(function (x) { add(x.ch, 'en'); add(x.ch + ' is for ' + x.w, 'en'); add(x.w, 'en'); });
  DATA.num.forEach(function (x) { add(x.ar); add(x.arp); add(x.en, 'en'); add(x.enp, 'en'); });
  AR_COUNT.forEach(function (t) { add(t); }); EN_COUNT.forEach(function (t) { add(t, 'en'); });
  DATA.colors.forEach(function (x) { add(x.ar); add(x.en, 'en'); });
  DATA.shapes.forEach(function (x) { add(x.ar); add(x.en, 'en'); });
  Object.keys(DATA.sections).forEach(function (k) { DATA.sections[k].items.forEach(function (x) { add(x.ar); add(x.en, 'en'); }); });
  [false, true].forEach(function (g) {
    ['sticker', 'rest', 'back', 'watch', 'turn', 'again', 'wrote', 'press', 'starts', 'popColor', 'popLetter', 'popNum', 'count'].forEach(function (f) { add(SAY[f](g)); });
    var names = S.kids.filter(function (k) { return (k.g === 'f') === g; }).map(function (k) { return k.name; }).concat([g ? 'حَبيبَتي' : 'حَبيبي']);
    names.forEach(function (n) {
      (g ? PRAISE_F : PRAISE_M).concat(g ? TRY_F : TRY_M).forEach(function (t) { add(t.replace('{n}', n)); });
    });
  });
  add(SAY.sampleAr); add(SAY.sampleEn, 'en'); SAY.fixedEn.forEach(function (t) { add(t, 'en'); });
  return L;
}
function nm(t) { return t.replace('{n}', kname() || (isGirl() ? 'حَبيبَتي' : 'حَبيبي')); }
function praiseText() { return nm(rnd(isGirl() ? PRAISE_F : PRAISE_M)); }
function tryText() { return nm(rnd(isGirl() ? TRY_F : TRY_M)); }

/* how word names (animals, fruits, colours…) are spoken: 'ar', 'en' or 'both' (parent setting) */
function bi(ar, en) {
  var m = S.set.wl || 'both';
  if (m === 'ar') return [[ar]];
  if (m === 'en') return [[en, 'en']];
  return [[ar], 250, [en, 'en']];
}
function toast(t) { var e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(e._t); e._t = setTimeout(function () { e.classList.remove('on'); }, 2200); }

/* ---------------- overlay ---------------- */
var Ov = {
  show: function (html, opts) {
    var o = $('#overlay'); o.innerHTML = html; o.classList.add('on'); o._opts = opts || {};
    o.onclick = function (e) { if (e.target === o && !o._opts.sticky) Ov.hide(); };
    return o;
  },
  hide: function () { var o = $('#overlay'); o.classList.remove('on'); o.innerHTML = ''; if (o._opts && o._opts.onclose) o._opts.onclose(); o._opts = {}; },
  open: function () { return $('#overlay').classList.contains('on'); }
};

/* ---------------- rewards ---------------- */
function addStar(n) {
  var p = prog(); p.stars += n || 1;
  var need = Math.floor(p.stars / 5);
  var got = null;
  if (need > p.stickers && p.stickers < DATA.stickers.length) { p.stickers++; got = DATA.stickers[p.stickers - 1]; }
  save(); App.header();
  return got;
}
function celebrate(title, sub, picture, then) {
  Sfx.win(); Fx.burst(120, null, null, true);
  Ov.show('<div class="cele"><img src="' + img(picture || 'trophy') + '"><h2>' + esc(title) + '</h2><p>' + esc(sub || '') + '</p>' +
    '<button class="btn big" style="' + cvars('stickers') + '" id="celeOk">👍</button></div>', { onclose: then });
  $('#celeOk').onclick = function () { Sfx.tap(); Ov.hide(); };
}
function stickerWin(k, then) {
  celebrate(isGirl() ? 'مُلْصَقٌ جَديدٌ لَكِ!' : 'مُلْصَقٌ جَديدٌ لَكَ!', 'جَمَعْتَ ٥ نُجوم ⭐', k, then);
  talk([[SAY.sticker(isGirl())]]);
}

/* ---------------- app / navigation ---------------- */
var App = {
  stack: [], backTimes: [],
  start: function () {
    document.addEventListener('pointerdown', function () { Sfx.ac(); }, { once: true });
    $('#backBtn').onclick = function () { Sfx.tap(); App.pop(); };
    $('#parentBtn').onclick = function () { Sfx.tap(); Parent.gate(); };
    document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    if (!S.kids.length) { Parent.welcome(); }
    App.home();
    App.header();
    Rest.init();
    if (N && N.setLock && !S.set.lock) N.setLock(false); // keep the phone side in step with the setting
  },
  header: function () {
    var k = kid();
    $('#kidAv').src = img(k && k.g === 'f' ? 'girl' : 'boy');
    $('#kidName').textContent = k ? k.name : 'أهلاً';
    $('#kidStars').textContent = '⭐ ' + east(prog().stars);
  },
  /* view = {title, key, render(el)} */
  open: function (v, replace) {
    token++; Voice.stop();
    if (replace) App.stack.pop();
    App.stack.push(v); App.show();
  },
  show: function () {
    var v = App.stack[App.stack.length - 1];
    var el = $('#view');
    if (App.cleanup) { try { App.cleanup(); } catch (e) { } App.cleanup = null; }
    App.pauseHook = null; if (window.Songs) Songs.stopAll();
    el.className = ''; el.scrollTop = 0; el.setAttribute('style', cvars(v.key || 'ar'));
    el.innerHTML = '';
    $('#title').textContent = v.title || '';
    document.body.classList.toggle('sub', App.stack.length > 1);
    document.body.classList.toggle('par', !!v.parent);
    v.render(el);
  },
  pop: function () {
    token++; Voice.stop();
    if (App.stack.length > 1) { App.stack.pop(); App.show(); }
  },
  home: function () { App.stack = []; App.open({ title: 'حروفي وأرقامي', key: 'ar', render: Home }); },
  back: function () {
    if ($('.player')) { Videos.close(); return; }
    if (Rest.on) { Rest.knock(); return; }
    if (Ov.open()) { if (!$('#overlay')._opts.sticky) Ov.hide(); return; }
    if (App.stack.length > 1) { App.pop(); return; }
    var now = Date.now();
    App.backTimes = App.backTimes.filter(function (t) { return now - t < 2500; }); App.backTimes.push(now);
    if (!S.set.lock) {
      // no child lock: a normal double press leaves the app
      if (App.backTimes.length >= 2) { App.backTimes = []; App.exit(); }
      else toast('اضغط رجوع مرة أخرى للخروج');
      return;
    }
    if (App.backTimes.length >= 3) { App.backTimes = []; Parent.gate(App.exitMenu); }
    else toast('للخروج: اضغط رجوع ٣ مرات (للأهل فقط)');
  },
  exit: function () { token++; Voice.stop(); if (window.Songs) Songs.stopAll(); if (N && N.exitApp) N.exitApp(); else toast('خروج'); },
  /* after the parent's fingerprint/face/PIN: leave right away, or go to settings */
  exitMenu: function () {
    Ov.show('<div class="modal"><img class="hero" src="' + img('waving_hand') + '"><h2>للأهل</h2>' +
      '<div class="btns" style="flex-direction:column;align-items:stretch">' +
      '<button class="btn big" style="' + cvars('videos') + '" id="exGo">🚪 الخروج من التطبيق</button>' +
      '<button class="btn big" style="' + cvars('parent') + '" id="exSet">⚙️ الإعدادات</button>' +
      '<button class="btn white" id="exNo">↩️ رجوع للطفل</button></div></div>');
    $('#exGo').onclick = function () { Ov.hide(); App.exit(); };
    $('#exSet').onclick = function () { Ov.hide(); Parent.open(); };
    $('#exNo').onclick = function () { Ov.hide(); };
  },
  spoke: function (id, end) { Voice.done(id, end); },
  ttsReady: function () { },
  authResult: function (r) { Parent.authResult(r); },
  videoPicked: function (path, name) { Videos.picked(path, name); },
  onPause: function () { token++; Voice.stop(); if (App.pauseHook) { try { App.pauseHook(); } catch (e) { } } if (window.Songs) Songs.stopAll(); },
  onResume: function () { Rest.check(); },
  toast: toast
};

/* ---------------- home ---------------- */
var TILES = [
  ['ar', 'الحروف العربية', '<div class="big">أ ب ت</div>'],
  ['en', 'English ABC', '<div class="big" dir="ltr">A B C</div>', 'الحروف الإنجليزية'],
  ['nar', 'الأرقام بالعربي', '<div class="big">١ ٢ ٣</div>'],
  ['nen', 'Numbers', '<div class="big" dir="ltr">1 2 3</div>', 'الأرقام بالإنجليزي'],
  ['colors', 'الألوان', 'artist_palette', 'Colors'],
  ['animals', 'الحيوانات', 'lion', 'Animals'],
  ['fruits', 'الفواكه', 'strawberry', 'Fruits'],
  ['veg', 'الخضروات', 'carrot', 'Vegetables'],
  ['food', 'طعامي', 'bread', 'My food'],
  ['vehicles', 'المركبات', 'automobile', 'Vehicles'],
  ['body', 'جسمي', 'raised_hand', 'My body'],
  ['shapes', 'الأشكال', '<div class="big">▲●■</div>', 'Shapes'],
  ['games', 'ألعاب', 'game_die', 'العب وتعلّم'],
  ['songs', 'أناشيد', 'musical_notes', 'غنِّ معي'],
  ['videos', 'فيديوهاتي', 'television', ''],
  ['stickers', 'ملصقاتي', 'trophy', '']
];
function Home(el) {
  var k = kid();
  var hi = k ? (isGirl() ? 'أهلاً يا حلوة ' : 'أهلاً يا بطل ') + '<span>' + esc(k.name) + '</span> 👋' : 'أهلاً بك 👋';
  el.innerHTML = '<div class="hello">' + hi + '</div><div class="tiles">' + TILES.map(function (t, i) {
    var tp = t[2].charAt(0) === '<' ? t[2] : '<img src="' + img(t[2]) + '" alt="">';
    return '<button class="tile" data-k="' + t[0] + '" style="' + cvars(t[0]) + ';animation-delay:' + (i * 35) + 'ms">' + tp + '<b>' + t[1] + '</b>' + (t[3] ? '<small>' + t[3] + '</small>' : '') + '</button>';
  }).join('') + '</div>';
  $$('.tile', el).forEach(function (b) {
    b.onclick = function () { Sfx.tap(); Sections[b.dataset.k](); };
  });
}

/* ---------------- letters ---------------- */
function trKey(kind, ch) { return kind + ':' + ch; }
function starsOf(kind, ch) { return prog().tr[trKey(kind, ch)] || 0; }
function starStr(n) { return n ? '⭐⭐⭐'.slice(0, n * 2) : ''; }

function LetterGrid(kind) {
  var list = kind === 'ar' ? DATA.ar : DATA.en;
  App.open({ title: kind === 'ar' ? 'الحروف العربية' : 'English ABC', key: kind, render: function (el) {
    el.innerHTML = '<div class="grid" ' + (kind === 'en' ? 'dir="ltr"' : '') + '>' + list.map(function (l, i) {
      var s = starsOf(kind, l.ch);
      var lc = LCOL[i % LCOL.length];
      return '<button class="cell' + (s >= 3 ? ' done' : '') + '" data-i="' + i + '" style="animation-delay:' + (i * 18) + 'ms;--l1:' + lc[0] + ';--l2:' + lc[1] + ';--c3:' + lc[2] + '"><b class="gl">' + l.ch + '</b><span class="st">' + starStr(s) + '</span></button>';
    }).join('') + '</div>';
    $$('.cell', el).forEach(function (b) { b.onclick = function () { Sfx.tap(); LetterCard(kind, +b.dataset.i); }; });
  } });
}
/* candy colours for the letter tiles */
var LCOL = [['#FF8A5B', '#FF5E3A', '#F2C4B0'], ['#5BC0FF', '#1E88E5', '#BFDDF5'], ['#7BE0A0', '#22B07D', '#BFE8D2'], ['#FFD45C', '#F5A300', '#F3DFA8'],
  ['#C49BFF', '#8E5CF0', '#DCCBF7'], ['#FF8FB8', '#EC407A', '#F6C6D8'], ['#5FE0D6', '#13A89E', '#BCE9E5'], ['#FFB25B', '#FB8C00', '#F6D6AE']];
function highlightFirst(word, letter) {
  if (letter === 'X') return 'Fo<em>x</em>';
  var m = word.match(/^(.[ً-ْٰ]*)(.*)$/);
  return '<em>' + m[1] + '</em>' + m[2];
}
function LetterCard(kind, i, replace) {
  var list = kind === 'ar' ? DATA.ar : DATA.en, l = list[i];
  App.open({ title: kind === 'ar' ? 'حرف ' + plain(l.name) : 'Letter ' + l.ch, key: kind, render: function (el) {
    var en = kind === 'en';
    el.innerHTML = '<div class="learn"><div class="stage"' + (en ? ' dir="ltr"' : '') + '><div class="bigch">' + l.ch + (en ? '<span style="font-size:.6em">' + l.ch.toLowerCase() + '</span>' : '') + '</div>' +
      '<div class="pic"><img src="' + pic(l.img) + '"></div></div>' +
      '<div class="word' + (en ? ' en' : '') + '">' + highlightFirst(l.w, l.ch) + '</div>' +
      '<div class="btns"><button class="btn ghost" id="prev">' + (en ? '◀' : '▶') + '</button>' +
      '<button class="btn big" id="say">🔊</button><button class="btn big" id="write">✍️ ' + (en ? 'اكتب' : 'اكتب') + '</button>' +
      '<button class="btn ghost" id="next">' + (en ? '▶' : '◀') + '</button></div></div>';
    var picEl = $('.pic', el);
    var speak = function () {
      if (en) talk([[l.ch, 'en'], 250, [l.ch + ' is for ' + l.w, 'en'], 300, [l.w, 'en']], picEl);
      else talk([[l.name], 250, [l.snd + '، ' + l.w], 300, [l.w]], picEl);
    };
    $('#say').onclick = function () { Sfx.tap(); speak(); };
    $('.bigch', el).onclick = speak; picEl.onclick = speak;
    $('#write').onclick = function () { Sfx.tap(); Trace.open(kind, l.ch, { pic: l.img, say: en ? [l.ch, 'en'] : [l.name, 'ar'], name: en ? l.ch : plain(l.name) }); };
    $('#prev').onclick = function () { Sfx.tap(); LetterCard(kind, (i - 1 + list.length) % list.length, true); };
    $('#next').onclick = function () { Sfx.tap(); LetterCard(kind, (i + 1) % list.length, true); };
    prog().seen[trKey(kind, l.ch)] = 1; save();
    setTimeout(speak, 350);
  } }, replace);
}

/* ---------------- numbers ---------------- */
var AR_COUNT = ['صِفْر', 'واحِد', 'اِثْنان', 'ثَلاثَة', 'أَرْبَعَة', 'خَمْسَة', 'سِتَّة', 'سَبْعَة', 'ثَمانِيَة', 'تِسْعَة', 'عَشَرَة'];
function NumGrid(kind) {
  var ar = kind === 'nar';
  App.open({ title: ar ? 'الأرقام بالعربي' : 'Numbers 1 2 3', key: kind, render: function (el) {
    el.innerHTML = '<div class="grid"' + (ar ? '' : ' dir="ltr"') + '>' + DATA.num.map(function (n, i) {
      var g = ar ? east(n.n) : String(n.n), s = starsOf(kind, g), lc = LCOL[i % LCOL.length];
      return '<button class="cell' + (s >= 3 ? ' done' : '') + '" data-i="' + i + '" style="animation-delay:' + (i * 25) + 'ms;--l1:' + lc[0] + ';--l2:' + lc[1] + ';--c3:' + lc[2] + '"><b class="gl">' + g + '</b><span class="st">' + starStr(s) + '</span></button>';
    }).join('') + '</div>';
    $$('.cell', el).forEach(function (b) { b.onclick = function () { Sfx.tap(); NumCard(kind, +b.dataset.i); }; });
  } });
}
function NumCard(kind, i, replace) {
  var ar = kind === 'nar', n = DATA.num[i], g = ar ? east(n.n) : String(n.n);
  App.open({ title: ar ? 'الرقم ' + plain(n.ar) : 'Number ' + n.en, key: kind, render: function (el) {
    var items = '';
    for (var k = 0; k < n.n; k++) items += '<button class="it" data-k="' + (k + 1) + '"><img src="' + pic(n.img) + '"></button>';
    el.innerHTML = '<div class="learn"><div class="stage"><div class="bigch">' + g + '</div>' +
      '<div><div class="word' + (ar ? '' : ' en') + '">' + (ar ? n.ar : n.en) + '</div><div class="sub2" style="text-align:center;margin-top:8px">' + (ar ? n.n : east(n.n)) + '</div></div></div>' +
      '<div class="count"' + (ar ? '' : ' dir="ltr"') + '>' + (items || '<div class="empty"><img src="' + pic(n.img) + '" style="opacity:.35">' + (ar ? 'السلة فارغة!' : 'Empty!') + '</div>') + '</div>' +
      '<div class="btns"><button class="btn ghost" id="prev">' + (ar ? '▶' : '◀') + '</button><button class="btn big" id="say">🔊</button>' +
      '<button class="btn big" id="cnt">👆 ' + (ar ? 'عُدّ' : 'Count') + '</button><button class="btn big" id="write">✍️ اكتب</button>' +
      '<button class="btn ghost" id="next">' + (ar ? '◀' : '▶') + '</button></div></div>';
    var big = $('.bigch', el);
    var speak = function () { talk(ar ? [[n.ar], 300, [n.arp]] : [[n.en, 'en'], 300, [n.enp, 'en']], big); };
    var counted = 0;
    $$('.it', el).forEach(function (b) {
      b.onclick = function () {
        if (b.classList.contains('on')) return;
        counted++; b.classList.add('on'); b.insertAdjacentHTML('beforeend', '<b>' + (ar ? east(counted) : counted) + '</b>'); Sfx.pop();
        talk([[ar ? AR_COUNT[counted] : EN_COUNT[counted], ar ? 'ar' : 'en']]);
        if (counted === n.n) setTimeout(function () { Sfx.ding(); Fx.burst(40); talk([[praiseText()], 200, ar ? [n.arp] : [n.enp, 'en']]); }, 900);
      };
    });
    var autoCount = function () {
      counted = 0; $$('.it', el).forEach(function (b) { b.classList.remove('on'); var x = $('b', b); if (x) x.remove(); });
      var my = ++token, k = 0, its = $$('.it', el);
      (function step() {
        if (my !== token || k >= its.length) return;
        var b = its[k++]; counted = k; b.classList.add('on'); b.insertAdjacentHTML('beforeend', '<b>' + (ar ? east(k) : k) + '</b>'); Sfx.pop();
        Voice.say(ar ? AR_COUNT[k] : EN_COUNT[k], ar ? 'ar' : 'en').then(function () { setTimeout(step, 150); });
      })();
    };
    $('#say').onclick = function () { Sfx.tap(); speak(); };
    big.onclick = speak;
    $('#cnt').onclick = function () { Sfx.tap(); autoCount(); };
    $('#write').onclick = function () { Sfx.tap(); Trace.open(kind, g, { pic: n.img, say: ar ? [n.ar, 'ar'] : [n.en, 'en'], name: ar ? plain(n.ar) : n.en }); };
    $('#prev').onclick = function () { Sfx.tap(); NumCard(kind, (i - 1 + DATA.num.length) % DATA.num.length, true); };
    $('#next').onclick = function () { Sfx.tap(); NumCard(kind, (i + 1) % DATA.num.length, true); };
    setTimeout(speak, 350);
  } }, replace);
}
var EN_COUNT = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

/* ---------------- colours ---------------- */
function balloonSvg(hex, label) {
  var dark = hex === '#FAFAFA' ? '#D9D9D9' : hex;
  return '<svg viewBox="0 0 100 150"><defs><radialGradient id="g' + hex.slice(1) + '" cx="35%" cy="30%" r="70%"><stop offset="0" stop-color="#fff" stop-opacity=".7"/>' +
    '<stop offset=".25" stop-color="' + hex + '"/><stop offset="1" stop-color="' + hex + '" stop-opacity=".95"/></radialGradient></defs>' +
    '<path d="M50 112 C 52 125 44 132 50 150" stroke="#9A8FB0" stroke-width="2" fill="none"/>' +
    '<ellipse cx="50" cy="56" rx="40" ry="50" fill="url(#g' + hex.slice(1) + ')" stroke="' + dark + '" stroke-width="2"/>' +
    '<path d="M44 106 L56 106 L50 114 Z" fill="' + dark + '"/>' +
    '<ellipse cx="34" cy="34" rx="9" ry="14" fill="#fff" opacity=".45" transform="rotate(-25 34 34)"/>' + (label ? '<text x="50" y="66" text-anchor="middle" font-size="34" font-weight="800" fill="#fff">' + label + '</text>' : '') + '</svg>';
}
function Colors() {
  App.open({ title: 'الألوان • Colors', key: 'colors', render: function (el) {
    el.innerHTML = '<div class="wgrid cgrid">' + DATA.colors.map(function (c, i) {
      return '<button class="wcard" data-i="' + i + '" style="animation-delay:' + (i * 30) + 'ms;--c3:' + c.hex + '55"><div class="balloon" style="margin:0 auto">' + balloonSvg(c.hex) + '</div><b>' + c.ar + '</b><small>' + c.en + '</small></button>';
    }).join('') + '</div>';
    $$('.wcard', el).forEach(function (b) { b.onclick = function () { Sfx.tap(); ColorCard(+b.dataset.i); }; });
  } });
}
function ColorCard(i, replace) {
  var c = DATA.colors[i];
  App.open({ title: plain(c.ar) + ' • ' + c.en, key: 'colors', render: function (el) {
    el.innerHTML = '<div class="ccard"><div class="swatch">' + balloonSvg(c.hex) + '</div>' +
      '<div class="word">' + c.ar + '</div><div class="sub2">' + c.en + '</div>' +
      '<div class="row">' + c.imgs.map(function (k) { return '<button class="pic"><img src="' + pic(k) + '"></button>'; }).join('') + '</div>' +
      '<div class="btns"><button class="btn ghost" id="prev">▶</button><button class="btn big" id="say">🔊</button><button class="btn ghost" id="next">◀</button></div></div>';
    var sw = $('.swatch', el);
    var speak = function () { talk(bi(c.ar, c.en), sw); };
    $('#say').onclick = function () { Sfx.tap(); speak(); };
    sw.onclick = function () { Sfx.pop(); Fx.burst(30); speak(); };
    $$('.row .pic', el).forEach(function (p) { p.onclick = function () { Sfx.tap(); p.classList.remove('wcard'); void p.offsetWidth; speak(); }; });
    $('#prev').onclick = function () { Sfx.tap(); ColorCard((i - 1 + DATA.colors.length) % DATA.colors.length, true); };
    $('#next').onclick = function () { Sfx.tap(); ColorCard((i + 1) % DATA.colors.length, true); };
    setTimeout(speak, 350);
  } }, replace);
}

/* ---------------- word sections (animals, fruits, …) ---------------- */
function Words(key) {
  var sec = DATA.sections[key];
  App.open({ title: sec.ar + ' • ' + sec.en, key: key, render: function (el) {
    el.innerHTML = '<div class="btns" style="margin-bottom:14px"><button class="btn" id="quiz">🎯 أين …؟</button><button class="btn white" id="all">🔊 اسمع الكل</button></div>' +
      '<div class="wgrid">' + sec.items.map(function (w, i) {
        return '<button class="wcard" data-i="' + i + '" style="animation-delay:' + (i * 20) + 'ms"><img src="' + pic(w.img) + '" alt=""><b>' + w.ar + '</b><small>' + w.en + '</small></button>';
      }).join('') + '</div>';
    var cards = $$('.wcard', el);
    cards.forEach(function (b) {
      b.onclick = function () {
        var w = sec.items[+b.dataset.i]; Sfx.tap();
        b.classList.remove('hl'); void b.offsetWidth; b.classList.add('hl');
        talk(bi(w.ar, w.en));
      };
    });
    $('#quiz').onclick = function () { Sfx.tap(); Games.find(key); };
    $('#all').onclick = function () {
      Sfx.tap(); var my = ++token, i = 0;
      (function step() {
        if (my !== token || i >= cards.length) return;
        var b = cards[i], w = sec.items[i++];
        b.scrollIntoView({ block: 'center' }); b.classList.remove('hl'); void b.offsetWidth; b.classList.add('hl');
        var p = Promise.resolve();
        bi(w.ar, w.en).forEach(function (x) { p = p.then(function () { if (my !== token) return; return typeof x === 'number' ? new Promise(function (r) { setTimeout(r, x); }) : Voice.say(x[0], x[1] || 'ar'); }); });
        p.then(function () { setTimeout(step, 250); });
      })();
    };
  } });
}

/* ---------------- shapes ---------------- */
var SHAPE_SVG = {
  circle: '<circle cx="50" cy="50" r="40"/>', square: '<rect x="12" y="12" width="76" height="76" rx="6"/>',
  triangle: '<path d="M50 10 L92 86 L8 86 Z" stroke-linejoin="round"/>', rect: '<rect x="6" y="24" width="88" height="52" rx="6"/>',
  star: '<path d="M50 6 L62 38 L96 38 L68 58 L78 92 L50 72 L22 92 L32 58 L4 38 L38 38 Z" stroke-linejoin="round"/>',
  heart: '<path d="M50 88 C 18 66 4 48 8 30 C 12 12 38 8 50 28 C 62 8 88 12 92 30 C 96 48 82 66 50 88 Z"/>',
  oval: '<ellipse cx="50" cy="50" rx="44" ry="30"/>'
};
var SHAPE_COL = ['#FF5C8A', '#3BA7F5', '#22B07D', '#FFB703', '#9B6BFF', '#FF6B6B', '#1FB5A8'];
function shapeSvg(k, col) { return '<svg viewBox="0 0 100 100" style="width:100%"><g fill="' + col + '" stroke="#fff" stroke-width="3">' + SHAPE_SVG[k] + '</g></svg>'; }
function Shapes() {
  App.open({ title: 'الأشكال • Shapes', key: 'shapes', render: function (el) {
    el.innerHTML = '<div class="wgrid">' + DATA.shapes.map(function (s, i) {
      return '<button class="wcard" data-i="' + i + '" style="animation-delay:' + (i * 30) + 'ms"><div style="width:70%;margin:0 auto">' + shapeSvg(s.k, SHAPE_COL[i]) + '</div><b>' + s.ar + '</b><small>' + s.en + '</small></button>';
    }).join('') + '</div>';
    $$('.wcard', el).forEach(function (b) {
      b.onclick = function () { var s = DATA.shapes[+b.dataset.i]; Sfx.tap(); b.classList.remove('hl'); void b.offsetWidth; b.classList.add('hl'); talk(bi(s.ar, s.en)); };
    });
  } });
}

/* ---------------- stickers ---------------- */
function Stickers() {
  App.open({ title: 'ملصقاتي', key: 'stickers', render: function (el) {
    var p = prog(), left = 5 - (p.stars % 5);
    el.innerHTML = '<div class="hello">' + (isGirl() ? 'مَعَكِ ' : 'مَعَكَ ') + east(p.stars) + ' ⭐ و ' + east(p.stickers) + ' مُلْصَق</div>' +
      '<div class="progress"><i style="width:' + ((p.stars % 5) * 20) + '%"></i></div>' +
      '<p style="text-align:center;color:var(--soft);font-size:20px;margin-top:-6px">' + east(left) + ' ⭐ ' + (isGirl() ? 'وتحصلين' : 'وتحصل') + ' على ملصق جديد — اكتب الحروف والأرقام لتجمع النجوم</p>' +
      '<div class="sgrid">' + DATA.stickers.map(function (k, i) {
        return '<div class="sticker' + (i < p.stickers ? '' : ' lock') + '"><img src="' + img(k) + '"></div>';
      }).join('') + '</div>';
    $$('.sticker:not(.lock)', el).forEach(function (s) { s.onclick = function () { Sfx.star(); var r = s.getBoundingClientRect(); Fx.burst(25, r.left + r.width / 2, r.top + r.height / 2, true); }; });
  } });
}

var Sections = {
  ar: function () { LetterGrid('ar'); }, en: function () { LetterGrid('en'); },
  nar: function () { NumGrid('nar'); }, nen: function () { NumGrid('nen'); },
  colors: Colors, shapes: Shapes, stickers: Stickers,
  animals: function () { Words('animals'); }, fruits: function () { Words('fruits'); }, veg: function () { Words('veg'); },
  food: function () { Words('food'); }, vehicles: function () { Words('vehicles'); }, body: function () { Words('body'); },
  games: function () { Games.menu(); }, songs: function () { Songs.menu(); }, videos: function () { Videos.list(); }
};

/* ---------------- play time & rest breaks ---------------- */
var Rest = {
  on: false, knocks: 0,
  init: function () {
    setInterval(function () {
      if (document.hidden || Rest.on || Parent.inside) return;
      var p = prog(), d = today(); p.days[d] = (p.days[d] || 0) + 1;
      if (S.set.session > 0) { S.play++; if (S.play >= S.set.session * 60) Rest.begin(); }
      if (S.play % 10 === 0) save();
    }, 1000);
    Rest.check();
  },
  check: function () { if (S.restUntil > Date.now()) Rest.show(); },
  begin: function () {
    S.play = 0; S.restUntil = Date.now() + S.set.rest * 60000; save();
    Rest.show();
    var g = isGirl();
    talk([[SAY.rest(g)]]);
  },
  show: function () {
    if (Rest.on) return;
    Rest.on = true; token++;
    var d = document.createElement('div'); d.className = 'rest'; d.id = 'rest';
    var stars = ''; for (var i = 0; i < 30; i++) stars += '<i style="left:' + Math.random() * 100 + '%;top:' + Math.random() * 60 + '%;animation-delay:' + Math.random() * 2 + 's"></i>';
    d.innerHTML = '<div class="stars">' + stars + '</div><img class="moon" src="' + img('crescent_moon') + '"><img src="' + img('sleeping_face') + '">' +
      '<h2>وقت الاستراحة 😴</h2><p>' + (isGirl() ? 'اشربي ماء، تحرّكي والعبي قليلاً' : 'اشرب ماء، تحرّك والعب قليلاً') + '</p><div class="clock" id="clock"></div>';
    document.body.appendChild(d);
    d.onclick = function () { Rest.knock(); };
    Rest.tick();
    Rest.t = setInterval(Rest.tick, 1000);
  },
  tick: function () {
    var ms = S.restUntil - Date.now();
    if (ms <= 0) { Rest.end(true); return; }
    var s = Math.ceil(ms / 1000), m = Math.floor(s / 60); s = s % 60;
    var c = $('#clock'); if (c) c.textContent = east(m) + ':' + east(s < 10 ? '0' + s : s);
  },
  knock: function () {
    Rest.knocks++;
    if (Rest.knocks % 4 === 0) Parent.gate(function () { Rest.end(false); });
    else Sfx.tap();
  },
  end: function (natural) {
    clearInterval(Rest.t); S.restUntil = 0; S.play = 0; save();
    var d = $('#rest'); if (d) d.remove(); Rest.on = false;
    if (natural) { Sfx.win(); talk([[SAY.back(isGirl())]]); }
  }
};
