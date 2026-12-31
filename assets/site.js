/* site-kit v3b — アプリの画面そのもの。
   どのページでも同じ: タイムラインのクリップ・左の記事・右の欄のリンクを押すと、まん中のプレビューとクリップ情報がその中身になり、
   再生位置の線が動く。もう一度押すとリンク先へ。本文のページでは本文の上にプレビューが出て、「⟲ 戻す」で本文に戻る。
   右の欄のタブ・スマホの面の切り替え・タイムラインの拡大(つまみ・－＋・Ctrl+ホイール・ピンチ・年を押す)もここ。
   JS が無くてもクリップはふつうのリンク。外のスクリプトは読まない。 */
(function () {
  'use strict';
  var NICO = 'https://embed.nicovideo.jp/watch/';
  var ZMIN = 1, ZMAX = 24;
  var ws = document.querySelector('.ws');
  var mobile = function () { return window.matchMedia('(max-width: 760px)').matches; };

  // ---- スマホ: プレビュー(本文)/ 情報 / 一覧 の切り替え ----
  function pane(p) {
    if (!ws) return;
    ws.dataset.mp = p;
    document.querySelectorAll('.mswitch [data-mp]').forEach(function (b) { b.classList.toggle('on', b.dataset.mp === p); });
  }
  document.querySelectorAll('.mswitch [data-mp]').forEach(function (b) { b.addEventListener('click', function () { pane(b.dataset.mp); }); });

  // ---- 右の欄のタブ ----
  function rtab(t) {
    document.querySelectorAll('.rtabs [data-rt]').forEach(function (b) { b.classList.toggle('on', b.dataset.rt === t); });
    document.querySelectorAll('.rp [data-rtab]').forEach(function (s) { s.hidden = s.dataset.rtab !== t; });
  }
  document.querySelectorAll('.rtabs [data-rt]').forEach(function (b) { b.addEventListener('click', function () { rtab(b.dataset.rt); }); });

  // ---- タイムラインの拡大 ----
  var toPlayheads = [];
  document.querySelectorAll('.stl').forEach(function (tl) {
    var inner = tl.querySelector('.stl-inner'), scroll = tl.querySelector('.stl-scroll');
    var range = tl.querySelector('[data-zr]'), zv = tl.querySelector('[data-zv]');
    var z = 1;
    // anchor = 画面の上の x(scroll の左端から)。その下にある時刻が、拡大の前後で同じ所に残るようにずらす
    function setZoom(nz, anchor) {
      nz = Math.max(ZMIN, Math.min(ZMAX, Math.round(nz * 4) / 4));
      if (anchor == null) anchor = scroll.clientWidth / 2;
      var f = (scroll.scrollLeft + anchor) / Math.max(1, inner.offsetWidth);
      z = nz;
      inner.style.setProperty('--z', z);
      if (range) range.value = z;
      if (zv) zv.textContent = '×' + (z % 1 ? z.toFixed(2).replace(/0$/, '') : z);
      tl.querySelectorAll('[data-z]').forEach(function (b) { b.classList.toggle('on', Number(b.dataset.z) === z); });
      scroll.scrollLeft = Math.max(0, f * inner.offsetWidth - anchor);
    }
    function toPlayhead() {   // 線は動く途中(0.25 秒)かもしれないので、行き先(style.left の %)から測る
      var ph = tl.querySelector('.ph2'); if (!ph) return;
      var x = parseFloat(ph.style.left) / 100 * inner.offsetWidth;
      scroll.scrollLeft = Math.max(0, x - scroll.clientWidth * 0.7);
    }
    tl.querySelectorAll('[data-z]').forEach(function (b) { b.addEventListener('click', function () { setZoom(Number(b.dataset.z)); toPlayhead(); }); });
    tl.querySelectorAll('[data-zs]').forEach(function (b) { b.addEventListener('click', function () { setZoom(z * (b.dataset.zs === '1' ? 1.5 : 1 / 1.5)); }); });
    if (range) range.addEventListener('input', function () { setZoom(Number(range.value)); });
    // Ctrl / ⌘ + ホイール(トラックパッドのピンチもこれで来る)
    scroll.addEventListener('wheel', function (e) {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      var r = scroll.getBoundingClientRect();
      setZoom(z * Math.exp(-e.deltaY * 0.0025), e.clientX - r.left);
    }, { passive: false });
    // 指 2 本のピンチ
    var pinch = null;
    scroll.addEventListener('touchstart', function (e) {
      if (e.touches.length === 2) {
        var r = scroll.getBoundingClientRect();
        pinch = { d: Math.abs(e.touches[0].clientX - e.touches[1].clientX) || 1, z: z, x: (e.touches[0].clientX + e.touches[1].clientX) / 2 - r.left };
      }
    }, { passive: true });
    scroll.addEventListener('touchmove', function (e) {
      if (!pinch || e.touches.length !== 2) return;
      e.preventDefault();
      setZoom(pinch.z * (Math.abs(e.touches[0].clientX - e.touches[1].clientX) || 1) / pinch.d, pinch.x);
    }, { passive: false });
    scroll.addEventListener('touchend', function () { pinch = null; });
    // 年を押す → その年が窓の 6 割ほどになるまで寄って、まん中へ
    tl.querySelectorAll('.ruler2 [data-y]').forEach(function (b) {
      b.addEventListener('click', function () {
        var n = tl.querySelectorAll('.ruler2 [data-y]').length;
        setZoom(Math.max(z, n / 1.6));
        scroll.scrollLeft = Math.max(0, b.offsetLeft + b.offsetWidth / 2 - scroll.clientWidth / 2);
      });
    });
    setZoom(mobile() ? 8 : Number(tl.dataset.zoom || 1));
    toPlayhead();
    toPlayheads.push(toPlayhead);
  });

  // ---- 選ぶ(どのページでも同じ)----
  var pv = document.querySelector('.pv');
  if (!pv) return;
  var stage = document.querySelector('.stage'), reader = document.querySelector('.stage > .reader');
  var sel = pv.querySelector('.sel'), im = sel.querySelector('.im'), frames = pv.querySelector('.frames');
  var info = document.querySelector('.rp .info'), prof = info && info.querySelector('.prof'), ci = info && info.querySelector('.ci');
  var strip = pv.querySelector('[data-strip]'), mode = pv.querySelector('[data-mode]'), bPlay = pv.querySelector('[data-play]');
  var backs = document.querySelectorAll('[data-back]'), opens = document.querySelectorAll('.pv [data-open], .rp .info [data-open]');
  var stripDefault = strip.textContent, modeDefault = mode.textContent;
  var phHome = [];
  document.querySelectorAll('.stl .ph2').forEach(function (ph) { phHome.push([ph, ph.style.left]); });
  var tcHome = [];
  document.querySelectorAll('.stl [data-tc]').forEach(function (t) { tcHome.push([t, t.textContent]); });
  var cur = null;

  function fill(attr, v) {
    document.querySelectorAll('.pv [data-' + attr + '], .rp .info [data-' + attr + ']').forEach(function (n) {
      if (n.tagName !== 'A' && n.tagName !== 'BUTTON') n.textContent = v || '';
    });
  }

  function choose(a) {
    document.querySelectorAll('.sel-on').forEach(function (n) { n.classList.remove('sel', 'sel-on'); });
    cur = a; a.classList.add('sel', 'sel-on');
    var d = a.dataset, href = a.getAttribute('href'), external = /^https?:/.test(href);
    if (reader) { reader.hidden = true; pv.hidden = false; stage.classList.add('pvon'); stage.scrollTop = 0; }
    frames.hidden = true; sel.hidden = false;
    var old = sel.querySelector('iframe'); if (old) old.remove();
    if (d.img) { im.className = 'im'; im.innerHTML = ''; im.style.backgroundImage = /^url\(/.test(d.img) ? d.img : 'url("' + d.img + '")'; }
    else {
      im.className = 'im card'; im.style.backgroundImage = ''; im.innerHTML = '<small></small><b></b><span></span>';
      im.querySelector('small').textContent = d.d || ''; im.querySelector('b').textContent = d.t || ''; im.querySelector('span').textContent = d.desc || '';
    }
    fill('k', d.k); fill('t', d.t); fill('d', d.d); fill('desc', d.desc);
    strip.textContent = '▶ ' + (d.v || d.k || '') + ' · ' + (d.d || '');
    mode.textContent = d.k || 'クリップ';
    bPlay.hidden = !d.v;
    opens.forEach(function (o) {
      o.hidden = false; o.href = href; o.textContent = (d.go || '開く') + (external ? ' ↗' : ' →');
      if (external) { o.target = '_blank'; o.rel = 'noopener'; } else { o.removeAttribute('target'); }
    });
    backs.forEach(function (b) { b.hidden = false; b.textContent = reader ? '⟲ 本文に戻る' : '⟲ 戻す'; });
    if (prof) prof.hidden = true;
    if (ci) ci.hidden = false;
    if (!a.closest('.lkp')) rtab('info');
    // 再生位置の線: タイムラインの同じ物(住所が同じクリップ)のまん中へ
    var clip = a.classList.contains('c') ? a : document.querySelector('.stl a.c[href="' + (window.CSS && CSS.escape ? CSS.escape(href) : href) + '"]');
    document.querySelectorAll('.stl').forEach(function (tl) {
      var ph = tl.querySelector('.ph2'), tc = tl.querySelector('[data-tc]');
      if (clip && tl.contains(clip) && ph && clip.style.left) {
        ph.style.left = (parseFloat(clip.style.left) + parseFloat(clip.style.width) / 2) + '%';
        if (clip !== a) clip.classList.add('sel', 'sel-on');
      }
      if (tc) tc.textContent = (d.d || '').slice(0, 16);
    });
    if (mobile()) pane('stage');
  }

  function reset() {
    document.querySelectorAll('.sel-on').forEach(function (n) { n.classList.remove('sel', 'sel-on'); });
    cur = null;
    var old = sel.querySelector('iframe'); if (old) old.remove();
    frames.hidden = false; sel.hidden = true;
    if (reader) { reader.hidden = false; pv.hidden = true; stage.classList.remove('pvon'); }
    if (prof) prof.hidden = false;
    if (ci) ci.hidden = true;
    strip.textContent = stripDefault; mode.textContent = modeDefault; bPlay.hidden = true;
    opens.forEach(function (o) { if (o.closest('.strip')) o.hidden = true; });
    backs.forEach(function (b) { if (b.closest('.strip')) b.hidden = true; });
    phHome.forEach(function (x) { x[0].style.left = x[1]; });
    tcHome.forEach(function (x) { x[0].textContent = x[1]; });
    toPlayheads.forEach(function (f) { f(); });
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest('a.c[data-t], a.clip[data-t], a.si[data-t]');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
    if (a === cur) return;          // 2 回目はふつうにリンクを開く
    e.preventDefault();
    choose(a);
  });
  bPlay.addEventListener('click', function () {
    if (!cur || !cur.dataset.v) return;
    var f = document.createElement('iframe');
    f.src = NICO + cur.dataset.v + '?autoplay=1'; f.allow = 'autoplay; fullscreen'; f.allowFullscreen = true; f.title = cur.dataset.t || '';
    sel.appendChild(f); bPlay.hidden = true;
  });
  backs.forEach(function (b) { b.addEventListener('click', reset); });

  // ← → で同じ行の前後のクリップへ
  document.addEventListener('keydown', function (e) {
    if (!cur || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
    var sib = Array.prototype.slice.call(cur.parentNode.querySelectorAll('a[data-t]')), i = sib.indexOf(cur) + (e.key === 'ArrowRight' ? 1 : -1);
    if (sib[i]) { e.preventDefault(); choose(sib[i]); sib[i].focus({ preventScroll: false }); }
  });
})();
