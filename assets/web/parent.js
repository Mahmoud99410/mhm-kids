/* Parent side: first-run setup, the lock gate, settings, report and the mother's guide */
'use strict';
var Parent = (function () {
  var okCb = null;

  /* ---------- first run / add or edit a child ---------- */
  function kidForm(k, first) {
    k = k || { name: '', g: 'm' };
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
      if (first) { App.home(); talk([['أَهْلاً يا ' + n + '! ' + (g === 'f' ? 'هَيّا نَتَعَلَّمُ وَنَلْعَبُ مَعاً يا حُلْوَة' : 'هَيّا نَتَعَلَّمُ وَنَلْعَبُ مَعاً يا بَطَل')]]); }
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
        $('#ans').textContent = ans;
      };
    });
  }
  function authResult(r) {
    if (r === 1) { Ov.hide(); pass(); }
    else if (r === -1) math();
  }
  function pass() { var cb = okCb; okCb = null; if (cb) cb(); }

  /* ---------- parent area ---------- */
  var TABS = [['kids', '👧 الأطفال'], ['voice', '🗣️ الصوت'], ['time', '⏰ الوقت والراحة'], ['lock', '🔒 القفل'], ['videos', '🎬 فيديوهات'], ['report', '📊 التقرير'], ['guide', '💡 دليل الأم'], ['exit', '🚪 خروج']];
  var tab = 'kids';
  function open(t) {
    if (t) tab = t;
    if (App.stack.length && App.stack[App.stack.length - 1].parent) { App.show(); return; }
    App.open({ title: 'للأهل', key: 'parent', parent: true, render: function (el) {
      Parent.inside = true;
      App.cleanup = function () { Parent.inside = false; };
      el.innerHTML = '<div class="ptabs">' + TABS.map(function (x) { return '<button data-t="' + x[0] + '" class="' + (x[0] === tab ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div><div id="pbody"></div>';
      $$('.ptabs button', el).forEach(function (b) { b.onclick = function () { Sfx.tap(); tab = b.dataset.t; App.show(); }; });
      var on = $('.ptabs .on', el); if (on) on.scrollIntoView({ inline: 'center', block: 'nearest' });
      P[tab]($('#pbody'));
    } });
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
      var hasN = N && N.voices;
      var va = hasN ? JSON.parse(N.voices('ar') || '[]') : [], ve = hasN ? JSON.parse(N.voices('en') || '[]') : [];
      var ca = hasN ? N.currentVoice('ar') : '', ce = hasN ? N.currentVoice('en') : '';
      function opts(list, cur) {
        list.sort(function (a, b) { return (b.fem - a.fem) || (a.net - b.net); });
        var i = 0;
        return list.map(function (v) { i++; return '<option value="' + esc(v.name) + '"' + (v.name === cur ? ' selected' : '') + '>' + (v.fem ? '⭐ صوت ' : 'صوت ') + i + ' — ' + esc(v.loc) + (v.net ? ' (إنترنت)' : '') + '</option>'; }).join('');
      }
      el.innerHTML = '<div class="panel"><h3>الصوت العربي</h3>' + (va.length ? '<label class="field"><select id="va">' + opts(va, ca) + '</select></label>' : '<p>لا يوجد صوت عربي مثبّت بعد — اضغطوا «تنزيل الأصوات».</p>') +
        '<button class="pbtn" id="ta">▶️ اسمع</button></div>' +
        '<div class="panel"><h3>الصوت الإنجليزي</h3>' + (ve.length ? '<label class="field"><select id="ve">' + opts(ve, ce) + '</select></label>' : '') + '<button class="pbtn" id="te">▶️ Listen</button></div>' +
        '<div class="panel"><h3>السرعة والنعومة</h3><label class="field">سرعة الكلام (أبطأ ← أسرع)<input type="range" id="rate" min="0.5" max="1.2" step="0.05" value="' + S.set.rate + '"></label>' +
        '<label class="field">نعومة الصوت<input type="range" id="pitch" min="0.8" max="1.5" step="0.02" value="' + S.set.pitch + '"></label>' +
        '<button class="pbtn light" id="rst">إرجاع الافتراضي</button></div>' +
        '<div class="panel"><h3>للحصول على أجمل صوت</h3><ol><li>ثبّتوا تطبيق <b>Speech Services by Google</b> (خدمات الكلام من Google) من المتجر إن لم يكن موجوداً.</li>' +
        '<li>اضغطوا «تنزيل الأصوات» ← الإعدادات ← تثبيت بيانات الصوت ← <b>العربية</b> و <b>English (US)</b>.</li><li>ارجعوا هنا واختاروا صوتاً عليه 👩 واسمعوه، ثم اختاروا الأنعم.</li></ol>' +
        '<button class="pbtn" id="tts">⬇️ تنزيل الأصوات</button></div>';
      var sample = function () { return 'مَرْحَباً يا ' + (kname() || 'حَبيبي') + '، هَيّا نَتَعَلَّمُ الحُروفَ مَعاً. باء، بَطَّة'; };
      if ($('#va')) $('#va').onchange = function () { N.setVoice('ar', this.value); talk([[sample()]]); };
      if ($('#ve')) $('#ve').onchange = function () { N.setVoice('en', this.value); talk([['Hello! Let\'s learn the A B C together. B is for Banana', 'en']]); };
      $('#ta').onclick = function () { talk([[sample()]]); };
      $('#te').onclick = function () { talk([['Hello! Let\'s learn the A B C together. B is for Banana', 'en']]); };
      $('#rate').onchange = function () { S.set.rate = +this.value; save(); talk([[sample()]]); };
      $('#pitch').onchange = function () { S.set.pitch = +this.value; save(); talk([[sample()]]); };
      $('#rst').onclick = function () { S.set.rate = 0.8; S.set.pitch = 1.12; save(); App.show(); };
      $('#tts').onclick = function () { if (N && N.ttsSettings) N.ttsSettings(); };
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
      $('#restNow').onclick = function () { App.pop(); Rest.begin(); };
    },
    lock: function (el) {
      var pinned = N && N.isPinned && N.isPinned();
      el.innerHTML = '<div class="panel"><label class="switch">قفل الطفل داخل التطبيق<input type="checkbox" id="lk"' + (S.set.lock ? ' checked' : '') + '></label>' +
        '<p>الحالة الآن: <b>' + (pinned ? '🔒 مقفل (مثبّت على الشاشة)' : '🔓 غير مقفل') + '</b></p></div>' +
        '<div class="panel"><h3>كيف يعمل القفل؟</h3><ul><li>عند التفعيل يُثبَّت التطبيق على الشاشة: لا يستطيع الطفل الذهاب للشاشة الرئيسية أو لتطبيق آخر.</li>' +
        '<li>زر الرجوع داخل التطبيق يرجع للصفحة السابقة فقط. الضغط عليه <b>٣ مرات</b> في الصفحة الرئيسية يطلب البصمة/الوجه/رمز الهاتف.</li>' +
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
      $('#bye').onclick = function () { if (N && N.exitApp) N.exitApp(); else toast('يعمل على الهاتف'); };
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
