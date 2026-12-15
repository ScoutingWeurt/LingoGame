# Definitieve spelregels — 14 december 2026

Dit document is leidend boven eerdere ontwerpen.

## Normaal Lingo
- Drie teams, drie rondes, drie normale woorden per ronde (4, 5, 6 letters per ronde). Eerste letter gegeven, vijf pogingen, standaard 180 seconden (eerdere ontwerpdefaults).
- Correct antwoord op poging 1–5 levert respectievelijk 5/4/3/2/1 punten op.
- Rood = juiste positie, geel = aanwezig op verkeerde positie, blauw/neutraal = niet aanwezig. Verwerk dubbele letters door exacte matches eerst te consumeren.
- Bij niet geraden woord mogen de andere teams via fysieke drukknoppen overnemen, elk maximaal één poging. Leiding registreert welk team eerst drukt; bij fout krijgt het andere team zijn kans. Correcte overname levert 1 punt en maximaal twee grabbelballen op, tenzij groot Lingo al geraden is. Toon het antwoord pas na afloop van de overnamefase.

## Grabbelbak
- Iedere ronde begint met 6 groene, 6 rode en 6 gouden ballen.
- Na correct normaal woord (ook bij overname) maximaal twee fysieke ballen trekken; geen digitale trekking. Niet meer grabbelen zodra groot Lingo in die ronde geraden is.
- Groen: zet één nog verkeerd geplaatste letter van het grote woord op de juiste plek; bal blijft uit de bak.
- Rood: grabbelen stopt direct; bal terugleggen.
- Goud: geen voordeel; eventueel tweede bal trekken als maximum nog niet bereikt; bal terugleggen.

## Groot Lingo
- Eén woord per ronde, 12–20 letters. Alle letters zichtbaar, gehusseld; rood = juiste positie, geel = verkeerde positie.
- Alleen tussen de drie normale woorden, dus twee mogelijke vertoningen per ronde; niet na het derde normale woord. Standaard 30 seconden, leiding kan 60 kiezen.
- De volgorde blijft behouden tussen vertoningen behalve door groene bal. Behoud alle letters en eerder correcte posities; voorgesteld algoritme: verwissel twee posities zodat minstens één extra letter correct staat, bereken alle kleuren opnieuw.
- Verkeerd antwoord: team is voor de rest van de ronde uitgesloten van groot Lingo, niet van normaal Lingo. Reset uitsluiting volgende ronde.
- Fysieke rode drukknoppen; leiding registreert team/antwoord. Geen hardware-integratie vereist. Pauzeer timer tijdens antwoord, hervat resterende tijd na fout. Correct antwoord 10 punten, eenmaal per ronde; geen volgende vertoning na oplossing.

## Eindstand
- Bij gelijke hoogste score krijgt ieder betrokken team een eigen extra normaal Lingo-woord als beslissingsronde.

## Geïmplementeerde technische defaults (geen aanvullende bevestigde spelregels)
- Overname en beantwoording na drukknop: leiding kan expliciet afronden; geen onbevestigde antwoordtimer hardcoderen.
- Als alle anagramletters al goed staan maar het woord nog niet is geraden, registreer groene bal zonder verdere letterwijziging; geen automatische score.
- Beslissingsronde: gelijkwaardige reservewoorden van dezelfde lengte, gelijke normale tijd/pogingen, vergelijk behaalde rondepunten afzonderlijk; bij opnieuw gelijkspel herhaal voor de gelijkstaande koplopers. Geen grabbelballen of groot Lingo in beslissingsronde. Bij onvoldoende reservewoorden kiest de leiding expliciet een winnaar uit de gelijkstaande koplopers; er start geen onvolledige beslissingsronde.
- Definitieve woorden en reservewoorden worden privé geconfigureerd; de repository bevat uitsluitend fictieve testwoorden.
