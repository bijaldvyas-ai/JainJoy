/* JainJoy Panchang engine.
   Tithi = 12-degree step of (Moon - Sun) longitude. The tithi of a civil day is the tithi
   prevailing at local sunrise (udaya tithi) in the user's city. Jain parva rule for skipped
   or repeated tithis (Umaswati): "kshaye purva tithi karya, vriddhau karya tathottara" -
   a skipped (kshaya) tithi is observed on the previous day, a repeated (vriddhi) tithi on
   the second day. Lunar months are named by the sidereal sign of the Sun at the new moon
   (Lahiri ayanamsa); purnimanta regions shift the Krishna-paksha month name by one. */
(function (JJ) {
'use strict';
var DAY = 864e5, RATE = 12.190749; // mean elongation speed, degrees per day
var PARVA_T = {5: 1, 8: 1, 14: 1, 15: 1, 23: 1, 29: 1, 30: 1}; // Sud Pancham, Aatham (Sud/Vad), Chaudas (Sud/Vad), Poonam, Amas
function mod(a, n) { return ((a % n) + n) % n; }
function tithiAt(ms) { return Math.floor(JJ.astro.elong(ms) / 12) + 1; } // 1..30

/* time (ms) when elongation reaches `target` degrees (mod 360), searching near `ms` */
function solveElong(ms, target) {
  var t = ms;
  for (var i = 0; i < 8; i++) {
    var d = mod(target - JJ.astro.elong(t) + 180, 360) - 180;
    if (Math.abs(d) < 1e-5) break;
    t += d / RATE * DAY;
  }
  return t;
}
function tithiEnd(ms) { var e = JJ.astro.elong(ms); return solveElong(ms + (Math.floor(e / 12) * 12 + 12 - e) / RATE * DAY, Math.floor(e / 12) * 12 + 12); }
function prevNewMoon(ms) { var e = JJ.astro.elong(ms); return solveElong(ms - e / RATE * DAY, 0); }
function nextNewMoon(ms) { var e = JJ.astro.elong(ms); return solveElong(ms + (360 - e) / RATE * DAY, 360); }
function rashiAt(ms) { return Math.floor(mod(JJ.astro.sunLong(ms) - JJ.astro.ayanamsa(ms), 360) / 30); }

JJ.MONTHS = [
  ['Chaitra','चैत्र','ચૈત્ર'],['Vaishakh','वैशाख','વૈશાખ'],['Jeth','ज्येष्ठ','જેઠ'],['Ashadh','आषाढ़','અષાઢ'],
  ['Shravan','श्रावण','શ્રાવણ'],['Bhadarvo','भाद्रपद','ભાદરવો'],['Aso','आश्विन','આસો'],['Kartak','कार्तिक','કારતક'],
  ['Magshar','मार्गशीर्ष','માગશર'],['Posh','पौष','પોષ'],['Maha','माघ','મહા'],['Fagan','फाल्गुन','ફાગણ']
];
JJ.TITHI_NAMES = {
  en: ['Ekam','Beej','Trij','Choth','Pancham','Chhath','Satam','Aatham','Nom','Dasham','Agiyaras','Baras','Teras','Chaudas','Punam','Amas'],
  hi: ['एकम','दूज','तीज','चौथ','पंचमी','छठ','सातम','आठम','नवमी','दशमी','ग्यारस','बारस','तेरस','चौदस','पूनम','अमावस'],
  gu: ['એકમ','બીજ','ત્રીજ','ચોથ','પાંચમ','છઠ','સાતમ','આઠમ','નોમ','દશમ','અગિયારસ','બારસ','તેરસ','ચૌદસ','પૂનમ','અમાસ']
};
JJ.tithiName = function (t, lang) { var n = JJ.TITHI_NAMES[lang] || JJ.TITHI_NAMES.en; return t === 15 ? n[14] : t === 30 ? n[15] : n[(t - 1) % 15]; };

/* Jain observances by amanta month (0 = Chaitra), paksha and tithi. trad: all | swt | dig */
JJ.OBSERVANCES = [
  {k:'mahavir_janma', m:0, p:'S', n:13, trad:'all', en:'Mahavir Janma Kalyanak', hi:'महावीर जन्म कल्याणक', gu:'મહાવીર જન્મ કલ્યાણક'},
  {k:'oli_chaitra', m:0, p:'S', from:7, to:15, trad:'swt', en:'Ayambil Oli (Chaitra)', hi:'आयंबिल ओली (चैत्र)', gu:'આયંબિલ ઓળી (ચૈત્ર)'},
  {k:'akshaya_tritiya', m:1, p:'S', n:3, trad:'all', en:'Akshaya Tritiya (Varshitap Parna)', hi:'अक्षय तृतीया (वर्षीतप पारणा)', gu:'અક્ષય તૃતીયા (વર્ષીતપ પારણાં)'},
  {k:'chaumasi_ashadh', m:3, p:'S', n:14, trad:'all', en:'Ashadhi Chaumasi Chaudas (Chaturmas begins)', hi:'आषाढ़ी चौमासी चौदस (चातुर्मास आरंभ)', gu:'અષાઢી ચોમાસી ચૌદસ (ચાતુર્માસ પ્રારંભ)'},
  {k:'paryushan', m:4, p:'K', from:12, to:15, trad:'swt', en:'Paryushan Parva', hi:'पर्युषण पर्व', gu:'પર્યુષણ પર્વ'},
  {k:'paryushan', m:5, p:'S', from:1, to:3, trad:'swt', en:'Paryushan Parva', hi:'पर्युषण पर्व', gu:'પર્યુષણ પર્વ'},
  {k:'paryushan', m:4, p:'K', from:12, to:15, trad:'swt', en:'Paryushan Parva', hi:'पर्युषण पर्व', gu:'પર્યુષણ પર્વ'},
  {k:'paryushan', m:5, p:'S', from:1, to:3, trad:'swt', en:'Paryushan Parva', hi:'पर्युषण पर्व', gu:'પર્યુષણ પર્વ'},
  {k:'samvatsari', m:5, p:'S', n:4, trad:'swt', en:'Samvatsari (end of Paryushan)', hi:'संवत्सरी (पर्युषण का अंतिम दिन)', gu:'સંવત્સરી (પર્યુષણનો છેલ્લો દિવસ)'},
  {k:'das_lakshan', m:5, p:'S', from:5, to:14, trad:'dig', en:'Das Lakshan Parva', hi:'दशलक्षण पर्व', gu:'દશલક્ષણ પર્વ'},
  {k:'anant_chaudas', m:5, p:'S', n:14, trad:'dig', en:'Anant Chaturdashi', hi:'अनंत चतुर्दशी', gu:'અનંત ચતુર્દશી'},
  {k:'kshamavani', m:5, p:'K', n:1, trad:'dig', en:'Kshamavani Parva', hi:'क्षमावाणी पर्व', gu:'ક્ષમાવાણી પર્વ'},
  {k:'oli_aso', m:6, p:'S', from:7, to:15, trad:'swt', en:'Ayambil Oli (Aso)', hi:'आयंबिल ओली (आसो)', gu:'આયંબિલ ઓળી (આસો)'},
  {k:'vagh_baras', m:6, p:'K', n:12, eve:1, trad:'all', en:'Vagh Baras', hi:'वाघ बारस', gu:'વાઘ બારસ'},
  {k:'dhanteras', m:6, p:'K', n:13, eve:1, trad:'all', en:'Dhanteras', hi:'धनतेरस', gu:'ધનતેરસ'},
  {k:'kali_chaudas', m:6, p:'K', n:14, eve:1, trad:'all', en:'Kali Chaudas', hi:'काली चौदस', gu:'કાળી ચૌદસ'},
  {k:'lakshmi_pujan', m:6, p:'K', n:15, eve:1, trad:'all', en:'Diwali – Lakshmi Pujan (evening)', hi:'दीपावली – लक्ष्मी पूजन (शाम)', gu:'દિવાળી – લક્ષ્મી પૂજન (સાંજ)'},
  {k:'diwali', m:6, p:'K', n:15, trad:'all', en:'Diwali – Mahavir Nirvan Kalyanak', hi:'दीपावली – महावीर निर्वाण कल्याणक', gu:'દિવાળી – મહાવીર નિર્વાણ કલ્યાણક'},
  {k:'new_year', m:7, p:'S', n:1, trad:'all', en:'Jain New Year – Gautam Swami Kevalgnan', hi:'जैन नववर्ष – गौतम स्वामी केवलज्ञान', gu:'જૈન નૂતન વર્ષ – ગૌતમ સ્વામી કેવળજ્ઞાન'},
  {k:'bhai_beej', m:7, p:'S', n:2, trad:'all', en:'Bhai Beej', hi:'भाई दूज', gu:'ભાઈબીજ'},
  {k:'gyan_pancham', m:7, p:'S', n:5, trad:'swt', en:'Gyan Pancham (Labh Pancham)', hi:'ज्ञान पंचमी (लाभ पंचमी)', gu:'જ્ઞાન પંચમી (લાભ પાંચમ)'},
  {k:'chaumasi_kartak', m:7, p:'S', n:14, trad:'all', en:'Kartaki Chaumasi Chaudas', hi:'कार्तिक चौमासी चौदस', gu:'કારતકી ચોમાસી ચૌદસ'},
  {k:'kartik_punam', m:7, p:'S', n:15, trad:'all', en:'Kartik Purnima (Siddhachal Yatra)', hi:'कार्तिक पूर्णिमा (सिद्धाचल यात्रा)', gu:'કારતક પૂનમ (સિદ્ધાચલ યાત્રા)'},
  {k:'maun_ekadashi', m:8, p:'S', n:11, trad:'swt', en:'Maun Ekadashi', hi:'मौन एकादशी', gu:'મૌન એકાદશી'},
  {k:'posh_dashami', m:8, p:'K', n:10, trad:'all', en:'Posh Dashami – Parshvanath Janma Kalyanak', hi:'पौष दशमी – पार्श्वनाथ जन्म कल्याणक', gu:'પોષ દશમી – પાર્શ્વનાથ જન્મ કલ્યાણક'},
  {k:'meru_teras', m:9, p:'K', n:13, trad:'all', en:'Meru Trayodashi – Rishabhdev Nirvan', hi:'मेरु त्रयोदशी – ऋषभदेव निर्वाण', gu:'મેરુ તેરસ – ઋષભદેવ નિર્વાણ'},
  {k:'chaumasi_fagan', m:11, p:'S', n:14, trad:'all', en:'Fagan Chaumasi Chaudas', hi:'फाल्गुन चौमासी चौदस', gu:'ફાગણ ચોમાસી ચૌદસ'},
  {k:'rishabh_janma', m:11, p:'K', n:8, trad:'all', en:'Rishabhdev Janma Kalyanak (Varshitap begins)', hi:'ऋषभदेव जन्म कल्याणक (वर्षीतप आरंभ)', gu:'ઋષભદેવ જન્મ કલ્યાણક (વર્ષીતપ પ્રારંભ)'}
];

var cache = new Map();
function city(c) { return c; }

/* Raw sunrise data for a civil date in a city */
function sunDay(iso, c) {
  var key = 's|' + iso + '|' + c.lat + '|' + c.lon;
  if (cache.has(key)) return cache.get(key);
  var mid = JJ.tz.midnight(iso, c.tz);
  var rise = JJ.astro.riseSet(mid, c.lat, c.lon, +1), set = JJ.astro.riseSet(mid, c.lat, c.lon, -1);
  if (rise == null) rise = mid + 6 * 36e5; // polar fallback: 06:00 local
  if (set == null) set = mid + 18 * 36e5;
  var r = {iso: iso, mid: mid, rise: rise, set: set, t: tithiAt(rise)};
  cache.set(key, r); return r;
}
function addDays(iso, k) { var d = new Date(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) + k * DAY); return d.toISOString().slice(0, 10); }
JJ.addDays = addDays;

/* amanta month of an instant: {m: 0..11, adhik: bool} */
function lunarMonth(ms) {
  var key = 'm|' + Math.round(ms / 36e5);
  if (cache.has(key)) return cache.get(key);
  var nm = prevNewMoon(ms), nn = nextNewMoon(ms + 3600e3);
  if (nn - nm < 25 * DAY) nn = nextNewMoon(nm + 27 * DAY);
  var r1 = rashiAt(nm), r2 = rashiAt(nn);
  var res = {m: (r1 + 1) % 12, adhik: r1 === r2, start: nm, end: nn};
  cache.set(key, res); return res;
}

/* Full panchang for a civil date. prof: {calendar: 'amanta'|'purnimanta', trad: 'Shwetambar'|'Digambar', subsect} */
JJ.panchang = function (iso, c, prof) {
  prof = prof || {};
  var key = 'p|' + iso + '|' + c.lat + '|' + c.lon + '|' + (prof.calendar || '') + '|' + (prof.trad || '') + '|' + (prof.subsect || '');
  if (cache.has(key)) return cache.get(key);
  var today = sunDay(iso, c), prev = sunDay(addDays(iso, -1), c), next = sunDay(addDays(iso, 1), c);
  var t = today.t, n = ((t - 1) % 15) + 1, paksha = t <= 15 ? 'S' : 'K';
  var vriddhiFirst = next.t === t;             // same tithi at next sunrise: observe on the second day
  var vriddhiSecond = prev.t === t;
  var skipped = mod(next.t - t, 30) === 2 ? (t % 30) + 1 : null; // kshaya tithi between today and tomorrow
  var observed = [];
  if (!vriddhiFirst) observed.push(t);
  if (skipped) observed.push(skipped);
  /* Shwetambar Jain panchang (Tapagachh rule, as printed in Gujarati Jain calendars): Poonam and Amas
     are never merged with Chaudas. If Poonam/Amas is kshaya, the Chaudas-at-sunrise day becomes
     Poonam/Amas and the Terash-at-sunrise day becomes Chaudas (Terash is the tithi that drops).
     If Poonam/Amas is vriddhi, Terash repeats instead: Terash, Terash, Chaudas, Poonam/Amas.
     jt is the tithi the day is shown and observed as; t stays the astronomical sunrise tithi. */
  var jt = t, shift = null, sunT = t;
  if (prof.trad !== 'Digambar') {
    var next2 = sunDay(addDays(iso, 2), c);
    var full = function (x) { return x === 15 || x === 30; };
    if (skipped && full(skipped) && (t === 14 || t === 29)) { jt = skipped; observed = [skipped]; shift = 'kshaya'; }
    else if ((t === 13 || t === 28) && next.t === t + 1 && mod(next2.t - next.t, 30) === 2 && full(next.t + 1)) { jt = t + 1; observed = [jt]; shift = 'moved'; }
    else if (full(t) && next.t === t) { jt = t - 1; observed = [jt]; shift = 'vriddhi'; }
    else if ((t === 14 || t === 29) && next.t === t + 1 && next2.t === t + 1) { jt = t - 1; observed = [jt]; shift = 'vriddhi'; }
    // any other Parva tithi: kshaya -> the day before is shown and kept as that Parva tithi;
    // vriddhi -> the first of the two days is shown as the tithi before it (that tithi repeats)
    else if (skipped && PARVA_T[skipped] && !PARVA_T[t]) { jt = skipped; observed = [skipped]; shift = 'kshaya'; }
    else if (PARVA_T[t] && next.t === t && !PARVA_T[t - 1]) { jt = t - 1; observed = [jt]; shift = 'vriddhi'; }
  }
  if (jt !== t) { t = jt; n = ((t - 1) % 15) + 1; paksha = t <= 15 ? 'S' : 'K'; }
  function isN(list, k) { return list.some(function (x) { return ((x - 1) % 15) + 1 === k; }); }
  var lm = lunarMonth(today.rise);
  var monthIdx = lm.m;
  var shownMonth = (prof.calendar === 'purnimanta' && paksha === 'K') ? (monthIdx + 1) % 12 : monthIdx;
  var obs = [];
  var dig = prof.trad === 'Digambar', swt = !dig;
  observed.forEach(function (tt) {
    var nn = ((tt - 1) % 15) + 1, pp = tt <= 15 ? 'S' : 'K';
    JJ.OBSERVANCES.forEach(function (o) {
      if (o.eve) return; // evening festivals are matched at sunset below
      if (lm.adhik) return; // festivals are kept in the regular (nija) month
      if (o.m !== monthIdx || o.p !== pp) return;
      if (o.trad === 'swt' && !swt) return; if (o.trad === 'dig' && !dig) return;
      var hit = o.n ? o.n === nn : (nn >= o.from && nn <= o.to);
      if (o.k === 'samvatsari' && /Sthanakvasi|Terapanth/.test(prof.subsect || '')) hit = nn === 5;
      // the 7 days before Samvatsari (one day later where Samvatsari is on Bhadarva Sud 5)
      if (o.k === 'paryushan' && /Sthanakvasi|Terapanth/.test(prof.subsect || '')) hit = o.p === 'K' ? nn >= 13 : nn <= 4;
      if (hit && obs.indexOf(o) < 0) obs.push(o);
    });
  });
  // Household festivals celebrated in the evening (Dhanteras, Lakshmi Pujan...) fall on the day
  // whose sunset has the tithi, not the sunrise tithi used for Jain observances.
  var te = tithiAt(today.set), lme = lunarMonth(today.set), ne = ((te - 1) % 15) + 1, pe = te <= 15 ? 'S' : 'K';
  JJ.OBSERVANCES.forEach(function (o) {
    if (!o.eve || lme.adhik || o.m !== lme.m || o.p !== pe || o.n !== ne) return;
    if (obs.indexOf(o) < 0) obs.push(o);
  });
  var res = {
    iso: iso, rise: today.rise, set: today.set, mid: today.mid,
    t: t, n: n, paksha: paksha, tithiEnd: tithiEnd(today.rise),
    observed: observed, skipped: skipped, vriddhi: vriddhiFirst || vriddhiSecond || shift === 'vriddhi', vriddhiFirst: vriddhiFirst, shift: shift, sunT: sunT,
    aatham: isN(observed, 8), chaudas: isN(observed, 14),
    pancham: isN(observed, 5), shuklaPancham: observed.some(function (x) { return x === 5; }),
    beej: isN(observed, 2), agiyaras: isN(observed, 11), punam: observed.indexOf(15) >= 0, amas: observed.indexOf(30) >= 0,
    month: shownMonth, amantaMonth: monthIdx, adhik: lm.adhik, observances: obs
  };
  cache.set(key, res); return res;
};
JJ.panchangReset = function () { cache.clear(); };

/* Which restrictions apply on a day, given the household's observance settings. */
/* The five Jain Parva Tithis, by tithi number (1-15 Shukla / Sud, 16-30 Krishna / Vad):
   Sud Pancham (5), Sud Aatham (8), Vad Aatham (23), Sud Chaudas (14), Vad Chaudas (29).
   Uses the tithis observed on the day (sunrise tithi, with the Jain kshaya/vriddhi rule). */
JJ.PARVA = {5: 'sud_pancham', 8: 'sud_aatham', 23: 'vad_aatham', 14: 'sud_chaudas', 29: 'vad_chaudas'};
JJ.parvaKeys = function (p) { return p.observed.filter(function (t) { return JJ.PARVA[t]; }).map(function (t) { return JJ.PARVA[t]; }); };
/* Observance profiles:
   strict   - (default) on all five Parva Tithis: no leafy vegetables, no fresh vegetables, no green herbs,
              no sprouts; fresh fruit only if the household also chooses parvaFruit
   standard - Aatham and Chaudas (both pakshas): no leafy vegetables
   custom   - standard plus the household's own green-vegetable days (greenRule, shuklaPanchamGreen)
   Onion, garlic, roots, Kaddu, Alavi and other everyday prohibitions apply on every day in every profile. */
var FEST_NO_GREEN = {paryushan: 1, samvatsari: 1, das_lakshan: 1};
JJ.dayRules = function (p, prof) {
  var r = {noLeafy: false, noGreen: false, parva: false, noFruit: false, reasons: [], parvaKeys: JJ.parvaKeys(p)};
  // The five Parva Tithis are mandatory for every household: no leafy or fresh vegetables, herbs or sprouts.
  // No profile setting can weaken them; a household can only add extra days (greenRule) or also avoid fruit.
  if (p.aatham || p.chaudas) { r.noLeafy = true; r.reasons.push(p.aatham ? 'aatham' : 'chaudas'); }
  // Paryushan (8 days ending with Samvatsari) and Das Lakshan: no green or fresh vegetables, like a Parva Tithi
  (p.observances || []).forEach(function (o) { if (FEST_NO_GREEN[o.k] && r.parvaKeys.indexOf(o.k) < 0) r.parvaKeys.push(o.k); });
  if (r.parvaKeys.length) { r.parva = true; r.noLeafy = true; r.noFruit = !!prof.parvaFruit; r.reasons = r.parvaKeys.slice(); }
  var profile = prof.obsProfile || 'strict';
  if (profile !== 'custom') return r;
  var g = prof.greenRule || 'none';
  var five = p.beej || p.pancham || p.aatham || p.agiyaras || p.chaudas;
  if (g === 'ac' && (p.aatham || p.chaudas)) r.noGreen = true;
  if (g === 'five' && five) r.noGreen = true;
  if (g === 'twelve' && (five || p.punam || p.amas)) r.noGreen = true;
  if (prof.shuklaPanchamGreen && p.shuklaPancham) { r.noGreen = true; r.reasons.push('pancham'); }
  if (r.noGreen) r.noLeafy = true;
  return r;
};

/* Choghadiya: day (sunrise to sunset) and night (sunset to next sunrise) are each split
   into 8 equal parts. The first part of the day is ruled by the weekday; each next part
   steps forward one place in the cycle Udveg, Char, Labh, Amrit, Kaal, Shubh, Rog.
   Night parts step back two places, starting from the weekday's night ruler. */
var CHOG = ['udveg', 'char', 'labh', 'amrit', 'kaal', 'shubh', 'rog'];
var CHOG_Q = {amrit: 'good', shubh: 'good', labh: 'good', char: 'ok', udveg: 'bad', rog: 'bad', kaal: 'bad'};
var DAY_START = [0, 3, 6, 2, 5, 1, 4];   // Sun..Sat: Udveg, Amrit, Rog, Labh, Shubh, Char, Kaal
var NIGHT_START = [5, 1, 4, 0, 3, 6, 2]; // Sun..Sat: Shubh, Char, Kaal, Udveg, Amrit, Rog, Labh
JJ.CHOG_NAMES = CHOG;
JJ.choghadiya = function (iso, c) {
  var today = sunDay(iso, c), next = sunDay(addDays(iso, 1), c);
  var wd = new Date(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10))).getUTCDay();
  var out = [], dl = (today.set - today.rise) / 8, nl = (next.rise - today.set) / 8;
  for (var i = 0; i < 8; i++) { var k = CHOG[(DAY_START[wd] + i) % 7]; out.push({part: 'day', i: i, k: k, q: CHOG_Q[k], start: today.rise + i * dl, end: today.rise + (i + 1) * dl}); }
  for (var j = 0; j < 8; j++) { var kn = CHOG[mod(NIGHT_START[wd] - 2 * j, 7)]; out.push({part: 'night', i: j, k: kn, q: CHOG_Q[kn], start: today.set + j * nl, end: today.set + (j + 1) * nl}); }
  return out;
};

/* Navkarsi / Chauvihar timings. conv.navkarsi minutes after sunrise (48 = 1 muhurta),
   conv.chauvihar minutes before sunset (0 = at sunset). */
JJ.timings = function (p, conv) {
  conv = conv || {};
  var nav = conv.navkarsi != null ? conv.navkarsi : 48, cha = conv.chauvihar != null ? conv.chauvihar : 0;
  return {sunrise: p.rise, navkarsi: p.rise + nav * 6e4, sunset: p.set, chauvihar: p.set - cha * 6e4, porsi: p.rise + (p.set - p.rise) / 4};
};
})(window.JJ = window.JJ || {});
