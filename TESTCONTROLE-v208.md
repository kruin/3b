# Broncontroles 3B

Gebruik Node 20 of nieuwer, Playwright en Chromium. Op deze Work-machine:

```sh
CHROMIUM_PATH=/usr/bin/chromium npm test
```

De gewone controle stopt bij de eerste fout en eindigt met een foutstatus. Voor een volledige inventarisatie, inclusief de cursus Uitleg- en cacheproeven:

```sh
CHROMIUM_PATH=/usr/bin/chromium THREEB_TEST_REPORT=/tmp/3b-resultaten.json node controleer-alles-v208.js --diagnose
```

Diagnose voert ook volgende controles uit na een fout. Het eindresultaat blijft mislukt zolang een controle faalt. Het JSON-rapport vermeldt elke uitgevoerde controle, foutstatus, duur en niet uitgevoerde controles. Ontbreekt het private beheerpakket, dan wordt dat expliciet gemeld; een publieke proef is geen volledige releasegoedkeuring. `THREEB_TEST_TIMEOUT_MS` kan voor een diagnostische run de maximale duur per proces instellen (minimaal 1000 ms, standaard 240000 ms). Een tijdslimiet geldt als fout.

## Modeltests

`modelcontext-v208.cjs` laadt de werkelijke gedeelde modelmodules, bandnummering, formattering en tafelmarkeringen. Alleen DOM-aansluitingen krijgen minimale testobjecten; de berekeningen worden niet nagebouwd of vervangen. De eigen VM-microtaskqueue wordt na evaluatie verwerkt, zodat de bestaande asynchrone start de testhook kan bereiken. `modelcontext-controle-v208.cjs` controleert bovendien dat beide echte startwachters afzonderlijk worden afgewacht. Dit verandert de productiestart niet.

De cursusinhoudcontrole gebruikt de actuele cursusstructuur 1.9. SVG-controles zoeken elementen onafhankelijk van attribuutvolgorde. Parallellen toetsen het contact aan de werkelijk gekozen band, inclusief spiegelen. Geometriecontrole bewaart exacte waarden en maakt onderscheid tussen een berekenbaar aankomstpunt en ontbrekende/onbepaalde geometrie. Kop A 17/15 komt uit de bestaande bron; er worden geen meetwaarden aangepast.

De warm-cacheproef vereist een Git-checkout met basiscommit `1373826`: zij laadt eerst die echte bronversie en daarna de gewijzigde app, zonder de browsercache te wissen. Dit is een aanvullende broncontrole, geen bewijs van een geslaagde live publicatie.

## Opstartproef

De opstartproef gebruikt HTTP en de expliciete openbare tafelingang. Die wordt op desktop- en telefoonformaat geopend en herladen, met en zonder ingestelde aanmeldprovider. Optionele diensten mogen de start niet blokkeren. `owner=kruin` vereist tegenwoordig een private SQLite-werkdatabase en is hiervoor geen lege-browserfixture.

## Releasegrens

Bestaande afwijkingen blijven foutmeldingen; assertions worden niet uitgezet om een release door te laten. Publicatie vereist de afgesproken volledige controles en afzonderlijke productiestap. Het diagnoseverslag is geen groen releasebewijs.
