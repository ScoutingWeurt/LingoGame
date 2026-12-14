# Functionele requirements

## Spel
- Drie teams (Rood, Groen, Goud), drie rondes met elk drie normale woorden; elk team eenmaal per ronde. Volgorde rouleert.
- Normale woorden: 4, 5, 6 letters per ronde; eerste letter gegeven, maximaal vijf pogingen en standaard 180 seconden (voorlopige defaults uit HTML). Exacte matches eerst, daarna aanwezige letters met correcte multipliciteit. Ongeldige invoer kost geen poging.
- Na correct normaal woord maximaal twee fysieke grabbelballen registreren (groen, rood, geel); niet terugleggen. Geen digitale trekking.
- Groot woord: één anagram per ronde, 12–20 letters, alle letters zichtbaar in een vaste gehusselde volgorde; rood = juiste positie, geel = verkeerde positie. Geen extra letters. Voorkom identieke shuffle. Alleen tussen normale woorden zichtbaar, 30 of 60 seconden per vertoning, handmatig gestart. Leiding registreert winnend team; eenmaal belonen per woord (voorstel).
- Exacte punten, grabbelvoorraad en effecten moeten vóór definitieve implementatie worden gecontroleerd met draaiboek; voorlopige normale score 5/4/3/2/1/0. Maak regels configureerbaar, verzin geen definitieve waarden.

## Schermen
- /: schermkeuze; /beamer: read-only; /presentatie: PIN-beveiligde bediening.
- Beamer: Scouting Weurt blauw #001a82, permanent scorebord van alle teams in alle fases, actieve team witte rand. 16:9, grote leesbare letters, fullscreen; geen bedieningsknoppen of geheime antwoorden.
- Presentatie: mobiel, correcte antwoorden, invoer, starten/pauzeren/hervatten/stoppen, volgende fase, fysieke ballen registreren, 30/60 sec anagram, scorecorrectie, undo, reset met bevestiging.
- Welkomstscherm, normale woorden, resultaten, grabbelen, anagram, tussenstand, einduitslag. Overgangen door leiding, timer eindigt automatisch.
- Nederlandse interface, geen externe runtime assets nodig.
