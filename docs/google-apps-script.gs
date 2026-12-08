// Google Apps Script för anonym live-synk mellan kollegors telefoner -> Google Sheets
// 1. Skapa ett nytt Google Kalkylark och döp fliken till "Svar"
// 2. Öppna Tillägg -> Apps Script och klistra in koden nedan
// 3. Klicka Distribuera -> Ny distribuering -> Webbapp
//    - Kör som: Jag
//    - Vem har åtkomst: Alla
// 4. Kopiera webbappens URL (slutar på /exec) och klistra in i Verktyg -> Live-synk (eller src/config.ts)

const SHEET_NAME = 'Svar';

function getOrCreateSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(['id', 'role', 'votes', 'scenarios', 'created_at']);
  }
  return sheet;
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    const allowedRoles = { op_ssk: true, an_ssk: true, usk: true };
    if (!allowedRoles[body.role]) {
      return jsonOut_({ ok: false, error: 'Invalid role' });
    }
    const sheet = getOrCreateSheet_();
    sheet.appendRow([
      String(body.id || Utilities.getUuid()),
      String(body.role),
      JSON.stringify(body.votes || {}),
      JSON.stringify(body.scenarios || {}),
      String(body.created_at || new Date().toISOString()),
    ]);
    return jsonOut_({ ok: true });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err) });
  }
}

function doGet() {
  const sheet = getOrCreateSheet_();
  const values = sheet.getDataRange().getValues();
  const rows = [];
  for (let i = 1; i < values.length; i++) {
    const [id, role, votes, scenarios, created_at] = values[i];
    if (!role) continue;
    rows.push({ id, role, votes, scenarios, created_at });
  }
  return jsonOut_({ rows });
}

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}
