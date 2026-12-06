# Cursus opnieuw bekeken · v208-r176

6 december 2026. Kruin verduidelijkt: beoordeel de cursus, niet opnieuw de demo. Laat in zowel demo als cursus zien wat de cursus vraagt en oplevert: zelf aan tafel spelen, eigen afstoot en metingen, uitnodigend en stap voor stap.

De bestaande cursusroute blijft: 0 → Waaier en Parallel proberen → VIJF volgen → Romp herkennen → aankomsten op Zuid → Zelf meten → parallellen vergelijken. Eigen tafel en Mijn spoor komen bij Zelf meten, na de eerste kijkstappen.

## Wijziging

Eén gedeelde aanpakkaart in `cursus-aanpak-v208.js`, gebruikt bij de eerste cursusstap, in het lessenoverzicht en uitgeklapt bij de demo-uitnodiging ‘Nu jij aan tafel’. De kaart legt de volgorde kijken/proberen, zelf spelen/meten, controleren/bewaren uit en noemt zelfstandig of met een begeleider werken. Geen automatische herhaling bij elke volgende stap. In de introductie krijgt een geopende kaart leesruimte; sluiten herstelt de tafel van dezelfde stap.

Demo blijft een afzonderlijke kijkproef. Cursus blijft na e-mailaanmelding; bestaande aanmelding wordt hergebruikt. De aanpakkaart maakt geen tafel aan en verplaatst geen lespositie. Er zijn geen meetwaarden, rekenregels of gegevensrevisies aangepast. Kruins db en eigen U-gegevens blijven apart.

## Controle en grenzen

- `node demo-cursus-controle-v208.cjs`: telefoon 390×844 en desktop 1280×844. Aanmelden, cursus vanaf 0, W/P-proeven, rechtstreeks VIJF, kaart openen/sluiten zonder meetwijziging, aanpak opnieuw bereikbaar in lessenoverzicht, daarna de eigen opdracht Romp V/A meten. E-maildienst nagebootst; geen echte mail of online schrijfopdracht.
- `node demo-gefaseerd-controle-v208.cjs`: telefoon, desktop en liggende telefoon. Bestaande demo-interacties, geïsoleerde opslag, gedeelde aanpak zichtbaar bij de uitnodiging en overgang naar cursusaanmelding.
- Accountopslagisolatie en U-opslagisolatie gecontroleerd; JavaScript-syntax, spiegels en diff gecontroleerd.
- Mobiele weergaven van de aanpak in cursus en demo visueel nagekeken. Dit controleert de bediening en instructieroute; het is geen nieuwe fysieke meetproef.
