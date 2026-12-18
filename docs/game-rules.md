# Spelregels — bijgewerkt voor v1.1.0

Dit document is leidend boven eerdere ontwerpen.

## Normaal Lingo
- Drie teams, 3–10 rondes, drie normale woorden per ronde. Kies per ronde 4–7 letters (standaard 4, 5, 6; herhaling van woordlengtes is toegestaan). Vaste volgorde: rood, groen, goud; roterend: startteam schuift iedere ronde één positie op, ongeacht de score. Eerste letter gegeven, vijf pogingen, standaard 180 seconden (eerdere ontwerpdefaults).
- Correct antwoord op poging 1–5 levert respectievelijk 5/4/3/2/1 punten op.
- Rood = juiste positie, geel = aanwezig op verkeerde positie, blauw/neutraal = niet aanwezig. Verwerk dubbele letters door exacte matches eerst te consumeren.
- Bij niet geraden woord mogen de andere teams via fysieke drukknoppen overnemen, elk maximaal één poging. Leiding registreert welk team eerst drukt; bij fout krijgt het andere team zijn kans. Correcte overname levert 1 punt en maximaal twee grabbelballen op, tenzij de Groot Lingo-pool is uitgeput. Toon het antwoord pas na afloop van de overnamefase.

## Grabbelbak
- Iedere ronde begint met 6 groene, 6 rode en 6 gouden ballen.
- Na elk correct normaal woord (ook bij overname) maximaal twee fysieke ballen trekken; geen digitale trekking. Als de onafhankelijke Big Lingo-pool is uitgeput wordt de grabbelbak overgeslagen.
- Groen: zet één nog verkeerd geplaatste letter van het grote woord op de juiste plek; bal blijft uit de bak.
- Rood: grabbelen stopt direct; bal terugleggen.
- Goud: geen voordeel; alleen een gouden eerste bal geeft recht op precies één tweede trek; bal terugleggen. Groen of rood als eerste bal beëindigt het trekken direct. Geen derde trek.

## Groot Lingo
- Big Lingo gebruikt een onafhankelijke geordende pool (`bigWords`), woorden van 12–20 letters (aanbevolen: drie per ronde, een kleinere niet-lege pool mag). Het eerste onopgeloste woord blijft actief over meerdere normale woorden en rondes.
- Na ieder normaal woord volgt een Big Lingo-kans, ook na het derde woord en na een mislukte overname. Alleen een uitgeputte pool slaat een kans over. Standaard 30 seconden; de leiding kan 60 kiezen.
- Alle letters zijn zichtbaar tijdens de toegestane timer; rood = juiste positie, geel = verkeerde positie. De volgorde blijft behouden behalve door groene bal.
- Verkeerd antwoord sluit een team alleen voor de huidige kans uit. Bij een nieuwe kans zijn alle drie teams weer beschikbaar. Een opgelost woord levert eenmaal 10 punten en schuift pas voor de volgende kans door naar het volgende poolwoord.
- Fysieke rode drukknoppen; leiding registreert team/antwoord. Geen hardware-integratie vereist. Pauzeer timer tijdens antwoord, hervat resterende tijd na fout.

## Eindstand
- Bij gelijke hoogste score krijgt ieder betrokken team een eigen extra normaal Lingo-woord als beslissingsronde.

## Geïmplementeerde technische defaults (geen aanvullende bevestigde spelregels)
- Overname en beantwoording na drukknop: leiding kan expliciet afronden; geen onbevestigde antwoordtimer hardcoderen.
- Als alle anagramletters al goed staan maar het woord nog niet is geraden, registreer groene bal zonder verdere letterwijziging; geen automatische score.
- Als alle poolwoorden opgelost zijn, worden resterende grabbelbak- en Big Lingo-kansen veilig overgeslagen.
- Beslissingsronde: gelijkwaardige reservewoorden van dezelfde lengte, gelijke normale tijd/pogingen, vergelijk behaalde rondepunten afzonderlijk; bij opnieuw gelijkspel herhaal voor de gelijkstaande koplopers. Geen grabbelballen of groot Lingo in beslissingsronde. Bij onvoldoende reservewoorden kiest de leiding expliciet een winnaar uit de gelijkstaande koplopers; er start geen onvolledige beslissingsronde.
- Definitieve woorden en reservewoorden worden privé geconfigureerd; de repository bevat uitsluitend fictieve testwoorden.
## Spelvoorbereiding

- Open **Spelinstellingen** vanuit de lobby; beheer hier de normale woorden per lengte, de volgorde van Groot Lingo en de reservewoorden.
- Voor iedere normale ronde zijn drie unieke woorden nodig. Bij twee rondes van vijf letters zijn dus minimaal zes vijfletterwoorden nodig.
- Bij **Start spel** worden normale woorden willekeurig gekozen zonder herhaling binnen hetzelfde spel. Een nieuw spel kan dezelfde woorden opnieuw gebruiken.
- De gekozen woorden blijven bij een herstart behouden. Een bevestigde reset brengt het spel terug naar de lobby en behoudt de opgeslagen instellingen en woordenlijsten; pas bij de volgende start wordt een nieuw plan gekozen.

Zie [spelconfiguratie](configuration.md) en de [handleiding voor de leiding](handleiding-leiding.md).
