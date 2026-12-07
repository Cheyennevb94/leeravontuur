---
name: leeravontuur-android
description: Mijn Leeravontuur op Android installeren of de PWA-installatie, iconen, manifest of een optionele APK wijzigen. Gebruik bij wijzigingen in vite.config.ts (PWA), public/icon*, src/pwa of ANDROID_INSTALL.md.
---

# Android en PWA

- Primair: PWA. Gratis, geen Play Store. Installatie via `InstallCard` (`beforeinstallprompt` opgevangen in `src/pwa/install.ts`) met Nederlandse stappen voor Chrome, Samsung Internet, iOS en pc.
- Iconen: `node scripts/make-icons.mjs` maakt 192, 512, maskable-512 en apple-touch uit `public/icon.svg`. Manifest in `vite.config.ts` (id, scope, orientation any, nl-BE).
- Een PWA vraagt HTTPS (Vercel) of localhost.
- APK (optioneel): via Capacitor of Bubblewrap/TWA. Vraagt Android SDK/JDK: externe installatie, dus eerst toestemming vragen. Geen betaalde Play Store-registratie zonder toestemming.
- Testen op het toestel: Testcentrum › "App geïnstalleerd" en "Automatische updates".
