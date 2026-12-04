# Controle demo en cursus · v208-r173

5 december 2026, Nederlandse tijd.

- Browsercontrole op 390 × 844 en 1280 × 844: startkeuzes, demo zonder account, cursus via e-mailcode, ongeldige code, doorgaan naar de gekozen les/stap, herladen met bestaande aanmelding, gedeelde aanmelding met de afzonderlijke U-cursus en opnieuw afschermen na afmelden.
- Directe cursuslinks vragen aanmelding; uitleg blijft openbaar. Kruins testomgeving blijft toegankelijk. Alle Supabase-aanroepen zijn nagebootst; geen echte e-mails verzonden of tafels online geschreven.
- Bestaande client-, aanmelding-onthouden- en opslagisolatiecontroles slagen.
- Bekende beperking: de bestaande account-ui- en nieuwe-tafelproef stoppen bij een vergelijking van de volledige referentieconfiguratie na herladen. Diagnostiek wijst op een lege/ingevulde Groot-zevenbanderreferentie. Dezelfde account-ui-fout is gereproduceerd met de ongewijzigde account- en spoorschermcode van v208-r172. Geen wijziging van die meetbasis meegenomen in deze oplevering.
- Geen database, persoonlijke tafelbestanden of gepubliceerde meetwaarden gewijzigd.

Automatische proef: `node demo-cursus-controle-v208.cjs`.
