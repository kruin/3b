# ZES · Klein · Kruins bandwaarneming

Bron: Kruins mededeling van 2 december 2026, aanvullend op de malnotitie van VIJF.

## Waarneming

Bij ZES op Klein neem je de loodlijn vanuit Zuid-stip 3 naar de band. Tussen dat bandpunt en de **linkerkant van de speelbal** past langs de band precies **één balbreedte**.

Kruins eigen aanduiding: **“rompR +3”**. Deze aanduiding is letterlijk bewaard; zij is nog niet omgezet naar een numeriek appanker.

## Betekenis voor de tekening

Kruin noemt dit belangrijk voor het tonen van de Kruislijn van ZES. Bij latere verwerking moeten het bandpunt, de balrand en het balmiddelpunt afzonderlijk worden aangegeven. De opgegeven tussenruimte is tot de linkerrand, niet tot het middelpunt. De diameter van de bal moet dus in de geometrie worden meegenomen.

Dit legt een fysieke positievoorwaarde vast. Het is op zichzelf geen volledige meting van de richting van het Kruis na het bandcontact.

## Nog beoordelen

- Koppeling van “rompR +3” aan de exacte band-/stipnotatie in de app.
- Of deze waarneming de eerdere melding “Romp te kort” verklaart.
- Het bestaande bronconflict Oost 5 / Kruis naar West blijft apart open; deze waarneming lost dat niet vanzelf op.

Status: Kruins gemelde fysieke waarneming, bewaard voor verwerking. Geen appwaarde, db, JSON of gedeelde meetbasis aangepast.

## Zuidbandles voor later: middelpunt Zuidbal

Kruins instructie: **wijs met de keu door het middelpunt Zuidbal**. Gebruik deze term in de latere Zuidbandles. Laat bij ZES expliciet zien hoeveel je langs de band moet schuiven vanaf de loodlijn van Zuid-stip 3. De positie is hier bekeken van bovenaf met Zuid onderaan; links/rechts volgen die weergave.

Bij de gemelde vrije ruimte van één balbreedte tot de linkerbalrand ligt het middelpunt nog een halve balbreedte verder: samen **1½ balbreedte** vanaf het referentiebandpunt. Dit is een geometrische afleiding uit Kruins waarneming, geen nieuwe afzonderlijke meting van het middelpunt of de Kruisrichting.

### Vergelijking met de huidige appgeometrie (v208-r157)

Bronnen: `kruinwaarden-generated-v208.js` (ZES Klein Romp V=30 en A=30), `SpoorGeometry.point/contact` in `spoorscherm-v208.js` en de aankomstenbron `meetgegevens/aankomsten-bron-v208-r131.json`. De meetbasis is sindsdien niet gewijzigd.

De gebruikte Klein-geometrie heeft breedte 115 cm, stiplijnafstand 9,5 cm, inset 3 cm en baldiameter 6,15 cm. Zuid-stip 3 (appwaarde 30) projecteert op x=28,75 cm. De bestaande Romplijn zet het middelpunt op x≈36,56 cm. Dan is de vrije ruimte tot de linkerbalrand ≈4,73 cm = **0,77 balbreedte**; de middelpuntverschuiving is **1,27 balbreedte**.

Kruins nieuwe waarneming correspondeert met x≈37,98 cm: **0,23 balbreedte (circa 1,42 cm) verder** dan de huidige appgeometrie. Dit is een verschil dat moet worden beoordeeld, geen reden om bronwaarden stilzwijgend te vervangen. De nieuwe randmeting bepaalt niet zelfstandig de uitgaande Kruisrichting. V/A op de stiplijn en de positie van de Zuidbal aan de band blijven onderscheiden.

Afbeelding als werkvoorstel: vergelijk links de huidige appgeometrie (0,77 tot rand / 1,27 tot middelpunt) en rechts Kruins waarneming (1 tot rand / 1½ tot middelpunt). Toon stip, loodlijn, bandpunt, balrand en middelpunt; geen vastgestelde Kruisrichting suggereren. Nog niet in de cursus gepubliceerd.

Beoordeling en verwerking volgen de [afspraak voor Kruin-metingen](kruin-metingen-in-beoordeling.md). Opname in de Kruin-basis gebeurt pas na overleg.
