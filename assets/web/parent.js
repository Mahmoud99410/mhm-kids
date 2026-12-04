/* Parent side: first-run setup, the lock gate, settings, report and the mother's guide */
'use strict';
var Parent = (function () {
  var okCb = null;

  /* ---------- first run / add or edit a child ---------- */
  function kidForm(k, first) {
    k = k || { name: first ? 'هاني' : '', g: 'm' };
    var g = k.g;
    Ov.show('<div class="modal">' + (first ? '<img class="hero" src="' + img('waving_hand') + '"><h2>أهلاً بكم في حروفي وأرقامي</h2><p>اكتبوا اسم الطفل ليناديه التطبيق باسمه ويشجّعه 🌟</p>' : '<h2>' + (k.id ? 'تعديل' : 'إضافة طفل') + '</h2>') +
      '<label class="field">اسم الطفل<input type="text" id="kn" maxlength="20" value="' + esc(k.name) + '" placeholder="مثال: هاني"></label>' +
      '<div class="avpick"><button data-g="m" class="' + (g === 'm' ? 'on' : '') + '"><img src="' + img('boy') + '">ولد</button><button data-g="f" class="' + (g === 'f' ? 'on' : '') + '"><img src="' + img('girl') + '">بنت</button></div>' +
      '<div class="btns"><button class="btn big" style="' + cvars('parent') + '" id="ksave">' + (first ? 'هيا نبدأ 🚀' : 'حفظ') + '</button></div></div>', { sticky: first });
    $$('.avpick button').forEach(function (b) { b.onclick = function () { g = b.dataset.g; $$('.avpick button').forEach(function (x) { x.classList.toggle('on', x === b); }); }; });
    $('#ksave').onclick = function () {
      var n = $('#kn').value.trim();
      if (!n) { $('#kn').focus(); toast('اكتب اسم الطفل'); return; }
      if (k.id) { k.name = n; k.g = g; } else { k = { id: 'k' + Date.now(), name: n, g: g }; S.kids.push(k); S.cur = k.id; }
      save(); Ov.hide(); App.header();
      if (first) { App.home(); talk([[SAY.welcome(n, g === 'f')]]); }
      else if (Parent.inside) App.show();
    };
  }
  function welcome() { setTimeout(function () { kidForm(null, true); }, 300); }

  /* ---------- gate ---------- */
  function gate(cb) {
    okCb = cb || function () { open(); };
    token++; Voice.stop();
    var secure = N && N.secure && N.secure();
    if (secure) {
      Ov.show('<div class="modal"><img class="hero" src="' + img('locked') + '"><h2>للأهل فقط</h2><p>افتح بالبصمة أو الوجه أو رمز الهاتف</p>' +
        '<div class="btns"><button class="btn big" style="' + cvars('parent') + '" id="au">🔓 فتح</button><button class="btn white" id="cx">✕</button></div></div>');
      $('#au').onclick = function () { N.auth('دخول الأهل'); };
      $('#cx').onclick = function () { Ov.hide(); };
      N.auth('دخول الأهل');
    } else math();
  }
  function math() {
    var a = 6 + Math.floor(Math.random() * 13), b = 5 + Math.floor(Math.random() * 9), ans = '';
    Ov.show('<div class="modal"><img class="hero" src="' + img('locked') + '"><h2>للأهل فقط</h2><p>اكتب ناتج العملية</p>' +
      '<div class="answer" style="color:var(--soft)">' + a + ' + ' + b + ' = <span id="ans" style="color:#6C4AB6"></span></div>' +
      '<div class="keypad">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, '⌫', 0, '✓'].map(function (k) { return '<button data-k="' + k + '">' + k + '</button>'; }).join('') + '</div>' +
      '<p style="font-size:15px">💡 ضعوا قفلاً للشاشة (بصمة أو رمز) في الهاتف ليصبح الدخول بالبصمة</p></div>');
    $$('.keypad button').forEach(function (bt) {
      bt.onclick = function () {
        var k = bt.dataset.k;
        if (k === '⌫') ans = ans.slice(0, -1);
        else if (k === '✓') { if (+ans === a + b) { Ov.hide(); pass(); } else { Sfx.wrong(); ans = ''; } }
        else if (ans.length < 3) ans += k;
        var an = $('#ans'); if (an) an.textContent = ans;
      };
    });
  }
  function authResult(r) {
    if (r === 1) { Ov.hide(); pass(); }
    else if (r === -1) math();
  }
  function pass() { var cb = okCb; okCb = null; if (cb) cb(); }

  /* ---------- parent area: a vertical menu, each item opens its own page ---------- */
  var TABS = [
    ['kids', 'boy', 'الأطفال', 'الاسم، ولد أو بنت، إضافة طفل'],
    ['voice', 'musical_notes', 'الصوت', 'الصوت الطبيعي، السرعة والنعومة'],
    ['lang', 'books', 'لغة نطق الكلمات', 'عربي، إنجليزي، أو الاثنين'],
    ['pics', 'artist_palette', 'شكل الصور', 'صور حقيقية أو رسوم ملوّنة'],
    ['time', 'hourglass_done', 'الوقت والاستراحة', 'مدة اللعب ومدة الراحة'],
    ['lock', 'locked', 'القفل', 'منع الطفل من الخروج'],
    ['videos', 'television', 'الفيديوهات', 'روابط يوتيوب وفيديوهات الهاتف'],
    ['report', 'trophy', 'التقرير', 'ما تعلّمه الطفل'],
    ['guide', 'teddy_bear', 'دليل الأم', 'أفضل طريقة للتعليم في هذا العمر'],
    ['exit', 'waving_hand', 'إغلاق التطبيق', 'الخروج وإلغاء التثبيت مؤقتاً']
  ];
  function inside(el) { Parent.inside = true; App.cleanup = function () { Parent.inside = false; }; }
  function open(t) {
    if (t) { openTab(t); return; }
    App.open({ title: 'الإعدادات', key: 'parent', parent: true, render: function (el) {
      inside(el);
      el.innerHTML = '<div class="pmenu">' + TABS.map(function (x, i) {
        return '<button class="prow" data-t="' + x[0] + '" style="animation-delay:' + (i * 30) + 'ms"><img src="' + img(x[1]) + '"><span><b>' + x[2] + '</b><small>' + x[3] + '</small></span><i>‹</i></button>';
      }).join('') + '</div>';
      $$('.prow', el).forEach(function (b) { b.onclick = function () { Sfx.tap(); openTab(b.dataset.t); }; });
    } });
  }
  function openTab(t) {
    var x = TABS.filter(function (r) { return r[0] === t; })[0] || TABS[0];
    App.open({ title: x[2], key: 'parent', parent: true, render: function (el) { inside(el); P[t](el); } });
  }
  function seg(vals, cur, fmt, onPick) {
    var h = '<div class="seg">' + vals.map(function (v) { return '<button data-v="' + v + '" class="' + (v === cur ? 'on' : '') + '">' + fmt(v) + '</button>'; }).join('') + '</div>';
    return { html: h, bind: function (root) { $$('button', root).forEach(function (b) { b.onclick = function () { Sfx.tap(); onPick(+b.dataset.v); App.show(); }; }); } };
  }
  var P = {
    kids: function (el) {
      el.innerHTML = '<div class="panel"><h3>الأطفال</h3>' + S.kids.map(function (k) {
        return '<div class="kidrow' + (k.id === (kid() || {}).id ? ' on' : '') + '" data-id="' + k.id + '"><img src="' + img(k.g === 'f' ? 'girl' : 'boy') + '"><b>' + esc(k.name) + '</b>' +
          '<button class="pbtn light" data-a="use">اختيار</button><button class="pbtn light" data-a="edit">✏️</button><button class="pbtn red" data-a="del">🗑️</button></div>';
      }).join('') + '<button class="pbtn" id="addk">➕ إضافة طفل</button><p>لكل طفل نجومه وملصقاته وتقريره الخاص. التطبيق يناديه باسمه ويمدحه بصيغة الولد أو البنت.</p></div>';
      $$('.kidrow', el).forEach(function (r) {
        var k = S.kids.filter(function (x) { return x.id === r.dataset.id; })[0];
        $$('button', r).forEach(function (b) {
          b.onclick = function () {
            Sfx.tap();
            if (b.dataset.a === 'use') { S.cur = k.id; save(); App.header(); App.show(); toast('الآن: ' + k.name); }
            if (b.dataset.a === 'edit') kidForm(k);
            if (b.dataset.a === 'del') {
              if (S.kids.length === 1) { toast('يجب أن يبقى طفل واحد على الأقل'); return; }
              if (!confirm('حذف ' + k.name + ' وكل تقدّمه؟')) return;
              S.kids = S.kids.filter(function (x) { return x !== k; }); delete S.prog[k.id];
              if (S.cur === k.id) S.cur = S.kids[0].id;
              save(); App.header(); App.show();
            }
          };
        });
      });
      $('#addk').onclick = function () { Sfx.tap(); kidForm(null); };
    },
    voice: function (el) {
      var hasN = !!(N && N.cloudSet);
      var AV = [['ar-LB-LaylaNeural', 'ليلى — لبنان ⭐'], ['ar-JO-SanaNeural', 'سنا — الأردن'], ['ar-SY-AmanyNeural', 'أماني — سوريا'],
        ['ar-SA-ZariyahNeural', 'زارية — السعودية'], ['ar-AE-FatimaNeural', 'فاطمة — الإمارات'], ['ar-EG-SalmaNeural', 'سلمى — مصر']];
      var EV = [['en-US-JennyNeural', 'Jenny — هادئة ⭐'], ['en-US-AnaNeural', 'Ana — صوت طفلة'], ['en-US-AriaNeural', 'Aria — دافئة'],
        ['en-US-AvaNeural', 'Ava — ناعمة'], ['en-GB-SoniaNeural', 'Sonia — بريطانية']];
      var curA = hasN ? N.cloudVoice('ar') : AV[0][0], curE = hasN ? N.cloudVoice('en') : EV[0][0], hasKey = hasN && N.cloudHasKey();
      var rate = hasN ? N.cloudRate() : -8;
      function sel(id, list, cur) { return '<select id="' + id + '">' + list.map(function (v) { return '<option value="' + v[0] + '"' + (v[0] === cur ? ' selected' : '') + '>' + v[1] + '</option>'; }).join('') + '</select>'; }
      var va = hasN ? JSON.parse(N.voices('ar') || '[]') : [], ve = hasN ? JSON.parse(N.voices('en') || '[]') : [];
      var ca = hasN ? N.currentVoice('ar') : '', ce = hasN ? N.currentVoice('en') : '';
      function opts(list, cur) {
        list.sort(function (a, b) { return (b.fem - a.fem) || (a.net - b.net); });
        return list.map(function (v, i) { return '<option value="' + esc(v.name) + '"' + (v.name === cur ? ' selected' : '') + '>' + (v.fem ? '⭐ ' : '') + 'صوت ' + (i + 1) + ' — ' + esc(v.loc) + (v.net ? ' (إنترنت)' : '') + '</option>'; }).join('');
      }
      el.innerHTML =
        '<div class="panel"><h3>🌟 الصوت الطبيعي (Azure)</h3>' +
        '<label class="switch">تشغيل الصوت الطبيعي<input type="checkbox" id="cl"' + (S.set.cloud ? ' checked' : '') + '></label>' +
        '<p>صوت بشري واقعي وناعم. كل جملة تُنزَّل من الإنترنت مرة واحدة ثم تُحفظ في الهاتف وتعمل بعدها بدون إنترنت. إذا انقطع الإنترنت يُستخدم صوت الهاتف تلقائياً.</p>' +
        '<label class="field">مفتاح Azure (KEY 1)' + (hasKey ? ' ✅ محفوظ' : '') + '<input type="text" id="ak" dir="ltr" autocomplete="off" placeholder="' + (hasKey ? '•••••••• (اتركه فارغاً للإبقاء)' : 'الصق المفتاح هنا') + '"></label>' +
        '<label class="field">المنطقة (Region)<input type="text" id="ar" dir="ltr" value="' + esc(hasN ? N.cloudRegion() : 'westeurope') + '"></label>' +
        '<button class="pbtn" id="asave">💾 حفظ وتجربة</button> <span id="ares"></span></div>' +
        '<div class="panel"><h3>الصوت العربي</h3><label class="field">' + sel('cva', AV, curA) + '</label><button class="pbtn" id="tca">▶️ اسمع</button>' +
        '<h3 style="margin-top:16px">الصوت الإنجليزي</h3><label class="field">' + sel('cve', EV, curE) + '</label><button class="pbtn" id="tce">▶️ Listen</button>' +
        '<h3 style="margin-top:16px">سرعة الكلام</h3><div class="seg" id="crate">' + [[-20, 'بطيء جداً'], [-12, 'بطيء'], [-8, 'هادئ ⭐'], [0, 'عادي']].map(function (r) {
          return '<button data-v="' + r[0] + '" class="' + (r[0] === rate ? 'on' : '') + '">' + r[1] + '</button>'; }).join('') + '</div></div>' +
        '<div class="panel"><h3>⬇️ تنزيل كل الأصوات للعمل بدون إنترنت</h3><p>ينزّل كل كلمات وجمل التطبيق (حوالي ٥٠٠ جملة). يأخذ تقريباً ٢٥ دقيقة لأن الخطة المجانية تسمح بـ ٢٠ جملة في الدقيقة. اتركوا التطبيق مفتوحاً على الشاحن.</p>' +
        '<div class="progress"><i id="pf" style="width:0"></i></div><p id="pft" style="text-align:center">محفوظ في الهاتف: ' + east(hasN ? N.cloudCached() : 0) + ' جملة</p>' +
        '<button class="pbtn" id="pfgo">⬇️ ابدأ التنزيل</button> <button class="pbtn light" id="pfstop">⏹️ إيقاف</button> <button class="pbtn red" id="pfclr">🗑️ حذف المحفوظ</button></div>' +
        '<div class="panel"><h3>📱 صوت الهاتف (احتياطي بدون إنترنت)</h3>' + (va.length ? '<label class="field"><select id="va">' + opts(va, ca) + '</select></label>' : '<p>لا يوجد صوت عربي مثبّت في الهاتف.</p>') +
        (ve.length ? '<label class="field"><select id="ve">' + opts(ve, ce) + '</select></label>' : '') +
        '<label class="field">سرعة صوت الهاتف<input type="range" id="rate" min="0.5" max="1.2" step="0.05" value="' + S.set.rate + '"></label>' +
        '<label class="field">نعومة صوت الهاتف<input type="range" id="pitch" min="0.8" max="1.5" step="0.02" value="' + S.set.pitch + '"></label>' +
        '<button class="pbtn" id="tph">▶️ اسمع صوت الهاتف</button> <button class="pbtn light" id="tts">⬇️ أصوات Google للهاتف</button></div>' +
        '<div class="panel"><h3>كيف أحصل على مفتاح Azure المجاني؟</h3><ol><li>portal.azure.com ← أنشئوا <b>Speech service</b> بخطة <b>Free F0</b> ومنطقة <b>West Europe</b>.</li><li>افتحوه ← <b>Keys and Endpoint</b> ← انسخوا <b>KEY 1</b>.</li><li>الصقوه هنا واضغطوا «حفظ وتجربة».</li></ol><p>المفتاح يُحفظ في هذا الهاتف فقط.</p></div>';
      if (!hasN) return;
      var sayBoth = function (lang) { talk([lang === 'en' ? [SAY.sampleEn, 'en', 'cloud'] : [SAY.sampleAr, 'ar', 'cloud']]); };
      $('#cl').onchange = function () {
        if (this.checked && !N.cloudHasKey()) { this.checked = false; toast('أدخلوا مفتاح Azure أولاً'); return; }
        S.set.cloud = this.checked; save(); toast(S.set.cloud ? 'تم تشغيل الصوت الطبيعي 🌟' : 'تم إيقافه');
      };
      $('#asave').onclick = function () {
        var k = $('#ak').value.trim(), r = $('#ar').value.trim() || 'westeurope';
        if (k) N.cloudSet(k, r); else N.cloudSetRegion(r);
        if (!k && !N.cloudHasKey()) { toast('الصقوا المفتاح أولاً'); return; }
        $('#ares').textContent = '⏳ جارٍ التجربة…'; N.cloudTest();
      };
      App.cloudTest = function (code) {
        var m = { 200: '✅ يعمل! تم تشغيل الصوت الطبيعي', 401: '❌ المفتاح غير صحيح', 403: '❌ المفتاح أو المنطقة غير صحيحة', 404: '❌ المنطقة غير صحيحة', 429: '⏳ طلبات كثيرة، جرّبوا بعد دقيقة', 599: '📶 لا يوجد إنترنت' }[code] || ('❌ خطأ ' + code);
        var r = $('#ares'); if (r) r.textContent = m;
        if (code === 200) { S.set.cloud = true; save(); var c = $('#cl'); if (c) c.checked = true; sayBoth('ar'); }
      };
      $('#cva').onchange = function () { N.cloudSetVoice('ar', this.value); sayBoth('ar'); };
      $('#cve').onchange = function () { N.cloudSetVoice('en', this.value); sayBoth('en'); };
      $('#tca').onclick = function () { if (!N.cloudHasKey()) { toast('أدخلوا مفتاح Azure أولاً'); return; } sayBoth('ar'); };
      $('#tce').onclick = function () { if (!N.cloudHasKey()) { toast('أدخلوا مفتاح Azure أولاً'); return; } sayBoth('en'); };
      $$('#crate button').forEach(function (b) { b.onclick = function () { N.cloudSetRate(+b.dataset.v); $$('#crate button').forEach(function (x) { x.classList.toggle('on', x === b); }); if (N.cloudHasKey()) sayBoth('ar'); }; });
      App.prefetchProgress = function (ok, total, bad, end) {
        var f = $('#pf'), t = $('#pft'); if (!f) return;
        f.style.width = (total ? ok / total * 100 : 0) + '%';
        t.textContent = bad === -1 ? '❌ المفتاح غير صحيح' : (end ? '✅ انتهى: ' : '⏳ ') + east(ok) + ' / ' + east(total) + (bad > 0 ? ' — تعذّر ' + east(bad) : '');
      };
      $('#pfgo').onclick = function () {
        if (!N.cloudHasKey()) { toast('أدخلوا مفتاح Azure أولاً'); return; }
        if (!N.online()) { toast('يحتاج إنترنت'); return; }
        N.cloudPrefetch(JSON.stringify(allTexts())); toast('بدأ التنزيل ⬇️');
      };
      $('#pfstop').onclick = function () { N.cloudStopPrefetch(); toast('تم الإيقاف'); };
      $('#pfclr').onclick = function () { if (confirm('حذف كل الأصوات المحفوظة؟')) { N.cloudClear(); App.show(); } };
      if ($('#va')) $('#va').onchange = function () { N.setVoice('ar', this.value); phone('ar'); };
      if ($('#ve')) $('#ve').onchange = function () { N.setVoice('en', this.value); phone('en'); };
      function phone(l) { talk([l === 'en' ? [SAY.sampleEn, 'en', 'phone'] : [SAY.sampleAr, 'ar', 'phone']]); }
      $('#tph').onclick = function () { phone('ar'); };
      $('#rate').onchange = function () { S.set.rate = +this.value; save(); phone('ar'); };
      $('#pitch').onchange = function () { S.set.pitch = +this.value; save(); phone('ar'); };
      $('#tts').onclick = function () { N.ttsSettings(); };
    },
    lang: function (el) {
      var cur = S.set.wl || 'both';
      var opts = [['ar', 'عربي فقط', 'قِطَّة'], ['en', 'إنجليزي فقط', 'Cat'], ['both', 'عربي ثم إنجليزي', 'قِطَّة… Cat']];
      el.innerHTML = '<div class="panel"><h3>كيف تُنطق أسماء الحيوانات والفواكه والألوان؟</h3><div class="pmenu">' + opts.map(function (o) {
        return '<button class="prow' + (o[0] === cur ? ' on' : '') + '" data-v="' + o[0] + '"><span><b>' + o[1] + '</b><small>مثال: ' + o[2] + '</small></span><i>' + (o[0] === cur ? '✅' : '') + '</i></button>';
      }).join('') + '</div><p>يطبَّق على: الحيوانات، الفواكه، الخضروات، طعامي، المركبات، جسمي، الألوان، الأشكال، والألعاب والأناشيد الخاصة بها. الحروف والأرقام لها أقسامها المنفصلة بكل لغة.</p></div>';
      $$('.prow', el).forEach(function (b) {
        b.onclick = function () { S.set.wl = b.dataset.v; save(); App.show(); var w = DATA.sections.animals.items[0]; talk(bi(w.ar, w.en)); };
      });
    },
    pics: function (el) {
      var real = S.set.photos !== false;
      el.innerHTML = '<div class="panel"><h3>صور الحيوانات والفواكه والخضروات</h3><div class="pmenu">' +
        '<button class="prow' + (real ? ' on' : '') + '" data-v="1"><img src="photo/lion.webp" style="border-radius:14px"><span><b>صور حقيقية</b><small>مثل الواقع تماماً</small></span><i>' + (real ? '✅' : '') + '</i></button>' +
        '<button class="prow' + (!real ? ' on' : '') + '" data-v="0"><img src="' + img('lion') + '"><span><b>رسوم ملوّنة</b><small>رسوم ثلاثية الأبعاد لطيفة</small></span><i>' + (!real ? '✅' : '') + '</i></button></div>' +
        '<p>الصور الحقيقية لـ ' + east(PHOTOS.length) + ' حيواناً وفاكهة وخضاراً. باقي الأشياء (الطعام، المركبات…) تبقى رسوماً.</p></div>' +
        '<div class="panel credits"><h3>حقوق الصور الحقيقية</h3><p>Photos: Wikimedia Commons, free licences.</p>' +
        PHOTOS.map(function (x) { return '<p>' + esc(x.k) + ' — ' + esc(x.a || 'unknown') + ' — ' + esc(x.l) + '</p>'; }).join('') + '</div>';
      $$('.prow', el).forEach(function (b) { b.onclick = function () { S.set.photos = b.dataset.v === '1'; save(); App.show(); }; });
    },
    time: function (el) {
      var a = seg([0, 10, 15, 20, 30], S.set.session, function (v) { return v ? east(v) + ' دقيقة' : 'بدون'; }, function (v) { S.set.session = v; S.play = 0; save(); });
      var b = seg([3, 5, 10, 15], S.set.rest, function (v) { return east(v) + ' دقائق'; }, function (v) { S.set.rest = v; save(); });
      var p = prog(), d = today(), mins = Math.round((p.days[d] || 0) / 60);
      el.innerHTML = '<div class="panel"><h3>مدة اللعب قبل الاستراحة</h3>' + a.html + '<p>بعدها تظهر شاشة «وقت الاستراحة» ولا يمكن للطفل تجاوزها.</p></div>' +
        '<div class="panel"><h3>مدة الاستراحة</h3>' + b.html + '<p>لإنهاء الاستراحة مبكراً: اضغطوا على الشاشة ٤ مرات ثم افتحوا بالبصمة.</p></div>' +
        '<div class="panel"><h3>اليوم</h3><p>استخدم ' + esc(kname()) + ' التطبيق <b>' + east(mins) + '</b> دقيقة اليوم.</p><p>💡 توصي منظمة الصحة العالمية ألا يزيد وقت الشاشة للأطفال بين ٣ و٤ سنوات عن ساعة يومياً، والأقل أفضل.</p>' +
        '<button class="pbtn light" id="restNow">😴 ابدأ استراحة الآن</button></div>';
      a.bind($$('.seg', el)[0]); b.bind($$('.seg', el)[1]);
      $('#restNow').onclick = function () { App.home(); Rest.begin(); };
    },
    lock: function (el) {
      var pinned = N && N.isPinned && N.isPinned();
      el.innerHTML = '<div class="panel"><label class="switch">قفل الطفل داخل التطبيق<input type="checkbox" id="lk"' + (S.set.lock ? ' checked' : '') + '></label>' +
        '<p>الحالة الآن: <b>' + (pinned ? '🔒 مقفل (مثبّت على الشاشة)' : '🔓 غير مقفل') + '</b></p></div>' +
        '<div class="panel"><h3>كيف يعمل القفل؟</h3><ul><li>عند التفعيل يُثبَّت التطبيق على الشاشة: لا يستطيع الطفل الذهاب للشاشة الرئيسية أو لتطبيق آخر.</li>' +
        '<li>زر الرجوع داخل التطبيق يرجع للصفحة السابقة فقط.</li><li><b>للخروج:</b> من الصفحة الرئيسية اضغطوا رجوع <b>٣ مرات</b> ← البصمة أو الوجه أو الرمز ← «الخروج من التطبيق».</li>' +
        '<li>عند إلغاء القفل: يكفي الضغط على رجوع مرتين للخروج.</li>' +
        '<li>عند أول تفعيل يسألكم أندرويد «تثبيت التطبيق؟» — اضغطوا <b>تثبيت / Got it</b>.</li></ul></div>' +
        '<div class="panel"><h3>مهم مرة واحدة فقط</h3><ol><li>تأكدوا أن للهاتف قفل شاشة (بصمة أو رمز).</li><li>الإعدادات ← الأمان ← <b>تثبيت التطبيق</b> (أو Pin windows / App pinning) ← تشغيل.</li>' +
        '<li>فعّلوا خيار <b>«طلب رمز PIN قبل إلغاء التثبيت»</b> — هكذا حتى لو حاول الطفل الخروج سيُقفل الهاتف ويطلب البصمة أو الرمز.</li></ol>' +
        '<p>للخروج: من هنا «خروج» أو ألغوا القفل.</p></div>';
      $('#lk').onchange = function () { S.set.lock = this.checked; save(); if (N && N.setLock) N.setLock(S.set.lock); toast(S.set.lock ? 'تم تفعيل القفل 🔒' : 'تم إلغاء القفل'); setTimeout(App.show, 900); };
    },
    videos: function (el) {
      el.innerHTML = '<div class="panel"><h3>إضافة فيديو من يوتيوب</h3><label class="field">العنوان<input type="text" id="vt" placeholder="مثال: أنشودة الحروف"></label>' +
        '<label class="field">الرابط<input type="url" id="vu" dir="ltr" placeholder="https://youtu.be/…"></label><button class="pbtn" id="vadd">➕ إضافة</button>' +
        '<p>يعمل أي رابط فيديو أو قائمة تشغيل من يوتيوب. يُعرض داخل التطبيق والطفل مقفل، ولا يستطيع الخروج إلى يوتيوب. يحتاج إنترنت.</p></div>' +
        '<div class="panel"><h3>إضافة فيديو من الهاتف</h3><button class="pbtn" id="vfile">📁 اختيار فيديو</button><p>فيديو محفوظ على الهاتف (مثلاً حمّلتموه لطفلكم). يُنسخ داخل التطبيق ويعمل بدون إنترنت.</p></div>' +
        '<div class="panel"><h3>الفيديوهات (' + east(S.videos.length) + ')</h3>' + (S.videos.map(function (v, i) {
          return '<div class="kidrow"><span style="font-size:30px">' + (v.type === 'yt' ? '▶️' : '📁') + '</span><b>' + esc(v.t) + '</b><button class="pbtn light" data-p="' + i + '">تشغيل</button><button class="pbtn red" data-d="' + i + '">🗑️</button></div>';
        }).join('') || '<p>لا يوجد بعد.</p>') + '</div>';
      $('#vadd').onclick = function () {
        var t = $('#vt').value.trim(), u = $('#vu').value.trim();
        if (!Videos.addYoutube(t || 'فيديو ' + east(S.videos.length + 1), u)) { toast('الرابط غير صحيح'); return; }
        toast('تمت الإضافة ✅'); App.show();
      };
      $('#vfile').onclick = function () { Videos.pickFile(function () { if (Parent.inside) App.show(); }); };
      $$('[data-p]', el).forEach(function (b) { b.onclick = function () { Videos.play(S.videos[+b.dataset.p]); }; });
      $$('[data-d]', el).forEach(function (b) { b.onclick = function () { if (confirm('حذف الفيديو؟')) { Videos.remove(+b.dataset.d); App.show(); } }; });
    },
    report: function (el) {
      var p = prog(), d = new Date(), week = 0;
      for (var i = 0; i < 7; i++) { var x = new Date(d - i * 864e5); week += p.days[x.getFullYear() + '-' + (x.getMonth() + 1) + '-' + x.getDate()] || 0; }
      function row(kind, list, lbl) {
        var done = list.filter(function (c) { return (p.tr[trKey(kind, c)] || 0) >= 3; }).length;
        return '<div class="panel"><h3>' + lbl + ' — أتقن ' + east(done) + ' من ' + east(list.length) + '</h3><div class="mini"' + (kind === 'en' || kind === 'nen' ? ' dir="ltr"' : '') + '>' +
          list.map(function (c) { var s = p.tr[trKey(kind, c)] || 0; return '<span class="s' + s + '">' + c + '</span>'; }).join('') + '</div></div>';
      }
      var nums = DATA.num.map(function (n) { return n.n; });
      el.innerHTML = '<div class="panel"><h3>' + esc(kname()) + '</h3><div class="stat"><div><b>' + east(p.stars) + '</b>⭐ نجوم</div><div><b>' + east(p.stickers) + '</b>ملصقات</div>' +
        '<div><b>' + east(Math.round((p.days[today()] || 0) / 60)) + '</b>دقيقة اليوم</div><div><b>' + east(Math.round(week / 60)) + '</b>دقيقة هذا الأسبوع</div></div>' +
        '<p>الألوان: رمادي = لم يكتبه بعد، أصفر = كتبه مرة أو مرتين، أخضر = أتقنه (٣ مرات).</p></div>' +
        row('ar', DATA.ar.map(function (l) { return l.ch; }), 'الحروف العربية') + row('en', DATA.en.map(function (l) { return l.ch; }), 'الحروف الإنجليزية') +
        row('nar', nums.map(east), 'الأرقام بالعربي') + row('nen', nums.map(String), 'الأرقام بالإنجليزي');
    },
    guide: function (el) { el.innerHTML = GUIDE; },
    exit: function (el) {
      el.innerHTML = '<div class="panel" style="text-align:center"><img src="' + img('waving_hand') + '" style="width:110px"><h3>إغلاق التطبيق</h3><p>يُلغى تثبيت الشاشة مؤقتاً ويُغلق التطبيق. عند فتحه مرة أخرى يعود القفل إن كان مفعّلاً.</p>' +
        '<button class="btn big" style="' + cvars('parent') + '" id="bye">🚪 إغلاق</button></div>';
      $('#bye').onclick = function () { App.exit(); };
    }
  };

  var GUIDE = '<div class="panel"><h3>🌱 قبل أن تبدئي</h3><p>طفل الرابعة والخامسة يتعلّم <b>باللعب والحركة والتكرار</b>، لا بالجلوس الطويل. هدفنا أن يحبّ الحروف قبل أن يحفظها.</p></div>' +
    '<div class="panel"><h3>⏱️ جلسات قصيرة</h3><ul><li>من <b>١٠ إلى ١٥ دقيقة</b> في المرة، مرة أو مرتين في اليوم.</li><li>اختاري وقتاً يكون فيه مرتاحاً: ليس جائعاً ولا نعساناً.</li><li><b>توقّفي وهو ما زال مستمتعاً</b> — هكذا يطلب العودة غداً.</li></ul></div>' +
    '<div class="panel"><h3>🐢 ببطء وبترتيب</h3><ul><li><b>حرفان أو ثلاثة في الأسبوع</b> فقط، مع مراجعة السابق كل يوم.</li><li>ابدئي بالحروف السهلة الشكل: ا ب ت ث، ثم د ذ ر ز، ثم س ش…</li><li>في الإنجليزي ابدئي بالحروف الكبيرة (Capital)، والصغيرة لاحقاً.</li>' +
    '<li>الأرقام من ١ إلى ٥ أولاً، ثم إلى ١٠. اجعليه يعدّ أشياء حقيقية.</li><li><b>لغة واحدة في كل جلسة</b> حتى لا يختلط عليه الأمر: العربي اليوم والإنجليزي غداً مثلاً.</li></ul></div>' +
    '<div class="panel"><h3>✋ الحواس كلها</h3><ul><li>بعد أن يكتب الحرف هنا، شكّليه معه بالمعجون، أو ارسميه على الرمل أو الطحين بإصبعه.</li><li>لعبة «أنا أرى شيئاً يبدأ بحرف الباء»: بطة، باب، بندورة…</li>' +
    '<li>عدّوا معاً حبّات العنب على المائدة، والدرجات على السلّم.</li><li>سمّوا ألوان ملابسه وألعابه كل صباح.</li></ul></div>' +
    '<div class="panel"><h3>💛 التشجيع الصحيح</h3><ul><li>امدحي <b>المحاولة</b> لا النتيجة: «حاولتَ بقوة!» أفضل من «صح/خطأ».</li><li>لا تقارنيه بإخوته أو بأطفال آخرين.</li><li>إذا تضايق أو ملّ: أغلقي الجلسة بلطف وعودي غداً.</li>' +
    '<li>احتفلي بالملصقات معه — هي مكافأته التي جمعها بنفسه.</li></ul></div>' +
    '<div class="panel"><h3>🧭 جدول أسبوعي مقترح</h3><ul><li><b>الأحد والثلاثاء والخميس:</b> حرف عربي جديد (اسمع ← اكتب ٣ مرات ← لعبة).</li><li><b>الاثنين والأربعاء:</b> حرف إنجليزي أو رقم + لعبة البالونات.</li>' +
    '<li><b>الجمعة:</b> أناشيد وفيديو مع العائلة.</li><li><b>السبت:</b> راحة أو مراجعة خفيفة بالألعاب.</li></ul></div>' +
    '<div class="panel"><h3>👀 كوني بجانبه</h3><p>التطبيق مساعد وليس بديلاً عنكِ. اجلسي معه، كرّري الكلمات معه، واسأليه: «ما اسم هذا الحيوان؟». صوتكِ وحضنكِ أهم وسيلة تعليم.</p></div>';

  return { welcome: welcome, gate: gate, authResult: authResult, open: open, inside: false };
})();
