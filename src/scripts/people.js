// نافذة الشخص (PeopleDialog.astro): أي زر data-pp-open يفتحها، والأسهم تتنقل داخل نفس المجموعة، وEsc أو الزر يقفلها ويرجع التركيز للبطاقة.
(function () {
  var dlg = document.querySelector('[data-pp-dlg]');
  if (!dlg || !dlg.showModal) return;
  var all = [].slice.call(dlg.querySelectorAll('.pp-p')), box = dlg.querySelector('[data-pp-in]'), nav = dlg.querySelector('[data-pp-nav]'), at = 0, opener = null;
  function same() { var g = all[at].getAttribute('data-pp-g'); return all.filter(function (p) { return p.getAttribute('data-pp-g') === g; }); }
  function show(i) {
    at = i;
    all.forEach(function (p, k) { p.hidden = k !== at; });
    dlg.removeAttribute('aria-label');
    dlg.setAttribute('aria-labelledby', all[at].getAttribute('aria-labelledby'));
    nav.hidden = same().length < 2;
    box.scrollTop = 0;
    fit();
  }
  // النص الطويل ينزل بلوحة المفاتيح: الصندوق ياخذ التركيز فقط لما يكون فيه شي تحت
  function fit() { if (box.scrollHeight > box.clientHeight + 1) box.tabIndex = 0; else box.removeAttribute('tabindex'); }
  function step(d) { var s = same(); if (s.length > 1) show(all.indexOf(s[(s.indexOf(all[at]) + d + s.length) % s.length])); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-pp-open]');
    if (!b) return;
    opener = b; dlg.showModal(); show(+b.getAttribute('data-pp-open'));
    dlg.querySelector('[data-pp-close]').focus();
  });
  dlg.addEventListener('click', function (e) {
    var go = e.target.closest('[data-pp-go]');
    if (go) step(+go.getAttribute('data-pp-go'));
    else if (e.target === dlg || e.target.closest('[data-pp-close]')) dlg.close();
  });
  dlg.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    step((e.key === 'ArrowLeft') === (getComputedStyle(dlg).direction === 'rtl') ? 1 : -1);
  });
  dlg.addEventListener('close', function () { if (opener) opener.focus(); });
  window.addEventListener('resize', function () { if (dlg.open) fit(); });
})();
