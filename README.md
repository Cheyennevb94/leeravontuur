# Mijn Leeravontuur 3.1

Rustige leerapp voor het 2de en 3de leerjaar (Vlaanderen): rekenen, Nederlands, wereldoriëntatie en een apart traject Arabisch en Koranvoorbereiding. Met leercoach Lumi, een avonturenkaart, spelletjes, beloningen zonder druk, een ouderdashboard en 8 afdrukbare werkboeken. Werkt offline; alle gegevens blijven op het toestel.

## Installeren (Windows, macOS of Linux)
1. Installeer Node.js 22 LTS (https://nodejs.org). Controleer met `node -v` (minstens 20.19 of 22.12).
2. Pak de ZIP uit en open een terminal in de map.
3. `npm ci`
4. `npm run dev` en open http://localhost:5173

Productieversie: `npm run build` en daarna `npm run preview` (http://localhost:4173). Installeer de app daarna via de browser ("Installeren" / "Toevoegen aan beginscherm"); vanaf dan werkt ze offline.

## Werkboeken als PDF
`npm run build` en daarna `npm run pdf`. De 8 PDF's komen in `werkboeken/`. Losse weekbladen: Ouderdashboard › Werkboeken › één week kiezen › Afdrukken of PDF.

## Belangrijk
- Bestaande gegevens van 3.0 blijven behouden: de database wordt automatisch bijgewerkt (getest).
- Arabische oefeningen zijn nog niet nagekeken door een bevoegde leerkracht. Koranteksten, recitaties en verhalen voegt een ouder of leerkracht zelf toe (Ouderdashboard › Arabisch); kinderen zien ze pas na goedkeuring.

Meer: `PROGRESS.md`, `CURRICULUM.md`, `TESTING.md`, `AUDIT.md`, `CHANGELOG.md`, `SKILLS_USED.md`.
