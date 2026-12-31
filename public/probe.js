(function () {
  if (!/[?&]probe/.test(location.search)) return;
  var sty = document.createElement('style'); document.head.appendChild(sty);
  var V = [
    ['as-is', '', ''],
    ['no glass', '*,*::before,*::after{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}', ''],
    ['no page tone', '', 'tone'],
    ['no img filter', 'img{filter:none!important;mask-image:none!important;-webkit-mask-image:none!important}', ''],
    ['no scroll anim', '*{animation-timeline:auto!important}.lx-people *,[data-lx-rv],.uc *{animation:none!important}', ''],
    ['no crowd', '.tc-f{display:none!important}', ''],
    ['no video', '.lx-hero video{display:none!important}', ''],
    ['no glass+tone', '*,*::before,*::after{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}', 'tone'],
    ['as-is again', '', '']
  ];
  var out = document.createElement('pre'); out.id = 'probe'; out.setAttribute('role', 'log'); out.style.cssText = 'position:fixed;inset:auto auto 0 0;z-index:99999;background:#fff;color:#000;font:12px/1.4 monospace;padding:8px;margin:0;direction:ltr;contain:strict;width:640px;height:220px'; 
  var rows = [];
  function run(step, speed, done) {
    window.__probeOff = step[2]; sty.textContent = step[1];
    document.documentElement.style.scrollBehavior = 'auto'; window.scrollTo(0, 0);
    setTimeout(function () {
      var max = document.documentElement.scrollHeight - innerHeight, y = 0, d = 1, last = 0, dt = [], busy = [], t0 = performance.now(), ch = new MessageChannel(), s = 0;
      ch.port1.onmessage = function () { busy.push(performance.now() - s); };
      requestAnimationFrame(function f(t) {
        if (last) dt.push(t - last); last = t;
        y += speed * d; if (y > max) d = -1; if (y < 0) y = 0; window.scrollTo(0, y);
        s = performance.now(); ch.port2.postMessage(0);
        if (performance.now() - t0 < 3600) requestAnimationFrame(f); else {
          var q = function (a, p) { a = a.slice().sort(function (x, z) { return x - z; }); return a[Math.floor((a.length - 1) * p)] || 0; };
          rows.push(step[0] + ' v' + speed + ' | fps ' + (1000 * dt.length / dt.reduce(function (a, b) { return a + b; }, 0)).toFixed(0) + ' | frame p95 ' + q(dt, .95).toFixed(0) + ' max ' + q(dt, 1).toFixed(0) + ' | main p50 ' + q(busy, .5).toFixed(1) + ' p95 ' + q(busy, .95).toFixed(1) + ' max ' + q(busy, 1).toFixed(0));
          done();
        }
      });
    }, 500);
  }
  window.addEventListener('load', function () { setTimeout(function () {
    var i = 0; (function next() { if (i >= V.length) { sty.textContent = ''; window.__probeOff = ''; out.textContent = 'h ' + document.documentElement.scrollHeight + ' nodes ' + document.querySelectorAll('*').length + '\n' + rows.join('\n') + '\nPROBE DONE'; document.body.appendChild(out); return; } run(V[i++], 28, next); })();
  }, 2500); });
})();
