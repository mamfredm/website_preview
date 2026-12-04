# Click-Capybara · Website-Vorschauen

Läuft als Cloudflare-Pages-Projekt unter **preview.click-capybara.com**.
Nichts hier wird von Google indexiert (Regel in `_headers`).

## Neuer Kunde

```bash
./neuer-kunde.sh baeckerei-schmitz "Bäckerei Schmitz"
```

1. Vorschau-Website nach `baeckerei-schmitz/website/` legen.
2. Committen und pushen. Cloudflare veröffentlicht automatisch.
3. NFC-Tag beschreiben mit `https://preview.click-capybara.com/baeckerei-schmitz`

Ohne Terminal geht es auch: Ordner `muster` kopieren, umbenennen und
in `index.html` das Wort „Musterfirma“ durch den Kundennamen ersetzen.
Danach `./kontaktkarten.sh` ausführen (oder in der `kontakt.vcf` des neuen
Ordners `/muster/` durch `/<kunde>/` ersetzen).

## Zwei (oder mehr) Varianten für einen Kunden

Alle Varianten liegen im selben Kundenordner, damit der Kunde nur **einen** Link
(und einen NFC-Tag) bekommt:

```
blue-barbershop/
├── index.html                  Zwischenseite mit je einem Knopf pro Variante
├── website/                    Variante 1
├── website-2/                  Variante 2
├── angebot.json                Angebot für Variante 1 (und Fallback)
└── angebot-website-2.json      optional: eigenes Angebot für Variante 2
```

```bash
./neue-variante.sh blue-barbershop "Helles Design in euren Logo-Farben" --von website --erste "Dunkles Design"
```

Das Skript legt den nächsten freien Ordner `website-N/` an (mit `--von <ordner>` als Kopie
einer bestehenden Variante, sonst aus `muster/website`), setzt auf der Zwischenseite einen
Knopf „Variante N ansehen“ ein (immer vor „Angebot ansehen“), passt die Einleitung
(„zwei/drei Vorschauen“) und den Kontakt-Knopf („Mit Link zu deinen Vorschauen“) an.
- `--erste "<Text>"` ist bei der ersten zusätzlichen Variante Pflicht: aus „Vorschau ansehen“
  wird dann „Variante 1 ansehen“ mit dieser Beschreibung.
- `--angebot` kopiert `angebot.json` nach `angebot-website-N.json` für ein eigenes Angebot.
- Beschreibungen kurz und für Laien verständlich („Dunkles Design“, „Helles Design in euren Logo-Farben“).
- Bei Bestandskunden (Zwischenseite ohne „Vorschau ansehen“) bricht das Skript ab.

Von Hand geht es auch:

1. Zweite Vorschau nach `<kunde>/website-2/` legen (Pfade relativ halten, vor `</body>`
   `<script src="/assets/info-button.js" defer></script>` einbinden).
2. In `<kunde>/index.html` den auskommentierten Knopf „Variante 2 ansehen“ aus der
   Vorlage `muster/index.html` übernehmen und die Texte anpassen
   („zwei Vorschauen“, kurze Beschreibung pro Variante).
3. Soll Variante 2 ein anderes Angebot zeigen: `angebot-website-2.json` anlegen.
   Fehlt die Datei, zeigt der Button das normale `angebot.json`.

Im Pull Request listet der Kommentar „Vorschau-Links“ für jeden geänderten Kunden alle
Varianten und Angebotsseiten auf (✏️ = geändert).

Keinen zweiten Kundenordner (`kunde2`) anlegen. Alte Adressen, die schon verteilt
wurden, in `_redirects` auf den neuen Ort umleiten.

## Angebotsseite (`/<kunde>/angebot/`)

Interaktives Angebot statt nur PDF: Bausteine auswählen, Preis rechnet live mit,
pro Baustein aufklappbar, welche Arbeit drinsteckt. „Angebot annehmen“ öffnet eine
fertige Mail mit Auswahl und Gesamtpreis.

- Seite: `<kunde>/angebot/index.html` (von `tun-sein-ergotherapie/angebot/` kopieren)
- Auf der Zwischenseite `<kunde>/index.html` einen Knopf „Angebot ansehen“ mit `href="angebot/"` ergänzen
- Inhalt: `<kunde>/angebot/daten.json`, Darstellung: `assets/angebot-seite.js` + `.css`
- Gruppen-Typen: `fest` (immer dabei), `wahl` (genau eine Option), `option` (an/aus)
- `empfohlen: true` markiert Optionen, `empfehlung.auswahl` ist die Vorauswahl
- `rabatte[].wenn`: Rabatt gilt, wenn alle genannten Options-IDs gewählt sind
- Verbindlich bleibt das PDF-Angebot mit Angebotsnummer; die Seite erklärt es. Die PDFs
  NICHT ins Repo legen (öffentlich auf GitHub, enthalten Kundendaten). Stattdessen in
  `downloads` den Export-Link des Google Docs eintragen
  (`https://docs.google.com/document/d/<ID>/export?format=pdf`) und das Doc nur für die
  Kunden-E-Mail freigeben (Kunden ohne Google-Konto: „Jeder mit dem Link“).
- Für fremde Kunden einen schwer zu erratenden Ordnernamen nehmen (z. B. `angebot-7k3f/`),
  da jeder mit dem Link die Preise sieht.

## Bestandskunden (Website gibt es schon)

Die Zwischenseite nicht mit „Das könnte die neue Website … sein“ und „Vorschau ansehen“
lassen, sondern wie bei `tun-sein-ergotherapie/index.html`:

- Überschrift: „Der nächste Schritt für <Kundenname>.“ (Name in `<span class="name">`)
- Einleitung: ein Satz, was im Angebot steckt
- Hauptknopf „Angebot ansehen“, darunter „Eure aktuelle Website“ mit Link auf die
  Live-Domain, dann „Max als Kontakt speichern“ (Untertitel „Name, E-Mail und Website“)
Den Ordner `website/` trotzdem behalten (die Kontaktkarten-Skripte erkennen Kunden daran).

## Kontaktkarten

`./kontaktkarten.sh` erzeugt alle Karten neu: die allgemeine `kontakt.vcf`
und pro Kunde eine eigene mit dem Link „Deine Website-Vorschau“.
Das Bild ist `assets/kontakt-foto.jpg` (quadratisch, JPEG, ca. 256×256).
Telefonnummer, Foto oder Titel ändern: oben im Skript anpassen bzw. Bild
ersetzen und das Skript einmal ausführen.

## Angebots-Button („Angebot & Preise“)

Schwebender Button unten links in der Vorschau. Beim Antippen öffnet sich ein
Panel mit den maßgeschneiderten Punkten und Preisen aus `/<kunde>/angebot.json`.

- **Inhalt pflegen:** `angebot.json` im Kundenordner bearbeiten
  (`loesungen` = Liste, `preise` = Name, Preis, Hinweis, optional `"optional": true`).
- **Angebot angenommen:** Den Angebots-Knopf auf `class="knopf knopf-erledigt"` umstellen, Text „Angebot angenommen“,
  rechts `<span class="haken" aria-hidden="true">✓</span>` statt des Pfeils. Die Vorschau wird dann zum `knopf-haupt`
  (Beispiel: `tun-sein-ergotherapie/index.html`).
- **Ohne Preise (Abstimmung mit Bestandskunden):** `preise` weglassen, `"fussnote": ""` setzen.
  Optional: `punkteTitel` (Überschrift der Liste), `pruefen` + `pruefenTitel` (zweite Liste,
  z. B. offene Fragen), `betreff` (Betreff der Mail an Max). Beispiel: `tun-sein-ergotherapie/angebot.json`.
- **Einbinden:** In `website/index.html` vor `</body>`:
  `<script src="/assets/info-button.js" defer></script>`
  (in der Vorlage `muster` schon drin).
- **Ausblenden:** `angebot.json` löschen, dann erscheint kein Button.
- Läuft nur auf `preview.click-capybara.com` und Testadressen. Auf der späteren
  Live-Domain des Kunden bleibt er unsichtbar, auch wenn die Zeile drinbleibt.

## Vorschau-Übersicht (Testadressen)

Auf den Cloudflare-Testadressen (`<branch>.website-preview-4pv.pages.dev`) zeigt die
Startseite oben eine Liste aller Kundenseiten, im Branch geänderte zuerst. So führt
auch der Link aus der Cloudflare-Mail mit einem Klick zur richtigen Kundenseite.
Die Liste erzeugt `build.sh` beim Deploy. Dafür in Cloudflare unter
Settings → Build → Build command: `bash build.sh` eintragen.
Auf `preview.click-capybara.com` (main) entsteht keine Liste.

## Aufbau

| Pfad | Zweck |
|---|---|
| `/<kunde>/` | Zwischenseite: Vorschau ansehen oder Kontakt speichern |
| `/<kunde>/website/` | Die eigentliche Vorschau |
| `/<kunde>/website-2/` | Optional: zweite Variante |
| `/<kunde>/angebot/` | Optional: interaktive Angebotsseite (`daten.json`) |
| `_redirects` | Weiterleitungen für umgezogene Vorschau-Adressen |
| `/` | Allgemeine Seite (Kontakt + click-capybara.com) |
| `404.html` | Für unbekannte oder gelöschte Vorschauen |
| `kontakt.vcf` | Allgemeine Kontaktkarte (Startseite, 404) |
| `/<kunde>/kontakt.vcf` | Kontaktkarte mit Link zur Vorschau des Kunden |
| `neuer-kunde.sh` | Legt einen neuen Kundenordner an |
| `neue-variante.sh` | Legt eine weitere Variante im Kundenordner an |
| `kontaktkarten.sh` | Erzeugt alle Kontaktkarten neu |
| `/<kunde>/angebot.json` | Inhalt des Angebots-Buttons |
| `assets/info-button.js` | Angebots-Button für alle Vorschauen |
| `assets/style.css` | Gemeinsames Design aller Zwischenseiten |
| `_headers` | noindex für alles + Dateityp der Kontaktkarte |

## Vorschau offline nehmen

Ordner löschen. Wer den Tag danach antippt, landet auf der 404-Seite mit
Kontaktmöglichkeit statt auf einer Fehlermeldung.

## Wichtig

- **Keine `robots.txt` mit `Disallow` anlegen.** Sonst kann Google das noindex nicht lesen.
- Kürzel nur aus Kleinbuchstaben, Ziffern und Bindestrichen (`ae` statt `ä`).
- Pfade in den Vorschauen relativ halten (`css/style.css`, nicht `/css/style.css`).
- Telefonnummer später oben in `kontaktkarten.sh` eintragen und das Skript ausführen.
