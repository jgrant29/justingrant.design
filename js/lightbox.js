/* Image and prototype viewer for case studies.
   Opens a.frame image links and a[data-proto] links in a modal instead of leaving the page.
   Close with the Close button, Esc, or a click outside the image. Arrow keys move between images. */
(function () {
  var imgLinks = Array.prototype.filter.call(document.querySelectorAll('a.frame[href]'), function (a) {
    return /\.(webp|png|jpe?g|gif|avif)$/i.test(a.getAttribute('href'));
  });
  var protoLinks = document.querySelectorAll('a[data-proto]');
  if (!imgLinks.length && !protoLinks.length) return;
  if (typeof HTMLDialogElement !== 'function') return; // very old browsers keep plain links

  var css = '' +
    '.lb{position:fixed;inset:0;width:100vw;max-width:none;height:100dvh;max-height:none;margin:0;padding:0;border:0;background:rgba(10,10,11,.97);color:#f2f2ef;overflow:hidden}' +
    '.lb::backdrop{background:rgba(0,0,0,.6)}' +
    '.lb-bar{position:absolute;top:0;left:0;right:0;z-index:2;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px}' +
    '.lb-count{font-size:14px;color:#c9c9c4;font-variant-numeric:tabular-nums}' +
    '.lb-close{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 16px;border-radius:999px;border:1px solid rgba(255,255,255,.28);background:rgba(20,20,22,.85);color:#fff;font:600 15px/1 var(--sans,system-ui);cursor:pointer}' +
    '.lb-close:hover{background:#2a2a2e}' +
    '.lb-close kbd{font:500 12px/1 var(--sans,system-ui);border:1px solid rgba(255,255,255,.35);border-radius:4px;padding:3px 5px;color:#d7d7d2}' +
    '.lb-stage{position:absolute;inset:68px 16px 16px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px}' +
    '.lb-img{display:block;max-width:100%;max-height:calc(100% - 44px);object-fit:contain;border-radius:8px;background:#fff}' +
    '.lb-frame{display:block;width:min(1440px,100%);height:100%;border:0;border-radius:10px;background:#fff}' +
    '.lb-cap{margin:0;max-width:80ch;text-align:center;font-size:14px;line-height:1.45;color:#c9c9c4}' +
    '.lb-nav{position:absolute;top:50%;z-index:2;transform:translateY(-50%);width:48px;height:48px;border-radius:50%;border:1px solid rgba(255,255,255,.28);background:rgba(20,20,22,.85);color:#fff;font-size:26px;line-height:1;cursor:pointer}' +
    '.lb-nav:hover{background:#2a2a2e}.lb-prev{left:16px}.lb-next{right:16px}' +
    '.lb[data-mode="proto"] .lb-nav,.lb[data-mode="proto"] .lb-img,.lb[data-mode="proto"] .lb-cap,.lb[data-mode="img"] .lb-frame,.lb[data-single] .lb-nav{display:none}' +
    '.lb :focus-visible{outline:2px solid #8fbfff;outline-offset:2px}' +
    'html.lb-open{overflow:hidden}@media (hover:none){.lb-close kbd{display:none}}' +
    '@media (max-width:720px){.lb-stage{inset:64px 8px 8px}.lb-nav{top:auto;bottom:12px;transform:none}.lb[data-mode="img"] .lb-stage{bottom:72px}}';
  var style = document.createElement('style'); style.textContent = css; document.head.appendChild(style);

  var d = document.createElement('dialog');
  d.className = 'lb'; d.setAttribute('aria-label', 'Image viewer');
  d.innerHTML = '<div class="lb-bar"><span class="lb-count" aria-live="polite"></span>' +
    '<button class="lb-close" type="button" aria-label="Close viewer">Close <kbd aria-hidden="true">Esc</kbd></button></div>' +
    '<button class="lb-nav lb-prev" type="button" aria-label="Previous image">‹</button>' +
    '<button class="lb-nav lb-next" type="button" aria-label="Next image">›</button>' +
    '<div class="lb-stage"><img class="lb-img" alt=""><p class="lb-cap"></p><iframe class="lb-frame" title=""></iframe></div>';
  document.body.appendChild(d);
  var img = d.querySelector('.lb-img'), cap = d.querySelector('.lb-cap'), frame = d.querySelector('.lb-frame'),
      count = d.querySelector('.lb-count'), closeBtn = d.querySelector('.lb-close');
  var i = 0, opener = null;
  if (imgLinks.length < 2) d.setAttribute('data-single', '');

  function show(n) {
    i = (n + imgLinks.length) % imgLinks.length;
    var a = imgLinks[i], inner = a.querySelector('img'), fig = a.closest('figure'), fc = fig && fig.querySelector('figcaption');
    img.src = a.getAttribute('href');
    img.alt = inner ? inner.alt : '';
    cap.textContent = fc ? fc.textContent : (inner ? inner.alt : '');
    count.textContent = imgLinks.length > 1 ? 'Image ' + (i + 1) + ' of ' + imgLinks.length : '';
  }
  function open(mode, from) {
    opener = from; d.setAttribute('data-mode', mode);
    d.setAttribute('aria-label', mode === 'proto' ? 'Prototype viewer' : 'Image viewer');
    document.documentElement.classList.add('lb-open');
    if (!d.open) d.showModal();
    closeBtn.focus();
  }
  function close() { if (d.open) d.close(); }
  d.addEventListener('close', function () {
    document.documentElement.classList.remove('lb-open');
    frame.src = 'about:blank'; img.removeAttribute('src');
    if (opener && opener.focus) opener.focus();
  });

  imgLinks.forEach(function (a, n) {
    a.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; // let people open in a new tab
      e.preventDefault(); show(n); open('img', a);
    });
  });
  Array.prototype.forEach.call(protoLinks, function (a) {
    a.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      frame.title = a.getAttribute('data-proto') || 'Prototype';
      frame.src = a.href; count.textContent = frame.title; open('proto', a);
    });
  });

  closeBtn.addEventListener('click', close);
  d.querySelector('.lb-prev').addEventListener('click', function () { show(i - 1); });
  d.querySelector('.lb-next').addEventListener('click', function () { show(i + 1); });
  // Click on the dark area around the image closes the viewer.
  d.addEventListener('click', function (e) { if (e.target === d || e.target.classList.contains('lb-stage')) close(); });
  d.addEventListener('keydown', function (e) {
    if (d.getAttribute('data-mode') !== 'img' || imgLinks.length < 2) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); show(i + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(i - 1); }
  });
  // Esc pressed inside an open prototype: the prototype asks the page to close the viewer.
  window.addEventListener('message', function (e) {
    if (e.data !== 'close-viewer' || !d.open) return;
    if (e.origin === location.origin || e.origin === 'https://jgrant29.github.io') close();
  });
})();
