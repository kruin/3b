# Hetzelfde spoor: metingen en stippellijnen · v208-r178

6 december 2026. Kruin vraagt een extra scherm dat op hetzelfde spoor het verschil laat zien tussen eigen metingen en de stippellijn. De eerste kijkroute uit r177 blijft eenvoudig en doorgetrokken.

## Plaats en bediening

Na Romp A op Zuid volgt Metingen en stippellijnen. In de demo is dit stap 6 van 7, vóór de cursusuitnodiging. In de cursus is het een aparte les tussen Zuid en Zelf meten, ook bereikbaar vanuit het lessenoverzicht. Het gekozen spoor, inclusief een parallel, blijft bij de vergelijking en de volgende meetopdracht behouden.

Mijn metingen en Toon rekenmodel gebruiken dezelfde geometrie en dezelfde bronwaarden. Het scherm past de bestaande lijnherkomstregels toe: gemeten lijnen doorgetrokken; afleidingen en modelberekeningen onderbroken. De knop verandert alleen deze weergave, niet de opgeslagen tekenstand, meetwaarden of meetbevestigingen.

Eigen invoer wordt getoond als die voor dit spoor beschikbaar is. Zonder meetbevestiging wordt dat uitdrukkelijk benoemd; een edit wordt niet stilzwijgend een bevestigde meting. Anders staat er uitdrukkelijk Kruins voorbeeld en dat dit geen eigen metingen zijn. Een onvolledig eigen spoor blijft onvolledig: de renderer vult ontbrekende Neus, Kop of Nek niet vanuit de referentie aan. Metingen worden hier niet ingevoerd of online bewaard.

De vergelijking heeft één gedeelde renderer voor cursus en demo. Bron- en db-bestanden, berekeningen, modelaannamen en de uitloop tot schematisch 45% van Been blijven ongewijzigd. Les-ID's blijven gelijk; de extra les verschuift de zichtbare lesnummering. Aan de lokale lespositie worden optionele contextvelden voor het vergelijkings- en meetspoor toegevoegd.

## Controle

Browsercontroles op telefoon en desktop controleren het gekozen parallelspoor, gelijkblijvende geometrie bij omschakelen, onveranderde gegevens/tekenstand, hervatten van de spoorcontext en doorgaan naar dezelfde meetopdracht. Een afzonderlijke proef voert uitsluitend in de wegwerpbrowser Romp V/A in en controleert het onvolledige eigen spoor zonder aanvulling uit Kruin. E-mailverzoeken zijn nagebootst; er wordt niets online geschreven.

De democontrole doorloopt het extra scherm op telefoon, desktop en liggende telefoon. Nieuwe schermafbeeldingen worden visueel gecontroleerd. Dit is bewijs voor de appbediening, geen nieuwe fysieke biljartmeting.

De bestaande lijnherkomstfunctie is afzonderlijk gecontroleerd voor onbevestigde handmatige invoer, bevestigde meting en berekend Kruis. Het oudere `lijnbasis-controle-v208.cjs` bereikt zonder nagebootste aanmelding zijn directe cursusroute niet; die oude browserproef is daardoor niet als geslaagd opgevoerd. De aangepaste cursuscontrole doorloopt de aanmelding en het nieuwe scherm wel.
