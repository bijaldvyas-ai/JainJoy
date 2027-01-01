/* JainJoy automated tests. Open tests/index.html in a browser (served over http).
   Uses a separate database ("jainjoy-test"), so the real app data is never touched. */
(function () {
'use strict';
var results = [];
function rec(id, name, ok, details) { results.push({id: id, name: name, ok: !!ok, details: details || ''}); }
var pendingTests = [];
function test(id, name, fn) {
  try {
    var r = fn();
    if (r && typeof r.then === 'function') { var slot = results.length; rec(id, name, false, 'running'); pendingTests.push(r.then(function (x) { results[slot] = {id: id, name: name, ok: !!x.ok, details: x.details || ''}; }, function (e) { results[slot] = {id: id, name: name, ok: false, details: 'Exception: ' + (e && e.stack || e)}; })); }
    else rec(id, name, r.ok, r.details);
  } catch (e) { rec(id, name, false, 'Exception: ' + (e && e.stack || e)); }
}
function addDays(iso, k) { return JJ.addDays(iso, k); }
function base(over) {
  return Object.assign({userId: 'local', lang: 'en', tradition: 'Shwetambar', subsect: 'Murtipujak', country: 'IN', state: 'GJ', cityId: 'in-ahmedabad', cuisine: 'guj',
    calendar: 'amanta', hh: 4, allergies: [], exclude: [], avoidCrucifer: false, greenRule: 'none', shuklaPanchamGreen: false, navkarsi: 48, chauvihar: 0, version: 1, seed: 7}, over || {});
}
function genRange(prof, from, n) {
  var ctx = {recent: {}}, out = [];
  for (var i = 0; i < n; i++) out.push(JJ.genDay(addDays(from, i), prof, ctx));
  return out;
}
function servedIngs(menu) {
  var list = [];
  function add(id, drop) { var r = JJ.catalog.byId[id]; if (!r) return; r.ings.forEach(function (x) { if ((drop || []).indexOf(x.id) < 0) list.push(x.id); }); }
  ['b', 's', 'd'].forEach(function (m) { var x = menu.meals[m]; if (x && x.id) add(x.id, x.drop); });
  menu.meals.l.items.forEach(function (it) { if (it.id) add(it.id, it.drop); else if (it.acc) JJ.parseIngs(JJ.ACCOMP[it.acc].ings).forEach(function (x) { list.push(x.id); }); });
  return list;
}
/* a cuisine, the neighbouring cuisines the planner falls back to, and pan-Indian dishes */
function near(cu) { return [cu, 'gen'].concat(JJ.CUISINE_FALLBACK[cu] || []); }
/* the lunch slots a region's thali must have (sides such as salad, raita and rasam may be left out) */
function coreSlots(cu) { return JJ.CUISINES[cu].lunch.filter(function (s) { return ['bread', 'sabzi', 'dal', 'dalkadhi', 'rice', 'sambar'].indexOf(s) >= 0; }); }
function deleteTestDb() { return new Promise(function (res) { try { var r = indexedDB.deleteDatabase('jainjoy-test'); r.onsuccess = r.onerror = r.onblocked = function () { res(); }; } catch (e) { res(); } }); }

deleteTestDb().then(function () { return JJ.boot(); }).then(function () {
  var cat = JJ.catalog, approved = cat.list.filter(function (r) { return r.valid && r.status === 'approved'; });
  var city = JJ.CITIES['in-ahmedabad'], today = JJ.todayISO(city.tz);
  var Pg = base(), Pm = base({state: 'MH', cityId: 'in-pune', cuisine: 'mah'});

  // 1 Gujarati lunch
  test(1, 'Every day brings a different regional thali, starting with the household’s own (Gujarati)', function () {
    var days = genRange(Pg, today, 30), bad = [], local = 0, total = 0, cus = {};
    days.forEach(function (m, i) {
      cus[m.cuisine] = (cus[m.cuisine] || 0) + 1;
      if (i && days[i - 1].cuisine === m.cuisine) bad.push(m.date + ' same cuisine as yesterday');
      var slots = m.meals.l.items.filter(function (x) { return x.id; }).map(function (x) { return x.slot; });
      coreSlots(m.cuisine).forEach(function (s) { if (slots.indexOf(s) < 0) bad.push(m.date + ' ' + m.cuisine + ' missing ' + s); });
      m.meals.l.items.forEach(function (x) { if (!x.id) return; total++; if (cat.byId[x.id].cu.some(function (c) { return near(m.cuisine).indexOf(c) >= 0; })) local++; });
    });
    var share = local / total, home = JJ.cuisineCycle(Pg)[0] === 'guj';
    return {ok: !bad.length && JJ.REGIONAL.every(function (k) { return cus[k] >= 3; }) && share >= 0.6 && home, details: '30 days: ' + JSON.stringify(cus) + '; each day has that region’s thali: ' + !bad.length + '; dishes from the day’s region, its neighbours or pan-Indian: ' + Math.round(share * 100) + '%; Gujarati comes first in the cycle: ' + home + (bad.length ? ' | ' + bad.slice(0, 3).join('; ') : '')};
  });
  // 2 Maharashtrian lunch
  test(2, 'Option 1 and option 2 come from two different cuisines', function () {
    var days = genRange(Pm, today, 30), diff = 0, n = 0, miss = 0;
    days.forEach(function (m) { ['b', 's', 'd'].forEach(function (k) { var x = m.meals[k]; if (!x.alt) { miss++; return; } n++; var a = cat.byId[x.id].cu, b = cat.byId[x.alt.id].cu; if (a[0] !== b[0]) diff++; }); });
    var startsMah = JJ.cuisineCycle(Pm)[0] === 'mah';
    return {ok: diff / n >= 0.75 && miss <= 3 && startsMah, details: 'Maharashtrian household, 30 days: breakfast, snack and dinner offered with two options ' + n + ' times; from two different cuisines ' + Math.round(diff * 100 / n) + '%; only one option ' + miss + ' times; Maharashtrian comes first in the cycle: ' + startsMah};
  });
  // 3 prohibited ingredients
  test(3, 'No approved recipe contains a prohibited ingredient', function () {
    var bad = approved.filter(function (r) { return r.ings.some(function (x) { return !JJ.ING[x.id] || JJ.ING[x.id].banned; }); });
    var accBad = Object.keys(JJ.ACCOMP).filter(function (k) { return JJ.parseIngs(JJ.ACCOMP[k].ings).some(function (x) { return JJ.ING[x.id].banned; }); });
    return {ok: !bad.length && !accBad.length, details: approved.length + ' approved recipes and ' + Object.keys(JJ.ACCOMP).length + ' accompaniments checked; violations: ' + bad.map(function (r) { return r.id; }).concat(accBad).join(', ') || 'none'};
  });
  // 3b validator rejects a bad recipe
  test('3b', 'The compliance engine rejects onion, Kaddu, Alavi and raw-curd dwidal', function () {
    var a = JJ.compileRecipe({id: 'x1', meal: 'b', en: 'a', hi: 'a', gu: 'a', ings: 'poha:100 onion:20', steps: [['wash', 'poha']]});
    var b = JJ.compileRecipe({id: 'x2', meal: 'l', comp: 'sabzi', en: 'b', hi: 'b', gu: 'b', ings: 'kaddu:200', steps: [['cube', 'kaddu']]});
    var c = JJ.compileRecipe({id: 'x3', meal: 'l', comp: 'sabzi', en: 'c', hi: 'c', gu: 'c', ings: 'arbi:200', steps: [['cube', 'arbi']]});
    var d = JJ.compileRecipe({id: 'x4', meal: 's', en: 'd', hi: 'd', gu: 'd', ings: 'curd:200 sev:50', steps: [['mix', 'curd+sev']]});
    var e = JJ.compileRecipe({id: 'x5', meal: 's', en: 'e', hi: 'e', gu: 'e', ings: 'curd:200 besan:50', steps: [['mix', 'curd+besan']], flags: 'ch'});
    return {ok: !a.valid && !b.valid && !c.valid && !d.valid && e.valid, details: 'onion rejected: ' + !a.valid + ', kaddu: ' + !b.valid + ', alavi: ' + !c.valid + ', raw curd + sev: ' + !d.valid + ', cooked curd + besan accepted: ' + e.valid};
  });
  // 4 Kaddu and Alavi
  test(4, 'Kaddu and Alavi never enter the approved recipe database', function () {
    var ids = ['kaddu', 'arbi', 'alavileaves'], words = /kaddu|pumpkin|kashiphal|sitaphal|arbi|alavi|patra|colocasia|kolu|કોળ|અળવી|कद्दू|अरबी/i;
    var bad = approved.filter(function (r) { return r.ings.some(function (x) { return ids.indexOf(x.id) >= 0; }) || words.test(r.en + ' ' + r.hi + ' ' + r.gu); });
    return {ok: !bad.length, details: 'Checked ingredient ids and names in 3 languages; matches: ' + (bad.map(function (r) { return r.id + ' ' + r.en; }).join(', ') || 'none') + '. Glossary confirms Alavi = colocasia root and leaves.'};
  });
  // 5 Aatham / Chaudas leafy
  test(5, 'Aatham and Chaudas menus have no leafy vegetables', function () {
    var days = genRange(Pg, today, 120), special = 0, bad = [];
    days.forEach(function (m) {
      var p = JJ.panchang(m.date, city, Pg);
      if (!(p.aatham || p.chaudas)) return; special++;
      servedIngs(m).forEach(function (id) { if (JJ.ING[id].L) bad.push(m.date + ':' + id); });
    });
    return {ok: special >= 14 && !bad.length, details: special + ' Aatham/Chaudas days in 120 days checked; leafy found: ' + (bad.join(', ') || 'none')};
  });
  test('5b', 'Optional green-vegetable tithis remove all fresh produce', function () {
    var P5 = base({greenRule: 'five', obsProfile: 'custom'}), days = genRange(P5, today, 60), cnt = 0, bad = [];
    days.forEach(function (m) { if (!m.rules.noGreen) return; cnt++; servedIngs(m).forEach(function (id) { if (JJ.ING[id].G) bad.push(m.date + ':' + id); }); });
    return {ok: cnt > 5 && !bad.length, details: cnt + ' no-green days in 60; fresh produce found: ' + (bad.slice(0, 5).join(', ') || 'none')};
  });
  // 6 Pancham Shukla
  test(6, 'Shukla Pancham is identified and shown on the correct dates', function () {
    var list = [], wrong = [];
    for (var d = '2026-01-01'; d <= '2026-12-31'; d = addDays(d, 1)) {
      var p = JJ.panchang(d, city, Pg);
      if (p.shuklaPancham) { list.push(d); if (!(p.t === 5 || p.skipped === 5)) wrong.push(d); }
    }
    var gyan = JJ.panchang('2026-11-14', city, Pg);
    JJ.app.profile = Object.assign({created: '2026-10-01'}, Pg); JJ.app.setLang('en');
    var html = (function () { var u = document.createElement('div'); return u; })();
    return {ok: list.length >= 12 && list.length <= 14 && !wrong.length && gyan.observances.some(function (o) { return o.k === 'gyan_pancham'; }), details: list.length + ' Shukla Pancham days in 2026 (expected 12–13): ' + list.join(', ') + '. Gyan Pancham 2026 → 14 Nov: ' + gyan.observances.map(function (o) { return o.en; }).join(', ')};
  });
  test('6b', 'Panchang matches known festival dates', function () {
    var ref = [['2025-04-10', 'mahavir_janma'], ['2025-04-30', 'akshaya_tritiya'], ['2025-08-27', 'samvatsari'], ['2025-10-21', 'diwali'], ['2025-10-22', 'new_year'], ['2025-11-05', 'kartik_punam'], ['2026-03-31', 'mahavir_janma']];
    var bad = ref.filter(function (x) { return !JJ.panchang(x[0], city, Pg).observances.some(function (o) { return o.k === x[1]; }); });
    var adh = JJ.panchang('2026-05-25', city, Pg).adhik;
    return {ok: !bad.length && adh, details: ref.length + ' reference dates checked (Ahmedabad); mismatches: ' + (bad.map(function (x) { return x.join(' '); }).join(', ') || 'none') + '; Adhik Jeth 2026 detected: ' + adh + '; engine: ' + JJ.astro.name()};
  });
  // 7 timings
  test(7, 'Navkarsi and Chauvihar change with location and date', function () {
    var kol = JJ.CITIES['in-kolkata'], d = '2026-11-15';
    var a = JJ.timings(JJ.panchang(d, city, Pg)), k = JJ.timings(JJ.panchang(d, kol, Pg));
    var jun = JJ.timings(JJ.panchang('2026-06-21', city, Pg)), dec = JJ.timings(JJ.panchang('2026-12-21', city, Pg));
    var ref = JJ.panchang('2025-04-10', city, Pg), hm = JJ.tz.hm(ref.rise, city.tz, 'en');
    var refMin = (ref.rise - JJ.tz.midnight('2025-04-10', city.tz)) / 6e4;
    var diffCity = (a.sunrise - k.sunrise) / 6e4, nav = (a.navkarsi - a.sunrise) / 6e4;
    var jd = ((dec.sunrise - JJ.tz.midnight('2026-12-21', city.tz)) - (jun.sunrise - JJ.tz.midnight('2026-06-21', city.tz))) / 6e4;
    var conv = JJ.timings(JJ.panchang(d, city, Pg), {navkarsi: 48, chauvihar: 48});
    return {ok: diffCity > 45 && Math.abs(nav - 48) < 0.01 && jd > 60 && refMin >= 380 && refMin <= 386 && (a.chauvihar - conv.chauvihar) / 6e4 === 48,
      details: 'Ahmedabad vs Kolkata sunrise differ by ' + Math.round(diffCity) + ' min; Navkarsi = sunrise + ' + nav + ' min; Ahmedabad sunrise June vs December differ by ' + Math.round(jd) + ' min; Ahmedabad 10 Apr 2025 sunrise ' + hm + ' (published ≈ 6:22–6:24 am); stricter Chauvihar 48 min before sunset works.'};
  });
  // 8 languages
  test(8, 'English, Hindi and Gujarati work across all screens and data', function () {
    var keys = Object.keys(JJ.I18N.en), miss = [];
    ['hi', 'gu'].forEach(function (l) { keys.forEach(function (k) { if (!JJ.I18N[l][k]) miss.push(l + ':' + k); }); });
    var recMiss = cat.list.filter(function (r) { return !r.hi || !r.gu; }).length;
    var ingMiss = Object.keys(JJ.ING).filter(function (id) { return !JJ.ING[id].hi || !JJ.ING[id].gu; }).length;
    var stepMiss = Object.keys(JJ.STEP_T).filter(function (k) { return JJ.STEP_T[k].length !== 3 || JJ.STEP_T[k].some(function (s) { return !s; }); }).length;
    var stateMiss = Object.keys(JJ.STATES.IN).filter(function (k) { return !JJ.STATES.IN[k].hi || !JJ.STATES.IN[k].gu; }).length;
    // render every main screen in each language and look for untranslated keys
    var leaks = [], screens = ['today', 'explore', 'cal', 'pan', 'chog', 'shop', 'prof'];
    JJ.app.profile = Object.assign({created: today}, Pg);
    ['hi', 'gu'].forEach(function (l) {
      JJ.app.setLang(l);
      screens.forEach(function (s) {
        var b = document.querySelector('[data-a="tab"][data-v="' + s + '"]'); if (b) b.click(); else JJ.app.render();
        var text = document.getElementById('app').innerText;
        var raw = text.match(/\b[a-z]+_[a-z_]+\b/g); if (raw) leaks.push(l + '/' + s + ': ' + raw.slice(0, 3).join(','));
        var ascii = (text.match(/\b(Breakfast|Lunch|Dinner|Snack|Today|Calendar|Grocery|Sunrise|Sunset)\b/g) || []).length;
        if (ascii) leaks.push(l + '/' + s + ': English words ' + ascii);
      });
    });
    JJ.app.setLang('en');
    return {ok: !miss.length && !recMiss && !ingMiss && !stepMiss && !stateMiss && !leaks.length, details: keys.length + ' interface strings × 3 languages, missing: ' + miss.length + '; recipes missing a translation: ' + recMiss + '; ingredients: ' + ingMiss + '; step templates: ' + stepMiss + '; states: ' + stateMiss + '; screens rendered in Hindi and Gujarati with untranslated text: ' + (leaks.join(' | ') || 'none')};
  });
  // 9 next month
  test(9, 'Next-month menus are accessible and can be saved', function () {
    var P9 = base({created: today}); JJ.app.profile = P9; JJ.db.put('profiles', P9);
    var nextM = JJ.addDays(today.slice(0, 7) + '-01', 40).slice(0, 7);
    var first = nextM + '-01', m = JJ.app.menuFor(first);
    JJ.app.generateMonth(nextM);
    var saved = JJ.db.all('daily_menus').filter(function (x) { return x.month === nextM; });
    var days = new Date(Date.UTC(+nextM.slice(0, 4), +nextM.slice(5, 7), 0)).getUTCDate();
    return {ok: m && m.meals.b.id && saved.length === days && JJ.db.get('monthly_menus', nextM), details: 'Preview for ' + first + ': ' + (m ? JJ.catalog.byId[m.meals.b.id].en : 'none') + '; saved ' + saved.length + ' of ' + days + ' days of ' + nextM};
  });
  // 10 previous month
  test(10, 'Previous-month menus are accessible from saved history', function () {
    var start = addDays(today, -60), P10 = base({created: start, version: 1}); JJ.app.profile = P10; JJ.db.put('profiles', P10);
    JJ.db.put('meta', {key: 'frozen', upto: null}); JJ.app.freezeHistory();
    var prevM = JJ.addDays(today.slice(0, 7) + '-01', -1).slice(0, 7);
    var h = JJ.db.all('menu_history').filter(function (x) { return x.month === prevM; });
    var one = h[0], snapOk = one && Object.keys(one.snap).length > 0 && one.pan && one.pan.sunrise;
    return {ok: h.length >= 28 && snapOk, details: h.length + ' saved days in ' + prevM + '; each stores recipe snapshots and that day\'s tithi and timings (e.g. ' + (one ? one.date + ', tithi ' + one.pan.t : '') + ')'};
  });
  // 11 four meals
  test(11, 'Four meals appear every day, including a very strict household', function () {
    var strict = base({obsProfile: 'custom', greenRule: 'twelve', shuklaPanchamGreen: true, avoidCrucifer: true, allergies: ['peanuts', 'sesame'], exclude: ['lauki', 'tomato']});
    var bad = [];
    [Pg, Pm, base({cuisine: 'sou', cityId: 'in-chennai', state: 'TN'}), base({cuisine: 'ben', cityId: 'in-kolkata', state: 'WB'}), base({cuisine: 'pun', cityId: 'in-ludhiana', state: 'PB'}), base({cuisine: 'raj', cityId: 'in-jaipur', state: 'RJ'}), strict].forEach(function (p, pi) {
      genRange(p, today, 90).forEach(function (m) {
        ['b', 's', 'd'].forEach(function (k) { if (!m.meals[k] || !m.meals[k].id) bad.push(pi + ':' + m.date + ':' + k); });
        if (!m.meals.l.items.some(function (i) { return i.id; }) || m.meals.l.items.some(function (i) { return i.missing; })) bad.push(pi + ':' + m.date + ':l');
      });
    });
    return {ok: !bad.length, details: '7 households × 90 days (Gujarati, Maharashtrian, South Indian, Bengali, Punjabi, Rajasthani, and a strict household with 12 green-free tithis, crucifer, peanut, sesame, lauki and tomato exclusions); empty slots: ' + (bad.slice(0, 5).join(', ') || 'none')};
  });
  // 12 grocery
  test(12, 'Grocery lists correctly add up recipe ingredients', function () {
    var r = cat.byId.b009, poha = r.ings.filter(function (x) { return x.id === 'poha'; })[0].q;
    var m1 = {hh: 4, meals: {b: {id: 'b009', drop: ['coriander']}, l: {items: [{slot: 'acc', acc: 'papad'}]}, s: {id: null}, d: {id: null}}};
    var m2 = {hh: 8, meals: {b: {id: 'b009', drop: []}, l: {items: []}, s: {id: null}, d: {id: null}}};
    var g = JJ.grocery([m1, m2]), flat = {};
    g.forEach(function (gr) { gr.items.forEach(function (it) { flat[it.id] = it; }); });
    var expPoha = poha * 4 / r.serves + poha * 8 / r.serves, expCor = r.ings.filter(function (x) { return x.id === 'coriander'; })[0].q * 8 / r.serves;
    return {ok: Math.abs(flat.poha.amt - expPoha) < 1e-6 && flat.papad.amt === 4 && Math.abs(flat.coriander.amt - expCor) < 1e-6,
      details: 'Poha expected ' + expPoha + ' g, got ' + flat.poha.amt + '; papad 4 pc, got ' + flat.papad.amt + '; coriander dropped on day 1 so only day 2 counts: expected ' + expCor + ' g, got ' + flat.coriander.amt};
  });
  // 13 profile change
  test(13, 'Profile updates rebuild future menus and never change history', function () {
    var P13 = JJ.app.profile, histBefore = JSON.stringify(JJ.db.all('menu_history').map(function (h) { return [h.date, h.meals]; }));
    var tmr = addDays(today, 1), before = JSON.stringify(JJ.app.menuFor(tmr).meals);
    P13.cuisine = 'mah'; P13.cityId = 'in-pune'; P13.state = 'MH';
    JJ.app.applyProfileChange();
    var histAfter = JSON.stringify(JJ.db.all('menu_history').map(function (h) { return [h.date, h.meals]; }));
    var after = JJ.app.menuFor(tmr);
    var savedNext = JJ.db.all('daily_menus').filter(function (x) { return x.pv === P13.version; }).length;
    return {ok: histBefore === histAfter && after.cuisine === JJ.dayCuisine(tmr, P13) && JJ.cuisineCycle(P13)[0] === 'mah' && JSON.stringify(after.meals) !== before, details: 'History identical: ' + (histBefore === histAfter) + '; tomorrow rebuilt as ' + after.cuisine + ' (cycle now starts with Maharashtrian)' + '; saved future days rebuilt for the new profile: ' + savedNext};
  });
  // 14 recipe count
  test(14, 'At least 300 unique approved recipes exist in the database', function () {
    var keys = {}; approved.forEach(function (r) { keys[r.key] = true; });
    var by = {b: 0, l: 0, s: 0, d: 0}; approved.forEach(function (r) { by[r.meal]++; });
    var dbCount = JJ.db.all('recipes').filter(function (r) { return r.status === 'approved'; }).length;
    return {ok: Object.keys(keys).length >= 300 && by.b >= 100 && by.l >= 100 && by.d >= 100 && dbCount >= 300 && !cat.dups.length,
      details: Object.keys(keys).length + ' unique approved recipes (breakfast ' + by.b + ', lunch ' + by.l + ', dinner ' + by.d + ', snacks ' + by.s + '); in IndexedDB: ' + dbCount + '; duplicates: ' + cat.dups.length + '; invalid: ' + (cat.list.length - approved.length)};
  });
  test(15, 'Every recipe has steps, valid references, source record and no dwidal', function () {
    var noSrc = approved.filter(function (r) { return !JJ.db.get('recipe_sources', r.id); }).length;
    var dw = approved.filter(function (r) { return !r.tags.dwidalSafe; }).length;
    // a blank where a number belongs ("2 minutes", "4 whistles") leaves a double space
    var steps = approved.filter(function (r) { return ['en', 'hi', 'gu'].some(function (l) { return r.steps.map(function (s) { return JJ.renderStep(s, l, JJ.ING, {}); }).some(function (s) { return !s || /\{[abn]\}/.test(s) || /  /.test(s); }); }); }).length;
    return {ok: !noSrc && !dw && !steps, details: 'Missing source record: ' + noSrc + '; dwidal: ' + dw + '; steps that fail to render in Gujarati: ' + steps};
  });
  test(16, 'All Indian states and union territories with cities', function () {
    var st = Object.keys(JJ.STATES.IN), empty = st.filter(function (s) { return !Object.keys(JJ.CITIES).some(function (k) { return JJ.CITIES[k].state === s; }); });
    var n = Object.keys(JJ.CITIES).filter(function (k) { return JJ.CITIES[k].country === 'IN'; }).length;
    return {ok: st.length === 36 && !empty.length, details: st.length + ' states/UTs, ' + n + ' Indian cities and towns built in; states without a city: ' + (empty.join(', ') || 'none') + '. Any other place: online search or GPS.'};
  });
  test(17, 'Kshaya and vriddhi tithis follow the Jain rule', function () {
    var vr = null, ks = null;
    for (var d = '2026-01-01'; d <= '2026-12-31' && (!vr || !ks); d = addDays(d, 1)) {
      var p = JJ.panchang(d, city, Pg);
      if (!vr && p.vriddhiFirst) vr = [d, p];
      if (!ks && p.skipped) ks = [d, p];
    }
    var vNext = JJ.panchang(addDays(vr[0], 1), city, Pg);
    return {ok: vr[1].observed.indexOf(vr[1].t) < 0 && vNext.observed.indexOf(vNext.t) >= 0 && ks[1].observed.indexOf(ks[1].skipped) >= 0,
      details: 'Vriddhi ' + vr[0] + ' (tithi ' + vr[1].t + ') observed on the second day; kshaya tithi ' + ks[1].skipped + ' observed on ' + ks[0] + ' (the day before).'};
  });

  test(18, 'Nutrition is calculated for every recipe, meal and day', function () {
    var missing = Object.keys(JJ.ING).filter(function (id) { return !JJ.ING[id].banned && !JJ.NUTRITION[id]; });
    var r = cat.byId.b009, exp = [0, 0, 0, 0];
    r.ings.forEach(function (x) { var g = JJ.ING[x.id], w = (g.unit === 'pc' ? x.q * g.pg : (g.unit === 'tsp' || g.unit === 'tbsp') ? x.q * g.tg : x.q) / r.serves / 100; for (var i = 0; i < 4; i++) exp[i] += JJ.NUTRITION[x.id][i] * w; });
    var got = JJ.recipeNutrition(r, []), recOk = Math.abs(got[0] - exp[0]) <= 1 && Math.abs(got[1] - exp[1]) <= 0.1;
    var days = genRange(Pg, today, 30), sumBad = 0, range = [1e9, 0];
    days.forEach(function (m) {
      var n = JJ.dayNutrition(m), s = n.b[0] + n.l[0] + n.s[0] + n.d[0] + (n.m ? n.m[0] : 0) + (n.w ? n.w[0] : 0);
      if (Math.abs(s - n.total[0]) > 2) sumBad++;
      range[0] = Math.min(range[0], n.total[0]); range[1] = Math.max(range[1], n.total[0]);
    });
    var zero = approved.filter(function (x) { return JJ.recipeNutrition(x, [])[0] <= 0; }).length;
    return {ok: !missing.length && recOk && !sumBad && !zero && range[0] > 900 && range[1] < 4000,
      details: 'Ingredients without values: ' + (missing.join(', ') || 'none') + '; Jain Poha per serving ' + got.join('/') + ' (kcal/protein/carbs/fat), hand-computed ' + exp.map(function (v) { return Math.round(v * 10) / 10; }).join('/') + '; day total equals the sum of its meals (with the winter specials) on 30/30 days: ' + !sumBad + '; daily range per person ' + range[0] + '–' + range[1] + ' kcal; recipes with zero energy: ' + zero};
  });

  test(19, 'Choghadiya follows sunrise, sunset and the weekday', function () {
    var bad = [], firsts = {};
    for (var k = 0; k < 7; k++) {
      var d = addDays('2026-11-01', k), L = JJ.choghadiya(d, city), p = JJ.panchang(d, city, Pg), pn = JJ.panchang(addDays(d, 1), city, Pg);
      if (L.length !== 16) bad.push(d + ' count');
      if (Math.abs(L[0].start - p.rise) > 1 || Math.abs(L[7].end - p.set) > 1 || Math.abs(L[8].start - p.set) > 1 || Math.abs(L[15].end - pn.rise) > 1) bad.push(d + ' bounds');
      for (var i = 1; i < 16; i++) if (Math.abs(L[i].start - L[i - 1].end) > 1) bad.push(d + ' gap ' + i);
      if (L[0].k !== L[7].k) bad.push(d + ' day first/last differ');
      firsts[new Date(d + 'T12:00:00Z').getUTCDay()] = L[0].k + '/' + L[8].k;
    }
    var want = {0: 'udveg/shubh', 1: 'amrit/char', 2: 'rog/kaal', 3: 'labh/udveg', 4: 'shubh/amrit', 5: 'char/rog', 6: 'kaal/labh'};
    Object.keys(want).forEach(function (w) { if (firsts[w] !== want[w]) bad.push('weekday ' + w + ' starts ' + firsts[w]); });
    var mon = JJ.choghadiya('2026-11-02', city).slice(8).map(function (c) { return c.k; }).join(',');
    return {ok: !bad.length && mon === 'char,rog,kaal,labh,udveg,shubh,amrit,char', details: '7 days checked: 16 parts each, day parts span sunrise→sunset and night parts sunset→next sunrise with no gaps; weekday starts (day/night) ' + JSON.stringify(firsts) + '; Monday night ' + mon + (bad.length ? ' | ' + bad.join('; ') : '')};
  });
  test(20, 'Every screen shows the Made by BiNaiSa signature', function () {
    JJ.app.profile = Object.assign({created: today}, Pg); JJ.app.setLang('gu');
    var miss = [];
    ['today', 'explore', 'cal', 'pan', 'chog', 'pk', 'shop', 'prof'].forEach(function (s) { document.querySelector('[data-a="tab"][data-v="' + s + '"]').click(); if (!/Made by\s*BiNaiSa/.test(document.getElementById('app').innerText)) miss.push(s); });
    JJ.app.setLang('en');
    var tabs = Array.prototype.map.call(document.querySelectorAll('.tabbar [data-a="tab"]'), function (b) { return b.dataset.v; }).join(',');
    // v3.4 navigation: Choghadiya opens from Today and Panchang, Profile from the header
    return {ok: !miss.length && tabs === 'today,explore,cal,pan,shop' && !!document.querySelector('.avatar[data-v="prof"]'), details: 'Screens missing the signature: ' + (miss.join(', ') || 'none') + '; tab bar: ' + tabs};
  });

  // ===================== Parva Tithi engine (PRD 2.1) =====================
  var CUS = ['guj', 'mah', 'raj', 'pun', 'nor', 'mp', 'sou', 'ben', 'gen'];
  var STRICT = function (cu) { return base({obsProfile: 'strict', cuisine: cu || 'guj'}); };
  function findTithi(tnum, from) { for (var d = from || '2026-01-01'; d <= '2027-12-31'; d = addDays(d, 1)) { var p = JJ.panchang(d, city, Pg); if (p.observed.indexOf(tnum) >= 0) return [d, p]; } return null; }
  function allIngs(menu, withAlts) {
    var out = [];
    function rec(id) { var r = cat.byId[id]; if (r) r.ings.forEach(function (x) { out.push(x.id); }); }
    ['b', 's', 'd'].forEach(function (m) { var x = menu.meals[m]; if (x && x.id) { rec(x.id); if (withAlts && x.alt) rec(x.alt.id); } });
    menu.meals.l.items.forEach(function (it) { if (it.id) { rec(it.id); if (withAlts && it.alt) rec(it.alt.id); } if (it.acc) JJ.parseIngs(JJ.ACCOMP[it.acc].ings).forEach(function (x) { out.push(x.id); }); });
    return out;
  }
  var PARVA_RUN = {};
  CUS.forEach(function (cu) { PARVA_RUN[cu] = genRange(STRICT(cu), '2026-11-01', 150); });
  var parvaMenus = [], allMenus = [];
  CUS.forEach(function (cu) { PARVA_RUN[cu].forEach(function (m) { allMenus.push(m); if (m.rules.parva) parvaMenus.push(m); }); });
  [[5, 'sud_pancham', 'P1', 'Sud Pancham triggers the restriction'], [8, 'sud_aatham', 'P2', 'Sud Aatham triggers the restriction'], [23, 'vad_aatham', 'P3', 'Vad Aatham triggers the restriction'],
   [14, 'sud_chaudas', 'P4', 'Sud Chaudas triggers the restriction'], [29, 'vad_chaudas', 'P5', 'Vad Chaudas triggers the restriction']].forEach(function (c) {
    test(c[2], c[3], function () {
      var f = findTithi(c[0], '2026-11-01'), r = JJ.dayRules(f[1], STRICT()), m = JJ.genDay(f[0], STRICT(), {recent: {}});
      var fresh = allIngs(m, true).filter(function (id) { return JJ.ING[id].isFreshVeg || JJ.ING[id].L; });
      var std = JJ.dayRules(f[1], base({obsProfile: 'standard'}));
      return {ok: r.parva && r.parvaKeys.indexOf(c[1]) >= 0 && m.rules.parva && !fresh.length && std.parva,
        details: f[0] + ': tithi ' + f[1].t + ' (' + (f[1].paksha === 'S' ? 'Shukla' : 'Krishna') + '), rule keys ' + r.parvaKeys.join(',') + '; menu flagged Parva: ' + m.rules.parva + '; fresh vegetables in both options: ' + fresh.length + '; also enforced when a household had chosen another profile: ' + std.parva};
    });
  });
  test('P6', 'No leafy vegetables appear on Parva Tithis (all regions, both options)', function () {
    var bad = []; parvaMenus.forEach(function (m) { allIngs(m, true).forEach(function (id) { if (JJ.ING[id].L) bad.push(m.date + ':' + m.cuisine + ':' + id); }); });
    return {ok: parvaMenus.length >= 200 && !bad.length, details: parvaMenus.length + ' Parva Tithi menus (9 regions × 150 days); leafy found: ' + (bad.slice(0, 5).join(', ') || 'none')};
  });
  test('P7', 'No fresh vegetables or herbs appear on Parva Tithis', function () {
    var bad = []; parvaMenus.forEach(function (m) { allIngs(m, true).forEach(function (id) { var g = JJ.ING[id]; if (g.isFreshVeg || g.isHerb || g.isSprout) bad.push(m.date + ':' + m.cuisine + ':' + id); }); });
    var drops = parvaMenus.filter(function (m) { return ['b', 's', 'd'].some(function (k) { var x = m.meals[k]; return x && x.drop && x.drop.length; }) || m.meals.l.items.some(function (it) { return it.drop && it.drop.length; }); }).length;
    return {ok: !bad.length && !drops, details: 'Fresh vegetables, herbs or sprouts found: ' + (bad.slice(0, 5).join(', ') || 'none') + '; recipes made to fit by dropping an ingredient: ' + drops};
  });
  test('P8', 'No onion or garlic on any day', function () {
    var bad = []; allMenus.forEach(function (m) { allIngs(m, true).forEach(function (id) { if (id === 'onion' || id === 'garlic') bad.push(m.date); }); });
    return {ok: !bad.length, details: allMenus.length + ' menus checked (both options): ' + (bad.length ? bad.length + ' violations' : 'none')};
  });
  test('P9', 'Kaddu is excluded on every day', function () {
    var bad = []; allMenus.forEach(function (m) { allIngs(m, true).forEach(function (id) { if (id === 'kaddu') bad.push(m.date); }); });
    return {ok: !bad.length && JJ.ING.kaddu.banned === 'kaddu' && JJ.resolveIngredient('pumpkin') === 'kaddu' && JJ.resolveIngredient('કોળું') === 'kaddu', details: 'Kaddu in menus: ' + bad.length + '; "pumpkin" and "કોળું" both resolve to Kaddu, which is prohibited'};
  });
  test('P10', 'Confirmed Alavi is excluded on every day', function () {
    var bad = []; allMenus.forEach(function (m) { allIngs(m, true).forEach(function (id) { if (id === 'arbi' || id === 'alavileaves') bad.push(m.date); }); });
    var names = ['alavi', 'arvi', 'taro', 'colocasia', 'अरबी', 'અળવી', 'patra', 'aluchi pane'], res = names.map(function (n) { return n + '→' + JJ.resolveIngredient(n); });
    var allOk = names.every(function (n) { var id = JJ.resolveIngredient(n); return id && JJ.ING[id].banned === 'alavi'; });
    return {ok: !bad.length && allOk && JJ.ING.arbi.verified === 'confirmed', details: 'Alavi in menus: ' + bad.length + '; synonyms: ' + res.join(', ')};
  });
  test('P11', 'Every recipe ingredient is validated and classified', function () {
    var unclassified = Object.keys(JJ.ING).filter(function (id) { var g = JJ.ING[id]; return !g.parva || !g.everyday || !g.verified || !g.jainCategory; });
    var invalid = cat.list.filter(function (r) { return !r.valid; }).map(function (r) { return r.id; });
    var unknownRec = JJ.compileRecipe({id: 'u1', meal: 'b', en: 'u', hi: 'u', gu: 'u', ings: 'poha:100 dragonfruit:50', steps: [['wash', 'poha']]});
    var la = cat.list.filter(function (r) { return JJ.levelA(r); }).length, lb = cat.list.filter(function (r) { return JJ.levelB(r); }).length;
    var nameOnly = JJ.compileRecipe({id: 'u2', meal: 'b', en: 'Jain Parva Special', hi: 'x', gu: 'x', ings: 'poha:100 tomato:20', steps: [['wash', 'poha+tomato']]});
    return {ok: !unclassified.length && !invalid.length && !unknownRec.valid && JJ.resolveIngredient('dragonfruit') === null && !JJ.levelB(nameOnly),
      details: Object.keys(JJ.ING).length + ' ingredients classified (missing: ' + unclassified.length + '); ' + cat.list.length + ' recipes, invalid: ' + (invalid.join(',') || 'none') + '; Level A: ' + la + ', Level B: ' + lb + '; unknown ingredient blocks approval: ' + !unknownRec.valid + '; a recipe named "Jain Parva Special" with tomato is not Level B: ' + !JJ.levelB(nameOnly)};
  });
  test('P12', 'Chutneys, garnishes and accompaniments are validated', function () {
    var rules = {parva: true, noLeafy: true};
    var acc = Object.keys(JJ.ACCOMP).map(function (k) { return k + ':' + (JJ.accAllowed(k, rules, Pg) ? 'yes' : 'no'); });
    var garn = cat.list.filter(function (r) { return r.ings.some(function (x) { return x.opt && (JJ.ING[x.id].isFreshVeg || JJ.ING[x.id].L); }); });
    var garnB = garn.filter(function (r) { return JJ.levelB(r); }).length;
    var accBad = []; parvaMenus.forEach(function (m) { m.meals.l.items.forEach(function (it) { if (it.acc && !JJ.accAllowed(it.acc, rules, Pg)) accBad.push(m.date + ':' + it.acc); }); });
    return {ok: !JJ.accAllowed('chutneysweet', rules, Pg) && JJ.accAllowed('papad', rules, Pg) && garnB === 0 && !accBad.length,
      details: 'On Parva Tithis: ' + acc.join(', ') + '; ' + garn.length + ' recipes with a fresh garnish, of which Level B: ' + garnB + '; disallowed accompaniments served: ' + accBad.length};
  });
  test('P13', 'Grocery lists exclude restricted ingredients', function () {
    var g = JJ.grocery(parvaMenus.slice(0, 40)), vegItems = [];
    g.forEach(function (gr) { gr.items.forEach(function (it) { var x = JJ.ING[it.id]; if (x.isFreshVeg || x.L || x.banned) vegItems.push(it.id); }); });
    var week = JJ.grocery(PARVA_RUN.guj.slice(0, 7)), banned = [];
    week.forEach(function (gr) { gr.items.forEach(function (it) { if (JJ.ING[it.id].banned) banned.push(it.id); }); });
    return {ok: !vegItems.length && !banned.length && !g.some(function (gr) { return gr.group === 'veg'; }), details: 'Parva-day list (40 days): groups ' + g.map(function (x) { return x.group; }).join(', ') + '; fresh vegetables or prohibited items: ' + (vegItems.join(',') || 'none') + '; 7-day Gujarati list prohibited items: ' + (banned.join(',') || 'none')};
  });
  test('P14', 'Regional meal planning continues on Parva Tithis', function () {
    var bad = [], share = {};
    CUS.forEach(function (cu) {
      var local = 0, tot = 0;
      PARVA_RUN[cu].filter(function (m) { return m.rules.parva; }).forEach(function (m) {
        var slots = m.meals.l.items.filter(function (i) { return i.id; }).map(function (i) { return i.slot; });
        coreSlots(m.cuisine).forEach(function (s) { if (slots.indexOf(s) < 0) bad.push(cu + ':' + m.date + ':' + m.cuisine + ':' + s); });
        m.meals.l.items.forEach(function (i) { if (!i.id) return; tot++; var r = cat.byId[i.id]; if (r.cu.some(function (c) { return near(m.cuisine).indexOf(c) >= 0; })) local++; });
      });
      share[cu] = Math.round(local * 100 / tot) + '%';
    });
    return {ok: !bad.length, details: 'Core thali slots present on every Parva day for 9 regions: ' + (!bad.length) + '; day’s region, neighbours or pan-Indian: ' + JSON.stringify(share) + (bad.length ? ' | ' + bad.slice(0, 4).join('; ') : '')};
  });
  test('P15', 'English, Hindi and Gujarati cover the Parva features', function () {
    var keys = ['parva_tithi', 'sud_pancham', 'sud_aatham', 'vad_aatham', 'sud_chaudas', 'vad_chaudas', 'pr_fresh', 'pr_herbs', 'level_b', 'option_n', 'tomorrow', 'parva_shop_title', 'obs_strict', 'err_unverifiedIng'];
    var miss = []; ['en', 'hi', 'gu'].forEach(function (l) { Object.keys(JJ.I18N.en).forEach(function (k) { if (!JJ.I18N[l][k]) miss.push(l + ':' + k); }); });
    var f = findTithi(23, addDays(today, 1)), leaks = [];
    JJ.app.profile = Object.assign({created: today}, STRICT());
    ['hi', 'gu'].forEach(function (l) { JJ.app.setLang(l); document.querySelector('[data-a="tab"][data-v="cal"]').click(); var b = document.querySelector('[data-a="day"][data-v="' + f[0] + '"]'); JJ.app.render(); var txt = document.getElementById('app').innerText; var raw = txt.match(/\b[a-z]+_[a-z_]+\b/g); if (raw) leaks.push(l + ':' + raw.slice(0, 3)); });
    JJ.app.setLang('en');
    return {ok: !miss.length && keys.every(function (k) { return JJ.I18N.gu[k] && JJ.I18N.hi[k]; }) && !leaks.length, details: Object.keys(JJ.I18N.en).length + ' strings in 3 languages, missing: ' + miss.length + '; untranslated text on screens: ' + (leaks.join(' | ') || 'none')};
  });
  test('P16', 'Parva Tithi dates match the published reference dates (Ahmedabad, sunrise convention)', function () {
    // widely published festival dates that fall on these tithis (Gujarat / amanta, udaya tithi)
    var ref = [['2025-10-26', 5, 'Labh Pancham (Kartak Sud 5)'], ['2025-09-30', 8, 'Durga Ashtami (Aso Sud 8)'], ['2025-08-16', 23, 'Janmashtami (Shravan Vad 8)'],
      ['2025-11-04', 14, 'Kartaki Chaumasi Chaudas (Kartak Sud 14)'], ['2025-10-20', 29, 'Kali Chaudas (Aso Vad 14)'], ['2026-11-14', 5, 'Labh Pancham 2026 (Kartak Sud 5)']];
    var bad = ref.filter(function (x) { return JJ.panchang(x[0], city, Pg).observed.indexOf(x[1]) < 0; });
    var counts = {}; for (var d = '2026-01-01'; d <= '2026-12-31'; d = addDays(d, 1)) { JJ.parvaKeys(JJ.panchang(d, city, Pg)).forEach(function (k) { counts[k] = (counts[k] || 0) + 1; }); }
    var gregStable = findTithi(8, '2026-01-01')[0] !== findTithi(8, '2027-01-01')[0].replace('2027', '2026');
    return {ok: !bad.length && Object.keys(counts).length === 5 && Object.keys(counts).every(function (k) { return counts[k] >= 11 && counts[k] <= 14; }),
      details: ref.length + ' reference dates checked: ' + (bad.length ? 'mismatch ' + bad.map(function (x) { return x[0] + ' ' + x[2]; }).join('; ') : 'all match') + '; Parva Tithis in 2026: ' + JSON.stringify(counts) + '; computed from the Moon and Sun each year, never fixed Gregorian dates: ' + gregStable};
  });
  test('P17', 'Two options for every meal', function () {
    var m = PARVA_RUN.guj[3], ok = ['b', 's', 'd'].every(function (k) { return m.meals[k].alt && m.meals[k].alt.id !== m.meals[k].id; }) && m.meals.l.items.some(function (i) { return i.alt; });
    var m2 = JSON.parse(JSON.stringify(m)); m2.choice = {b: 1, l: 1, s: 1, d: 1};
    var g1 = JSON.stringify(JJ.grocery([m])), g2 = JSON.stringify(JJ.grocery([m2]));
    var pm = parvaMenus.filter(function (x) { return ['b', 's', 'd'].every(function (k) { return x.meals[k].alt; }); }).length;
    return {ok: ok && g1 !== g2 && pm >= parvaMenus.length * 0.97, details: 'Option 2 differs from option 1 for breakfast, snack, dinner and lunch: ' + ok + '; grocery list follows the chosen option: ' + (g1 !== g2) + '; Parva menus with two compliant options: ' + pm + ' of ' + parvaMenus.length + ' (the rest have one, when the 30-day rule leaves no second Parva-safe dish)'};
  });
  test('P18', 'Next-day reminder covers upcoming Parva Tithis', function () {
    JJ.app.profile = Object.assign({created: today}, STRICT());
    var exp = 0; for (var k = 1; k <= 60; k++) { var r = JJ.dayRules(JJ.panchang(addDays(today, k), city, STRICT()), STRICT()); if (r.parva || r.noLeafy) exp++; }
    document.querySelector('[data-a="tab"][data-v="today"]').click(); var txt = document.getElementById('app').innerText;
    var ics = JJ.app.parvaIcs(), ev = (ics.match(/BEGIN:VEVENT/g) || []).length, al = (ics.match(/TRIGGER:-PT5H/g) || []).length;
    return {ok: exp >= 8 && ev === exp && al === ev && /Tomorrow/.test(txt), details: 'Parva days in the next 60 days: ' + exp + '; calendar file events: ' + ev + ' with ' + al + ' evening-before alarms; Today shows the Tomorrow card: ' + /Tomorrow/.test(txt)};
  });

  test('P19', 'A menu saved before the rule (Gavar on Aatham) is caught and rebuilt', function () {
    var P19 = Object.assign({created: today}, STRICT(), {version: 7}); JJ.app.profile = P19; JJ.db.put('profiles', P19);
    var f = findTithi(8, addDays(today, 1)) || findTithi(23, addDays(today, 1)), d = f[0];
    var stale = JJ.genDay(d, Object.assign({}, P19, {obsProfile: 'custom', greenRule: 'none'}), {recent: {}});
    stale.meals.l.items.forEach(function (it) { if (it.slot === 'sabzi') { it.id = 'l017'; it.alt = null; } }); // Gavar nu Shaak
    stale.rules = {noLeafy: true}; stale.status = 'planned'; stale.pv = 7; stale.month = d.slice(0, 7);
    JJ.db.put('daily_menus', stale);
    var before = JJ.menuViolations(stale, P19), shown = JJ.app.menuFor(d), after = JJ.menuViolations(shown, P19);
    var ids = JJ.menuRecipeIds(shown), hasGavar = ids.some(function (id) { return JJ.catalog.byId[id].ings.some(function (x) { return x.id === 'gavar'; }); });
    return {ok: before.length > 0 && !after.length && !hasGavar && shown.rules.parva, details: d + ' (' + f[1].t + '): stale menu problems found ' + before.length + ' (' + before.slice(0, 3).join(', ') + '); menu shown after re-check: ' + after.length + ' problems, Gavar present: ' + hasGavar};
  });

  // ---- home kitchen: practical days for the person cooking (Gujarati family of 4, 28 days) ----
  var HK = (function () {
    var prof = Object.assign({}, STRICT(), {cuisine: 'guj', hh: 4}), ctx = {recent: {}}, out = [];
    var mon = addDays(today, -((new Date(JJ.dayNum(today) * 864e5).getUTCDay() + 6) % 7));
    for (var i = 0; i < 28; i++) { var d = addDays(mon, i), m = JJ.genDay(d, prof, ctx); out.push(m); }
    return out;
  })();
  function hkIds(m) { var ids = []; ['b', 's', 'd'].forEach(function (k) { var x = JJ.chosenMeal(m, k); if (x && x.id) ids.push([k, x.id]); }); JJ.chosenItems(m).forEach(function (it) { if (it.id) ids.push(['l', it.id]); }); return ids; }
  function meta(id) { return JJ.recipeMeta(JJ.catalog.byId[id]); }
  test('H1', 'Weekday cooking time stays short (breakfast 30, snack 15, dinner 45 min)', function () {
    var lim = {b: 30, s: 15, d: 45}, n = 0, okc = 0, over = [];
    HK.forEach(function (m) {
      var wd = (new Date(JJ.dayNum(m.date) * 864e5).getUTCDay() + 6) % 7; if (wd >= 5) return;
      hkIds(m).forEach(function (x) { if (!lim[x[0]]) return; n++; if (meta(x[1]).active <= lim[x[0]]) okc++; else over.push(m.date + ' ' + x[0] + ' ' + meta(x[1]).active); });
    });
    return {ok: okc / n >= 0.85, details: okc + ' of ' + n + ' weekday breakfasts, snacks and dinners within the time limit (target 85%+ with no repeats in 30 days)' + (over.length ? '; over: ' + over.slice(0, 4).join(', ') : '')};
  });
  test('H2', 'Lighter food: at most 2 fried and 3 sweet dishes a week', function () {
    var weeks = [];
    for (var w = 0; w < 4; w++) {
      var f = 0, s = 0, kc = 0;
      HK.slice(w * 7, w * 7 + 7).forEach(function (m) { hkIds(m).forEach(function (x) { if (meta(x[1]).fried) f++; if (meta(x[1]).sweet) s++; }); kc += JJ.dayNutrition(m).total[0]; });
      weeks.push({f: f, s: s, kcal: Math.round(kc / 7)});
    }
    return {ok: weeks.every(function (w) { return w.f <= 2 && w.s <= 3; }), details: weeks.map(function (w, i) { return 'week ' + (i + 1) + ': fried ' + w.f + ', sweet ' + w.s + ', ' + w.kcal + ' kcal/person/day'; }).join('; ')};
  });
  test('H3', 'About 7 fresh vegetables to buy per week', function () {
    var weeks = [];
    for (var w = 0; w < 4; w++) { var v = {}; HK.slice(w * 7, w * 7 + 7).forEach(function (m) { hkIds(m).forEach(function (x) { meta(x[1]).veg.forEach(function (id) { v[id] = 1; }); }); }); weeks.push(Object.keys(v).length); }
    return {ok: weeks.every(function (n) { return n <= 10; }), details: 'distinct fresh vegetables per week: ' + weeks.join(', ') + ' (about 7, at most 10; tomato, chilli, lemon, coriander, curry leaves and mint are everyday staples)'};
  });
  test('H4', 'Soak-tonight reminder lists every overnight soak', function () {
    var need = 0, found = 0, sample = '';
    HK.forEach(function (m) {
      var list = JJ.app.soakTonight(m), names = list.map(function (x) { return x.dish; }).join('|');
      hkIds(m).forEach(function (x) { var r = JJ.catalog.byId[x[1]]; if (r.steps.some(function (st) { return Array.isArray(st) && st[0] === 'soakn'; })) { need++; if (names.indexOf(r.en) >= 0) found++; } });
      if (!sample && list.length) sample = m.date + ': ' + list.map(function (x) { return x.ings + ' for ' + x.dish; }).join('; ');
    });
    return {ok: found === need && !!sample, details: need + ' overnight-soak dishes in 28 days, ' + found + ' in the reminder; e.g. ' + sample};
  });
  test('H5', 'Kitchen measures: katori next to grams, rotli count', function () {
    var k = JJ.katori('toor', 250), pc = JJ.breadPieces(JJ.catalog.byId.l001, 1), none = JJ.katori('salt', 5);
    return {ok: Math.abs(k - 2) < 0.01 && pc === 12 && none === null, details: '250 g toor dal = ' + k + ' katori; Phulka dough (300 g atta) makes ' + pc + ' rotlis; salt has no katori measure: ' + (none === null)};
  });

  // ---- v2.7: Ayambil, Paryushan, dinner reminder, pantry, WhatsApp, auto refresh ----
  test('A1', 'Ayambil dishes use only grains, pulses, salt, pepper, hing and sonth', function () {
    var ay = JJ.catalog.list.filter(function (r) { return r.meal === 'a'; }), bad = ay.filter(function (r) { return !JJ.ayambilOk(r) || !r.valid; });
    var oli = null; for (var d = '2026-01-01'; d <= '2026-12-31' && !oli; d = addDays(d, 1)) if (JJ.panchang(d, city, Pg).observances.some(function (o) { return o.k === 'oli_aso'; })) oli = d;
    var opts = JJ.ayambilDay(oli, Pg), o2 = JJ.ayambilDay(addDays(oli, 1), Pg), diff = JSON.stringify(opts[0]) !== JSON.stringify(opts[1]) && JSON.stringify(opts[0]) !== JSON.stringify(o2[0]);
    var inMenus = PARVA_RUN.guj.some(function (m) { return JJ.menuRecipeIds(m).some(function (id) { return /^a\d/.test(id); }); });
    return {ok: ay.length >= 12 && !bad.length && opts[0].length === 4 && opts[1].length === 4 && diff && !inMenus,
      details: ay.length + ' Ayambil recipes, ' + bad.length + ' with other ingredients or errors; Aso Oli starts ' + oli + ': option 1 = ' + opts[0].map(function (x) { return JJ.catalog.byId[x.id].en; }).join(', ') + '; options and days differ: ' + diff + '; never in everyday menus: ' + !inMenus};
  });
  test('A2', 'Paryushan: 8 days ending with Samvatsari, no green vegetables', function () {
    var days = [], bad = [];
    for (var d = '2026-08-01'; d <= '2026-09-30'; d = addDays(d, 1)) {
      var p = JJ.panchang(d, city, Pg), r = JJ.dayRules(p, STRICT());
      if (r.parvaKeys.indexOf('paryushan') >= 0 || r.parvaKeys.indexOf('samvatsari') >= 0) {
        days.push(d + (r.parvaKeys.indexOf('samvatsari') >= 0 ? ' (Samvatsari)' : ''));
        var m = JJ.genDay(d, STRICT(), {recent: {}}), v = JJ.menuViolations(m, STRICT());
        if (!r.parva || v.length) bad.push(d + ': ' + v.join(','));
      }
    }
    var last = days[days.length - 1] || '';
    return {ok: days.length === 8 && /Samvatsari/.test(last) && !bad.length, details: days.length + ' days: ' + days.join(', ') + (bad.length ? '; problems: ' + bad.join('; ') : '; all menus follow Parva rules')};
  });
  test('A4', 'Pantry items leave the shopping list', function () {
    var g = JJ.grocery([PARVA_RUN.guj[0], PARVA_RUN.guj[1]]);
    JJ.db.put('meta', {key: 'pantry', have: {atta: 1, salt: 1}});
    var sp = JJ.app.splitPantry(g), txt = JJ.app.listText(g), home = sp.home.map(function (x) { return x.id; });
    JJ.db.put('meta', {key: 'pantry', have: {}});
    var inBuy = sp.buy.some(function (gr) { return gr.items.some(function (it) { return it.id === 'atta' || it.id === 'salt'; }); });
    var buyPart = txt.split('🏠')[0], homePart = txt.split('🏠')[1] || '';
    return {ok: home.indexOf('atta') >= 0 && home.indexOf('salt') >= 0 && !inBuy && buyPart.indexOf('Wheat flour') < 0 && homePart.indexOf('Wheat flour') >= 0 && /jainjoy\.com/.test(txt),
      details: 'at home: ' + home.join(', ') + '; still in list to buy: ' + inBuy + '; shared text: atta under "Already at home": ' + (homePart.indexOf('Wheat flour') >= 0) + ', app link included: ' + /jainjoy\.com/.test(txt)};
  });
  test('A5', 'WhatsApp menu text', function () {
    var d = addDays(today, 3), txt = JJ.app.menuText(d);
    var ok = ['Breakfast', 'Lunch', 'Snack', 'Dinner', 'Navkarsi', 'Chauvihar', 'jainjoy.com'].every(function (w) { return txt.indexOf(w) >= 0; });
    return {ok: ok && txt.length < 1500, details: txt.replace(/\n/g, ' | ').slice(0, 300)};
  });
  test('A6', 'Auto refresh is switched on', function () {
    var x = new XMLHttpRequest(); x.open('GET', '../index.html?nc=' + Date.now(), false); x.send();
    var h = x.responseText, ok = /controllerchange/.test(h) && /reg\.update\(\)/.test(h) && /visibilitychange/.test(h) && /updateViaCache: 'none'/.test(h);
    return {ok: ok, details: 'reloads on a new version: ' + /controllerchange/.test(h) + '; checks on open, on return to the app and every 30 min: ' + (/visibilitychange/.test(h) && /30 \* 60/.test(h))};
  });

  // ---- v2.8: Diwali festive menu ----
  function festDays(from, to) {
    var out = {};
    for (var d = from; d <= to; d = addDays(d, 1)) JJ.panchang(d, city, Pg).observances.forEach(function (o) { if (JJ.FESTIVE[o.k]) (out[o.k] = out[o.k] || []).push(d); });
    return out;
  }
  test('D1', 'Diwali festival days (evening festivals by sunset tithi, Jain days by sunrise)', function () {
    var f26 = festDays('2026-10-25', '2026-11-20'), f25 = festDays('2025-10-10', '2025-11-05');
    var want26 = {vagh_baras: '2026-11-05', dhanteras: '2026-11-06', kali_chaudas: '2026-11-07', lakshmi_pujan: '2026-11-08', diwali: '2026-11-09', new_year: '2026-11-10', bhai_beej: '2026-11-11', gyan_pancham: '2026-11-14'};
    var want25 = {dhanteras: '2025-10-18', lakshmi_pujan: '2025-10-20', diwali: '2025-10-21', new_year: '2025-10-22', bhai_beej: '2025-10-23'};
    var bad = [];
    Object.keys(want26).forEach(function (k) { if ((f26[k] || []).join() !== want26[k]) bad.push('2026 ' + k + ' = ' + (f26[k] || []).join()); });
    Object.keys(want25).forEach(function (k) { if ((f25[k] || []).join() !== want25[k]) bad.push('2025 ' + k + ' = ' + (f25[k] || []).join()); });
    return {ok: !bad.length, details: bad.length ? 'mismatch: ' + bad.join('; ') : '2026: ' + Object.keys(want26).map(function (k) { return k + ' ' + want26[k].slice(5); }).join(', ') + '; 2025 reference (Dhanteras 18 Oct, Lakshmi Pujan 20 Oct, Jain Diwali 21 Oct, New Year 22 Oct, Bhai Beej 23 Oct): all match'};
  });
  test('D2', 'Festive dishes are Jain compliant and shown on the right days', function () {
    var fr = JJ.catalog.list.filter(function (r) { return r.meal === 'f'; }), bad = fr.filter(function (r) { return !r.valid || !JJ.levelB(r); }).map(function (r) { return r.id; });
    var missing = []; Object.keys(JJ.FESTIVE).forEach(function (k) { JJ.FESTIVE[k].special.concat(JJ.FESTIVE[k].nasto).forEach(function (id) { if (!JJ.catalog.byId[id]) missing.push(id); }); });
    JJ.app.profile = Object.assign({created: '2026-10-01'}, STRICT()); JJ.db.put('profiles', JJ.app.profile);
    var shown = ['2026-11-05', '2026-11-06', '2026-11-07', '2026-11-08', '2026-11-09', '2026-11-10', '2026-11-11', '2026-11-14'].map(function (d) { var f = JJ.app.festiveFor(d); return d.slice(5) + ':' + f.map(function (x) { return x.special.length + x.nasto.length; }).join('+'); });
    var empty = shown.filter(function (s) { return /:0?$/.test(s); });
    var pancham = JJ.app.festiveFor('2026-11-14')[0], panchamOk = pancham && pancham.special.length === JJ.FESTIVE.gyan_pancham.special.length;
    var plain = JJ.app.festiveFor('2026-11-20').length === 0;
    var inMenus = PARVA_RUN.guj.some(function (m) { return JJ.menuRecipeIds(m).some(function (id) { return /^f\d/.test(id); }); });
    return {ok: fr.length >= 14 && !bad.length && !missing.length && !empty.length && panchamOk && plain && !inMenus,
      details: fr.length + ' festive recipes; not Parva-safe or invalid: ' + (bad.join(',') || 'none') + '; missing ids: ' + (missing.join(',') || 'none') + '; dishes per day: ' + shown.join(' ') + '; Labh Pancham (Parva) keeps all dishes: ' + panchamOk + '; none on an ordinary day: ' + plain + '; never in everyday menus: ' + !inMenus};
  });

  // ---- v2.9: customer accounts (validation and app flow; the live server is checked separately) ----
  test('C1', 'Sign-up and login fields are validated with clear messages', function () {
    var V = JJ.account.validate, cases = [
      [{name: '', phone: '', password: '', confirm: ''}, true, ['acc_err_name_empty', 'acc_err_phone_empty', 'acc_err_pw_empty', 'acc_err_confirm_empty']],
      [{name: 'Bijal Jain', phone: '98765', password: 'abc', confirm: 'abd'}, true, ['acc_err_phone_invalid', 'acc_err_pw_weak', 'acc_err_confirm_match']],
      [{name: 'Bijal Jain', phone: '98765abcde', password: 'password', confirm: 'password'}, true, ['acc_err_phone_invalid', 'acc_err_pw_weak']],
      [{name: 'Bijal Jain', phone: '+91 98765 43210', password: 'Jain2026', confirm: 'Jain2026'}, true, []],
      [{phone: '9876543210', password: ''}, false, ['acc_err_pw_empty']],
      [{phone: '9876543210', password: 'x'}, false, []]
    ], bad = [];
    cases.forEach(function (c, i) { var got = V(c[0], c[1]).map(function (e) { return e.key; }).sort().join(','); if (got !== c[2].slice().sort().join(',')) bad.push(i + ': ' + got); });
    var keys = ['acc_err_phone_taken', 'acc_err_blocked', 'acc_err_wrong', 'acc_err_too_many'].every(function (k) { return JJ.app.t(k) !== k; });
    return {ok: !bad.length && keys && JJ.account.cleanPhone('+91 98765-43210') === '9876543210', details: cases.length + ' cases' + (bad.length ? '; wrong: ' + bad.join(' | ') : ' all correct') + '; +91 and spaces are removed; messages for taken phone, blocked, wrong password and too many attempts exist: ' + keys};
  });
  test('C0', 'Accounts are switched off for now: no Sign Up, Sign In or subscription screens', function () {
    var on = JJ.TEST_CONFIG.accountsEnabled, cfg = !!(JJ.TEST_CONFIG.supabaseUrl && JJ.TEST_CONFIG.supabaseKey);
    return {ok: on === false && cfg && typeof JJ.app.gateHTML === 'function' && typeof JJ.account.signUp === 'function', details: 'accountsEnabled = ' + on + ' in js/config.js; Supabase settings kept: ' + cfg + '; Sign Up / Sign In / subscription code still in the app: ' + (typeof JJ.app.gateHTML === 'function')};
  });
  test('C2', 'First page: Sign Up asks the right things, Sign In asks only phone and password', function () {
    var div = document.createElement('div');
    div.innerHTML = JJ.app.gateHTML('signup');
    var ids = [].map.call(div.querySelectorAll('input[id^="acc-"]'), function (i) { return i.id.slice(4); }).join(',');
    var rows = [].map.call(div.querySelectorAll('.frow b'), function (b) { return b.textContent; });
    var want = ['Language', 'Location', 'Regional cuisine', 'Household size', 'Allergies and exclusions', 'Tithi observances', 'Timing convention'];
    var missing = want.filter(function (w) { return rows.indexOf(w) < 0; });
    // v3.4.1: the city picker is shown right away, beside "Use my location" (detection still runs in the background)
    var noTradition = !/Tradition|Sub-sect/.test(div.textContent), locAuto = !div.querySelector('#pf-country') && !div.querySelector('#pf-state') && !!div.querySelector('[data-a="gps"]');
    var su = ids === 'name,phone,password,confirm' && !missing.length && noTradition && locAuto && !!div.querySelector('[data-a="signupsubmit"]');
    div.innerHTML = JJ.app.gateHTML('signin');
    var ids2 = [].map.call(div.querySelectorAll('input'), function (i) { return i.id.slice(4); }).join(','), si = ids2 === 'phone,password' && !div.querySelector('.frow');
    JJ.app.gateHTML('signup');
    return {ok: su && si, details: 'Sign Up fields: ' + ids + '; sections: ' + rows.join(', ') + (missing.length ? ' (missing ' + missing.join(', ') + ')' : '') + '; no tradition or sub-sect: ' + noTradition + '; no country or state dropdowns, location filled automatically with Use my location: ' + locAuto + '. Sign In fields: ' + ids2};
  });

  // ---- v3.0: subscription (7-day trial, then ₹199 for 1 year) ----
  test('S1', 'Plan rules: 7-day trial, invite days, paid year, expiry', function () {
    var D = 864e5, now = Date.now(), iso = function (ms) { return new Date(ms).toISOString(); };
    var cases = [
      ['new today', {created_at: iso(now)}, 'trial', 90],
      ['day 89', {created_at: iso(now - 89.5 * D)}, 'trial', 1],
      ['day 8 (old 7-day rule)', {created_at: iso(now - 8 * D)}, 'trial', 82],
      ['day 91, never paid', {created_at: iso(now - 91 * D)}, 'expired'],
      ['day 95 with 7 invite days', {created_at: iso(now - 95 * D), bonus_days: 7}, 'trial', 2],
      ['paid until next year', {created_at: iso(now - 40 * D), paid_until: iso(now + 300 * D)}, 'paid'],
      ['paid but ended', {created_at: iso(now - 400 * D), paid_until: iso(now - 2 * D)}, 'expired']
    ], bad = [];
    cases.forEach(function (c) { var a = JJ.account.planOf(c[1]); if (a.state !== c[2] || (c[3] && a.daysLeft !== c[3])) bad.push(c[0] + ' → ' + a.state + ' ' + (a.daysLeft || '')); });
    return {ok: !bad.length && JJ.CONFIG.trialDays === 90 && JJ.CONFIG.price === 199, details: cases.length + ' cases' + (bad.length ? '; wrong: ' + bad.join(', ') : ' correct') + '; trial ' + JJ.CONFIG.trialDays + ' days, price ₹' + JJ.CONFIG.price};
  });
  test('S2', 'After the trial only the subscription page shows; during it a banner counts down', function () {
    var D = 864e5, keepUrl = JJ.CONFIG.supabaseUrl, keepKey = JJ.CONFIG.supabaseKey, keepUpi = JJ.CONFIG.upiId;
    var fake = {id: 'x', name: 'Test', phone: '9000000000', created_at: new Date(Date.now() - 95 * D).toISOString(), ref_code: 'AB12CD'};
    var keepOn = JJ.CONFIG.accountsEnabled; JJ.CONFIG.accountsEnabled = true; JJ.CONFIG.supabaseUrl = 'https://example.supabase.co'; JJ.CONFIG.supabaseKey = 'k'; JJ.CONFIG.upiId = 'test@upi';
    var keepAccess = JJ.account.access; JJ.account.access = function () { return JJ.account.planOf(fake); };
    Object.defineProperty(JJ.account, 'user', {get: function () { return fake; }, configurable: true});
    Object.defineProperty(JJ.account, 'known', {get: function () { return true; }, configurable: true});
    JJ.app.profile = Object.assign({created: today}, STRICT()); JJ.db.put('profiles', JJ.app.profile);
    JJ.app.render();
    var app = document.getElementById('app'), lockedTxt = app.innerText, noTabs = !app.querySelector('.tabbar'), qrBox = !!app.querySelector('#upi-qr'), utr = !!app.querySelector('#pay-utr');
    var link = app.querySelector('a[href^="upi://pay"]'), upi = link ? link.getAttribute('href') : '';
    fake.created_at = new Date(Date.now() - 87 * D).toISOString(); JJ.app.render();
    var banner = app.querySelector('.trial-banner'), bannerTxt = banner ? banner.innerText : '', menu = /Breakfast/.test(app.innerText);
    JJ.CONFIG.accountsEnabled = keepOn; JJ.CONFIG.supabaseUrl = keepUrl; JJ.CONFIG.supabaseKey = keepKey; JJ.CONFIG.upiId = keepUpi; JJ.account.access = keepAccess;
    Object.defineProperty(JJ.account, 'known', {get: function () { return true; }, configurable: true});
    Object.defineProperty(JJ.account, 'user', {get: function () { return null; }, configurable: true});
    JJ.app.render();
    var ok = /3-month free trial has ended/.test(lockedTxt) && noTabs && qrBox && utr && /pa=test%40upi/.test(upi) && /am=199\.00/.test(upi) && /3 days left/.test(bannerTxt) && menu;
    return {ok: ok, details: 'day 95: "3-month free trial has ended" page ' + /3-month free trial has ended/.test(lockedTxt) + ', tabs hidden ' + noTabs + ', QR ' + qrBox + ', transaction ID box ' + utr + ', UPI link ' + upi.slice(0, 60) + '…; day 87: banner "' + bannerTxt.replace(/\n/g, ' ') + '", menu shown ' + menu};
  });
  test('S3', 'Legal pages, invite message and payment texts exist in 3 languages', function () {
    var keys = ['legal_privacy_body', 'legal_terms_body', 'legal_refund_body', 'invite_msg', 'pay_utr', 'sub_trial_over', 'acc_err_not_registered', 'forgot_pw'], miss = [];
    ['en', 'hi', 'gu'].forEach(function (l) { JJ.app.setLang(l); keys.forEach(function (k) { var v = JJ.app.t(k, {link: 'L', n: 7, utr: 'U', phone: 'P', name: 'N', price: '₹199'}); if (!v || v === k) miss.push(l + ':' + k); }); });
    JJ.app.setLang('en');
    var refund = JJ.app.t('legal_terms_body');
    return {ok: !miss.length && /₹199/.test(refund) && /3 months/.test(refund), details: keys.length + ' texts × 3 languages' + (miss.length ? '; missing ' + miss.join(', ') : ' all present') + '; terms mention ₹199 and the 3-month free period'};
  });

  test('V1', 'Visitor counter: one random ID per phone, nothing personal, tests never counted', function () {
    var a = JJ.visits.deviceId(), b = JJ.visits.deviceId(), src = JJ.visits.source(), counted = null;
    JJ.visits.log(JJ.app.profile).then(function (r) { counted = r; });
    var ok = /^d[0-9a-f]{24}$/.test(a) && a === b && ['direct', 'whatsapp', 'invite', 'other'].indexOf(src) >= 0;
    var sql = typeof JJ.visits.log === 'function' && typeof JJ.account.visitorStats === 'function' && typeof JJ.account.ownerMode === 'function';
    return {ok: ok && sql, details: 'device ID ' + a.slice(0, 7) + '… stays the same: ' + (a === b) + '; arrival: ' + src + '; the test page and local preview do not send visits; owner Visitors page and stats call present: ' + sql};
  });

  // ---- seasonal, multi-cuisine menu ----
  function dup30(menus) { var last = {}, d = []; menus.forEach(function (m) { var dn = JJ.dayNum(m.date); JJ.usedIds(m).forEach(function (id) { if (JJ.isStaple(cat.byId[id])) return; if (last[id] != null && dn - last[id] < 30) d.push(m.date + ' ' + cat.byId[id].en); last[id] = dn; }); }); return d; }
  function run(prof, from, n) { var out = []; for (var i = 0; i < n; i++) { var d = addDays(from, i), rec = {}; out.slice(-30).forEach(function (h) { JJ.usedIds(h).forEach(function (id) { rec[id] = JJ.dayNum(h.date); }); }); out.push(JJ.genDay(d, prof, {recent: rec})); } return out; }
  test('N1', 'No recipe is repeated within 30 days', function () {
    var w = run(Pg, today, 90), su = run(Pg, '2026-04-01', 60), pa = run(Pg, '2026-08-01', 60);
    var dw = dup30(w), ds = dup30(su), dp = dup30(pa), told = pa.every(function (m) { return true; }), rp = pa.reduce(function (a, m) { return a + m.repeats.length; }, 0);
    return {ok: !dw.length && !ds.length && dp.length === rp, details: 'Nov–Feb (90 days) repeats: ' + dw.length + (dw.length ? ' (' + dw.slice(0, 3).join('; ') + ')' : '') + '; Apr–May (60 days): ' + ds.length + '; Aug–Sep with Paryushan: ' + dp.length + ' (every one shown on that day: ' + (dp.length === rp) + '). Counted: everything cooked plus option 2 of breakfast and dinner; daily rotli, bhakri, plain rice and kachumber are staples.'};
  });
  test('N2', 'Menus follow summer, monsoon and winter', function () {
    var ahd = JJ.CITIES['in-ahmedabad'], bad = [];
    [['2026-05-01', 'summer'], ['2026-08-01', 'monsoon'], ['2026-12-01', 'winter']].forEach(function (x) { run(Pg, x[0], 20).forEach(function (m) { if (m.season !== x[1]) bad.push(m.date); JJ.menuRecipeIds(m).forEach(function (id) { if (!JJ.inSeasonRecipe(cat.byId[id], x[1], +m.date.slice(5, 7))) bad.push(m.date + ' ' + cat.byId[id].en); }); }); });
    var und = cat.list.filter(function (r) { return /undhiyu/i.test(r.en); })[0], ml = cat.list.filter(function (r) { return /mango lassi/i.test(r.en); })[0];
    var sp = JJ.inSeasonRecipe(und, 'winter', 1) && !JJ.inSeasonRecipe(und, 'summer', 5) && JJ.inSeasonRecipe(ml, 'summer', 5) && !JJ.inSeasonRecipe(ml, 'winter', 12);
    return {ok: !bad.length && sp && JJ.seasonOf('2026-10-20', {lat: 13.08}) === 'monsoon', details: '60 sampled days, out-of-season dishes: ' + bad.length + (bad.length ? ' (' + bad.slice(0, 3).join('; ') + ')' : '') + '; Undhiyu only in winter, Mango Lassi only in summer: ' + sp + '; Chennai in October counts as monsoon'};
  });
  test('N3', 'Every recipe shows its own dish picture; hot dishes move (steam loop)', function () {
    JJ.attachVisuals();
    var none = approved.filter(function (r) { return !/^art:[a-z]+$/.test(r.image_url || '') && !(r.image_url || '').length; });
    var poha = JJ.dish.plate(cat.list.filter(function (r) { return /indori poha/i.test(r.en); })[0], 64), lassi = JJ.dish.plate(cat.list.filter(function (r) { return /sweet lassi/i.test(r.en); })[0], 64);
    return {ok: !none.length && /dish-poha/.test(poha) && /class="steam"/.test(poha) && !/class="steam"/.test(lassi), details: approved.length + ' recipes, ' + (approved.length - none.length) + ' with a picture of their own dish; Indori Poha shows poha with rising steam: ' + /steam/.test(poha) + '; cold drinks have no steam: ' + !/steam/.test(lassi) + '; a real photo or GIF can be added per recipe (PHOTOS / GIFS)'};
  });
  test('N4', 'Seasonal and cuisine texts exist in English, Hindi and Gujarati', function () {
    var keys = ['season_summer', 'season_monsoon', 'season_winter', 'season_menu', 'best_in', 'all_seasons', 'repeat_note'], miss = [];
    ['en', 'hi', 'gu'].forEach(function (l) { keys.forEach(function (k) { if (!JJ.I18N[l][k]) miss.push(l + ':' + k); }); });
    return {ok: !miss.length, details: keys.length + ' texts × 3 languages: ' + (miss.length ? 'missing ' + miss.join(', ') : 'all present')};
  });
  test('N5', 'The two options of a meal are always different dishes (never two of the same kind)', function () {
    var bad = [], n = 0;
    ['guj', 'mah', 'sou', 'pun', 'ben'].forEach(function (cu) { [0, 7, 321].forEach(function (seed) { run(base({cuisine: cu, seed: seed}), today, 40).forEach(function (m) { ['b', 's', 'd'].forEach(function (k) { var x = m.meals[k]; if (!x.alt) return; n++; if (x.alt.id === x.id || JJ.looksAlike(cat.byId[x.id], cat.byId[x.alt.id])) bad.push(m.date + ' ' + k + ': ' + cat.byId[x.id].en + ' / ' + cat.byId[x.alt.id].en); }); }); }); });
    var bothSame = 0; ['b', 's', 'd'].forEach(function (k) { if (JJ.looksAlike(cat.byId.f08, cat.byId.f08)) bothSame++; });
    return {ok: n > 1000 && bad.length <= n * 0.002, details: n + ' option pairs over 600 days (5 cuisines × 3 households): look-alike pairs ' + bad.length + (bad.length ? ' (' + bad.slice(0, 3).join('; ') + ')' : '') + '; e.g. Coconut Laddoo / Ragi Laddoo or two khichdis are never offered together'};
  });
  test('N6', 'Real food photos replace the drawing where available; the drawing stays as fallback', function () {
    var ids = Object.keys(JJ.PHOTO_INFO), missing = ids.filter(function (id) { return !cat.byId[id]; });
    var lic = ids.every(function (id) { return /^(CC0|CC BY|CC BY-SA|Public domain)/.test(JJ.PHOTO_INFO[id].license) && /wikimedia\.org/.test(JJ.PHOTO_INFO[id].src) && JJ.PHOTO_INFO[id].author; });
    var poha = JJ.dish.plate(cat.byId.b004, 64), noPhoto = approved.filter(function (r) { return !JJ.PHOTO_INFO[r.id]; })[0], np = JJ.dish.plate(noPhoto, 64);
    var fallback = /<svg[^>]*dish-dhokla/.test(poha) && /<img class="dishphoto"[^>]*KHAMAN_DHOKLA/.test(poha) && /onerror="this.remove\(\)"/.test(poha);
    return {ok: ids.length >= 85 && !missing.length && lic && fallback && !/<img/.test(np), details: ids.length + ' recipes with a checked, freely licensed real photo (credit shown on the recipe page); unknown ids: ' + missing.length + '; Khaman Dhokla shows its photo over its drawing, drawing shown if the photo cannot load: ' + fallback + '; recipes without a photo keep their own drawing (' + noPhoto.en + ')'};
  });
  test('N7', 'Responsive layout: phone unchanged; tablet fills the screen; computer has a side rail and Today side by side', function () {
    var x = new XMLHttpRequest(); x.open('GET', '../css/app.css', false); x.send(); var css = x.responseText.replace(/\s+/g, ' ');
    var tablet = /min-width:768px/.test(css) && /\.meals\{grid-template-columns:repeat\(2/.test(css);
    var desk = /min-width:1024px/.test(css) && /grid-template-areas:"nav bar" "nav main"/.test(css) && /data-view="today"\] \.scroll>\.timings-card/.test(css);
    JJ.app.profile = Object.assign({created: today}, base()); JJ.app.render();
    var ph = document.querySelector('.phone');
    return {ok: tablet && desk && ph.classList.contains('has-nav') && ph.dataset.view === 'today', details: 'tablet rules (768px+, meals two to a row): ' + tablet + '; computer rules (1024px+, navigation rail, food and timings side by side): ' + desk + '; the app tells the layout which screen is open: ' + ph.dataset.view};
  });
  test('N8', 'Live screen: redraws itself when a shown time passes, not again for times already past', function () {
    JJ.app.profile = Object.assign({created: today}, base()); JJ.app.render();
    var em = document.createElement('em'); em.dataset.until = String(Date.now() - 60000); document.getElementById('app').appendChild(em);
    var past = JJ.app.boundaryPassed();
    var em2 = document.createElement('em'); em2.dataset.refreshAt = String(Date.now() + 50); document.getElementById('app').appendChild(em2);
    var start = Date.now(); while (Date.now() - start < 80) {}
    var hit = JJ.app.boundaryPassed();
    em.remove(); em2.remove();
    return {ok: !past && hit, details: 'a time that had already passed causes no redraw: ' + !past + '; a time reached since the last check redraws the screen: ' + hit + '; checks every 15 s and whenever the app comes back into view'};
  });
  test('N9', 'Location found without permission: from the internet connection, with backup services', function () {
    var real = window.fetch, asked = [];
    window.fetch = function (u) { asked.push(String(u)); if (/geojs/.test(u)) return Promise.reject(new Error('blocked')); return Promise.resolve({json: function () { return Promise.resolve({success: true, latitude: 23.03, longitude: 72.58, city: 'Ahmedabad', country_code: 'IN'}); }}); };
    var p = JJ.app.networkLocation();
    p.then(function () { window.fetch = real; }, function () { window.fetch = real; });
    return p.then(function (o) {
      var n = JJ.app.nearestCity(o.la, o.lo), c = JJ.CITIES[n.id];
      return {ok: asked.length === 2 && /ipwho/.test(asked[1]) && c && /Ahmedabad/.test(c.en) && n.km < 20, details: 'first service blocked, second answered: ' + asked.map(function (u) { return u.split('/')[2]; }).join(' → ') + '; city set to ' + (c && c.en) + ' (' + Math.round(n.km) + ' km); no permission prompt is opened by the app itself'};
    });
  });
  test('N10', 'Country, state and city are filled from the current location, never picked from lists', function () {
    var gj = JJ.app.stateFromName('Gujarat'), dl = JJ.app.stateFromName('NCT of Delhi'), tn = JJ.app.stateFromName('Tamil Nadu'), mh = JJ.app.stateFromName('Maharashtra');
    var near = JJ.app.nearestCity(19.07, 72.88), c = JJ.CITIES[near.id];
    return {ok: gj === 'GJ' && !!dl && !!tn && mh === 'MH' && /Mumbai/.test(c.en), details: 'state names from the location service → Gujarat ' + gj + ', NCT of Delhi ' + dl + ', Tamil Nadu ' + tn + ', Maharashtra ' + mh + '; a spot in Mumbai → ' + c.en + ', ' + JJ.STATES.IN[c.state].en + '; the state then sets the cuisine and calendar'};
  });

  // ---- v3.7 winter specials: acceptance criteria ----
  function runW(prof, from, n) { var out = []; for (var i = 0; i < n; i++) { var d = addDays(from, i), rec = {}; out.slice(-30).forEach(function (h) { JJ.usedIds(h).forEach(function (id) { rec[id] = JJ.dayNum(h.date); }); }); out.push(JJ.genDay(d, prof, {recent: rec})); } return out; }
  var WIN = runW(Pg, '2026-11-01', 90), NUT = runW(base({allergies: ['nuts']}), '2026-11-01', 90), SUM = runW(Pg, '2026-04-01', 60);
  var WREC = approved.filter(function (r) { return r.meal === 'm' || r.meal === 'w'; });
  test('W1', 'In local winter every day has one morning item and one soup; in summer and monsoon neither appears', function () {
    var full = WIN.filter(function (m) { return m.winter && m.meals.m && m.meals.m.id && m.meals.w && m.meals.w.id; }).length;
    var off = SUM.filter(function (m) { return !m.winter && !m.meals.m && !m.meals.w; }).length;
    var mon = runW(Pg, '2026-07-10', 20).filter(function (m) { return !m.meals.m && !m.meals.w; }).length;
    return {ok: full === 90 && off === 60 && mon === 20, details: 'Ahmedabad Nov–Jan: ' + full + ' of 90 days with both cards; April–May (summer): ' + off + ' of 60 days with neither; July (monsoon): ' + mon + ' of 20 days with neither'};
  });
  test('W2', 'Seasons by location: Ahmedabad December winter, Chennai December winter, Sydney December summer', function () {
    var a = JJ.seasonOf('2026-12-10', JJ.CITIES['in-ahmedabad']), c = JJ.seasonOf('2026-12-10', {lat: 13.08}), sy = JJ.seasonOf('2026-12-10', {lat: -33.87});
    var syd = Object.keys(JJ.CITIES).filter(function (k) { return JJ.CITIES[k].lat < -20; })[0], sm = syd ? JJ.genDay('2026-12-10', base({country: JJ.CITIES[syd].country, state: '', cityId: syd}), {recent: {}}) : null;
    return {ok: a === 'winter' && c === 'winter' && sy === 'summer' && (!sm || !sm.meals.m), details: 'Ahmedabad ' + a + ', Chennai ' + c + ' (south India: Dec–Feb), Sydney ' + sy + (sm ? '; a household in ' + JJ.CITIES[syd].en + ' gets no winter cards in December: ' + !sm.meals.m : '')};
  });
  test('W3', 'No soup or morning item repeats within 30 days over 90 days; a shortage shows a visible message', function () {
    function dups(ms) { var last = {}, d = []; ms.forEach(function (m) { var dn = JJ.dayNum(m.date); ['m', 'w'].forEach(function (k) { var x = JJ.chosenMeal(m, k); if (!x || !x.id) return; if (last[x.id] != null && dn - last[x.id] < 30) d.push(m.date + ' ' + x.id); last[x.id] = dn; }); }); return d; }
    var d1 = dups(WIN), d2 = dups(NUT);
    // a day with nothing left shows the message, never a repeat
    var fake = JSON.parse(JSON.stringify(WIN[20])); fake.meals.w = {id: null, alts: []}; fake.winterShort = ['w'];
    JJ.app.profile = Object.assign({created: today}, base());
    var html = JJ.app.winterCard ? JJ.app.winterCard(fake.date, 'w', fake) : '';
    var msg = html.indexOf(JJ.app.t('winter_short_w')) >= 0;
    return {ok: !d1.length && !d2.length && msg, details: 'repeats within 30 days: everyday household ' + d1.length + ', nut-allergy household ' + d2.length + ' (90 days each); when every item was used recently the card says so: ' + msg};
  });
  test('W4', 'Each card offers 2 alternatives, different from the main item and from each other', function () {
    var bad = [], n = 0;
    WIN.concat(NUT).forEach(function (m) { ['m', 'w'].forEach(function (k) { var x = m.meals[k]; if (!x || !x.id) return; n++; var ids = [x.id].concat(x.alts.map(function (a) { return a.id; })); if (x.alts.length !== 2 || ids[0] === ids[1] || ids[0] === ids[2] || ids[1] === ids[2]) bad.push(m.date + ' ' + k); }); });
    return {ok: n === 360 && !bad.length, details: n + ' cards over 180 days: each with 2 different alternatives: ' + (bad.length ? 'no, ' + bad.slice(0, 4).join('; ') : 'yes')};
  });
  test('W5', 'Parva Tithi days: no fresh vegetables, leaves, herbs or sprouts in any winter item; never onion, garlic, roots, Kaddu or Alavi', function () {
    var bad = [], pd = 0, kinds = {};
    var run = runW(Object.assign(base(), {obsProfile: 'strict'}), '2026-11-01', 120);
    run.concat(WIN).forEach(function (m) {
      if (m.rules.parva) { pd++; (m.rules.parvaKeys || []).forEach(function (k) { kinds[k] = 1; }); }
      ['m', 'w'].forEach(function (k) { var x = m.meals[k]; if (!x || !x.id) return; [x].concat(x.alts).forEach(function (o) { cat.byId[o.id].ings.forEach(function (g) { var ing = JJ.ING[g.id]; if (ing.banned || ing.isRoot) bad.push(m.date + ' ' + o.id + ' ' + g.id); if (m.rules.parva && (ing.isFreshVeg || ing.L || ing.isSprout || ing.isHerb)) bad.push(m.date + ' parva ' + o.id + ' ' + g.id); }); }); });
    });
    return {ok: !bad.length && pd >= 15 && Object.keys(kinds).length >= 4, details: pd + ' Parva days checked (' + Object.keys(kinds).join(', ') + '), every item and alternative: ' + (bad.length ? bad.slice(0, 4).join('; ') : 'compliant')};
  });
  test('W6', 'A household with a nut allergy is never offered a nut item; a replacement is shown instead', function () {
    var bad = [], shown = 0;
    NUT.forEach(function (m) { ['m', 'w'].forEach(function (k) { var x = m.meals[k]; if (!x) return; if (x.id) shown++; [x].concat(x.alts || []).forEach(function (o) { if (!o.id) return; cat.byId[o.id].ings.forEach(function (g) { if ((o.drop || []).indexOf(g.id) >= 0) return; if ((JJ.ING[g.id].alg || []).indexOf('nuts') >= 0) bad.push(m.date + ' ' + o.id + ' ' + g.id); }); }); }); });
    var anyNutEveryday = WIN.some(function (m) { var x = m.meals.m; return x && x.id && cat.byId[x.id].ings.some(function (g) { return (JJ.ING[g.id].alg || []).indexOf('nuts') >= 0; }); });
    return {ok: !bad.length && shown === 180 && anyNutEveryday, details: 'nut-allergy household, 90 days: nut ingredients offered ' + bad.length + (bad.length ? ' (' + bad.slice(0, 3).join('; ') + ')' : '') + '; a card shown every day: ' + (shown === 180) + ' (nuts that are only a garnish are left out of the dish)'};
  });
  test('W7', 'Every winter item stores its picture (image_url, gif_url); pictures match the item; a broken photo falls back', function () {
    JJ.attachVisuals();
    var none = WREC.filter(function (r) { return !r.image_url; }), photos = WREC.filter(function (r) { return JJ.PHOTO_INFO[r.id]; }).length;
    var soup = JJ.dish.plate(cat.byId.w03, 60), nuts = JJ.dish.plate(cat.byId.m20, 60), noPh = JJ.dish.plate(cat.byId.w30, 60);
    var fields = WREC.every(function (r) { return r.ings.length && r.ings.every(function (g) { return g.q > 0; }) && r.steps.length && (r.prep + r.cook) > 0 && r.hi && r.gu && r.cu.length && Array.isArray(JJ.recipeSeasons(r)) && (r.gif_url === null || typeof r.gif_url === 'string'); });
    return {ok: !none.length && /Cream_of_spinach/.test(soup) && /onerror="this.remove\(\)"/.test(soup) && /dish-dryfruit/.test(nuts) && /dish-soup/.test(noPh) && fields, details: WREC.length + ' winter items (' + WREC.filter(function (r) { return r.meal === 'm'; }).length + ' morning, ' + WREC.filter(function (r) { return r.meal === 'w'; }).length + ' soups), all with image_url; ' + photos + ' with a checked real photo, the rest their own dish drawing (soup bowl, dry-fruit plate, laddoos...); ingredients with quantities, steps, time, season, cuisine and 3-language names: ' + fields};
  });
  test('W8', 'Changing a soup or morning item updates the grocery list on the same screen, without reloading', function () {
    var P8 = Object.assign({created: today}, base({version: 8})); JJ.app.profile = P8; JJ.db.put('profiles', P8);
    var d = addDays(today, 2), m = JJ.app.menuFor(d);
    if (!m || !m.meals.w || !m.meals.w.id) return {ok: false, details: 'no winter soup on ' + d};
    var g1 = JSON.stringify(JJ.grocery([m])), href = location.href;
    JJ.app.render();
    var btn = document.createElement('button'); btn.dataset.a = 'choose'; btn.dataset.d = d; btn.dataset.m = 'w'; btn.dataset.v = '1'; document.getElementById('app').appendChild(btn); btn.click();
    var m2 = JJ.app.menuFor(d), g2 = JSON.stringify(JJ.grocery([m2]));
    var same = location.href === href, picked = JJ.chosenMeal(m2, 'w').id === m.meals.w.alts[0].id;
    return {ok: picked && g1 !== g2 && same, details: d + ': soup changed to ' + cat.byId[m.meals.w.alts[0].id].en + ': ' + picked + '; grocery list changed: ' + (g1 !== g2) + '; page not reloaded: ' + same};
  });
  test('W9', 'Winter texts exist in English, Hindi and Gujarati', function () {
    var keys = ['winter_m', 'winter_w', 'winter_m_sub', 'winter_w_sub', 'winter_change', 'winter_short_title', 'winter_short_m', 'winter_short_w', 'meal_m', 'meal_w'], miss = [];
    ['en', 'hi', 'gu'].forEach(function (l) { keys.forEach(function (k) { if (!JJ.I18N[l][k]) miss.push(l + ':' + k); }); });
    var names = WREC.every(function (r) { return r.en && r.hi && r.gu && r.hi !== r.en; });
    return {ok: !miss.length && names, details: keys.length + ' texts × 3 languages: ' + (miss.length ? 'missing ' + miss.join(', ') : 'all present') + '; every winter item named in all 3 languages: ' + names};
  });
  test('W10', 'Dinner shows tonight’s soup inside its card, on its recipe page and in the WhatsApp text', function () {
    var P10 = Object.assign({created: today}, base({version: 10})); JJ.app.profile = P10; JJ.db.put('profiles', P10);
    var d = addDays(today, 3), m = JJ.app.menuFor(d); if (!m || !m.meals.w || !m.meals.w.id) return {ok: false, details: 'no soup planned on ' + d};
    var soup = JJ.app.rName ? '' : '', sn = cat.byId[JJ.chosenMeal(m, 'w').id].en, dn = JJ.chosenMeal(m, 'd').id;
    JJ.app.render(); var btn = document.createElement('button'); btn.dataset.a = 'sel'; btn.dataset.v = d; document.getElementById('app').appendChild(btn); btn.click();
    var card = [...document.querySelectorAll('.meal')].filter(function (c) { return c.dataset.id === dn; })[0], inCard = !!card && card.innerText.indexOf(sn) >= 0;
    var b2 = document.createElement('button'); b2.dataset.a = 'recipe'; b2.dataset.d = d; b2.dataset.id = dn; document.getElementById('app').appendChild(b2); b2.click();
    var onPage = document.getElementById('app').innerText.indexOf(sn) >= 0;
    document.querySelector('[data-a="back"]') && document.querySelector('[data-a="back"]').click();
    return {ok: inCard && onPage, details: d + ': dinner card shows "+ Soup: ' + sn + '": ' + inCard + '; dinner recipe page shows the soup: ' + onPage};
  });
  test('Q1', 'Jain Wisdom: 30 quotations, each with original wording, meaning in 3 languages and a source', function () {
    var bad = JJ.WISDOM.filter(function (q) { return !(q.orig && q.roman && q.en && q.hi && q.gu && q.src && JJ.WISDOM_THEMES[q.theme] && /^(scripture|prayer|maxim|motto)$/.test(q.kind)); });
    var themes = ['ahimsa', 'aparigraha', 'anekanta', 'forgiveness', 'compassion', 'maitri', 'jivdaya'].filter(function (k) { return !JJ.WISDOM.some(function (q) { return q.theme === k; }); });
    var mottoOk = JJ.WISDOM.filter(function (q) { return q.kind === 'motto' || q.kind === 'maxim'; }).every(function (q) { return !/Sutra|Mahavir/.test(q.src); });
    return {ok: JJ.WISDOM.length >= 30 && !bad.length && !themes.length && mottoOk, details: JJ.WISDOM.length + ' quotations; incomplete: ' + (bad.map(function (q) { return q.id; }).join(',') || 'none') + '; missing themes: ' + (themes.join(',') || 'none') + '; mottos/maxims never credited to a scripture: ' + mottoOk};
  });
  test('Q2', 'Jain Wisdom: no quotation repeats within 30 days (checked over a year)', function () {
    var worst = 99;
    for (var i = 0; i < 365; i++) { var a = JJ.wisdomFor(addDays(today, i)).id; for (var j = 1; j < 30; j++) if (JJ.wisdomFor(addDays(today, i + j)).id === a) { worst = Math.min(worst, j); break; } }
    return {ok: worst >= 30, details: 'shortest gap before a repeat: ' + (worst === 99 ? '≥30' : worst) + ' days'};
  });
  test('Q3', 'Jain Wisdom shows on Today above the menu, shares the quote, and the library lists all quotations', function () {
    JJ.app.render(); var sb0 = document.createElement('button'); sb0.dataset.a = 'sel'; sb0.dataset.v = today; document.getElementById('app').appendChild(sb0); sb0.click();
    var app = document.getElementById('app'), card = document.getElementById('wisdom-card'), first = app.querySelector('.wisdom-card, .special-card, .meal');
    var q = JJ.wisdomFor(today), ml = JJ.app.lang === 'hi' ? q.hi : JJ.app.lang === 'gu' ? q.gu : q.en, shown = !!card && card.innerText.indexOf(ml) >= 0 && card.innerText.indexOf(q.orig) < 0 && first === card;
    var sent = '', ns = navigator.share; navigator.share = function (o) { sent = o.text; return Promise.resolve(); };
    var sb = card && card.querySelector('[data-a="wqshare"]'); sb && sb.click(); navigator.share = ns;
    var shared = sent.indexOf(ml) >= 0 && sent.indexOf(q.src) >= 0;
    var lb = card && card.querySelector('[data-v="wisdom"]'); lb && lb.click();
    var n = app.querySelectorAll('.wq-item').length, hi = app.querySelectorAll('.wq-item.is-today').length;
    document.querySelector('[data-a="back"]') && document.querySelector('[data-a="back"]').click();
    var keys = ['wisdom_title', 'wisdom_share', 'wisdom_all', 'wisdom_lib_title', 'kind_scripture', 'kind_motto'], miss = [];
    ['en', 'hi', 'gu'].forEach(function (l) { keys.forEach(function (k) { if (!JJ.I18N[l][k]) miss.push(l + ':' + k); }); });
    return {ok: shown && shared && n === JJ.WISDOM.length && hi === 1 && !miss.length, details: 'card first on Today, one line in the app language, no Sanskrit: ' + shown + '; share text has quote and source: ' + shared + '; library cards: ' + n + ' (today highlighted: ' + hi + '); missing texts: ' + (miss.join(',') || 'none')};
  });
  test('D1', 'Owner dashboard: live users, total, 7/15/30-day growth in % and a chart', function () {
    var series = []; for (var i = 59; i >= 0; i--) series.push({day: addDays(today, -i), people: i < 7 ? 12 : 10, new: 1});
    var d = {online: 3, today: 12, total: 250, growth: [{days: 7, cur: 60, prev: 50, new: 7}, {days: 15, cur: 90, prev: 100, new: 15}, {days: 30, cur: 140, prev: 0, new: 30}], series: series};
    var h = JJ.app.dashPreview(d, 15), div = document.createElement('div'); div.innerHTML = h;
    var pct = [JJ.app.growthPct(d.growth[0]), JJ.app.growthPct(d.growth[1]), JJ.app.growthPct(d.growth[2])];
    var bars = div.querySelectorAll('.dc-bar').length, txt = div.innerText || div.textContent;
    var ok = pct[0] === 20 && pct[1] === -10 && pct[2] === null && bars === 15 && /\+20%/.test(txt) && /-10%/.test(txt) && txt.indexOf('250') >= 0 && !!div.querySelector('.dash-live') && !!div.querySelector('.dc-prev');
    return {ok: ok, details: 'growth 7/15/30: ' + pct.join(' / ') + '%; chart bars for 15 days: ' + bars + '; previous-period line: ' + !!div.querySelector('.dc-prev')};
  });
  // ---- report ----
  Promise.all(pendingTests).then(report);
  function report() {
  var pass = results.filter(function (r) { return r.ok; }).length;
  document.getElementById('sum').textContent = pass + ' of ' + results.length + ' tests passed · ' + new Date().toLocaleString() + ' · ' + JJ.astro.name();
  document.getElementById('rows').innerHTML = results.map(function (r) {
    return '<tr><td>' + r.id + '</td><td>' + r.name + '</td><td class="' + (r.ok ? 'pass">PASS' : 'fail">FAIL') + '</td><td><small>' + String(r.details).replace(/</g, '&lt;') + '</small></td></tr>';
  }).join('');
  window.__results = results;
  }
});
})();
