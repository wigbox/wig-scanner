/**
 * Wig scan log — Google Apps Script web app.
 *
 * Put this in the "Storage Management" spreadsheet (Extensions > Apps Script) and deploy it as a web app.
 * The wig scanner app sends every wig number that is looked up here, and this adds one row to the
 * "Scan Log" tab:  A = wig number, B = time.
 *
 * Only a number made of digits is accepted; anything else is ignored, so a stray request cannot write
 * anything else into the sheet.
 */

const LOG_SHEET_NAME = 'Scan Log';

function doPost(e) {
  const lock = LockService.getScriptLock();     // two scans at the same moment must not overwrite each other
  lock.waitLock(15000);
  try {
    const raw = (e && e.postData && e.postData.contents) || '';
    let data = {};
    try { data = JSON.parse(raw); } catch (err) { return reply_('ignored: not json'); }

    const wig = String(data.wig_id || '').trim();
    if (!/^\d{1,8}$/.test(wig)) return reply_('ignored: not a wig number');

    // Use the time the phone says the scan happened (it may be sent later if there was no signal)
    let when = new Date(data.timestamp);
    if (isNaN(when.getTime())) when = new Date();

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName(LOG_SHEET_NAME);
    if (!sheet) {
      sheet = ss.insertSheet(LOG_SHEET_NAME);
      sheet.appendRow(['S/N', 'Scanned at']);
      sheet.setFrozenRows(1);
      sheet.getRange('B:B').setNumberFormat('dd/MM/yyyy HH:mm:ss');
    }
    sheet.appendRow([Number(wig), when]);
    return reply_('ok');
  } finally {
    lock.releaseLock();
  }
}

// Opening the web address in a browser shows this, which is a quick way to check the deployment is live
function doGet() {
  return reply_('Wig scan log is running');
}

function reply_(text) {
  return ContentService.createTextOutput(text);
}

// Run this once by hand to create the Scan Log tab straight away
// (otherwise the tab is created by the first scan)
function makeLogTab() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss.getSheetByName(LOG_SHEET_NAME)) {
    const sheet = ss.insertSheet(LOG_SHEET_NAME);
    sheet.appendRow(['S/N', 'Scanned at']);
    sheet.setFrozenRows(1);
    sheet.getRange('B:B').setNumberFormat('dd/MM/yyyy HH:mm:ss');
  }
}
