# Functionele requirements

## Spel
- Zie [game-rules.md](game-rules.md) voor de leidende spelregels, inclusief overname, grabbelballen, rood/gele feedback, uitsluiting bij fout groot woord en beslissingsronde.
- Drie teams, drie rondes, negen normale woorden; groot woord uitsluitend tussen normale woorden, standaard 30 seconden (60 optioneel).
- Volg de bevestigde regels in game-rules.md; technische defaults zijn voorstellen en moeten expliciet gedocumenteerd worden.

## Schermen
- /: schermkeuze; /beamer: read-only; /presentatie: PIN-beveiligde bediening.
- Beamer: Scouting Weurt blauw #001a82, permanent scorebord van alle teams in alle fases, actieve team witte rand. 16:9, grote leesbare letters, fullscreen; geen bedieningsknoppen of geheime antwoorden.
- Presentatie: mobiel, correcte antwoorden, invoer, starten/pauzeren/hervatten/stoppen, volgende fase, fysieke ballen registreren, 30/60 sec anagram, scorecorrectie, undo, reset met bevestiging.
- Welkomstscherm, normale woorden, resultaten, grabbelen, anagram, tussenstand, einduitslag. Overgangen door leiding, timer eindigt automatisch.
- Nederlandse interface, geen externe runtime assets nodig.
