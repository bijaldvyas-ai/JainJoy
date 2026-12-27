/* JainJoy iPhone app: App Store ratings.
   1) After the app has been opened on 5 different days, iPhone's own star-rating box is shown once
      (Apple's official in-app review; iOS itself decides whether to show it and allows at most 3 a year).
   2) Profile gets a "Rate JainJoy" row that opens the App Store review page any time.
   Runs only inside the installed app (Capacitor). */
(function () {
  'use strict';
  var C = window.Capacitor;
  if (!C || !C.isNativePlatform || !C.isNativePlatform()) return;
  var IAR = C.registerPlugin('InAppReview');
  var STORE = 'itms-apps://apps.apple.com/app/id6849743778?action=write-review';
  var K_DAYS = 'jainjoy.openDays', K_ASKED = 'jainjoy.reviewAsked';
  var NEED_DAYS = 5, AGAIN_AFTER_DAYS = 120;

  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function today() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }

  function noteOpen() {
    var days = (get(K_DAYS) || '').split(',').filter(Boolean), t = today();
    if (days.indexOf(t) < 0) { days.push(t); if (days.length > 30) days = days.slice(-30); set(K_DAYS, days.join(',')); }
    return days.length;
  }
  function maybeAsk() {
    var n = noteOpen(), asked = +(get(K_ASKED) || 0);
    if (n < NEED_DAYS) return;
    if (asked && Date.now() - asked < AGAIN_AFTER_DAYS * 864e5) return;
    // wait until the person has seen today's menu, never in the middle of first setup
    setTimeout(function () {
      if (!window.JJ || !JJ.app || !JJ.app.profile) return;
      set(K_ASKED, String(Date.now()));
      IAR.requestReview().catch(function () {});
    }, 6000);
  }

  var LABEL = {
    en: ['Rate JainJoy', 'Enjoying the app? Give it stars on the App Store'],
    hi: ['जैनजॉय को रेटिंग दें', 'ऐप पसंद आया? App Store पर स्टार दें'],
    gu: ['જૈનજોયને રેટિંગ આપો', 'એપ ગમી? App Store પર સ્ટાર આપો']
  };
  function lang() {
    var l = document.documentElement.lang || 'en'; return LABEL[l] ? l : 'en';
  }
  // add the row to Profile, just after "Food glossary"
  function addRow() {
    var g = document.querySelector('.list .lrow[data-v="glossary"]');
    if (!g || document.getElementById('jj-rate')) return;
    var L = LABEL[lang()], b = document.createElement('button');
    b.className = 'lrow'; b.id = 'jj-rate'; b.type = 'button';
    b.innerHTML = '<span class="ficon" style="font-size:18px">⭐</span><span class="mtxt grow"><b></b><small></small></span>';
    b.querySelector('b').textContent = L[0]; b.querySelector('small').textContent = L[1];
    var chev = g.querySelector('.chev'); if (chev) b.appendChild(chev.cloneNode(true));
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); window.location.href = STORE; });
    g.parentNode.insertBefore(b, g.nextSibling);
  }

  function start() {
    maybeAsk();
    new MutationObserver(addRow).observe(document.body, {childList: true, subtree: true});
    addRow();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  document.addEventListener('visibilitychange', function () { if (!document.hidden) maybeAsk(); });
})();
