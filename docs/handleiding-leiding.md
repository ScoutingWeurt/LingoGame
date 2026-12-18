# Handleiding voor de leiding

## Voorbereiden

1. Open `/presentatie` op het door de beheerder opgegeven speladres.
2. Log in met de geheime pincode die de beheerder aan de leiding heeft verstrekt.
3. Open **Spelinstellingen** in de lobby. Kies 3–10 rondes, per ronde 4–7 letters, en een vaste of roterende teamvolgorde.
4. Voeg normale woorden toe per woordlengte (één woord per regel). Zoek, wijzig of verwijder bestaande woorden. Voor twee rondes met vijf letters zijn bijvoorbeeld zes unieke vijfletterwoorden nodig. Voeg liefst meer woorden toe voor variatie.
5. Voeg Groot Lingo-woorden van 12–20 letters toe en zet ze met de pijltjes in de gewenste volgorde. Voeg reservewoorden van één gelijke lengte toe (liefst minimaal zes).
6. Kies **Opslaan** en los blokkerende meldingen op. Ga terug naar het spel. De normale woorden worden bij **Start spel** willekeurig gekozen, zonder herhaling.
7. Open `/beamer` op de projector en kies zo nodig **Volledig scherm**. Controleer de teamnamen en scores. Houd het privéscherm buiten zicht van de deelnemers.

## Een ronde spelen

- Kies **Start woord** en voer de uitgesproken gok in. Gebruik alleen letters;
  de server bepaalt hints, feedback, pogingen en punten.
- Gebruik **Pauzeren**, **Hervatten** en **Stoppen** alleen wanneer de situatie
  daarom vraagt.
- Bij **Overname** registreert u eerst het team dat fysiek op de buzzer drukte.
  Voer daarna de gok in, of kies **Niemand weet het**.
- Bij **Grabbelbak** registreert u de werkelijk getrokken kleur. De beamer toont
  het effect; er wordt nooit digitaal geloot. Groen als eerste bal verbetert een
  letterpositie en stopt direct; rood stopt direct en goud gaat terug zonder
  voordeel en geeft alleen als eerste bal recht op één tweede trek. Een derde
  trek is nooit toegestaan. Vul de bak aan het begin van een nieuwe ronde met
  zes ballen van iedere kleur. Groene ballen blijven uit de bak; rode en gouden ballen gaan terug.
- Start Groot Lingo met 30 of 60 seconden. Registreer een buzzerdruk en kies
  **Correct** of **Incorrect**. Een fout antwoord sluit dat team alleen voor
  deze Big Lingo-kans uit; bij de volgende kans zijn alle teams weer beschikbaar.
  Een goed antwoord levert eenmaal 10 punten op. Na ieder normaal woord, ook het
  derde woord en een mislukte overname, volgt een Big Lingo-kans zolang de
  onafhankelijke woordenpool niet is uitgeput. Een onopgelost woord blijft actief.

## Tiebreaker en administratie

- Volg de deelnemers en reservewoorden in **Beslissingsronde**. De reguliere
  score blijft apart zichtbaar van tiebreakpunten.
- Gebruik **Score corrigeren** alleen met een reden. Controleer het gekozen team en de wijziging.
- Gebruik **Laatste actie ongedaan maken** na controle van de weergegeven actie.
- **Spel resetten** vraagt expliciete bevestiging en wist de huidige voortgang,
  maar behoudt de opgeslagen spelinstellingen en woordenlijsten. Pas bij de volgende start wordt een nieuw plan gekozen.

## Problemen oplossen

Bij een verbroken verbinding wacht u op **Verbonden**; de browser synchroniseert
de actuele serverstand automatisch. Vernieuw de pagina alleen als het scherm
niet terugkomt. Na een backendrestart moet u opnieuw inloggen; controleer de herstelde spelstand voordat u verdergaat. Reset nooit automatisch bij een foutmelding en gebruik geen
`docker compose down -v`, omdat daarmee zowel de opgeslagen woorden als de spelstatus worden verwijderd. Neem bij een opslagprobleem contact op met de beheerder.
