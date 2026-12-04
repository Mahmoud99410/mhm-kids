/* Interactive songs. The ABC song uses the traditional (public-domain) "Twinkle" tune;
   the Arabic chants are original. The parent can add any other songs as videos. */
'use strict';
var Songs = (function () {
  var NOTE = { C4: 261.6, D4: 293.7, E4: 329.6, F4: 349.2, G4: 392, A4: 440, B4: 493.9, C5: 523.3 };
  var noiseBuf, bus = null;
  /* every song sound goes through one gain node, so leaving the screen silences notes already scheduled */
  function out() {
    var c = Sfx.ac(); if (!c) return null;
    if (!bus) { bus = c.createGain(); bus.gain.value = 1; bus.connect(c.destination); }
    return bus;
  }
  function stopAll() {
    var c = Sfx.ac();
    if (bus) { try { bus.gain.setValueAtTime(0, c.currentTime); bus.disconnect(); } catch (e) { } bus = null; }
  }
  function beat(t, kind) {
    var c = Sfx.ac(); if (!c || !out()) return;
    if (kind === 'kick') {
      var o = c.createOscillator(), g = c.createGain();
      o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.15);
      g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      o.connect(g); g.connect(out()); o.start(t); o.stop(t + 0.22);
    } else {
      if (!noiseBuf) { noiseBuf = c.createBuffer(1, c.sampleRate * 0.2, c.sampleRate); var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      var s = c.createBufferSource(), f = c.createBiquadFilter(), g2 = c.createGain();
      s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = 1800;
      g2.gain.setValueAtTime(0.25, t); g2.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      s.connect(f); f.connect(g2); g2.connect(out()); s.start(t); s.stop(t + 0.15);
    }
  }
  function note(f, t, dur, vol) {
    var c = Sfx.ac(); if (!c || !out()) return;
    [1, 2].forEach(function (h, i) {
      var o = c.createOscillator(), g = c.createGain();
      o.type = i ? 'sine' : 'triangle'; o.frequency.value = f * h;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime((vol || 0.2) / (i ? 4 : 1), t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(out()); o.start(t); o.stop(t + dur + 0.05);
    });
  }
  /* a soft loop of kick/clap/bass that runs under the chants */
  function groove(bpm) {
    var c = Sfx.ac(), on = true, next = c ? c.currentTime + 0.1 : 0, step = 0, spb = 60 / bpm;
    var bass = [NOTE.C4 / 2, NOTE.C4 / 2, NOTE.F4 / 2, NOTE.G4 / 2];
    var iv = setInterval(function () {
      if (!on || !c) return;
      while (next < c.currentTime + 0.3) {
        if (step % 2 === 0) beat(next, 'kick'); else beat(next, 'clap');
        if (step % 2 === 0) note(bass[Math.floor(step / 4) % 4], next, spb * 0.9, 0.12);
        next += spb; step++;
      }
    }, 60);
    return function () { on = false; clearInterval(iv); stopAll(); };
  }

  function menu() {
    var T = [['abc', 'ABC Song', '<div class="big" dir="ltr">ABC</div>', 'en'], ['ar', 'أنشودة الحروف', '<div class="big">أ ب ت</div>', 'ar'],
      ['nar', 'أنشودة الأرقام', '<div class="big">١٢٣</div>', 'nar'], ['nen', 'Counting song', '<div class="big" dir="ltr">123</div>', 'nen'],
      ['colors', 'أنشودة الألوان', 'rainbow', 'colors'], ['animals', 'أنشودة الحيوانات', 'monkey', 'animals']];
    App.open({ title: 'أناشيد • غنِّ معي', key: 'songs', render: function (el) {
      el.innerHTML = '<div class="tiles">' + T.map(function (t, i) {
        var pic = t[2].charAt(0) === '<' ? t[2] : '<img src="' + img(t[2]) + '">';
        return '<button class="tile" data-s="' + t[0] + '" style="' + cvars(t[3]) + ';animation-delay:' + (i * 30) + 'ms">' + pic + '<b>' + t[1] + '</b></button>';
      }).join('') + '</div><p style="text-align:center;color:var(--soft);font-size:18px;margin-top:18px">🎬 الأغاني المصوّرة يضيفها الأهل في قسم «فيديوهاتي»</p>';
      $$('.tile', el).forEach(function (b) { b.onclick = function () { Sfx.tap(); b.dataset.s === 'abc' ? abc() : chant(b.dataset.s); }; });
    } });
  }

  /* ---- the ABC song ---- */
  var ABC = [['A', 'C4', 1], ['B', 'C4', 1], ['C', 'G4', 1], ['D', 'G4', 1], ['E', 'A4', 1], ['F', 'A4', 1], ['G', 'G4', 2],
    ['H', 'F4', 1], ['I', 'F4', 1], ['J', 'E4', 1], ['K', 'E4', 1], ['L', 'D4', .5], ['M', 'D4', .5], ['N', 'D4', .5], ['O', 'D4', .5], ['P', 'C4', 2],
    ['Q', 'G4', 1], ['R', 'G4', 1], ['S', 'F4', 2], ['T', 'E4', 1], ['U', 'E4', 1], ['V', 'D4', 2],
    ['W', 'G4', 1], ['X', 'G4', 1], ['Y', 'F4', 2], ['and', 'E4', 1], ['Z', 'E4', 1], ['', 'D4', 2],
    ['Now', 'C4', 1], ['I', 'C4', 1], ['know', 'G4', 1], ['my', 'G4', 1], ['A', 'A4', 1], ['B', 'A4', 1], ["C's", 'G4', 2],
    ['Next', 'F4', 1], ['time', 'F4', 1], ['won\'t', 'E4', 1], ['you', 'E4', 1], ['sing', 'D4', 1], ['with', 'D4', 1], ['me', 'C4', 2]];
  function abc() {
    App.open({ title: '🎵 ABC Song', key: 'en', render: function (el) {
      el.innerHTML = '<div class="song"><div class="singer" style="width:120px"><img src="' + img('owl') + '"></div>' +
        '<div class="btns"><button class="btn big" id="play">▶️</button><button class="btn white" id="voice">🗣️ صوت: نعم</button></div>' +
        '<div class="lyrics small" id="ly">' + ABC.map(function (n, i) { return n[0] ? '<span data-i="' + i + '">' + n[0] + '</span>' : ''; }).join('') + '</div></div>';
      var playing = false, stopG = null, timers = [], withVoice = true, singer = $('.singer', el);
      function stop() { playing = false; timers.forEach(clearTimeout); timers = []; stopG && stopG(); stopAll(); token++; Voice.stop(); var b = $('#play'); if (b) b.textContent = '▶️'; singer.classList.remove('speaking'); }
      function play() {
        var c = Sfx.ac(); if (!c) return;
        playing = true; $('#play').textContent = '⏹️'; singer.classList.add('speaking');
        var spb = 0.62, t = c.currentTime + 0.3, ms = 300;
        $$('#ly span').forEach(function (s) { s.classList.remove('on', 'done'); });
        ABC.forEach(function (n, i) {
          var d = n[2] * spb;
          note(NOTE[n[1]], t, d * 0.95, 0.22);
          if (n[2] >= 1) beat(t, 'kick');
          (function (i, n, at) {
            timers.push(setTimeout(function () {
              $$('#ly span').forEach(function (s) { if (s.classList.contains('on')) { s.classList.remove('on'); s.classList.add('done'); } });
              var s = $('#ly span[data-i="' + i + '"]'); if (s) s.classList.add('on');
              if (withVoice && n[0] && n[0].length === 1) Voice.say(n[0], 'en', true);
            }, at));
          })(i, n, ms);
          t += d; ms += d * 1000;
        });
        timers.push(setTimeout(function () { stop(); Fx.burst(80, null, null, true); Sfx.win(); talk([[praiseText()]]); }, ms + 300));
      }
      $('#play').onclick = function () { Sfx.tap(); playing ? stop() : play(); };
      $('#voice').onclick = function () { withVoice = !withVoice; this.textContent = '🗣️ صوت: ' + (withVoice ? 'نعم' : 'لا'); };
      App.cleanup = stop; App.pauseHook = stop;
    } });
  }

  /* ---- chants: a beat plays while the voice sings each line and the picture pops in ---- */
  function lines(kind) {
    if (kind === 'ar') return DATA.ar.map(function (l) { return { big: l.ch, pic: l.img, parts: [[l.name], [l.snd + '، ' + l.w]] }; });
    if (kind === 'nar') return DATA.num.slice(1).map(function (n) { return { big: east(n.n), pic: n.img, n: n.n, parts: [[n.ar], [n.arp]] }; });
    if (kind === 'nen') return DATA.num.slice(1).map(function (n) { return { big: String(n.n), pic: n.img, n: n.n, parts: [[n.en, 'en'], [n.enp, 'en']] }; });
    if (kind === 'colors') return DATA.colors.map(function (c) { return { color: c.hex, pic: c.imgs[0], big: '', parts: bi(c.ar, c.en).filter(function (x) { return typeof x !== 'number'; }) }; });
    return DATA.sections.animals.items.slice(0, 16).map(function (a) { return { pic: a.img, big: '', parts: bi(a.ar, a.en).filter(function (x) { return typeof x !== 'number'; }) }; });
  }
  function chant(kind) {
    var L = lines(kind), titles = { ar: 'أنشودة الحروف', nar: 'أنشودة الأرقام', nen: 'Counting song', colors: 'أنشودة الألوان', animals: 'أنشودة الحيوانات' };
    App.open({ title: '🎵 ' + titles[kind], key: kind === 'animals' ? 'animals' : kind, render: function (el) {
      var ltr = kind === 'nen';
      el.innerHTML = '<div class="song"><div class="stage" style="display:flex;gap:20px;align-items:center;justify-content:center;flex-wrap:wrap;min-height:44vh" id="st"></div>' +
        '<div class="lyrics' + (ltr ? '' : ' rtl') + '" id="ly">' + L.map(function (l, i) {
          return '<span data-i="' + i + '" style="' + (l.color ? 'background:' + l.color + ';min-width:44px' : '') + '">' + (l.big || (l.color ? '' : '<img src="' + img(l.pic) + '" style="width:40px">')) + '</span>';
        }).join('') + '</div><div class="btns"><button class="btn big" id="play">▶️</button></div></div>';
      var playing = false, stopG = null, my = 0;
      function stop() { playing = false; token++; Voice.stop(); stopG && stopG(); stopG = null; stopAll(); var b = $('#play'); if (b) b.textContent = '▶️'; }
      function show(l) {
        var st = $('#st');
        var pics = '';
        if (l.n) { for (var k = 0; k < l.n; k++) pics += '<img src="' + img(l.pic) + '" style="width:' + (l.n > 6 ? 52 : 74) + 'px;animation:bounceIn .4s ' + (k * 0.08) + 's backwards">'; pics = '<div style="display:flex;flex-wrap:wrap;gap:6px;max-width:380px;justify-content:center">' + pics + '</div>'; }
        else pics = l.color ? '<div class="swatch" style="width:170px">' + balloonSvg(l.color) + '</div><div class="pic"><img src="' + img(l.pic) + '"></div>' : '<div class="pic"><img src="' + img(l.pic) + '"></div>';
        st.innerHTML = (l.big ? '<div class="bigch" style="font-size:clamp(110px,30vw,200px)">' + l.big + '</div>' : '') + pics;
      }
      function play() {
        playing = true; $('#play').textContent = '⏹️'; stopG = groove(100);
        var mine = ++token, i = 0;
        (function step() {
          if (mine !== token || !playing) return;
          if (i >= L.length) { stop(); Fx.burst(80, null, null, true); Sfx.win(); talk([[praiseText()]]); return; }
          var l = L[i];
          $$('#ly span').forEach(function (s) { s.classList.remove('on'); });
          var sp = $('#ly span[data-i="' + i + '"]'); if (sp) { sp.classList.add('on', 'done'); sp.scrollIntoView({ block: 'nearest', inline: 'center' }); }
          show(l); Sfx.tone(784, 0, 0.12, 'sine', 0.1); i++;
          var p = Promise.resolve();
          l.parts.forEach(function (x) { p = p.then(function () { return mine === token && Voice.say(x[0], x[1] || 'ar'); }).then(function () { return new Promise(function (r) { setTimeout(r, 180); }); }); });
          p.then(function () { setTimeout(step, 250); });
        })();
      }
      $('#play').onclick = function () { Sfx.tap(); playing ? stop() : play(); };
      App.cleanup = stop; App.pauseHook = stop;
      show(L[0]);
    } });
  }
  return { menu: menu, stopAll: stopAll };
})();

/* ---------------- videos the parent adds (YouTube links or files from the phone) ---------------- */
var Videos = (function () {
  function ytId(u) {
    u = (u || '').trim();
    var m = u.match(/(?:youtu\.be\/|v=|\/shorts\/|\/embed\/|\/live\/)([A-Za-z0-9_-]{11})/);
    var l = u.match(/[?&]list=([A-Za-z0-9_-]+)/);
    if (m) return { v: m[1], list: l ? l[1] : '' };
    if (l) return { v: '', list: l[1] };
    if (/^[A-Za-z0-9_-]{11}$/.test(u)) return { v: u, list: '' };
    return null;
  }
  function list() {
    App.open({ title: 'فيديوهاتي', key: 'videos', render: function (el) {
      if (!S.videos.length) {
        el.innerHTML = '<div class="empty"><img src="' + img('television') + '">لا توجد فيديوهات بعد.<br>يضيفها الأهل من: 🔒 ← فيديوهات</div>';
        return;
      }
      el.innerHTML = '<div class="wgrid">' + S.videos.map(function (v, i) {
        var th = v.type === 'yt' && v.v ? 'style="background-image:url(https://i.ytimg.com/vi/' + v.v + '/hqdefault.jpg)"' : '';
        return '<button class="vcard" data-i="' + i + '" style="animation-delay:' + (i * 30) + 'ms"><div class="th" ' + th + '>▶️</div><b>' + esc(v.t) + '</b></button>';
      }).join('') + '</div>';
      $$('.vcard', el).forEach(function (b) { b.onclick = function () { Sfx.tap(); play(S.videos[+b.dataset.i]); }; });
    } });
  }
  function play(v) {
    token++; Voice.stop();
    if (v.type === 'file') { if (N && N.playVideo) N.playVideo(v.path); else toast('يعمل على الهاتف فقط'); return; }
    var src = 'https://www.youtube-nocookie.com/embed/' + (v.v || 'videoseries') + '?autoplay=1&rel=0&modestbranding=1&playsinline=1&iv_load_policy=3&fs=0' + (v.list ? '&list=' + v.list : '');
    var d = document.createElement('div'); d.className = 'player';
    d.innerHTML = '<button class="round x" aria-label="إغلاق">✕</button><iframe src="' + src + '" allow="autoplay; encrypted-media" referrerpolicy="strict-origin-when-cross-origin"></iframe>';
    document.body.appendChild(d);
    $('.x', d).onclick = close;
    if (!navigator.onLine) toast('يحتاج الفيديو إلى إنترنت');
  }
  function close() { var p = $('.player'); if (p) p.remove(); }
  var pickedCb = null;
  function pickFile(cb) { pickedCb = cb; if (N && N.pickVideo) N.pickVideo(); else toast('يعمل على الهاتف فقط'); }
  function picked(path, name) {
    if (!path) { toast('لم يتم اختيار فيديو'); return; }
    S.videos.push({ type: 'file', path: path, t: name || 'فيديو' }); save(); toast('تمت إضافة الفيديو ✅');
    if (pickedCb) pickedCb();
  }
  function addYoutube(title, url) {
    var id = ytId(url); if (!id) return false;
    S.videos.push({ type: 'yt', v: id.v, list: id.list, t: title || 'فيديو' }); save(); return true;
  }
  function remove(i) { var v = S.videos[i]; if (v && v.type === 'file' && N && N.deleteVideo) N.deleteVideo(v.path); S.videos.splice(i, 1); save(); }
  return { list: list, play: play, close: close, pickFile: pickFile, picked: picked, addYoutube: addYoutube, remove: remove, ytId: ytId };
})();
