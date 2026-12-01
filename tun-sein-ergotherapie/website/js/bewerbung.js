// Bewerbungsformular (karriere.html)
// Schickt die Angaben und Dateien an ein Google Apps Script im Workspace der Praxis.
// Das Script legt pro Bewerbung einen Ordner in Google Drive an und benachrichtigt per E-Mail.
// Anleitung zum Einrichten: scripts/bewerbung-apps-script/README.md (im Vorschau-Repo)

// Web-App-URL des Apps Scripts nach dem Deployment hier eintragen.
// Solange sie leer ist, zeigt das Formular nur einen Hinweis und sendet nichts.
const BEWERBUNG_ENDPOINT = "";

const MAX_DATEIEN = 10;
const MAX_GESAMT_BYTES = 10 * 1024 * 1024; // 10 MB zusammen
const ERLAUBTE_ENDUNGEN = ["pdf", "jpg", "jpeg", "png", "heic", "doc", "docx", "odt"];

document.addEventListener("DOMContentLoaded", function () {
  const form = document.getElementById("bewerbungsformular");
  if (!form) return;

  const input = document.getElementById("b-dateien");
  const dropzone = document.getElementById("b-dropzone");
  const liste = document.getElementById("b-dateiliste");
  const summe = document.getElementById("b-dateisumme");
  const submitBtn = form.querySelector('button[type="submit"]');
  const originalBtnText = submitBtn.textContent;
  let dateien = [];

  // ---------- Dateiauswahl ----------
  function dateienHinzufuegen(neue) {
    clearFormStatus(form);
    const abgelehnt = [];
    Array.from(neue).forEach(function (datei) {
      const endung = (datei.name.split(".").pop() || "").toLowerCase();
      if (ERLAUBTE_ENDUNGEN.indexOf(endung) === -1) { abgelehnt.push(datei.name); return; }
      if (dateien.length >= MAX_DATEIEN) { abgelehnt.push(datei.name); return; }
      const doppelt = dateien.some(function (d) { return d.name === datei.name && d.size === datei.size; });
      if (!doppelt) dateien.push(datei);
    });
    if (abgelehnt.length) {
      showFormStatus(form, "error", "Nicht hinzugefügt: " + abgelehnt.join(", ") +
        ". Erlaubt sind PDF, Word-Dateien und Fotos, höchstens " + MAX_DATEIEN + " Dateien.");
    }
    input.value = "";
    zeichneListe();
  }

  function zeichneListe() {
    liste.innerHTML = "";
    let gesamt = 0;
    dateien.forEach(function (datei, i) {
      gesamt += datei.size;
      const li = document.createElement("li");
      const name = document.createElement("span");
      name.className = "dname";
      name.textContent = datei.name;
      const groesse = document.createElement("span");
      groesse.className = "dgroesse";
      groesse.textContent = formatGroesse(datei.size);
      const weg = document.createElement("button");
      weg.type = "button";
      weg.setAttribute("aria-label", datei.name + " entfernen");
      weg.textContent = "×";
      weg.addEventListener("click", function () { dateien.splice(i, 1); zeichneListe(); });
      li.append(name, groesse, weg);
      liste.appendChild(li);
    });
    if (dateien.length) {
      summe.hidden = false;
      summe.textContent = dateien.length + (dateien.length === 1 ? " Datei" : " Dateien") +
        ", zusammen " + formatGroesse(gesamt) + " von max. 10 MB";
      summe.classList.toggle("zu-gross", gesamt > MAX_GESAMT_BYTES);
    } else {
      summe.hidden = true;
    }
  }

  input.addEventListener("change", function () { dateienHinzufuegen(input.files); });
  ["dragenter", "dragover"].forEach(function (ev) {
    dropzone.addEventListener(ev, function (e) { e.preventDefault(); dropzone.classList.add("aktiv"); });
  });
  ["dragleave", "drop"].forEach(function (ev) {
    dropzone.addEventListener(ev, function (e) { e.preventDefault(); dropzone.classList.remove("aktiv"); });
  });
  dropzone.addEventListener("drop", function (e) {
    if (e.dataTransfer && e.dataTransfer.files) dateienHinzufuegen(e.dataTransfer.files);
  });

  // ---------- Absenden ----------
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    clearFormStatus(form);

    // Eigene Prüfung statt Browser-Bubbles, damit die Meldungen auf Deutsch und einheitlich sind.
    const f = form.elements;
    const fehler = [];
    if (!f.name.value.trim()) fehler.push("deinen Namen");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.value.trim())) fehler.push("eine gültige E-Mail-Adresse");
    if (!f.consent.checked) fehler.push("dein Einverständnis zum Datenschutz");
    if (fehler.length) {
      const liste = fehler.length > 1 ? fehler.slice(0, -1).join(", ") + " und " + fehler[fehler.length - 1] : fehler[0];
      showFormStatus(form, "error", "Bitte ergänze noch " + liste + ".");
      return;
    }
    const gesamt = dateien.reduce(function (s, d) { return s + d.size; }, 0);
    if (gesamt > MAX_GESAMT_BYTES) {
      showFormStatus(form, "error", "Deine Dateien sind zusammen größer als 10 MB. Bitte entferne eine Datei oder schick uns die Unterlagen per E-Mail.");
      return;
    }

    if (!BEWERBUNG_ENDPOINT) {
      showFormStatus(form, "success", "Vorschau: Das Formular ist noch nicht mit dem Google Workspace der Praxis verbunden. Es wurde nichts gesendet.");
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = dateien.length ? "Unterlagen werden hochgeladen …" : "Wird gesendet …";

    Promise.all(dateien.map(leseAlsBase64))
      .then(function (anhaenge) {
        const fachbereiche = Array.from(form.querySelectorAll('input[name="fachbereiche"]:checked'))
          .map(function (c) { return c.value; });
        const data = {
          name: f.name.value.trim(),
          email: f.email.value.trim(),
          telefon: f.telefon.value.trim(),
          erfahrung: f.erfahrung.value,
          stunden: f.stunden.value,
          start: f.start.value,
          fachbereiche: fachbereiche,
          nachricht: f.nachricht.value.trim(),
          consent: f.consent.checked,
          website: f.website ? f.website.value.trim() : "",
          dateien: anhaenge
        };
        return fetch(BEWERBUNG_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" }, // vermeidet CORS-Preflight beim Apps Script
          body: JSON.stringify(data)
        });
      })
      .then(function (response) { return response.json(); })
      .then(function (result) {
        if (result.result === "success") {
          showFormStatus(form, "success", "Vielen Dank für deine Bewerbung! Du bekommst gleich eine Bestätigung per E-Mail. Wir melden uns persönlich bei dir.");
          form.reset();
          dateien = [];
          zeichneListe();
        } else {
          showFormStatus(form, "error", result.message || fehlerText());
        }
      })
      .catch(function () { showFormStatus(form, "error", fehlerText()); })
      .finally(function () {
        submitBtn.disabled = false;
        submitBtn.textContent = originalBtnText;
      });
  });
});

function leseAlsBase64(datei) {
  return new Promise(function (resolve, reject) {
    const reader = new FileReader();
    reader.onload = function () {
      const s = String(reader.result);
      resolve({ name: datei.name, mimeType: datei.type || "application/octet-stream", daten: s.slice(s.indexOf(",") + 1) });
    };
    reader.onerror = reject;
    reader.readAsDataURL(datei);
  });
}

function formatGroesse(bytes) {
  if (bytes < 1024 * 1024) return Math.max(1, Math.round(bytes / 1024)) + " KB";
  return (bytes / 1024 / 1024).toFixed(1).replace(".", ",") + " MB";
}

function fehlerText() {
  return "Etwas ist schiefgelaufen. Bitte versuch es noch einmal oder schick uns deine Bewerbung an info@tunundsein-ergotherapie.de.";
}

function showFormStatus(form, type, message) {
  const status = document.createElement("p");
  status.className = "form-status form-status-" + type;
  status.setAttribute("role", type === "error" ? "alert" : "status");
  status.textContent = message;
  form.appendChild(status);
}

function clearFormStatus(form) {
  form.querySelectorAll(".form-status").forEach(function (el) { el.remove(); });
}
