/* site-kit v2 — タイムラインのクリップを押すと、プレビューとクリップ情報がその中身になり、再生位置の線が動く。
   もう一度押す(か「開く」)とリンク先へ。JS が無くてもクリップはふつうのリンク。外のスクリプトは読まない。 */
(function () {
  'use strict';
  var NICO = 'https://embed.nicovideo.jp/watch/';
  var top = document.querySelector('.studio');
  if (!top) return;
  var pv = top.querySelector('.pv'), sel = pv.querySelector('.sel'), im = sel.querySelector('.im');
  var frames = pv.querySelector('.frames'), info = top.querySelector('.info');
  var prof = info.querySelector('.prof'), ci = info.querySelector('.ci');
  var strip = pv.querySelector('[data-strip]'), mode = pv.querySelector('[data-mode]');
  var bPlay = pv.querySelector('[data-play]'), bBack = top.querySelectorAll('[data-back]'), opens = top.querySelectorAll('[data-open]');
  var stripDefault = strip.textContent, modeDefault = mode.textContent;
  var cur = null;

  function set(el, attr, v) { top.querySelectorAll('[data-' + attr + ']').forEach(function (n) { if (n.tagName !== 'A' && n.tagName !== 'BUTTON') n.textContent = v || ''; }); }

  function choose(a) {
    if (cur) cur.classList.remove('sel');
    cur = a; a.classList.add('sel');
    var d = a.dataset, href = a.getAttribute('href'), external = /^https?:/.test(href);
    frames.hidden = true; sel.hidden = false;
    var old = sel.querySelector('iframe'); if (old) old.remove();
    if (d.img) { im.className = 'im'; im.innerHTML = ''; im.style.backgroundImage = /^url\(/.test(d.img) ? d.img : 'url("' + d.img + '")'; }
    else { im.className = 'im card'; im.style.backgroundImage = ''; im.innerHTML = '<small></small><b></b><span></span>';
      im.querySelector('small').textContent = d.d || ''; im.querySelector('b').textContent = d.t || ''; im.querySelector('span').textContent = d.desc || ''; }
    set(null, 'k', d.k); set(null, 't', d.t); set(null, 'd', d.d); set(null, 'desc', d.desc);
    strip.textContent = '▶ ' + (d.v || d.k || '') + ' · ' + (d.d || '');
    mode.textContent = d.k || 'クリップ';
    bPlay.hidden = !d.v;
    opens.forEach(function (o) { o.hidden = false; o.href = href; o.textContent = (d.go || '開く') + (external ? ' ↗' : ' →');
      if (external) { o.target = '_blank'; o.rel = 'noopener'; } else { o.removeAttribute('target'); } });
    bBack.forEach(function (b) { b.hidden = false; });
    prof.hidden = true; ci.hidden = false;
    // 再生位置の線: そのクリップのまん中へ(同じタイムラインの中で)
    var tl = a.closest('.stl');
    if (tl) {
      var ph = tl.querySelector('.ph2'), inner = tl.querySelector('.stl-inner'), tc = tl.querySelector('[data-tc]');
      if (ph && inner && a.style.left) { ph.style.left = (parseFloat(a.style.left) + parseFloat(a.style.width) / 2) + '%'; }
      if (tc) tc.textContent = (d.d || '').slice(0, 16);
    }
  }

  function reset() {
    if (cur) cur.classList.remove('sel'); cur = null;
    var old = sel.querySelector('iframe'); if (old) old.remove();
    frames.hidden = false; sel.hidden = true; prof.hidden = false; ci.hidden = true;
    strip.textContent = stripDefault; mode.textContent = modeDefault; bPlay.hidden = true;
    opens.forEach(function (o) { if (o.closest('.strip')) o.hidden = true; });
    bBack.forEach(function (b) { b.hidden = b.closest('.strip') ? true : b.hidden; });
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest('a.c[data-t], a.clip[data-t]');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
    if (a === cur) return;          // 2 回目はふつうにリンクを開く
    e.preventDefault();
    choose(a);
    if (window.matchMedia('(max-width: 960px)').matches) pv.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  bPlay.addEventListener('click', function () {
    if (!cur || !cur.dataset.v) return;
    var f = document.createElement('iframe');
    f.src = NICO + cur.dataset.v + '?autoplay=1'; f.allow = 'autoplay; fullscreen'; f.allowFullscreen = true; f.title = cur.dataset.t || '';
    sel.appendChild(f); bPlay.hidden = true;
  });
  bBack.forEach(function (b) { b.addEventListener('click', reset); });

  // 拡大: タイムラインの幅を何倍かにして、再生位置の線が見える所までずらす
  document.querySelectorAll('.stl').forEach(function (tl) {
    var inner = tl.querySelector('.stl-inner'), scroll = tl.querySelector('.stl-scroll'), btns = tl.querySelectorAll('.zoom button');
    function zoom(z) {
      inner.style.setProperty('--z', z);
      btns.forEach(function (b) { b.classList.toggle('on', b.dataset.z === String(z)); });
      setTimeout(function () { var ph = tl.querySelector('.ph2'); if (!ph) return;
        scroll.scrollLeft = Math.max(0, ph.offsetLeft - scroll.clientWidth * 0.7); }, 280);
    }
    btns.forEach(function (b) { b.addEventListener('click', function () { zoom(b.dataset.z); }); });
    if (btns.length) zoom(window.matchMedia('(max-width: 760px)').matches ? '8' : (tl.dataset.zoom || '1'));
  });

  // ← → で同じ行の前後のクリップへ
  document.addEventListener('keydown', function (e) {
    if (!cur || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
    var sib = Array.prototype.slice.call(cur.parentNode.querySelectorAll('a[data-t]')), i = sib.indexOf(cur) + (e.key === 'ArrowRight' ? 1 : -1);
    if (sib[i]) { e.preventDefault(); choose(sib[i]); sib[i].focus({ preventScroll: false }); }
  });
})();
