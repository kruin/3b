# De Waaier — optionele e-mailaanmelding en eigen online tafel

Status v208-r141: koppeling gereed voor de eerste persoonlijke bewaarproef op
productie. Kruin bevestigde de echte e-mailaanmelding en bereikbare online opslag.
De codeflow en bewaar-/teruglaadacties zijn op desktop en mobiel getest met een
nagebootste dienst. De PostgreSQL-toegangsregels zijn afzonderlijk met twee
identiteiten getest. Een echte bewaar-/openproef door Kruin als U volgt nu.
Publieke verbindingsgegevens staan in `account-config-v208.js`. Productie is
`enabled:true`; de Kruin-testversie blijft `enabled:false`. De test-mailpagina
is afzonderlijk en wijzigt geen tafels. Een secret key hoort nooit in deze bestanden.

## Voor Kruin: eerst de database

1. Open [SQL Editor van De Waaier](https://supabase.com/dashboard/project/kxeifjlsvzhseddfhucd/sql/new).
2. Kopieer het volledige bestand
   [202611290001_waaier_personal_tables.sql](supabase/migrations/202611290001_waaier_personal_tables.sql),
   plak het in de SQL Editor en klik **Run**.
3. Controleer dat de uitvoering slaagt. De tabellen `waaier_tables` en
   `waaier_table_versions` staan los van Kruins SQLite-meetdatabase.
   Het script wijzigt of importeert geen bestaande metingen.
4. De tabellen geven alleen leestoegang aan aangemelde gebruikers via RLS.
   Schrijven gaat uitsluitend via `save_waaier_table`, met controle op eigenaar
   en verwachte revisie. Geef geen extra algemene schrijfprivileges.
   Controleer bij Data API dat deze twee tabellen en deze functie beschikbaar
   zijn; de SQL verleent daarvoor de gerichte privileges.

De SQL-controle gebruikt echte PostgreSQL-regels (PGlite), met twee verschillende
identiteiten en een anonieme rol: `node account-sql-controle-v208.cjs`.
Controleer bij de praktijkproef ook met een tweede e-mailadres dat de ene gebruiker
geen tafels van de andere ziet. Deel hiervoor geen sessiesleutels of e-mailcodes.

## Daarna: verificatie-e-mail

Supabase → Authentication → Sign In / Providers → Email: inschakelen.
Gebruik de e-mailsjabloon voor Magic Link met **`{{ .Token }}`** als zichtbare
code. De app gebruikt een ingevoerde e-mailcode en geen terugkeerlink.
De app accepteert codes van 6 tot en met 10 cijfers. Een verlopen of foutieve code meldt niet aan.

De standaard-maildienst is alleen voor testadressen van projectteamleden
en heeft momenteel een limiet van twee mails per uur. Voor U is een eigen
SMTP-dienst met geverifieerde afzender vereist. SMTP-wachtwoorden worden
uitsluitend in Supabase ingevuld, nooit in GitHub of in de browserapp.
Een SMTP-dienst kan kosten of een eigen gratis limiet hebben.

Supabase Auth → URL Configuration:
Site URL `https://kruin.github.io/3b/`. Activeer productie pas wanneer database,
mail, toegangsregels en foutafhandeling live zijn gecontroleerd. Test is voor
Kruin; U werkt uitsluitend op productie.

## Wat U krijgt

- Zonder account: automatisch bewaren in de browser en zelf een JSON-bestand
  downloaden. Browseropslag is geen bestand in Downloads en geen online reserve.
- Optioneel **Mijn tafel online bewaren** bij Mijn tafel. E-mailadres invoeren,
  code aanvragen, code invullen. Er wordt bij aanmelden niets geüpload of vervangen.
- Geef een herkenbare tafelnaam, bijvoorbeeld `Club · tafel 7 · vanaf bar`.
- **Bewaar online** maakt eerst een nieuwe privétafel, of werkt de bewust
  gekoppelde online tafel bij. **Bewaar als nieuwe online tafel** houdt beide apart.
- Iedere online bewaaractie bewaart een volledige revisie. Reservekopieën kunnen
  als JSON worden gedownload met oorspronkelijke datum, tafel/context, spoor,
  appversie en online revisienummer. Geen automatische synchronisatie.
- **Open deze tafel** vraagt bevestiging, controleert versie en integriteit en
  bewaart eerst een benoemde browserreservekopie van de huidige tafel. Bij een
  fout wordt de huidige tafel niet vervangen. Nieuwere appbestanden worden geweigerd.
- Bij een nieuwere online revisie stopt bewaren. Open die versie of bewaar de
  lokale tafel als nieuwe online tafel. Geen stilzwijgende overschrijving.
- Afmelden wist de aanmelding op dit apparaat, niet de eigen browsertafel.
  Op een gedeeld apparaat kan die browsertafel dus nog zichtbaar zijn.
  Aanmeldgegevens worden apart opgeslagen: standaard duurzaam op dit apparaat, bij de keuze Gedeeld apparaat alleen in sessionStorage. Ze komen nooit in de tafel-JSON.

## Beheer, kosten en privacy

De lijst met e-mailadressen staat bij Supabase → Authentication → Users,
niet in de openbare repository. De beheerder kan ook persoonlijke tafelgegevens
beheren. Gebruikers kunnen elkaars gegevens niet lezen. Geen nieuwsbriefkoppeling.
De opslagregio is de door Kruin gekozen regio van het project.

Het gratis Supabase-pakket vermeldt op 29 november 2026: 50.000 maandelijks
actieve gebruikers, 500 MB database en maximaal twee actieve projecten.
Gratis projecten kunnen na een week inactiviteit worden gepauzeerd.
Historische tafelrevisies tellen mee in de databasegrootte. Monitor dit vóór een
ruime uitrol; voeg geen automatische verwijdering van reservekopieën toe.

Account verwijderen: voorlopig via Kruin. Het verwijderen van een Auth-gebruiker
verwijdert diens online tafels en revisies via de foreign keys. Controleer het
juiste account en bied eerst een export aan. Browserkopieën en eerder gedownloade
JSON-bestanden blijven op de eigen apparaten bestaan.

De gebruikershandleiding vermeldt de beheerder, opslag en verwijderroute. Controleer
vóór een bredere uitrol ook contactgegevens, bewaarbeleid en verwerkersafspraken.
Bij aanmelden wordt het e-mailadres gebruikt voor toegang tot de eigen tafels;
een eventuele nieuwsbrief vereist een afzonderlijke vrijwillige keuze.

Bronnen:
- https://supabase.com/pricing
- https://supabase.com/docs/guides/auth/auth-smtp
- https://supabase.com/docs/guides/auth/auth-email-passwordless
- https://supabase.com/docs/guides/database/postgres/row-level-security

## Activeringscontrole

1. SQL succesvol uitgevoerd; RLS aan; anon geen toegang; beide testaccounts zien
   uitsluitend de eigen tafels. Controleer ook een poging op een bekend vreemd id.
2. Mailafzender en token-sjabloon werken; foutieve/verlopen codes en limieten getest.
3. Bewaren, heropenen op ander apparaat, conflicterende revisies, named reserves,
   beschadigd/nieuwer JSON en verbindingsverlies getest op mobiel en desktop.
4. Pas dan `enabled:true` in de productieconfig, release controleren en publiceren.
   De Kruinversie biedt geen persoonlijke cloudacties; de eigen bron blijft SQLite.

Maak bij een praktijkproef onderscheid tussen reeds gecontroleerde mail/toegang en
het nog te bevestigen echte bewaren en terugladen. Beloof geen automatische synchronisatie.

### Vastgelegde mailopzet

DNS bij Yourhosting: `resend._domainkey.waaier.constructen.nl` (TXT),
`rsend.waaier.constructen.nl` en `send.waaier.constructen.nl` (CNAME).
Resend-sleutel staat uitsluitend in Supabase SMTP. Host `smtp.resend.com`, poort
465, gebruiker `resend`, afzender `aanmelden@waaier.constructen.nl`. Zowel Confirm
signup als de sign-in-mail moeten `{{ .Token }}` tonen. Gebruik het Templates-menu
in Supabase: dashboardroute-namen kunnen afwijken van de zichtbare sjabloonnaam.
Gratis Resend: 3.000 mails per maand, maximaal 100 per dag (gecontroleerd 29-11-2026).
Een eerdere fout 535 betekende ongeldige SMTP-inloggegevens; na vervanging van de
sleutel kwamen mails aan. De gebruiker bevestigde daarna een geslaagde codeaanmelding.

## Mijn tafels · v208-r141

De gebruikerswerkwijze staat één keer in [Mijn tafels](HANDLEIDING-GEBRUIKER.md#mijn-tafels-u).
Aanmeldopslag v2 migreert oude tabaanmeldingen zonder die stilzwijgend duurzaam
te maken. Een opslagmarker voorkomt dat oude sessies na afmelden opnieuw worden
ingelezen. Vernieuwen wordt met Web Locks tussen tabbladen geserialiseerd waar
die beschikbaar zijn; iedere actie controleert eerst de actuele aanmelding. Een
late vernieuwingsrespons mag een afgemelde sessie niet opnieuw activeren.

Een beperkte auth-opslagadapter deelt alleen aanmeldsleutels tussen de gewone
productietafel en de geïsoleerde U-cursus. Hij geeft geen toegang tot algemene
Kruin-browseropslag. Tijdelijke telefoonvoorbeelden blijven volledig geïsoleerd.

Nieuwe tafels worden los van de actieve state opgebouwd uit de gekozen referentie.
De normale loader voltooit de afgeleide geometrie; er worden geen lijnwaarden
verzonnen. De oude tafel wordt vóór vervanging gearchiveerd. Mislukt de lokale
wisseling na succesvolle cloudcreatie, dan blijven beide online tafels bestaan
en blijft de huidige browsertafel behouden; de melding vertelt dat expliciet.

Laatste-tafel en browserkoppeling worden per account opgeslagen. Een browserkopie
wordt alleen weer als actieve online tafel gekoppeld als de lokale tafelidentiteit
overeenkomt; een andere account erft geen koppeling. Verdere synchronisatie is
expliciet via bewaren/openen, met dezelfde revisiecontrole als v208-r140.
