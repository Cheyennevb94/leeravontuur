# Installeren op Android – Mijn Leeravontuur 7.0

De app is een "web-app" (PWA). Je installeert hem gratis vanuit de browser, zonder Play Store.
In de app: **Ouder › App installeren** (stappen voor dit toestel, installatieknop en een QR-code om de app op een ander toestel te openen).

## Samsung-tablet of Android-gsm met Chrome
1. Open de link van de app in **Chrome**. (Op een ander toestel? Scan de QR-code uit Ouder › App installeren.)
2. Verschijnt er onderaan "App installeren"? Tik erop. Of in de app: Ouder › App installeren › **Installeer de app**.
3. Anders: tik rechtsboven op de drie puntjes **⋮** › **App installeren** (of **Toevoegen aan startscherm**).
4. Tik op **Installeren**. Het icoon staat nu op je startscherm en in de app-lijst.

## Met Samsung Internet
1. Open de link in Samsung Internet.
2. Tik onderaan op het menu **☰**.
3. Tik op **Pagina toevoegen aan** › **Startscherm** › **Toevoegen**.

Lang drukken op het icoon toont een snelkoppeling **Ouder op gsm**.

## Wat wordt waar bewaard?
- Profielen, punten, lessen, huiswerk, woordenlijsten en dictees staan **op dit toestel** (IndexedDB van de browser).
- Enkel als je de sync aanzette, gaan woordenlijsten, toetsen en een samenvatting naar je eigen Supabase-project (per gezin afgeschermd).
- De app vraagt de browser om de gegevens blijvend te bewaren. In Ouder › App installeren zie je of dat gelukt is.

## Gegevens NIET verliezen
- Wis nooit **Instellingen › Apps › Chrome › Opslag › Gegevens wissen** of "Sitegegevens wissen" voor de app: dan is alles weg.
- De app verwijderen van het startscherm kan de gegevens ook wissen. Maak eerst een **back-up** (Ouder › Gegevens › Back-up maken) of zet de sync aan.
- Nieuw toestel? Back-up maken op het oude toestel, de app installeren op het nieuwe, back-up herstellen.

## Updates
- Een nieuwe versie wordt op de achtergrond binnengehaald. De app toont dan **"Er is een nieuwe versie. Bijwerken"**.
- Die melding verschijnt nooit tijdens een les. Bijwerken vervangt enkel de appbestanden; je gegevens blijven staan.
- Tik je op **Sluiten**, dan komt de melding later terug (bij de volgende start).

## Na het installeren
- Open de app via het icoon. Ze werkt ook zonder internet (behalve de AI-coach, sync en het eerste downloaden van het spraakmodel).
- Ga naar Ouder › Testcentrum en test camera, microfoon, stem, S Pen en installatie op het toestel zelf.

## Beperkingen
- Installeren lukt enkel via **https** (de echte link) of op `localhost`, niet via een gewoon IP-adres op het thuisnetwerk.
- Firefox op Android kan de app op het startscherm zetten, maar niet altijd als volwaardige app.

## APK (optioneel, niet gemaakt)
Een echte APK-file vraagt extra programma's (Android SDK, JDK). Die zijn niet geïnstalleerd zonder jouw toestemming. De PWA doet hetzelfde.
