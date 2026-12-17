/* اختيار الفرع يدويًا على موقع المستر — بيحمّل من GitHub Pages قبل </body> */
(function(){
  var BR = {
    kafr: { name: 'كفر الزيات',   lat: 30.8284618, lng: 30.8137697 },
    itay: { name: 'إيتاي البارود', lat: 30.8860402, lng: 30.6660076 }
  };
  var ORDER = ['kafr', 'itay'];
  var LSKEY = 'alfix-branch';
  var GATE = 'فعّل موقعك عشان نعرف فرعك';
  var ID = 'alfix';
  var sheet = null, hint = null, chip = null;

  var PIN = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px"><path d="M12 21s7-6.3 7-11a7 7 0 1 0-14 0c0 4.7 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>';

  function remember(id){ try{ localStorage.setItem(LSKEY, id); }catch(e){} }
  function remembered(){
    try{ return localStorage.getItem(LSKEY) || sessionStorage.getItem('branch') || ''; }catch(e){ return ''; }
  }
  function gated(){ try{ return document.body.innerText.indexOf(GATE) >= 0; }catch(e){ return false; } }

  function apply(id){
    var b = BR[id];
    var ok = false;
    try{
      if (typeof window.setBranch === 'function') { window.setBranch(id); ok = true; }
    }catch(e){}
    if (!ok || gated()){
      try{
        if (b && typeof window.applyPosition === 'function') { window.applyPosition({latitude: b.lat, longitude: b.lng}); ok = true; }
      }catch(e){}
    }
    if (ok) remember(id);
    return ok;
  }

  function css(){
    if (document.getElementById(ID + '-css')) return;
    var s = document.createElement('style');
    s.id = ID + '-css';
    s.textContent =
      '#' + ID + '-sheet{position:fixed;inset:0;z-index:99998;display:none;align-items:flex-end;justify-content:center;background:rgba(6,6,9,.74)}' +
      '#' + ID + '-sheet.open{display:flex}' +
      '#' + ID + '-box{width:100%;max-width:520px;margin:0 auto;background:#14141a;color:#f3eee2;border:1px solid rgba(232,205,138,.45);' +
        'border-radius:20px 20px 0 0;padding:20px 18px calc(20px + env(safe-area-inset-bottom));font:15px/1.8 system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;' +
        'box-shadow:0 -12px 40px rgba(0,0,0,.6)}' +
      '#' + ID + '-box h3{margin:0 0 4px;font-size:1.15rem}' +
      '#' + ID + '-box p{margin:0 0 14px;color:#c9c2b2;font-size:.86rem}' +
      '#' + ID + '-list{display:grid;gap:10px}' +
      '.' + ID + '-b{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;padding:14px 16px;border-radius:14px;' +
        'border:1px solid rgba(232,205,138,.55);background:#1d1a14;color:#f7efdc;font:600 1rem/1.2 inherit;cursor:pointer;text-align:right}' +
      '.' + ID + '-b span{color:#e8cd8a;font-weight:700}' +
      '.' + ID + '-near{background:transparent;border:1px dashed rgba(232,205,138,.45);color:#e8cd8a;font-weight:600;justify-content:center}' +
      '#alfix-hint{min-height:20px;margin:10px 0 0;font-size:.82rem;color:#9d968a}' +
      '#alfix-hint.bad{color:#f0b3b3}' +
      '#alfix-chip{position:fixed;left:10px;bottom:12px;z-index:99990;display:none;align-items:center;gap:6px;padding:7px 11px;border-radius:999px;' +
        'background:rgba(20,20,26,.92);color:#e8cd8a;border:1px solid rgba(232,205,138,.4);font:12px/1 system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;cursor:pointer}' +
      '#alfix-chip.on{display:inline-flex}' +
      '.alfix-note{display:block;margin:10px 0 6px;padding:7px 12px;border-radius:10px;background:rgba(232,205,138,.10);' +
        'border:1px solid rgba(232,205,138,.45);color:#e8cd8a;font:600 12.5px/1.6 system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;' +
        'text-align:center;letter-spacing:0}' +
      '.alfix-note-price{margin:2px 0 8px}';
    document.head.appendChild(s);
  }

  function build(){
    if (sheet) return;
    css();
    sheet = document.createElement('div');
    sheet.id = ID + '-sheet';
    var rows = '';
    for (var i = 0; i < ORDER.length; i++) {
      rows += '<button class="' + ID + '-b" data-branch="' + ORDER[i] + '">' + BR[ORDER[i]].name + ' <span>›</span></button>';
    }
    sheet.innerHTML =
      '<div id="' + ID + '-box">' +
        '<h3>اختار فرعك</h3>' +
        '<p>الأسعار والمواعيد بتختلف من فرع لفرع. اختار الفرع اللي إنت فيه — مش محتاج تفتح إذن الموقع.</p>' +
        '<div id="' + ID + '-list">' + rows +
          '<button class="' + ID + '-b ' + ID + '-near" id="' + ID + '-near">' + PIN + ' الأقرب ليّ (بيطلب إذن الموقع)</button>' +
        '</div>' +
        '<p id="' + ID + '-hint"></p>' +
      '</div>';
    document.documentElement.appendChild(sheet);
    hint = document.getElementById(ID + '-hint');

    sheet.addEventListener('click', function(ev){
      var t = ev.target;
      var btn = t && t.closest ? t.closest('[data-branch]') : null;
      if (btn) { pick(btn.getAttribute('data-branch')); return; }
      var near = t && t.closest ? t.closest('#' + ID + '-near') : null;
      if (near) { nearest(); }
    });

    chip = document.createElement('button');
    chip.id = ID + '-chip';
    chip.type = 'button';
    chip.textContent = 'تغيير الفرع';
    chip.addEventListener('click', function(){ open(''); });
    document.documentElement.appendChild(chip);
  }

  function say(msg, bad){
    if (!hint) return;
    hint.textContent = msg || '';
    hint.className = bad ? 'bad' : '';
  }
  function open(msg){
    build();
    say(msg || '', false);
    sheet.classList.add('open');
  }
  function close(){
    if (sheet) sheet.classList.remove('open');
    if (chip) chip.classList.add('on');
  }

  function pick(id){
    if (!BR[id]) return;
    apply(id);
    setTimeout(function(){
      if (gated()) { say('حصلت مشكلة وإحنا بنحدد الفرع — جرّب تاني', true); return; }
      close();
    }, 350);
  }

  function nearest(){
    if (!navigator.geolocation) { say('المتصفح ده مش بيدعم تحديد الموقع — اختار فرعك من القائمة فوق.', true); return; }
    say('بندوّر على موقعك… استنى لحد ١٠ ثواني', false);
    navigator.geolocation.getCurrentPosition(function(p){
      var best = null, bestD = Infinity;
      for (var k in BR) {
        var b = BR[k];
        var d = dist(p.coords.latitude, p.coords.longitude, b.lat, b.lng);
        if (d < bestD) { bestD = d; best = k; }
      }
      say('لقيناك — بنحدد أقرب فرع', false);
      apply(best);
      setTimeout(function(){
        if (gated()) { say('مش قادرين نحدد أقرب فرع — اختار فرعك من القائمة فوق.', true); return; }
        close();
      }, 350);
    }, function(e){
      var c = (e && e.code) || 0;
      if (c === 1) say('إذن الموقع مرفوض — مفيش مشكلة، اختار فرعك من القائمة فوق.', true);
      else if (c === 3) say('الموقع خد وقت ومردّش — اختار فرعك من القائمة فوق.', true);
      else say('مش قادرين نحدد موقعك دلوقتي — اختار فرعك من القائمة فوق.', true);
    }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 });
  }

  function dist(a, b, c, d){
    var R = 6371000, rad = Math.PI / 180;
    var dLat = (c - a) * rad, dLon = (d - b) * rad;
    var s = Math.sin(dLat/2)*Math.sin(dLat/2) + Math.cos(a*rad)*Math.cos(c*rad)*Math.sin(dLon/2)*Math.sin(dLon/2);
    return 2*R*Math.asin(Math.min(1, Math.sqrt(s)));
  }

  /* لو الفرع متسجل والموقع رجع يعرض بوابة الموقع، نرجّع الفرع تاني بدل ما الزائر يتقفل */
  var lastHeal = 0, healFails = 0;
  function heal(){
    if (!gated()) { healFails = 0; return; }
    var id = remembered();
    if (!id || !BR[id]) return;
    var now = Date.now();
    if (now - lastHeal < 2000) return;
    if (healFails > 12) return;
    lastHeal = now;
    apply(id);
    setTimeout(function(){ if (gated()) healFails++; else healFails = 0; }, 400);
  }

  function mounted(){
    return sheet && sheet.isConnected;
  }

  function ensureMounted(){
    if (!sheet) { build(); return; }
    if (!sheet.isConnected) { try{ document.documentElement.appendChild(sheet); }catch(e){} }
    if (chip && !chip.isConnected) { try{ document.documentElement.appendChild(chip); }catch(e){} }
    if (hint && !hint.isConnected) { hint = document.getElementById(ID + '-hint'); }
  }

  var NOTE = 'الأسعار تجريبية — بتتأكد مع المحل قبل الحجز';

  function noteCss(){
    if (document.getElementById('alfix-note-css')) return;
    var st = document.createElement('style');
    st.id = 'alfix-note-css';
    st.textContent = '.alfix-note{display:block;margin:10px 0 6px;padding:7px 12px;border-radius:10px;' +
      'background:rgba(232,205,138,.10);border:1px solid rgba(232,205,138,.45);color:#e8cd8a;' +
      'font:600 12.5px/1.6 system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;text-align:center}' +
      '.alfix-note-price{margin:2px 0 8px}';
    (document.head || document.documentElement).appendChild(st);
  }

  function noteEl(cls){
    var d = document.createElement('div');
    d.className = 'alfix-note' + (cls ? ' ' + cls : '');
    d.textContent = NOTE;
    d.style.cssText = 'display:block;margin:10px 0 6px;padding:7px 12px;border-radius:10px;' +
      'background:rgba(232,205,138,.10);border:1px solid rgba(232,205,138,.45);color:#e8cd8a;' +
      'font:600 12.5px/1.6 system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;text-align:center';
    if (cls === 'alfix-note-price') d.style.margin = '2px 0 8px';
    return d;
  }

  /* السطر يترجع يتزرع بعد كل رسم للصفحة عشان يظهر لكل زائر وفي كل مرة */
  function decorate(){
    var view = document.getElementById('view');
    if (!view) return;
    noteCss();
    var heads = view.querySelectorAll('h2');
    for (var i = 0; i < heads.length; i++) {
      if (heads[i].textContent.replace(/\s+/g, ' ').trim() === 'قائمة الأسعار') {
        var head = heads[i].closest('.sec-head') || heads[i].parentElement;
        if (head && head.parentElement && !head.parentElement.querySelector('.alfix-note-prices')) {
          head.parentElement.insertBefore(noteEl('alfix-note-prices'), head.nextSibling);
        }
        break;
      }
    }
    var rows = view.querySelectorAll('div');
    for (var j = 0; j < rows.length; j++) {
      var r = rows[j];
      if (r.children.length === 2 && r.children[0].tagName === 'SPAN' &&
          r.children[0].textContent.replace(/\s+/g, ' ').trim() === 'السعر') {
        var parent = r.parentElement;
        if (parent && !parent.querySelector('.alfix-note-price')) {
          parent.insertBefore(noteEl('alfix-note-price'), r);
        }
      }
    }
  }

  function watch(){
    try{
      var app = document.getElementById('app');
      if (app && window.MutationObserver) {
        var mo = new MutationObserver(function(){ decorate(); });
        mo.observe(app, { childList: true, subtree: true });
      }
    }catch(e){}
    setInterval(decorate, 1200);
    decorate();
    setInterval(function(){ ensureMounted(); heal(); }, 900);
    window.addEventListener('hashchange', function(){ setTimeout(heal, 300); });
  }

  function onAutoLocate(){
    var id = remembered();
    if (id && BR[id] && !gated()) return false;
    if (id && BR[id]) { if (apply(id) && !gated()) return false; }
    open('');
    return false;
  }

  function install(){
    window.autoLocate = onAutoLocate;   /* زرار الثيم يفتح القائمة بدل ما يطلب الإذن */
    build();
    var id = remembered();
    if (id && BR[id]) {
      chip.classList.add('on');
      apply(id);
      setTimeout(heal, 600);
    } else {
      open('');
    }
    watch();
  }

  /* نلقط autoLocate بدري قبل ما الثيم ينادي عليه بعد تحميل الفروع */
  var tries = 0;
  (function grab(){
    if (typeof window.autoLocate === 'function') { window.autoLocate = onAutoLocate; }
    if (tries++ < 40) setTimeout(grab, 150);
  })();

  if (document.readyState === 'complete') setTimeout(install, 350);
  else window.addEventListener('load', function(){ setTimeout(install, 350); });
})();
