# Definitieve spelregels — 14 december 2026

Dit document is leidend boven eerdere ontwerpen. Open punten hieronder zijn geen definitieve regels.

## Normaal Lingo
- Drie teams, drie rondes, drie normale woorden per ronde (4, 5, 6 letters per ronde). Eerste letter gegeven, vijf pogingen, standaard 180 seconden (eerdere ontwerpdefaults).
- Correct antwoord op poging 1–5 levert respectievelijk 5/4/3/2/1 punten op.
- Rood = juiste positie, geel = aanwezig op verkeerde positie, blauw/neutraal = niet aanwezig. Verwerk dubbele letters door exacte matches eerst te consumeren.
- Bij niet geraden woord mogen andere teams het proberen. Overnamemechaniek en punten hiervoor nog afstemmen; toon het antwoord pas nadat de overnamemogelijkheid voorbij is.

## Grabbelbak
- Na correct normaal woord maximaal twee fysieke ballen trekken; geen digitale trekking.
- Groen: zet één nog verkeerd geplaatste letter van het grote woord op de juiste plek; bal blijft uit de bak.
- Rood: grabbelen stopt direct; bal terugleggen.
- Goud: geen voordeel; eventueel tweede bal trekken als maximum nog niet bereikt; bal terugleggen.
- Aantallen per kleur nog niet bepaald; configureerbaar. Geen definitieve aantallen verzinnen.
- Voor het recht op grabbelen na overname en groen wanneer anagram al opgelost is, zie open punten.

## Groot Lingo
- Eén woord per ronde, 12–20 letters. Alle letters zichtbaar, gehusseld; rood = juiste positie, geel = verkeerde positie.
- Alleen tussen de drie normale woorden, dus twee mogelijke vertoningen per ronde; niet na het derde normale woord. Standaard 30 seconden, leiding kan 60 kiezen.
- De volgorde blijft behouden tussen vertoningen behalve door groene bal. Bij een groene bal behoud alle letters en eerder correcte posities; voorstel voor implementatie: verwissel twee posities zodat minstens één extra letter correct staat, bereken alle kleuren opnieuw.
- Verkeerd antwoord: team is voor de rest van de ronde uitgesloten van groot Lingo, niet van normaal Lingo. Reset uitsluiting volgende ronde.
- Eerder besproken: fysieke rode drukknoppen, leiding registreert team/antwoord; geen hardware-integratie veronderstellen. Eerdere afspraak 10 punten voor correct groot woord, eenmaal per ronde; geen volgende vertoning na oplossing.

## Eindstand
- Bij gelijke hoogste score: extra normaal Lingo-woord als beslissingsronde. Uitwerking van beurtvolgorde en herhaalde gelijke stand nog afstemmen.

## Openstaande details
1. Beginvoorraad groen/rood/goud en of de bak tussen rondes wordt aangevuld.
2. Overname normaal woord: wie eerst mag, hoeveel pogingen/tijd, punten en grabbelrecht.
3. Groene bal als groot woord al geraden of volledig correct geplaatst is.
4. Afhandeling drukknop tijdens groot woord: timer pauzeren of doorlopen, antwoordtijd.
5. Beslissingsronde: gelijke kans voor betrokken teams, wijze van antwoorden, herhalen bij gelijkspel.
6. Definitieve woorden en reservewoorden.

M01 en overige onafhankelijke onderdelen mogen doorgaan. Configureer open regels of laat ze expliciet onafgerond; behandel voorstellen niet als bevestigd.
