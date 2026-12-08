# Stem instellen – Mijn Leeravontuur

Lumi leest voor met de **stem van het toestel** (Web Speech API, `speechSynthesis`). Dat is gratis en werkt meestal zonder internet. Hoe natuurlijk Lumi klinkt, hangt af van de stemmen die op het toestel staan. Met de stappen hieronder krijg je **gratis** een betere stem. In de app kies je daarna de stem in de **Stemstudio** (ouderdeel).

Er staat **geen betaalde stemdienst** aan. De app heeft geen sleutel voor zo'n dienst, en er gaat geen tekst naar een stemdienst, behalve als je zelf een online stem van je browser kiest (zie "Online stemmen" hieronder).

## Wat de app zelf doet

- **Beste stem kiezen** (`src/speech/tts.ts › rankVoices`): eerst stemmen die op het toestel zelf werken, dan geen eSpeak- of robotstemmen, dan Vlaams (nl-BE) vóór Nederlands (nl-NL), dan stemmen met *Natural/Neural/Enhanced/Premium/Verbeterd* in de naam, dan Google/Microsoft/Apple/Samsung.
- **Onthouden** (alleen op dit toestel, localStorage `leeravontuur-stem`): gekozen stem, tempo (standaard 0,85: iets trager voor kinderen), toonhoogte, volume en of online stemmen automatisch gekozen mogen worden.
- **Uitspraak voorbereiden** (`src/speech/normalize.ts`): de tekst wordt vóór het voorlezen omgezet naar spreektaal.

  | Geschreven | Voorgelezen |
  |---|---|
  | `3 × 4`, `3 x 4`, `3 * 4` | 3 maal 4 |
  | `12 : 3`, `12 ÷ 3` | 12 gedeeld door 3 |
  | `8 + 5 = ?` | 8 plus 5 is hoeveel? |
  | `13 − 5`, `13 - 5` | 13 min 5 |
  | `€ 2,50` / `€ 0,50` | 2 euro 50 / 50 cent |
  | `1/2`, `3/4`, `½` | een half, 3 vierde |
  | `2de`, `1ste`, `3e` | tweede, eerste, derde |
  | `14:30`, `14u30` | 14 uur 30 |
  | `5 cm`, `2 kg`, `3 l`, `25%` | 5 centimeter, 2 kilogram, 3 liter, 25 procent |
  | `(3 + 4) × 2` | haakje openen 3 plus 4 haakje sluiten maal 2 |
  | `12/03/2026`, `vrijdag 12/12` | 12 maart 2026, vrijdag 12 december |
  | `1.000`, `2,5` | 1000, 2 komma 5 (Belgische notatie) |

  **Arabische tekst wordt nooit aangepast**, en een computerstem is **nooit** een Koranrecitatie: recitaties komen enkel uit goedgekeurde opnames van een leerkracht.

## Android (Samsung-tablet, Chrome)

1. Open **Instellingen › Algemeen beheer › (Taal en invoer ›) Tekst-naar-spraak** (de naam verschilt een beetje per Samsung-versie; zoek anders op "tekst-naar-spraak").
2. Kies als voorkeursengine **Spraakservices van Google** (Speech Services by Google). Staat die er niet: installeer "Spraakservices van Google" gratis uit de Play Store.
3. Tik op het **tandwiel** naast de engine › **Spraakgegevens installeren** › **Nederlands (België)**. Download de stem (wifi aanbevolen). Je kan meerdere stemmen (man/vrouw) beluisteren en kiezen.
4. Herstart Chrome, open de app › Ouder › Stemstudio › kies de stem "Nederlands (België)" en druk op **Probeer**.

Deze Google-stemmen werken op Android **op het toestel zelf**, ook zonder internet. De Samsung-engine heeft soms ook een Nederlandse stem; probeer ze allebei in de Stemstudio.

## iPad en iPhone (Safari of de app op het beginscherm)

1. **Instellingen › Toegankelijkheid › Gesproken materiaal › Stemmen › Nederlands**.
2. Kies een stem met **(Verbeterd)** of **(Premium)** en download ze. **Ellen** is de Vlaamse stem (Nederlands – België); **Xander** en **Claire** zijn Nederlands.
3. Sluit Safari helemaal af en open de app opnieuw. Kies de stem in de Stemstudio.

Verbeterde en premium stemmen werken op het toestel zelf.

## Windows (Edge of Chrome)

1. **Instellingen › Tijd en taal › Spraak › Stemmen beheren › Stemmen toevoegen › Nederlands (België)** (en/of Nederlands (Nederland)). Op Windows 11 kan je bij sommige talen ook **natuurlijke stemmen** downloaden; die werken dan op de computer zelf.
2. Gebruik **Microsoft Edge**: Edge toont extra stemmen zoals *Microsoft Dena Online (Natural) – Dutch (Belgium)* en *Microsoft Arnaud Online (Natural)*. Die klinken het natuurlijkst, maar werken **via internet** (zie hieronder).
3. Herstart de browser en kies de stem in de Stemstudio.

## Chromebook en Chrome op een computer

Chrome heeft de stem *Google Nederlands*. Die klinkt goed, maar werkt **online**. Op een Chromebook kan je via **Instellingen › Toegankelijkheid › Tekst-naar-spraak › Spraakengine** ook stemmen op het toestel installeren.

## Online stemmen (privacy)

Een stem zonder "op dit toestel"-label in de Stemstudio werkt via internet: **de voorgelezen tekst gaat naar Microsoft, Google of Apple**. Dat kan ook huiswerktekst van je kind zijn.

- Standaard kiest de app **automatisch geen online stem** als er een stem op het toestel is.
- In de Stemstudio kan je dat aanzetten ("Online stemmen automatisch mogen kiezen"), of zelf een online stem kiezen. Dat is jouw keuze als ouder.

## Optioneel: betaalde cloudstemmen (NIET actief)

Deze diensten klinken nog natuurlijker, maar ze kosten geld, vragen een account en een geheime sleutel (die enkel op een server mag staan, nooit in de app), en de tekst gaat naar de aanbieder. **Niets hiervan staat aan.** Activeren gebeurt enkel na uitdrukkelijke toestemming van de eigenaar/ouder, via een eigen Edge Function (zoals de AI-coach), met een budgetgrens en zonder namen of andere kindgegevens in de tekst. Controleer ook de leeftijdsvoorwaarden van elke dienst.

Prijzen opgezocht op **8 december 2026** (prijzen in US-dollar, excl. btw; kunnen veranderen):

| Dienst | Prijs | Gratis deel | Bron |
|---|---|---|---|
| **Google Cloud Text-to-Speech** | Standard en WaveNet: $4 per 1 miljoen tekens · Neural2: $16 per 1 miljoen · Chirp 3 HD: $30 per 1 miljoen · Studio: $160 per 1 miljoen | Standard/WaveNet: 4 miljoen tekens per maand; Neural2/Chirp 3 HD/Studio: 1 miljoen per maand | [cloud.google.com/text-to-speech/pricing](https://cloud.google.com/text-to-speech/pricing) |
| **Azure AI Speech (Microsoft)** | De bedragen per 1 miljoen tekens staan op de prijspagina, maar worden pas in de browser geladen en konden niet automatisch gelezen worden. **Controleer zelf** via de prijscalculator. | Gratis laag (F0): 0,5 miljoen tekens per maand voor neurale stemmen | [azure.microsoft.com/pricing/details/speech](https://azure.microsoft.com/en-us/pricing/details/speech/) |
| **ElevenLabs** | API: $0,08 per 1000 tekens (Multilingual v2/v3), $0,04 per 1000 tekens (Flash/Turbo) · Abonnementen: Starter $6/maand, Creator $22/maand, Pro $99/maand | Gratis: 10 000 tekens per maand (v2/v3) | [elevenlabs.io/pricing/api](https://elevenlabs.io/pricing/api) |
| **OpenAI** | gpt-4o-mini-tts: $0,60 per 1 miljoen teksttokens in + $12 per 1 miljoen audiotokens uit · tts-1 (verouderd): $15 per 1 miljoen tekens · tts-1-hd: $30 per 1 miljoen tekens | geen | [developers.openai.com › gpt-4o-mini-tts](https://developers.openai.com/api/docs/models/gpt-4o-mini-tts), [› tts-1](https://developers.openai.com/api/docs/models/tts-1) |

Ter vergelijking: elke schooldag 10 minuten voorlezen is grofweg 9 000 tekens per dag, ongeveer 150 000 tekens per maand. Voor één gezin valt dat bij Google of Azure binnen het maandelijkse gratis deel, maar enkel als de dienst juist is ingesteld en begrensd; bij ElevenLabs is dat ongeveer het Creator-abonnement.

**Vlaamse stemmen bij de betaalde diensten**: Azure en Google hebben nl-BE-stemmen; ElevenLabs en OpenAI hebben meertalige stemmen die Nederlands spreken, meestal met een Nederlandse (niet Vlaamse) uitspraak.

## Testen

- Unit: `npx vitest run src/speech` (normalisatie, stemrangschikking met nepstemmen, bewaren van voorkeuren).
- Echte stemmen kan je enkel op het toestel zelf testen: open de Stemstudio, probeer elk voorbeeld (som, dicteezin, geld en breuken) en luister of "3 maal 4", "2 euro 50" en "een half" juist klinken.
