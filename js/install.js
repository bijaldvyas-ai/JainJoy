/* JainJoy install sheet: on phones and tablets, once the menu is on screen, invite the visitor to add JainJoy
   to the home screen. Android/Chrome: one tap opens the system install dialog. iPhone/iPad: shows the two Safari steps.
   Never shown inside the installed app, never again once installed, and "Not now" waits a few days before asking again. */
(function (JJ) {
'use strict';
var KEY = 'jainjoy.installed', SNOOZE = 'jainjoy.installSnooze', DAYS = 3;
var evt = null, shown = false;
function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
var standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
var nativeApp = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()); // the iPhone App Store app
if (standalone || nativeApp) { set(KEY, '1'); return; }
var ua = navigator.userAgent || '';
var chromeIOS = /CriOS|FxiOS|EdgiOS/.test(navigator.userAgent || '');
var ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
var mobile = ios || /Android|Mobi|Tablet/i.test(ua) || (window.matchMedia && matchMedia('(pointer: coarse)').matches);
function lang() { var l = document.documentElement.lang || get('jainjoy.lang') || 'en'; return /^(hi|gu)$/.test(l) ? l : 'en'; }
function t(k) { var I = JJ.I18N || {}; return (I[lang()] && I[lang()][k]) || (I.en && I.en[k]) || k; }
function blocked() { if (get(KEY) === '1') return true; var s = +get(SNOOZE) || 0; return s > Date.now(); }

window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); evt = e; JJ.installEvt = e; wait(); });
window.addEventListener('appinstalled', function () { set(KEY, '1'); close(); });

var CSS = '.jj-ins-bg{position:fixed;inset:0;background:rgba(32,20,44,.45);z-index:9998;opacity:0;transition:opacity .25s}' +
'.jj-ins-bg.on{opacity:1}' +
'.jj-ins{position:fixed;left:0;right:0;bottom:0;z-index:9999;margin:0 auto;max-width:480px;background:linear-gradient(180deg,#fff 0,#fff6f9 100%);border-radius:28px 28px 0 0;padding:12px 22px calc(22px + env(safe-area-inset-bottom));box-shadow:0 -18px 50px rgba(120,20,60,.25);transform:translateY(105%);transition:transform .38s cubic-bezier(.2,.9,.25,1.05);font-family:inherit;color:#2a2340;text-align:center}' +
'.jj-ins.on{transform:none}' +
'.jj-ins .grab{width:44px;height:5px;border-radius:9px;background:#e6dbe5;margin:0 auto 16px}' +
'.jj-ins .ico{width:84px;height:84px;border-radius:22px;display:block;margin:0 auto 12px;box-shadow:0 10px 24px rgba(229,25,91,.28),0 0 0 1px rgba(0,0,0,.04)}' +
'.jj-ins h2{margin:0 0 6px;font-size:23px;font-weight:800;letter-spacing:-.01em}' +
'.jj-ins h2 em{font-style:normal;color:#e5195b}' +
'.jj-ins p.sub{margin:0 auto 14px;font-size:14.5px;line-height:1.5;color:#5d5670;max-width:34ch}' +
'.jj-ins .pts{display:flex;justify-content:center;flex-wrap:wrap;gap:6px;margin:0 0 18px;padding:0;list-style:none}' +
'.jj-ins .pts li{font-size:12.5px;font-weight:700;padding:6px 11px;border-radius:999px;background:#fde4ec;color:#b3124a}' +
'.jj-ins .go{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;border:0;border-radius:16px;padding:15px;font:inherit;font-size:17px;font-weight:800;color:#fff;background:linear-gradient(135deg,#ff4f8b,#e5195b 55%,#c80f4c);box-shadow:0 10px 22px rgba(229,25,91,.35);cursor:pointer}' +
'.jj-ins .later{display:block;width:100%;margin-top:6px;border:0;background:none;padding:12px;font:inherit;font-size:14.5px;font-weight:700;color:#7b7390;cursor:pointer}' +
'.jj-ins .jj-steps{text-align:left;margin:0 0 16px;padding:0;list-style:none;display:grid;gap:8px}' +
'.jj-ins .jj-steps li{display:flex;align-items:center;gap:12px;background:#fff;border:1px solid #f1e4ec;border-radius:14px;padding:11px 13px;font-size:14.5px;line-height:1.4}' +
'.jj-ins .jj-steps b.n{flex:none;width:26px;height:26px;min-height:26px;max-height:26px;line-height:1;overflow:hidden;border-radius:50%;display:grid;place-items:center;background:#e5195b;color:#fff;font-size:13px}' +
'.jj-ins .jj-steps svg{width:20px;height:20px;vertical-align:-4px;stroke:#0a7aff;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}' +
'.jj-ins button:focus-visible{outline:3px solid #0a7aff;outline-offset:2px}' +
'@media (prefers-reduced-motion: reduce){.jj-ins,.jj-ins-bg{transition:none}}';
var SHARE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5"/><path d="M6 11H5v9h14v-9h-1"/></svg>';
var ADD = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/></svg>';
var bg, el;

function open(force) {
  if (document.querySelector('.jj-ins')) return;
  if (!force && (shown || blocked())) return;
  if (!ios && !evt) return;
  shown = true;
  if (!document.getElementById('jj-ins-css')) { var s = document.createElement('style'); s.id = 'jj-ins-css'; s.textContent = CSS; document.head.appendChild(s); }
  bg = document.createElement('div'); bg.className = 'jj-ins-bg';
  el = document.createElement('div'); el.className = 'jj-ins'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'jj-ins-h');
  var head = '<div class="grab"></div><img class="ico" src="icon-192.png" alt="" width="84" height="84">' +
    '<h2 id="jj-ins-h">' + t('ins_title') + '</h2><p class="sub">' + t('ins_sub') + '</p>';
  var body = ios
    ? '<ol class="jj-steps"><li><b class="n">1</b><span>' + t(chromeIOS ? 'ins_ios1c' : 'ins_ios1').split('{icon}').join(SHARE) + '</span></li>' +
      '<li><b class="n">2</b><span>' + t('ins_ios2').split('{icon}').join(ADD) + '</span></li>' +
      '<li><b class="n">3</b><span>' + t('ins_ios3') + '</span></li></ol>' +
      '<button class="go" data-i="done">' + t('ins_done') + '</button>'
    : '<ul class="pts"><li>' + t('ins_p1') + '</li><li>' + t('ins_p2') + '</li><li>' + t('ins_p3') + '</li></ul>' +
      '<button class="go" data-i="go"><span aria-hidden="true">📲</span>' + t('ins_btn') + '</button>';
  el.innerHTML = head + body + '<button class="later" data-i="later">' + t('ins_later') + '</button>';
  document.body.appendChild(bg); document.body.appendChild(el);
  requestAnimationFrame(function () { requestAnimationFrame(function () { bg.classList.add('on'); el.classList.add('on'); }); });
  el.querySelector('.go').focus({preventScroll: true});
  bg.addEventListener('click', later);
  el.addEventListener('click', function (e) {
    var b = e.target.closest('[data-i]'); if (!b) return;
    var a = b.getAttribute('data-i');
    if (a === 'later') later();
    else if (a === 'done') { set(KEY, '1'); close(); placeBtn(); }
    else if (a === 'go' && evt) {
      var ev = evt; evt = null; JJ.installEvt = null;
      ev.prompt();
      ev.userChoice.then(function (c) { if (c && c.outcome === 'accepted') set(KEY, '1'); else snooze(); close(); placeBtn(); }, close);
    }
  });
  document.addEventListener('keydown', esc);
}
function esc(e) { if (e.key === 'Escape') later(); }
function snooze() { set(SNOOZE, String(Date.now() + DAYS * 864e5)); }
function later() { snooze(); close(); }
function close() {
  document.removeEventListener('keydown', esc);
  if (!el) return;
  el.classList.remove('on'); bg.classList.remove('on');
  var a = el, b = bg; el = bg = null;
  setTimeout(function () { a.remove(); b.remove(); }, 400);
}
/* Wait until the visitor has finished setup and today's menu is showing, then give them a few seconds with it. */
var timer = null;
function wait() {
  if (!mobile || blocked() || shown || timer) return;
  if (!ios && !evt) return;
  timer = setInterval(function () {
    if (document.querySelector('.appbar') && !document.querySelector('.scrim')) {
      clearInterval(timer); setTimeout(open, 4000);
    }
  }, 1000);
}

/* Install button kept on the Today screen, above "Share on WhatsApp", until JainJoy is installed. */
function canInstall() { return get(KEY) !== '1' && (ios || !!evt); }
var BTN_CSS = '.jj-stack{display:flex;flex-direction:column;align-items:stretch;gap:6px}' +
  '.jj-inst{display:inline-flex;align-items:center;justify-content:center;gap:6px;white-space:nowrap;padding:7px 12px;border-radius:999px;font:inherit;font-size:13px;font-weight:800;color:#fff;border:0;cursor:pointer;background:linear-gradient(135deg,#ff4f8b,#e5195b 60%,#c80f4c);box-shadow:0 3px 10px rgba(229,25,91,.3)}' +
  '.jj-inst svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}' +
  '.jj-inst:focus-visible{outline:3px solid #0a7aff;outline-offset:2px}';
var DL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7.5 10.5 12 15l4.5-4.5"/><path d="M5 19h14"/></svg>';
function placeBtn() {
  var wa = document.querySelector('.greet-row > [data-a="wa"], .greet-row .jj-stack [data-a="wa"]');
  var have = document.querySelector('.jj-inst');
  if (!canInstall()) { if (have) { var st = have.parentNode; if (st && st.classList.contains('jj-stack') && wa) st.parentNode.replaceChild(wa, st); else have.remove(); } return; }
  if (!wa || have) return;
  if (!document.getElementById('jj-inst-css')) { var c = document.createElement('style'); c.id = 'jj-inst-css'; c.textContent = BTN_CSS; document.head.appendChild(c); }
  var stack = document.createElement('div'); stack.className = 'jj-stack';
  var b = document.createElement('button'); b.type = 'button'; b.className = 'jj-inst'; b.innerHTML = DL + '<span>' + t('install_app') + '</span>';
  b.addEventListener('click', function (e) {
    e.stopPropagation();
    if (evt) { var ev = evt; evt = null; JJ.installEvt = null; ev.prompt(); ev.userChoice.then(function (c) { if (c && c.outcome === 'accepted') set(KEY, '1'); placeBtn(); }); }
    else open(true);
  });
  wa.parentNode.insertBefore(stack, wa); stack.appendChild(b); stack.appendChild(wa);
}
var root = document.getElementById('app');
if (root && window.MutationObserver) new MutationObserver(function () { placeBtn(); }).observe(root, {childList: true, subtree: true});
window.addEventListener('beforeinstallprompt', function () { setTimeout(placeBtn, 0); });
window.addEventListener('appinstalled', function () { setTimeout(placeBtn, 0); });
if (ios) { if (document.readyState === 'complete') wait(); else window.addEventListener('load', wait); }
})(window.JJ = window.JJ || {});
