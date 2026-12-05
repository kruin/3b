# Controle persoonlijke U-ingang · v208-r174

5 december 2026, Nederlandse tijd.

- Twee nagebootste e-mailaccounts, 390 × 844 en 1280 × 844: algemene ingang `/u/`, persoonlijke UUID-ingang via dezelfde 404-route als GitHub Pages, correcte en verkeerde aanmelding, eigen online tafels, lokale opslag, eigen QR, cursuslinks en afmelden.
- Een verkeerd account vraagt geen online tafels op en krijgt geen persoonlijke browserkopie te zien. Online toegang blijft daarnaast beschermd door de bestaande Supabase-eigenaarsregels.
- Oude browserkopieën, gegevens van de andere U en de gewone Kruin-opslag blijven behouden. Het wissen van één persoonlijke browserruimte raakt die andere opslag niet.
- Alleen aanmelding wordt gedeeld tussen gewone tafel en persoonlijke ingang. Een persoonlijke cursus gebruikt dezelfde eigen ruimte; de lespositie blijft lokaal. Geen automatische overdracht of overschrijving van bestaande tafels.
- Aanmelden/afmelden, sessieherstel, opslagisolatie en het bestaande SQL-profiel gecontroleerd. Demo/cursus-regressie op mobiel en desktop geslaagd.
- De aanroepen naar de e-mail- en opslagdienst zijn in browserproeven nagebootst. Er zijn geen echte gebruikers geregistreerd of e-mails verzonden. De productiegebruiker bevestigt zelf het e-mailadres; daarna verschijnt de eigen ingang.
- Geen wijzigingen aan de database, gepubliceerde meetwaarden of Supabase-schema nodig. De bestaande afwijking in de algemene opslagproef blijft beschreven bij [v208-r173](controle-demo-cursus-v208-r173.md).

Proeven: `node u-ruimte-controle-v208.cjs`, `node u-ruimte-opslag-controle-v208.cjs`, `node demo-cursus-controle-v208.cjs`, plus de bestaande accountclient-, sessie-, opslagisolatie- en SQL-controles.
