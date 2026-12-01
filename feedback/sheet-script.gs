/**
 * JainJoy Feedback → Google Sheet "JainJoy Feedback"
 * Deployed as a Web app (Execute as: Me, Who has access: Anyone).
 * Any new field the form sends gets its own column automatically.
 */
var SHEET_ID = '1yPuliEEtbGOiWEviyPmwBQmOS0I-NBtGN-UhlToNHwo';
var COLS = [['Date & time', '_ts'], ['Name', 'name'], ['City', 'city'], ['Mobile', 'mobile'], ['WhatsApp OK', 'contactok'],
  ['Rating (1-5)', 'rating'], ['Liked most', 'liked'], ['Improve', 'improve'], ['Recommend', 'recommend'],
  ['Comments', 'comments'], ['Device', 'device']];

function clean_(v) { return String(v == null ? '' : v).replace(/^[=+\-@]/, "'").slice(0, 1000); }

function headers_(sheet) {
  var n = sheet.getLastColumn();
  var h = n ? sheet.getRange(1, 1, 1, n).getValues()[0] : [];
  if (!h.length || !h[0]) {
    h = COLS.map(function (c) { return c[0]; });
    sheet.getRange(1, 1, 1, h.length).setValues([h]).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return h;
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sheet = SpreadsheetApp.openById(SHEET_ID).getSheets()[0];
    var h = headers_(sheet);
    var p = (e && e.parameter) || {};
    var keyOf = {};
    COLS.forEach(function (c) { keyOf[c[0]] = c[1]; });
    Object.keys(p).forEach(function (k) {
      var known = COLS.some(function (c) { return c[1] === k; }) || h.indexOf(k) >= 0;
      if (!known) { h.push(k); sheet.getRange(1, h.length).setValue(k).setFontWeight('bold'); }
    });
    var row = h.map(function (label) {
      var k = keyOf[label] || label;
      if (k === '_ts') return Utilities.formatDate(new Date(), 'Asia/Kolkata', 'dd-MM-yyyy HH:mm');
      if (k === 'rating') return Number(p.rating) || '';
      if (k === 'mobile') return p.mobile ? "'" + String(p.mobile).replace(/\D/g, '').slice(0, 12) : '';
      return clean_(p[k]);
    });
    sheet.appendRow(row);
    return ContentService.createTextOutput('ok');
  } finally {
    lock.releaseLock();
  }
}

function doGet() { return ContentService.createTextOutput('JainJoy feedback is running.'); }

/* run once to (re)write the heading row on an empty sheet */
function setup() {
  var sheet = SpreadsheetApp.openById(SHEET_ID).getSheets()[0];
  if (sheet.getLastRow() <= 1) sheet.clear();
  headers_(sheet);
}
