/**
 * Platyna — backend synchronizacji (Google Apps Script)
 *
 * Przechowuje postęp w arkuszu Google (zakładka "progress": klucz | wartość | czas).
 * Aplikacja wysyła cały swój stan, serwer scala go z zapisanym (dla każdego klucza
 * wygrywa nowsza zmiana) i odsyła wynik. Dzięki temu iPhone i iPad zawsze widzą to samo,
 * nawet jeśli coś odhaczyłeś offline.
 *
 * KONFIGURACJA: zmień TOKEN poniżej na własny, długi, losowy ciąg znaków
 * i wpisz ten sam token w ustawieniach aplikacji.
 */
const TOKEN = 'ZMIEN-MNIE-na-dlugi-losowy-token';
const SHEET_NAME = 'progress';

function doGet(e) {
  return handle_((e && e.parameter && e.parameter.token) || '', null);
}

function doPost(e) {
  let body = {};
  try { body = JSON.parse(e.postData.contents || '{}'); } catch (err) { return json_({ ok: false, error: 'Zły JSON' }); }
  return handle_(body.token || '', body.data || null);
}

function handle_(token, incoming) {
  if (!TOKEN || TOKEN.indexOf('ZMIEN-MNIE') === 0) return json_({ ok: false, error: 'Ustaw TOKEN w Code.gs' });
  if (token !== TOKEN) return json_({ ok: false, error: 'Nieprawidłowy token' });

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sheet = sheet_();
    const stored = read_(sheet);
    let changed = false;
    if (incoming) {
      Object.keys(incoming).forEach(function (k) {
        const inc = incoming[k];
        if (!inc || typeof inc.t !== 'number') return;
        const cur = stored[k];
        if (!cur || inc.t > cur.t) { stored[k] = { v: inc.v === undefined ? null : inc.v, t: inc.t }; changed = true; }
      });
    }
    if (changed) write_(sheet, stored);
    return json_({ ok: true, data: stored, serverTime: Date.now() });
  } finally {
    lock.releaseLock();
  }
}

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.getRange(1, 1, 1, 3).setValues([['key', 'value', 'updated']]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}

function read_(sh) {
  const out = {};
  const n = sh.getLastRow() - 1;
  if (n <= 0) return out;
  const rows = sh.getRange(2, 1, n, 3).getValues();
  rows.forEach(function (r) {
    if (!r[0]) return;
    let v = r[1];
    if (v === '') v = null;
    else if (typeof v === 'string') { try { v = JSON.parse(v); } catch (e) { /* keep string */ } }
    out[String(r[0])] = { v: v, t: Number(r[2]) || 0 };
  });
  return out;
}

function write_(sh, data) {
  const keys = Object.keys(data).sort();
  const rows = keys.map(function (k) {
    const e = data[k];
    return [k, e.v === null || e.v === undefined ? '' : JSON.stringify(e.v), e.t];
  });
  const old = sh.getLastRow() - 1;
  if (old > 0) sh.getRange(2, 1, old, 3).clearContent();
  if (rows.length) sh.getRange(2, 1, rows.length, 3).setValues(rows);
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
