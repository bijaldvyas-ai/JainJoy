/**
 * JainJoy Feedback → Google Sheet
 * One-time setup:
 * 1. Create a new Google Sheet named "JainJoy Feedback".
 * 2. Extensions → Apps Script. Delete what is there, paste this whole file, click Save.
 * 3. Deploy → New deployment → type "Web app".
 *    Execute as: Me.   Who has access: Anyone.   Click Deploy and Allow.
 * 4. Copy the "Web app URL" (ends with /exec) and send it to be added to feedback/index.html.
 */
var SHEET_ID = '1yPuliEEtbGOiWEviyPmwBQmOS0I-NBtGN-UhlToNHwo'; // the JainJoy Feedback sheet
var HEADERS = ['Date & time', 'Name', 'City', 'Rating (1-5)', 'Liked most', 'Improve', 'Recommend', 'Comments', 'Device'];

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sheet = SpreadsheetApp.openById(SHEET_ID).getSheets()[0];
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(HEADERS);
      sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
      sheet.setFrozenRows(1);
    }
    var p = e.parameter || {};
    var clean = function (v, n) { return String(v || '').replace(/^[=+\-@]/, "'").slice(0, n || 500); };
    sheet.appendRow([
      Utilities.formatDate(new Date(), 'Asia/Kolkata', 'dd-MM-yyyy HH:mm'),
      clean(p.name, 80), clean(p.city, 80), Number(p.rating) || '',
      clean(p.liked), clean(p.improve, 80), clean(p.recommend, 10),
      clean(p.comments, 1000), clean(p.device, 120)
    ]);
    return ContentService.createTextOutput('ok');
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  return ContentService.createTextOutput('JainJoy feedback is running.');
}
