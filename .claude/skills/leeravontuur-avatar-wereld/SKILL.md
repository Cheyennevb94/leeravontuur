---
name: leeravontuur-avatar-wereld
description: Avatarstijlen (verhaal, cartoon, fantasie), de lichte 2D-versie en de maandwerelden van Mijn Leeravontuur ontwerpen en visueel controleren. Gebruik bij wijzigingen in src/components/avatar3d/styled.ts, art/StyledFlat.tsx, de kledingkast of de 3D-kaart.
---

# Avatar- en wereldontwerp (herontwerp december 2026)

## Bestanden
- `src/components/avatar3d/styled.ts`: drie 3D-stijlen. Gezicht = canvas op de UV van de hoofdbol (voorkant u 0,25 / v 0,5, canvas 1024 × 512, midden (256, 256)). Haar en hoofddoek = iets grotere bol met alpha-masker op dezelfde UV-indeling.
- `src/components/art/StyledFlat.tsx`: lichte 2D-versie met dezelfde maten (`SPEC` = `SPECS`). Pas beide samen aan.
- `child.avatar.style` (leeg = klassiek). Kiezen enkel in de kledingkast; nooit automatisch overschakelen.
- Vergelijkingspagina: `/?stijlen=1`. Rondleiding: `/?demo=1`.

## Stijl 'Held' (upgrade december 2026)
- `src/components/avatar3d/hero.ts` (3D), `heroParts.ts` (gedeelde maten: `HEAD`, `HEAD_S` = schaal van de hele hoofdgroep, `NECK_LIFT`), `art/HeroFlat.tsx` (2D, zelfde maten via `HEAD_T`). Pas 3D en 2D samen aan.
- Hoofd ±37 % van de figuurhoogte (met haar ±40 %). Hoofd en haarkap gebruiken een fijner raster (`Kit.hiSeg`): anders kartelt de haarlijn.
- Lijnkleur = eigen kleur gemengd met warm donkerpaars (`inkOf`), nooit fel oranje of zwart.
- Kadrering: `userData.frame.pad` geeft marge boven en onder (voeten nooit afgesneden onder de hint in de studio).
- Snel bekijken: een kleine HTML-pagina op de devserver die `snapshotStyled(look, 'held', px, 'volledig', yaw)` toont, of `?avatar=3d` in de app.

## Beoordelingscriteria (elke wijziging)
1. **Verhoudingen**: verhaal ±4,4 hoofden, fantasie ±3,9, cartoon ±3,4. Nooit terug naar een chibi-hoofd (≥ 45 % van de hoogte).
2. **Materiaal**: mat. Geen metaalglans; ruwheid ≥ 0,7 (cartoon: toonshading met 2 tinten). Geen witte glimvlekken op huid of haar.
3. **Gezicht**: ogen, wenkbrauwen en mond zichtbaar van voren én op driekwart (yaw 0,6). Huidskleur van gezicht = huidskleur van handen (textuur draagt de kleur, materiaal wit).
4. **Inclusief**: test minstens lichte en heel donkere huid, krullen, afro, vlechten en hoofddoek. Hoofddoek laat het hele gezicht vrij. Geen keuzes gekoppeld aan jongen/meisje.
5. **Kleren**: zelfde kleuren en kostuum in de drie stijlen en in 2D. Lathe-profielen van onder naar boven (anders binnenstebuiten).
6. **Labels**: op de kaart bedekt de avatar nooit een weeklabel; weeknummer leesbaar op 390 px.
7. **Prestaties**: `detail: 'laag'` onder 140 px en op de kaart; stilstaande plekken gebruiken een PNG (`snapshotStyled`), geen open WebGL-canvas.
8. **Rustig**: minder bewegingen = stilstaande pose; geen flikkering.

## Visuele controle
- Groot renderen via de devserver: `node scripts/dbg.cjs out.png '[{"style":"cartoon","yaw":0.6,"look":{"hair":"hoofddoek","skin":10}}]' 380` (zie herontwerpverslag; script laadt `/src/components/avatar3d/stage.ts` in de browser).
- Playwright draait onder `navigator.webdriver` en toont dan 2D. Voor 3D-screenshots: `?avatar=3d` in de adresbalk.
- Bekijk elk screenshot echt: overlap, afgesneden hoed of haar, zwarte vlakken (= omgekeerde normalen), te kleine figuur in het kader.
