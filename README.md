# Evidenskompassen · Operation Ortopedi, SUS Malmö

En mobilanpassad app för att välja ämnen till två Journal Club-träffar per termin, 90 minuter per träff.

## Användning

- **Spela**. Välj yrkesroll och följ fyra vägval i En dag på OO · Dialog, eller jämför alla 15 ämnen i åtta dueller. Båda sätten börjar med noll valda ämnen och ger upp till tre röster. I Snabbduellen besvarar du också tre frågor om kliniska vinklar innan du sparar.
- **Insikter**. Se antal röster och andelar per yrkesgrupp, hitta diskussionsfrågor och öppna artiklar i PubMed. Exempeldata visas separat och ingår aldrig i exporterna.
- **Artiklar**. Sök lokalt bland 36 kandidatartiklar och åtta tidigare diskuterade artiklar. Du kan öppna fliken under en runda och sedan återgå via Spela. En omladdning avslutar den pågående rundan.

## En dag på OO · Dialog

I varje scen möter du patienten eller kollegorna och gör två val. Tryck i textrutan för nästa replik. Med tangentbordet fungerar även högerpil, Enter och mellanslag när repliken är i fokus. Vänsterpil går bakåt i samtalet. Öppna **Samtal** för att läsa om situationen och de repliker du har sett. **Ångra val** tar tillbaka det senaste beslutet och återställer balansen. När du går till nästa scen ligger dina tidigare vägval fast.

Rörelser och gradvis visning av repliker följer enhetens inställning för minskad rörelse. Ljud är avstängt från början.

## Snabbduellen

Välj ett av två illustrerade ämnen genom att trycka på kortet eller använda vänsterpil och högerpil. Under de åtta duellerna kan du trycka på en liten bild för att ändra ett tidigare val. Under **Om ämnena** finns hela beskrivningarna. I sista duellen möter ämne 15 ditt val från första duellen. Du röstar först efter duellerna. Inga ämnen är förvalda.

## Tolkning av svaren

För varje ämne räknas `my_role` och `whole_team` som varsin röst. `skip` ingår i antalet svar. Om ett äldre svar saknar ämnet ingår det inte i nämnaren. Rollsnittet är medelvärdet av andelarna för yrkesgrupper med svar. Vid lika antal röster i topplistan avgör rollsnittet ordningen.

För att markera ett mönster krävs minst tre svar om ämnet i **varje** grupp. Ett gemensamt intresse kräver att minst en tredjedel i var och en av de tre grupperna valt ämnet. Ett särskilt intresse i en grupp kräver minst 25 procentenheters försprång framför den näst högsta andelen. Gränserna är praktiska stöd för planering och säger inget om statistisk säkerhet.

Kliniska vinklar omfattar även svar som härletts från vägval i dialogen. Bara det senaste valet per fråga sparas. Artikelhänvisningar i dialogens summering följer den valda grenen. Lokala avvägningar kan sakna en enskild relevant studie.

## Utveckling och test

Använd Node 22.12 eller senare. Kör `npm ci` och sedan `npm run dev`. För en produktionsbyggnad, kör `npm run build`.

**Även en vanlig lokal förhandsvisning använder produktionsdatabasen.** Testa inskick med Playwright. Testerna stoppar extern trafik och simulerar både läsning och skrivning.

```sh
npx playwright install --only-shell chromium webkit
npm test
```

Tester finns för mobil och dator, tangentbord, axe, alla 24 förgreningar, rösttak, rolljämförelser, lokal lagring och synkformat. Kör `PW_CHANNEL=chrome npm test` för att använda installerade Chrome i stället för Chromium. WebKit ingår i båda fallen.

## Data och publicering

- `src/config.ts` anger den aktiva Supabase-konfigurationen. Klienten hämtar upp till 500 senaste svar och skickar endast `{ id, role, votes, scenarios, created_at }` till `public.jc_responses`. Befintliga åtkomstregler tillåter läsning och tillägg. Lagra inga personuppgifter eller fritextsvar.
- Enhetens svar lagras i `oo_jc_submissions_v1` med `createdAt` och `source`. Svar med samma id räknas en gång. Om överföringen inte kan bekräftas ser användaren om svaret finns kvar lokalt. Uppdatera i Insikter hämtar svar och skickar inte om lokala svar.
- `oo_jc_custom_topics_v1`, `oo_jc_sync_config_v1` och stödet för Google Sheets finns kvar. Den publika appen använder alltid `DEFAULT_SYNC_CONFIG`.
- En push till `main` publicerar via [GitHub Actions](.github/workflows/deploy.yml) på [GitHub Pages](https://jrnmendoza.github.io/evidenskompassen-oo/).
