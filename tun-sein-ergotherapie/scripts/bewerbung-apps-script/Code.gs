/**
 * Bewerbungsformular Tun & Sein  →  Google Drive
 *
 * Läuft im Google Workspace der Praxis (als Web-App, "Ausführen als: Ich").
 * Pro Bewerbung: ein Ordner in "Bewerbungen" mit den Unterlagen und einer Übersicht,
 * dazu eine E-Mail an die Praxis. Ordner werden nach 6 Monaten automatisch gelöscht.
 *
 * Einstellungen (Projekteinstellungen → Script-Eigenschaften):
 *   ORDNER_ID          ID des Drive-Ordners "Bewerbungen" (aus der Ordner-URL)
 *   BENACHRICHTIGUNG   E-Mail-Adresse der Praxis, z. B. info@tunundsein-ergotherapie.de
 *   BESTAETIGUNG       "ja", wenn Bewerber:innen eine kurze Eingangsbestätigung bekommen sollen
 */

const MAX_DATEIEN = 10;
const MAX_GESAMT_BYTES = 10 * 1024 * 1024;
const ERLAUBTE_ENDUNGEN = ['pdf', 'jpg', 'jpeg', 'png', 'heic', 'doc', 'docx', 'odt'];
const AUFBEWAHRUNG_TAGE = 183;        // ca. 6 Monate
const MAX_PRO_STUNDE = 20;            // einfacher Schutz gegen Massen-Einsendungen
const ZEITZONE = 'Europe/Berlin';

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);

    // Spamfalle: Bots füllen das unsichtbare Feld aus. Freundlich "Erfolg" melden, nichts speichern.
    if (d.website) return antwort({ result: 'success' });

    const name = text(d.name, 120);
    const email = text(d.email, 200);
    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || d.consent !== true) {
      return antwort({ result: 'error', message: 'Bitte Name, E-Mail und Einverständnis prüfen.' });
    }
    if (!unterLimit()) {
      return antwort({ result: 'error', message: 'Gerade kommen sehr viele Einsendungen an. Bitte versuch es später noch einmal oder schreib uns eine E-Mail.' });
    }

    // Dateien prüfen
    const dateien = Array.isArray(d.dateien) ? d.dateien : [];
    if (dateien.length > MAX_DATEIEN) return antwort({ result: 'error', message: 'Bitte höchstens ' + MAX_DATEIEN + ' Dateien hochladen.' });
    let gesamt = 0;
    const blobs = dateien.map(function (f) {
      const dateiname = sauber(text(f.name, 150)) || 'Datei';
      const endung = (dateiname.split('.').pop() || '').toLowerCase();
      if (ERLAUBTE_ENDUNGEN.indexOf(endung) === -1) throw new Error('Dateityp nicht erlaubt: ' + dateiname);
      const bytes = Utilities.base64Decode(String(f.daten || ''));
      gesamt += bytes.length;
      return Utilities.newBlob(bytes, String(f.mimeType || 'application/octet-stream'), dateiname);
    });
    if (gesamt > MAX_GESAMT_BYTES) return antwort({ result: 'error', message: 'Die Dateien sind zusammen größer als 10 MB.' });

    // Ordner anlegen und speichern
    const props = PropertiesService.getScriptProperties();
    const wurzel = DriveApp.getFolderById(props.getProperty('ORDNER_ID'));
    const jetzt = new Date();
    const ordner = wurzel.createFolder(Utilities.formatDate(jetzt, ZEITZONE, 'yyyy-MM-dd HH-mm') + ' – ' + sauber(name));
    blobs.forEach(function (b) { ordner.createFile(b); });

    const fachbereiche = (Array.isArray(d.fachbereiche) ? d.fachbereiche : []).map(function (x) { return text(x, 40); }).join(', ');
    const zeilen = [
      'Bewerbung als Ergotherapeut:in',
      'Eingegangen: ' + Utilities.formatDate(jetzt, ZEITZONE, 'dd.MM.yyyy, HH:mm') + ' Uhr',
      '',
      'Name: ' + name,
      'E-Mail: ' + email,
      'Telefon: ' + (text(d.telefon, 60) || '–'),
      'Berufserfahrung: ' + (text(d.erfahrung, 60) || '–'),
      'Wochenstunden: ' + (text(d.stunden, 60) || '–'),
      'Frühester Start: ' + (text(d.start, 60) || '–'),
      'Fachbereiche: ' + (fachbereiche || '–'),
      'Unterlagen: ' + (blobs.length ? blobs.map(function (b) { return b.getName(); }).join(', ') : 'keine'),
      '',
      'Nachricht:',
      text(d.nachricht, 5000) || '–',
      '',
      'Einwilligung Datenschutz: ja',
      'Automatische Löschung dieses Ordners nach ' + AUFBEWAHRUNG_TAGE + ' Tagen. Bei Einstellung den Ordner vorher aus "Bewerbungen" herausverschieben.'
    ];
    ordner.createFile('Übersicht – ' + sauber(name) + '.txt', zeilen.join('\n'), MimeType.PLAIN_TEXT);

    // Benachrichtigung an die Praxis
    MailApp.sendEmail({
      to: props.getProperty('BENACHRICHTIGUNG'),
      replyTo: email,
      subject: 'Neue Bewerbung: ' + name,
      body: zeilen.join('\n') + '\n\nOrdner in Google Drive:\n' + ordner.getUrl()
    });

    // Optionale Eingangsbestätigung
    if ((props.getProperty('BESTAETIGUNG') || '').toLowerCase() === 'ja') {
      MailApp.sendEmail({
        to: email,
        replyTo: props.getProperty('BENACHRICHTIGUNG'),
        name: 'Tun & Sein – Praxis für Ergotherapie',
        subject: 'Deine Bewerbung bei Tun & Sein',
        body: 'Hallo ' + name + ',\n\nvielen Dank für deine Bewerbung! Sie ist gut bei uns angekommen. ' +
              'Wir schauen sie uns in Ruhe an und melden uns persönlich bei dir.\n\n' +
              'Herzliche Grüße\nAnnika & Lisa\n\nTun & Sein – Praxis für Ergotherapie und Neurofeedback\n' +
              'Kölner Straße 231, 40227 Düsseldorf\nhttps://tunundsein-ergotherapie.de'
      });
    }

    return antwort({ result: 'success' });
  } catch (err) {
    console.error(err);
    return antwort({ result: 'error' });
  }
}

/** Löscht Bewerbungsordner, die älter als 6 Monate sind (landen 30 Tage im Drive-Papierkorb). */
function alteBewerbungenLoeschen() {
  const wurzel = DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('ORDNER_ID'));
  const grenze = Date.now() - AUFBEWAHRUNG_TAGE * 24 * 60 * 60 * 1000;
  const it = wurzel.getFolders();
  while (it.hasNext()) {
    const f = it.next();
    if (f.getDateCreated().getTime() < grenze) f.setTrashed(true);
  }
}

/** Einmal von Hand ausführen: richtet die tägliche Löschung ein. */
function einrichten() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'alteBewerbungenLoeschen') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('alteBewerbungenLoeschen').timeBased().everyDays(1).atHour(3).inTimezone(ZEITZONE).create();
  // Prüft gleich, ob ORDNER_ID stimmt:
  Logger.log('Ordner gefunden: ' + DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('ORDNER_ID')).getName());
}

// ---------- Hilfsfunktionen ----------
function antwort(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
function text(wert, max) {
  return String(wert == null ? '' : wert).trim().slice(0, max);
}
function sauber(s) {
  return String(s).replace(/[\\\/:*?"<>|#\u0000-\u001f]/g, '_').slice(0, 150);
}
function unterLimit() {
  const cache = CacheService.getScriptCache();
  const schluessel = 'anzahl_' + Utilities.formatDate(new Date(), ZEITZONE, 'yyyyMMddHH');
  const anzahl = Number(cache.get(schluessel) || 0) + 1;
  cache.put(schluessel, String(anzahl), 3600);
  return anzahl <= MAX_PRO_STUNDE;
}
