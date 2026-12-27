/* JainJoy regions: countries, states, cities (with coordinates and time zone),
   regional cuisines and the lunch (thali) structure each cuisine follows. */
(function (JJ) {
'use strict';

/* Regional cuisines. lunch = ordered thali slots. Recipe slots use component recipes;
   acc:* slots use simple accompaniments (not full recipes). */
JJ.CUISINES = {
  guj:{en:'Gujarati',hi:'गुजराती',gu:'ગુજરાતી', lunch:['bread','sabzi','dalkadhi','rice','salad','acc:papad','acc:pickle','acc:chaas'], breads:['guj','gen']},
  mah:{en:'Maharashtrian',hi:'महाराष्ट्रीयन',gu:'મહારાષ્ટ્રીયન', lunch:['bread','sabzi','dal','rice','salad','acc:chutney','acc:papad'], breads:['mah','gen']},
  raj:{en:'Rajasthani',hi:'राजस्थानी',gu:'રાજસ્થાની', lunch:['bread','sabzi','dal','rice','acc:chaas','acc:pickle'], breads:['raj','gen']},
  pun:{en:'Punjabi',hi:'पंजाबी',gu:'પંજાબી', lunch:['bread','sabzi','dal','rice','salad','raita','acc:pickle'], breads:['pun','gen']},
  nor:{en:'North Indian (Delhi / UP)',hi:'उत्तर भारतीय (दिल्ली / यूपी)',gu:'ઉત્તર ભારતીય (દિલ્હી / યુપી)', lunch:['bread','sabzi','dal','rice','salad','raita'], breads:['nor','pun','gen']},
  mp:{en:'Malwa / Madhya Pradesh',hi:'मालवा / मध्य प्रदेश',gu:'માળવા / મધ્ય પ્રદેશ', lunch:['bread','sabzi','dal','rice','salad','acc:papad','acc:pickle'], breads:['mp','nor','gen']},
  sou:{en:'South Indian',hi:'दक्षिण भारतीय',gu:'દક્ષિણ ભારતીય', lunch:['rice','sambar','rasam','sabzi','acc:curd','acc:papad','acc:pickle'], breads:['sou']},
  ben:{en:'Bengali / Eastern',hi:'बंगाली / पूर्वी',gu:'બંગાળી / પૂર્વીય', lunch:['rice','dal','sabzi','bread','acc:chutneysweet','acc:papad'], breads:['ben','gen']},
  gen:{en:'Pan-Indian (mixed)',hi:'अखिल भारतीय (मिश्रित)',gu:'સર્વ ભારતીય (મિશ્ર)', lunch:['bread','sabzi','dal','rice','salad'], breads:['gen']}
};
/* When a cuisine has too few component recipes for a slot, borrow from these (in order). */
JJ.CUISINE_FALLBACK = {guj:['raj','mp','gen'], mah:['guj','gen'], raj:['guj','mp','gen'], pun:['nor','raj','gen'], nor:['pun','mp','gen'], mp:['nor','raj','guj','gen'], sou:['gen'], ben:['nor','gen'], gen:['guj','nor','pun','mah','raj','mp','sou','ben']};

JJ.SLOT_NAMES = {
  bread:{en:'Roti / bread',hi:'रोटी',gu:'રોટલી'}, sabzi:{en:'Sabzi',hi:'सब्ज़ी',gu:'શાક'}, dal:{en:'Dal',hi:'दाल',gu:'દાળ'},
  dalkadhi:{en:'Dal or kadhi',hi:'दाल या कढ़ी',gu:'દાળ કે કઢી'}, rice:{en:'Rice',hi:'चावल',gu:'ભાત'}, salad:{en:'Salad',hi:'सलाद',gu:'સલાડ'},
  raita:{en:'Raita',hi:'रायता',gu:'રાયતું'}, sambar:{en:'Sambar',hi:'सांबर',gu:'સાંભાર'}, rasam:{en:'Rasam',hi:'रसम',gu:'રસમ'}
};

/* Accompaniments: [en, hi, gu, ingredients per person] */
JJ.ACCOMP = {
  papad:{en:'Roasted papad',hi:'सिका पापड़',gu:'શેકેલો પાપડ',ings:'papad:1'},
  pickle:{en:'Pickle (achar)',hi:'अचार',gu:'અથાણું',ings:'pickle:10'},
  chaas:{en:'Chaas (buttermilk)',hi:'छाछ',gu:'છાશ',ings:'curd:60 jeerapw:0.2 salt:0.15', note:'dwidal'},
  curd:{en:'Plain curd',hi:'सादा दही',gu:'સાદું દહીં',ings:'curd:80', note:'dwidal'},
  chutney:{en:'Dry peanut chutney',hi:'मूंगफली की सूखी चटनी',gu:'સીંગની સૂકી ચટણી',ings:'peanuts:12 chillipw:0.15 salt:0.1'},
  chutneysweet:{en:'Sweet tomato chutney',hi:'टमाटर की मीठी चटनी',gu:'ટામેટાની મીઠી ચટણી',ings:'tomato:40 sugar:6 rai:0.1 salt:0.1'}
};

/* State -> default cuisine and lunar month system (amanta = month ends on new moon). */
/* India: every state and union territory (see regions-india.js). */
JJ.STATES = {IN:{}};
Object.keys(JJ.IN_STATES).forEach(function (k) {
  var s = JJ.IN_STATES[k];
  JJ.STATES.IN[k] = {en:s[0], hi:s[1], gu:s[2], cu:s[3], cal:s[4]};
});

JJ.COUNTRIES = {
  IN:{en:'India',hi:'भारत',gu:'ભારત'}, US:{en:'United States',hi:'अमेरिका',gu:'અમેરિકા'}, GB:{en:'United Kingdom',hi:'यूनाइटेड किंगडम',gu:'યુનાઇટેડ કિંગડમ'},
  CA:{en:'Canada',hi:'कनाडा',gu:'કેનેડા'}, KE:{en:'Kenya',hi:'केन्या',gu:'કેન્યા'}, TZ:{en:'Tanzania',hi:'तंज़ानिया',gu:'ટાન્ઝાનિયા'}, UG:{en:'Uganda',hi:'युगांडा',gu:'યુગાન્ડા'},
  AE:{en:'United Arab Emirates',hi:'संयुक्त अरब अमीरात',gu:'સંયુક્ત આરબ અમીરાત'}, SG:{en:'Singapore',hi:'सिंगापुर',gu:'સિંગાપોર'},
  AU:{en:'Australia',hi:'ऑस्ट्रेलिया',gu:'ઑસ્ટ્રેલિયા'}, NZ:{en:'New Zealand',hi:'न्यूज़ीलैंड',gu:'ન્યૂઝીલેન્ડ'}, BE:{en:'Belgium',hi:'बेल्जियम',gu:'બેલ્જિયમ'},
  HK:{en:'Hong Kong',hi:'हांगकांग',gu:'હોંગકોંગ'}, NP:{en:'Nepal',hi:'नेपाल',gu:'નેપાળ'}, JP:{en:'Japan',hi:'जापान',gu:'જાપાન'},
  IE:{en:'Ireland',hi:'आयरलैंड',gu:'આયર્લેન્ડ'}, DE:{en:'Germany',hi:'जर्मनी',gu:'જર્મની'}, NL:{en:'Netherlands',hi:'नीदरलैंड',gu:'નેધરલેન્ડ'},
  FR:{en:'France',hi:'फ़्रांस',gu:'ફ્રાન્સ'}, CH:{en:'Switzerland',hi:'स्विट्ज़रलैंड',gu:'સ્વિટ્ઝર્લેન્ડ'}, IT:{en:'Italy',hi:'इटली',gu:'ઇટાલી'},
  ZA:{en:'South Africa',hi:'दक्षिण अफ़्रीका',gu:'દક્ષિણ આફ્રિકા'}, MU:{en:'Mauritius',hi:'मॉरीशस',gu:'મોરેશિયસ'},
  OM:{en:'Oman',hi:'ओमान',gu:'ઓમાન'}, QA:{en:'Qatar',hi:'क़तर',gu:'કતાર'}, KW:{en:'Kuwait',hi:'कुवैत',gu:'કુવૈત'}, BH:{en:'Bahrain',hi:'बहरीन',gu:'બહેરીન'},
  SA:{en:'Saudi Arabia',hi:'सऊदी अरब',gu:'સાઉદી અરેબિયા'}, MY:{en:'Malaysia',hi:'मलेशिया',gu:'મલેશિયા'}, TH:{en:'Thailand',hi:'थाईलैंड',gu:'થાઇલેન્ડ'},
  LK:{en:'Sri Lanka',hi:'श्रीलंका',gu:'શ્રીલંકા'}
};

/* Cities: [country, state, English name, Hindi, Gujarati, lat, lon, IANA time zone] */
JJ.CITY_ROWS = [
];
JJ.IN_CITY_ROWS.forEach(function (r) { JJ.CITY_ROWS.push(['IN', r[0], r[1], r[2], r[3], r[4], r[5], 'Asia/Kolkata']); });
JJ.CITY_ROWS.push(
['US','','New York','न्यूयॉर्क','ન્યૂયોર્ક',40.7128,-74.0060,'America/New_York'],
['US','','Edison, New Jersey','एडिसन, न्यू जर्सी','એડિસન, ન્યૂ જર્સી',40.5187,-74.4121,'America/New_York'],
['US','','Boston','बोस्टन','બોસ્ટન',42.3601,-71.0589,'America/New_York'],
['US','','Washington DC','वॉशिंगटन डीसी','વૉશિંગ્ટન ડીસી',38.9072,-77.0369,'America/New_York'],
['US','','Atlanta','अटलांटा','એટલાન્ટા',33.7490,-84.3880,'America/New_York'],
['US','','Chicago','शिकागो','શિકાગો',41.8781,-87.6298,'America/Chicago'],
['US','','Houston','ह्यूस्टन','હ્યુસ્ટન',29.7604,-95.3698,'America/Chicago'],
['US','','Dallas','डैलस','ડલાસ',32.7767,-96.7970,'America/Chicago'],
['US','','Phoenix','फ़ीनिक्स','ફીનિક્સ',33.4484,-112.0740,'America/Phoenix'],
['US','','Los Angeles','लॉस एंजिल्स','લૉસ એન્જલસ',34.0522,-118.2437,'America/Los_Angeles'],
['US','','San Jose','सैन होज़े','સૅન હોઝે',37.3382,-121.8863,'America/Los_Angeles'],
['US','','Seattle','सिएटल','સિએટલ',47.6062,-122.3321,'America/Los_Angeles'],
['GB','','London','लंदन','લંડન',51.5074,-0.1278,'Europe/London'],
['GB','','Leicester','लेस्टर','લેસ્ટર',52.6369,-1.1398,'Europe/London'],
['GB','','Birmingham','बर्मिंघम','બર્મિંગહામ',52.4862,-1.8904,'Europe/London'],
['GB','','Manchester','मैनचेस्टर','માન્ચેસ્ટર',53.4808,-2.2426,'Europe/London'],
['CA','','Toronto','टोरंटो','ટોરોન્ટો',43.6532,-79.3832,'America/Toronto'],
['CA','','Montreal','मॉन्ट्रियल','મૉન્ટ્રિયલ',45.5019,-73.5674,'America/Toronto'],
['CA','','Calgary','कैलगरी','કૅલગરી',51.0447,-114.0719,'America/Edmonton'],
['CA','','Vancouver','वैंकूवर','વાનકુવર',49.2827,-123.1207,'America/Vancouver'],
['KE','','Nairobi','नैरोबी','નૈરોબી',-1.2921,36.8219,'Africa/Nairobi'],
['KE','','Mombasa','मोम्बासा','મોમ્બાસા',-4.0435,39.6682,'Africa/Nairobi'],
['TZ','','Dar es Salaam','दार एस सलाम','દાર એસ સલામ',-6.7924,39.2083,'Africa/Dar_es_Salaam'],
['UG','','Kampala','कंपाला','કમ્પાલા',0.3476,32.5825,'Africa/Kampala'],
['AE','','Dubai','दुबई','દુબઈ',25.2048,55.2708,'Asia/Dubai'],
['AE','','Abu Dhabi','अबू धाबी','અબુ ધાબી',24.4539,54.3773,'Asia/Dubai'],
['SG','','Singapore','सिंगापुर','સિંગાપોર',1.3521,103.8198,'Asia/Singapore'],
['AU','','Sydney','सिडनी','સિડની',-33.8688,151.2093,'Australia/Sydney'],
['AU','','Melbourne','मेलबर्न','મેલબર્ન',-37.8136,144.9631,'Australia/Melbourne'],
['NZ','','Auckland','ऑकलैंड','ઑકલેન્ડ',-36.8485,174.7633,'Pacific/Auckland'],
['BE','','Antwerp','एंटवर्प','એન્ટવર્પ',51.2194,4.4025,'Europe/Brussels'],
['HK','','Hong Kong','हांगकांग','હોંગકોંગ',22.3193,114.1694,'Asia/Hong_Kong'],
['NP','','Kathmandu','काठमांडू','કાઠમંડુ',27.7172,85.3240,'Asia/Kathmandu'],
['JP','','Tokyo','टोक्यो','ટોક્યો',35.6762,139.6503,'Asia/Tokyo'],
['US','','Philadelphia','फ़िलाडेल्फ़िया','ફિલાડેલ્ફિયા',39.9526,-75.1652,'America/New_York'],
['US','','Jersey City','जर्सी सिटी','જર્સી સિટી',40.7178,-74.0431,'America/New_York'],
['US','','Hartford','हार्टफ़र्ड','હાર્ટફર્ડ',41.7658,-72.6734,'America/New_York'],
['US','','Baltimore','बाल्टीमोर','બાલ્ટીમોર',39.2904,-76.6122,'America/New_York'],
['US','','Pittsburgh','पिट्सबर्ग','પિટ્સબર્ગ',40.4406,-79.9959,'America/New_York'],
['US','','Raleigh','रैले','રેલે',35.7796,-78.6382,'America/New_York'],
['US','','Charlotte','शार्लट','શાર્લોટ',35.2271,-80.8431,'America/New_York'],
['US','','Orlando','ऑरलैंडो','ઓર્લાન્ડો',28.5383,-81.3792,'America/New_York'],
['US','','Tampa','टैम्पा','ટેમ્પા',27.9506,-82.4572,'America/New_York'],
['US','','Miami','मियामी','માયામી',25.7617,-80.1918,'America/New_York'],
['US','','Columbus','कोलंबस','કોલંબસ',39.9612,-82.9988,'America/New_York'],
['US','','Cleveland','क्लीवलैंड','ક્લીવલેન્ડ',41.4993,-81.6944,'America/New_York'],
['US','','Cincinnati','सिनसिनाटी','સિનસિનાટી',39.1031,-84.5120,'America/New_York'],
['US','','Detroit','डेट्रॉइट','ડેટ્રોઇટ',42.3314,-83.0458,'America/Detroit'],
['US','','Indianapolis','इंडियानापोलिस','ઇન્ડિયાનાપોલિસ',39.7684,-86.1581,'America/Indiana/Indianapolis'],
['US','','Nashville','नैशविल','નેશવિલ',36.1627,-86.7816,'America/Chicago'],
['US','','Austin','ऑस्टिन','ઓસ્ટિન',30.2672,-97.7431,'America/Chicago'],
['US','','St. Louis','सेंट लुइस','સેન્ટ લુઇસ',38.6270,-90.1994,'America/Chicago'],
['US','','Kansas City','कैनसस सिटी','કેન્સાસ સિટી',39.0997,-94.5786,'America/Chicago'],
['US','','Minneapolis','मिनियापोलिस','મિનિયાપોલિસ',44.9778,-93.2650,'America/Chicago'],
['US','','Denver','डेनवर','ડેન્વર',39.7392,-104.9903,'America/Denver'],
['US','','Salt Lake City','सॉल्ट लेक सिटी','સૉલ્ટ લેક સિટી',40.7608,-111.8910,'America/Denver'],
['US','','Las Vegas','लास वेगास','લાસ વેગાસ',36.1699,-115.1398,'America/Los_Angeles'],
['US','','San Diego','सैन डिएगो','સૅન ડિએગો',32.7157,-117.1611,'America/Los_Angeles'],
['US','','San Francisco','सैन फ़्रांसिस्को','સૅન ફ્રાન્સિસ્કો',37.7749,-122.4194,'America/Los_Angeles'],
['US','','Fremont','फ़्रीमोंट','ફ્રીમોન્ટ',37.5485,-121.9886,'America/Los_Angeles'],
['US','','Sacramento','सैक्रामेंटो','સેક્રામેન્ટો',38.5816,-121.4944,'America/Los_Angeles'],
['US','','Portland','पोर्टलैंड','પોર્ટલેન્ડ',45.5152,-122.6784,'America/Los_Angeles'],
['US','','Honolulu','होनोलूलू','હોનોલુલુ',21.3069,-157.8583,'Pacific/Honolulu'],
['CA','','Mississauga','मिसिसॉगा','મિસિસોગા',43.5890,-79.6441,'America/Toronto'],
['CA','','Brampton','ब्रैम्पटन','બ્રામ્પટન',43.7315,-79.7624,'America/Toronto'],
['CA','','Waterloo','वॉटरलू','વૉટરલૂ',43.4643,-80.5204,'America/Toronto'],
['CA','','Ottawa','ओटावा','ઓટાવા',45.4215,-75.6972,'America/Toronto'],
['CA','','Halifax','हैलिफ़ैक्स','હેલિફેક્સ',44.6488,-63.5752,'America/Halifax'],
['CA','','Winnipeg','विनिपेग','વિનિપેગ',49.8951,-97.1384,'America/Winnipeg'],
['CA','','Edmonton','एडमंटन','એડમન્ટન',53.5461,-113.4938,'America/Edmonton'],
['CA','','Surrey','सरे','સરે',49.1913,-122.8490,'America/Vancouver'],
['AU','','Brisbane','ब्रिस्बेन','બ્રિસ્બેન',-27.4698,153.0251,'Australia/Brisbane'],
['AU','','Perth','पर्थ','પર્થ',-31.9505,115.8605,'Australia/Perth'],
['AU','','Adelaide','एडिलेड','એડિલેડ',-34.9285,138.6007,'Australia/Adelaide'],
['AU','','Canberra','कैनबरा','કેનબેરા',-35.2809,149.1300,'Australia/Sydney'],
['AU','','Hobart','होबार्ट','હોબાર્ટ',-42.8821,147.3272,'Australia/Hobart'],
['AU','','Darwin','डार्विन','ડાર્વિન',-12.4634,130.8456,'Australia/Darwin'],
['NZ','','Wellington','वेलिंगटन','વેલિંગ્ટન',-41.2865,174.7762,'Pacific/Auckland'],
['NZ','','Christchurch','क्राइस्टचर्च','ક્રાઇસ્ટચર્ચ',-43.5321,172.6362,'Pacific/Auckland'],
['GB','','Harrow','हैरो','હેરો',51.5806,-0.3420,'Europe/London'],
['GB','','Luton','ल्यूटन','લ્યૂટન',51.8787,-0.4200,'Europe/London'],
['GB','','Coventry','कोवेंट्री','કોવેન્ટ્રી',52.4068,-1.5197,'Europe/London'],
['GB','','Nottingham','नॉटिंघम','નોટિંગહામ',52.9548,-1.1581,'Europe/London'],
['GB','','Leeds','लीड्स','લીડ્સ',53.8008,-1.5491,'Europe/London'],
['GB','','Bradford','ब्रैडफ़र्ड','બ્રેડફર્ડ',53.7960,-1.7594,'Europe/London'],
['GB','','Bristol','ब्रिस्टल','બ્રિસ્ટલ',51.4545,-2.5879,'Europe/London'],
['GB','','Cardiff','कार्डिफ़','કાર્ડિફ',51.4816,-3.1791,'Europe/London'],
['GB','','Glasgow','ग्लासगो','ગ્લાસગો',55.8642,-4.2518,'Europe/London'],
['GB','','Edinburgh','एडिनबर्ग','એડિનબર્ગ',55.9533,-3.1883,'Europe/London'],
['GB','','Belfast','बेलफ़ास्ट','બેલફાસ્ટ',54.5973,-5.9301,'Europe/London'],
['IE','','Dublin','डबलिन','ડબલિન',53.3498,-6.2603,'Europe/Dublin'],
['BE','','Brussels','ब्रसेल्स','બ્રસેલ્સ',50.8503,4.3517,'Europe/Brussels'],
['NL','','Amsterdam','एम्स्टर्डम','એમ્સ્ટર્ડમ',52.3676,4.9041,'Europe/Amsterdam'],
['DE','','Frankfurt','फ़्रैंकफ़र्ट','ફ્રેન્કફર્ટ',50.1109,8.6821,'Europe/Berlin'],
['DE','','Berlin','बर्लिन','બર્લિન',52.5200,13.4050,'Europe/Berlin'],
['DE','','Munich','म्यूनिख','મ્યુનિક',48.1351,11.5820,'Europe/Berlin'],
['FR','','Paris','पेरिस','પેરિસ',48.8566,2.3522,'Europe/Paris'],
['CH','','Zurich','ज़्यूरिख','ઝ્યુરિક',47.3769,8.5417,'Europe/Zurich'],
['IT','','Milan','मिलान','મિલાન',45.4642,9.1900,'Europe/Rome'],
['ZA','','Johannesburg','जोहान्सबर्ग','જોહાનિસબર્ગ',-26.2041,28.0473,'Africa/Johannesburg'],
['ZA','','Durban','डरबन','ડરબન',-29.8587,31.0218,'Africa/Johannesburg'],
['ZA','','Cape Town','केप टाउन','કેપ ટાઉન',-33.9249,18.4241,'Africa/Johannesburg'],
['MU','','Port Louis','पोर्ट लुई','પોર્ટ લુઇસ',-20.1609,57.5012,'Indian/Mauritius'],
['AE','','Sharjah','शारजाह','શારજાહ',25.3463,55.4209,'Asia/Dubai'],
['OM','','Muscat','मस्कट','મસ્કત',23.5880,58.3829,'Asia/Muscat'],
['QA','','Doha','दोहा','દોહા',25.2854,51.5310,'Asia/Qatar'],
['KW','','Kuwait City','कुवैत सिटी','કુવૈત સિટી',29.3759,47.9774,'Asia/Kuwait'],
['BH','','Manama','मनामा','મનામા',26.2285,50.5860,'Asia/Bahrain'],
['SA','','Riyadh','रियाद','રિયાધ',24.7136,46.6753,'Asia/Riyadh'],
['SA','','Jeddah','जेद्दा','જેદ્દાહ',21.4858,39.1925,'Asia/Riyadh'],
['LK','','Colombo','कोलंबो','કોલંબો',6.9271,79.8612,'Asia/Colombo'],
['MY','','Kuala Lumpur','कुआलालंपुर','કુઆલાલંપુર',3.1390,101.6869,'Asia/Kuala_Lumpur'],
['TH','','Bangkok','बैंकॉक','બેંગકોક',13.7563,100.5018,'Asia/Bangkok'],
['JP','','Kobe','कोबे','કોબે',34.6901,135.1956,'Asia/Tokyo']
);

JJ.CITIES = {};
JJ.CITY_ROWS.forEach(function (r) {
  var id = (r[0] + '-' + r[2]).toLowerCase().replace(/[^a-z0-9]+/g, '-');
  JJ.CITIES[id] = {id:id, country:r[0], state:r[1], en:r[2], hi:r[3], gu:r[4], lat:r[5], lon:r[6], tz:r[7]};
});
/* v1 stored a plain city name; map it to a v2 city id. */
JJ.cityIdByName = function (name) {
  var k; for (k in JJ.CITIES) if (JJ.CITIES[k].en === name) return k;
  var alias = {'Delhi':'in-new-delhi','Bengaluru':'in-bengaluru','Edison, New Jersey':'us-edison-new-jersey','Mysuru':'in-mysuru','Shravanabelagola':'in-shravanabelagola','Aurangabad':'in-chhatrapati-sambhajinagar'};
  return alias[name] || null;
};
})(window.JJ = window.JJ || {});
