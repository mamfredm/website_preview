# Bewerbungsformular → Google Drive (Apps Script)

Gehört zu `website/karriere.html` und `website/js/bewerbung.js`.
Läuft im Google Workspace der Praxis, nicht in Max' Konto.

## Einrichten (ca. 15 Minuten, mit dem Praxis-Konto angemeldet)

1. In Google Drive einen Ordner **Bewerbungen** anlegen (nicht freigeben).
   Die ID steht in der Adresse: `drive.google.com/drive/folders/<ID>`.
2. [script.google.com](https://script.google.com) → Neues Projekt „Bewerbungen Website“.
   Inhalt von `Code.gs` hineinkopieren und speichern.
3. Projekteinstellungen (Zahnrad) → **Script-Eigenschaften** hinzufügen:
   - `ORDNER_ID` = ID aus Schritt 1
   - `BENACHRICHTIGUNG` = `info@tunundsein-ergotherapie.de`
4. Im Editor die Funktion **`einrichten`** auswählen → Ausführen → Berechtigungen erlauben.
   Im Protokoll muss „Ordner gefunden: Bewerbungen“ stehen.
5. **Bereitstellen → Neue Bereitstellung → Web-App**
   - Ausführen als: **Ich**
   - Zugriff: **Jeder**
6. Die Web-App-URL (`https://script.google.com/macros/s/…/exec`) in
   `website/js/bewerbung.js` bei `BEWERBUNG_ENDPOINT` eintragen.
7. Testbewerbung mit einer kleinen PDF schicken: Ordner in Drive + E-Mail prüfen.

## Später ändern

Nach Änderungen am Code: **Bereitstellen → Bereitstellungen verwalten → Bearbeiten →
Version: Neue Version**. Nur so bleibt die URL gleich.

## Was passiert

- Pro Bewerbung ein Ordner `JJJJ-MM-TT HH-MM – Name` mit den Dateien und einer `Übersicht.txt`
- E-Mail an die Praxis mit allen Angaben und Link zum Ordner („Antworten“ geht direkt an die Person)
- Automatische Eingangsbestätigung an die Person (Absendername „Tun & Sein – Praxis für Ergotherapie“, Antworten gehen an info@)
- Täglich um 3 Uhr werden Ordner gelöscht, die älter als 6 Monate sind (Papierkorb, nach 30 Tagen endgültig).
  **Wer eingestellt wird: Ordner vorher aus „Bewerbungen“ herausverschieben.**
- Grenzen: max. 10 Dateien, zusammen 10 MB, PDF/Word/Fotos; max. 20 Einsendungen pro Stunde
