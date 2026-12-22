// من وين جا الزائر: أول صفحة يدخلها تحفظ المصدر لين يقفل التبويب، ونموذج التسجيل يرسله مع الطلب.
// رابط عليه ?from=x يغلب. الروابط الجاهزة لكل حساب في docs/JOIN.md.
(function () {
  try {
    var q = new URLSearchParams(location.search).get('from');
    if (!q && sessionStorage.getItem('fic-from')) return;
    var h = document.referrer ? new URL(document.referrer).hostname : '';
    var m = [['x', /(^|\.)(x|twitter)\.com$|^t\.co$/], ['instagram', /instagram\.com$/], ['tiktok', /tiktok\.com$/], ['linkedin', /linkedin\.com$|^lnkd\.in$/], ['whatsapp', /whatsapp\.com$|^wa\.me$/], ['telegram', /telegram\.org$|^t\.me$/], ['google', /(^|\.)google\./]];
    var by = m.filter(function (x) { return x[1].test(h); })[0];
    sessionStorage.setItem('fic-from', q ? q.toLowerCase().slice(0, 20) : by ? by[0] : !h || h === location.hostname ? 'direct' : 'other');
  } catch (e) {}
})();
