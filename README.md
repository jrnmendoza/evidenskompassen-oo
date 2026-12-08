# Evidenskompassen · Operation Ortopedi Malmö

Ett mobilvänligt webbläsarspel och planeringsverktyg för Journal Club på Operation Ortopedi. Hjälper teamet att samla in anonym data om vilka forskningsämnen som är mest relevanta för **Operationssjuksköterskor**, **Anestesisjuksköterskor** och **Undersköterskor**.

## Funktioner

- **Spela (60–90 sek):** Anonymt rollval → 15 svepbara ämneskort från Omvårdnadsrådet (SBAR/PPM/avvikelser), APT och tidigare JC (*Viktigt för min roll / Hela teamet / Mindre relevant*) → 3 kliniska scenarier där varje roll väljer önskad forskningsvinkel → direkt jämförelse med kollegorna.
- **Insikter:** Likvärdigt viktad yrkesmatris (`Op-ssk`, `An-ssk`, `USK`) som lyfter fram gemensamma teambroar, rollspecifika behov och kunskapsluckor, plus CSV/JSON-export.
- **Arkiv:** De 8 tidigare diskuterade Journal Club-artiklarna med publika DOI/PubMed-länkar och täckningsöversikt.
- **Verktyg:**
  - **Privat protokoll-skanner:** Analyserar nya mötesanteckningar 100 % lokalt i webbläsaren (ingen text skickas eller lagras).
  - **QR-kod & A4-affisch:** Skriv ut direkt till fikarummet.
  - **Live-synk:** Fungerar direkt lokalt (t.ex. delad iPad) och kan kopplas till gratis **Google Sheets** (`docs/google-apps-script.gs`) eller **Supabase** (`docs/supabase-schema.sql`) för live-röstning mellan telefoner.

## Publicera på GitHub Pages

1. Skapa ett nytt repository på GitHub (t.ex. `journal-club-oo`).
2. Pusha projektet till `main`:
   ```bash
   git init
   git add .
   git commit -m "Initial release: Evidenskompassen OO"
   git branch -M main
   git remote add origin https://github.com/<ditt-användarnamn>/journal-club-oo.git
   git push -u origin main
   ```
3. Öppna repo-inställningarna på GitHub → **Settings → Pages → Source: GitHub Actions**.
4. Efter ~1 minut finns appen live på `https://<ditt-användarnamn>.github.io/journal-club-oo/`.

## Integritet & dataskydd

- Repot innehåller inga personnamn, inga interna intranätlänkar och inga råa mötesprotokoll.
- Vid live-synk sparas endast anonyma svar: `{ id, role, votes, scenarios, created_at }`.
