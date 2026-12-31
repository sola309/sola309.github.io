/* site-kit v3 — アプリの画面そのもの。
   タイムラインのクリップや左の一覧を押すと、プレビューとクリップ情報がその中身になり、再生位置の線が動く。もう一度押すとリンク先へ。
   右の欄のタブ・スマホの面の切り替え・タイムラインの拡大もここ。JS が無くてもクリップはふつうのリンク。外のスクリプトは読まない。 */
(function () {
  'use strict';
  var NICO = 'https://embed.nicovideo.jp/watch/';
  var ws = document.querySelector('.ws') || document.querySelector('.studio');
  var pv = document.querySelector('.pv');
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

  // ---- 拡大: タイムラインの幅を何倍かにして、再生位置の線が見える所までずらす ----
  document.querySelectorAll('.stl').forEach(function (tl) {
    var inner = tl.querySelector('.stl-inner'), scroll = tl.querySelector('.stl-scroll'), btns = tl.querySelectorAll('.zoom button');
    function zoom(z) {
      inner.style.setProperty('--z', z);
      btns.forEach(function (b) { b.classList.toggle('on', b.dataset.z === String(z)); });
      setTimeout(function () { var ph = tl.querySelector('.ph2'); if (!ph) return;
        scroll.scrollLeft = Math.max(0, ph.offsetLeft - scroll.clientWidth * 0.7); }, 280);
    }
    btns.forEach(function (b) { b.addEventListener('click', function () { zoom(b.dataset.z); }); });
    if (btns.length) zoom(mobile() ? '8' : (tl.dataset.zoom || '1'));
  });

  // ---- 選ぶ(プレビューのあるページだけ。記事のページではクリップはそのまま開く)----
  if (!pv) return;
  var sel = pv.querySelector('.sel'), im = sel.querySelector('.im'), frames = pv.querySelector('.frames');
  var info = document.querySelector('.rp .info'), prof = info && info.querySelector('.prof'), ci = info && info.querySelector('.ci');
  var strip = pv.querySelector('[data-strip]'), mode = pv.querySelector('[data-mode]'), bPlay = pv.querySelector('[data-play]');
  var backs = document.querySelectorAll('[data-back]'), opens = document.querySelectorAll('.pv [data-open], .rp .info [data-open]');
  var stripDefault = strip.textContent, modeDefault = mode.textContent;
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
    backs.forEach(function (b) { b.hidden = false; });
    if (prof) prof.hidden = true;
    if (ci) ci.hidden = false;
    rtab('info');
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
    if (prof) prof.hidden = false;
    if (ci) ci.hidden = true;
    strip.textContent = stripDefault; mode.textContent = modeDefault; bPlay.hidden = true;
    opens.forEach(function (o) { if (o.closest('.strip')) o.hidden = true; });
    backs.forEach(function (b) { if (b.closest('.strip')) b.hidden = true; });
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
