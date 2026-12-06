# Gefaseerde demo · v208-r175

6 december 2026. Aanleiding: de keuze Demo opende nog de oude oefentafel. De eerdere review had die tafel niet vervangen.

## Nieuwe route

Demo → 0, het benedenacquit → W (ZES en ZEVEN proberen) → P (VIJF−1 en VIJF+1 proberen) → VIJF volgen via Neus, Kop, Nek en Romp tot Zuid → aankomsten op Zuid toevoegen → cursusaanmelding.

Demo is een eigen kijkproef met Kruins voorbeeld op Klein. Elke heropening begint bij 0. Terug behoudt de gekozen voorbeelden; Begin opnieuw wist alleen de tijdelijke demo. Eigen browsertafels, aanmelding en lesvoortgang worden niet gelezen of gewijzigd. De cursus blijft achter de bestaande aanmelding. Demo biedt geen meetinvoer of Mijn tafels aan.

De bestaande geometrielezer en aankomstregels leveren de lijnen en balposities. Afgeleide lijnen zijn gestippeld; VIJF−2 blijft herkenbaar als rekenvoorstel. Geen nieuwe meetwaarden, bronrevisionering, interpolatieregels of databasewijzigingen. Aankomsten bij de westhoek worden vergroot getoond met werkelijke onderlinge verhouding, bandnummers en hoek.

## Controle

`node demo-gefaseerd-controle-v208.cjs`: Chromium op 390×844, 1280×844 en 844×390, met echte aanraking op de telefoonformaten. Controleert de startknop, vaste start, W/P-proeven, terug/restart, balbeweging/pauze, vier aankomsten inclusief VIJF−2, opslagisolatie, geen accountaanvragen, herladen en overgang naar cursusaanmelding. Dezelfde controle kan tegen de gepubliceerde site met `THREEB_DEMO_URL=https://kruin.github.io/3b/`.

`node demo-cursus-controle-v208.cjs`: demo zonder registratie, bestaande cursusafscherming, foutieve/juiste nagebootste code, onthouden aanmelding, afmelden, openbare uitleg en Kruins testomgeving.

Daarnaast: accountclient, onthouden aanmelding, accountopslagisolatie en afzonderlijke U-opslag. Accountverzoeken in de aanmeldproeven zijn nagebootst; er worden geen echte e-mails aangevraagd of tafels online geschreven. Screenshots op telefoon en liggende telefoon visueel beoordeeld. Dit bewijst appwerking, geen fysieke nauwkeurigheid van een biljartmeting.
