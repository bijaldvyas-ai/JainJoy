/* JainJoy iPhone app: phone reminders for Aatham, Chaudas and other Parva Tithi days.
   Runs only inside the installed app (Capacitor). At 7 pm on the evening before each
   restricted day in the next 60 days, the phone shows a reminder, even when the app is closed.
   Reminders are rebuilt every time the app opens or comes back to the screen, so they follow
   the user's city, tradition and language. */
(function () {
  'use strict';
  var C = window.Capacitor;
  if (!C || !C.isNativePlatform || !C.isNativePlatform()) return;
  var LN = C.registerPlugin('LocalNotifications');
  var DAYS = 60, HOUR = 19, busy = false;

  // The iPhone web view has no browser notifications. This stand-in lets the app's own
  // "Evening reminder" button ask for phone notification permission instead.
  if (!window.Notification) {
    var perm = 'default';
    var N = function () {}; // the 7 pm reminders are scheduled by the phone below
    Object.defineProperty(N, 'permission', {get: function () { return perm; }});
    N.requestPermission = function () {
      return LN.requestPermissions().then(function (st) { perm = st.display === 'granted' ? 'granted' : 'denied'; if (perm === 'granted') setTimeout(schedule, 300); return perm; });
    };
    window.Notification = N;
    LN.checkPermissions().then(function (st) { perm = st.display === 'granted' ? 'granted' : (st.display === 'denied' ? 'denied' : 'default'); }).catch(function () {});
  }

  function ready() { return window.JJ && JJ.app && JJ.app.profile && JJ.dayRules && JJ.addDays; }
  function tr(k) { try { var s = JJ.app.t(k); return s && s !== k ? s : null; } catch (e) { return null; } }
  function label(p, r) {
    if (r.parva) return r.parvaKeys.map(function (x) { return tr(x) || x; }).join(', ') + ' – ' + (tr('parva_no_veg') || 'no green vegetables');
    return (tr(p.aatham ? 'aatham' : 'chaudas') || (p.aatham ? 'Aatham' : 'Chaudas')) + ' – ' + (tr('pr_leafy') || 'no leafy vegetables');
  }
  function idOf(iso) { return +iso.replace(/-/g, '').slice(2); } // e.g. 2026-12-24 -> 261224

  function schedule() {
    if (busy || !ready()) return;
    busy = true;
    var P = JJ.app.profile;
    LN.checkPermissions().then(function (st) {
      return st.display === 'granted' ? st : LN.requestPermissions();
    }).then(function (st) {
      if (st.display !== 'granted') return null;
      return LN.getPending().then(function (pend) {
        var old = (pend.notifications || []).map(function (n) { return {id: n.id}; });
        return old.length ? LN.cancel({notifications: old}) : null;
      }).then(function () {
        var td = JJ.app.today(), list = [], now = Date.now(), tomorrowWord = tr('tomorrow') || 'Tomorrow';
        for (var k = 1; k <= DAYS; k++) {
          var d = JJ.addDays(td, k), p = JJ.app.pan(d), r = JJ.dayRules(p, P);
          if (!r.parva && !r.noLeafy) continue;
          var eve = JJ.addDays(d, -1).split('-');
          var at = new Date(+eve[0], +eve[1] - 1, +eve[2], HOUR, 0, 0);
          if (at.getTime() <= now) continue;
          list.push({id: idOf(d), title: tomorrowWord + ': ' + label(p, r), body: 'JainJoy – ' + (tr('plan_ready') || 'your Jain menu for tomorrow is ready.'),
            schedule: {at: at, allowWhileIdle: true}, extra: {date: d}});
        }
        return list.length ? LN.schedule({notifications: list}) : null;
      });
    }).catch(function () {}).then(function () { busy = false; });
  }

  // wait for the app to load the profile, then schedule; repeat when the app returns to the screen
  var tries = 0, timer = setInterval(function () { if (ready() || ++tries > 120) { clearInterval(timer); schedule(); } }, 1000);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') setTimeout(schedule, 1500); });
  // tapping a reminder opens the app on today's menu
  try { LN.addListener('localNotificationActionPerformed', function () { try { location.hash = ''; JJ.app.render(); } catch (e) {} }); } catch (e) {}
})();
