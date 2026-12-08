# De Waaier / 3B — projectonderhoud

## Instructeursplan bijhouden

De gebruiker heeft expliciet gevraagd de instructeursaanpak voor Kruin en gevorderde U gaandeweg te onderhouden.

- Lees bij relevante veranderingen aan cursus, Mijn spoor/editor, LKL-meetmethode, tekenstanden of meetbasis het centrale plan in `doc/instructeursplan.html`.
- Werk de geraakte instructiestappen, open punten en het wijzigingslog bij wanneer nieuwe projectinformatie daar aanleiding toe geeft. Vermeld datum en bron/context. Verhoog de afzonderlijke planversie bij inhoudelijke veranderingen.
- Maak onderscheid tussen gebruikersmelding, werkvoorstel, gecontroleerde appwerking en bevestigde fysieke meting. Verzin geen meetresultaten, foutmarges of gemeten lestijden. Onopgeloste punten blijven herkenbaar open.
- Houd één inhoudelijke bron per onderwerp. Link vanuit het plan naar de bestaande uitleg van Kop A, V/R/A, tempo en tekenstanden. Een verwijzing is beter dan dezelfde uitleg elders opnieuw schrijven.
- De planpagina in `test3b/doc/instructeursplan.html` is een publicatiespiegel van dezelfde bron. Houd beide documentatiebestanden gelijk, maar kopieer daarvoor geen db, meetwaarden of andere productiegegevens uit test.
- U werkt op productie met de eigen tafel. Instructeur zijn geeft geen extra databaserechten. Kruins gedeelde meetbasis en eigen db blijven onderscheiden van U's browserkopieën, JSON en eigen online opslag.
- Leg in openbare documentatie geen persoonlijke leerlinggegevens of private db-inhoud vast. Verwerk de noodzakelijke geanonimiseerde les; de oorspronkelijke sessienotitie blijft in het eigen dossier.
- Onderhoud is gekoppeld aan relevant vervolgwerk en aangeleverde ervaringen. Er is geen achtergrondtaak of automatische praktijkwaarneming ingesteld.

## Focus in de bediening

- Werk vanuit de huidige **lijn → spoor → patroon**. Toon de actuele context en behoud die bij het openen van de editor.
- Laat U eerst de huidige lijn afronden en daarna verdergaan binnen hetzelfde spoor. Een ander spoor of patroon kiezen is een bewuste vervolgstap.
- De editor is direct bereikbaar in het centrale Tafel-menu voor U en Kruin; hun opslag en rechten blijven gescheiden.

- Alle patronen: lijn 5 en verder zijn berekend. Bij LKL zijn dit Kruis en Been. Geen directe V/R/A-edit van de berekende vervolglijn; afzonderlijke controlewaarnemingen in het meetlog zijn wel toegestaan en vervangen de actieve punten niet; oorspronkelijke bronwaarden als rekeninvoer/configuratie/controle behouden.

- Nummer vanaf de eerste lijn van het gekozen patroon. LKL: Neus 1, Kop 2, Nek 3, Romp 4. KLK zonder Neus: Kop 1, Nek 2, Romp 3. KLK-basis is TWEE, vanaf 0 naar Noord stip 2; alleen 0 ligt vast, de Koprichting varieert in de waaier. De eerder vastgelegde KLK-nummering is hiermee vervallen.

- U+ ligt stil op verzoek van Kruin. Werk aan patronen, tafel en metingen; breid U+ niet verder uit zonder nieuwe opdracht.
- KLK is bereikbaar als gewoon U-patroon. Eigen KLK-reeksen horen in de huidige tafelstaat (klkRecords), per Klein/Groot gescheiden; Test-U blijft apart. Neem KLK mee in gewone tafel-JSON/online bewaren en in gegevensrevisies.


## Verplichte publicatieregel: cache en versies

Voor alle apps (3B inclusief cursus/demo, GraphLite, Drievoet, OpenGraph en toekomstige apps): genereer bij publicatie automatisch een unieke release-ID of inhoudshash voor gewijzigde browserresources, inclusief dynamische imports, CSS, configuratie en data. Zorg dat HTML en eventuele service-worker/update-manifesten revalideren; voorkom gemengde releases. Controleer in de publicatie-regressietest alle lokale resourceverwijzingen en blokkeer publicatie bij ontbrekende of verouderde identificaties. Test een upgrade met een eerder gevulde browsercache zonder Ctrl+F5. Bewaar bestaande gebruikersdata. Een gewone heropening of F5 na deployment moet volstaan. Rapporteer niet als geïmplementeerd voordat de publicatiepipeline en upgrade-test werkelijk zijn gecontroleerd.
