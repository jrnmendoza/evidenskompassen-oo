# Evidenskompassen · Operation Ortopedi, SUS Malmö

En mobilanpassad app för att välja ämnen till två Journal Club-träffar per termin, 90 minuter per träff.

## Publicerad version

[Ämneskartan](https://jrnmendoza.github.io/evidenskompassen-oo/) öppnas direkt. Välj yrkesroll och sedan ett till tre ämnen. Först när du trycker på **Spara mitt svar** skickas svaret till samma Supabase-tabell som tidigare. Kartan hämtar inga resultat. [Administratörsvyn](https://jrnmendoza.github.io/evidenskompassen-oo/#admin) har kvar sitt nyckelskydd. Välj **Spela** för att återgå till kartan.

Den fristående filen i `dist-amneskarta` är endast för övning. Den skickar inga svar. Den tidigare enkäten nedan finns på `survey.html` i test- och granskningsbyggen, inte i den publicerade versionen.

## Tidigare enkät och testlägen

- **Spela**. Välj yrkesroll och sedan **En dag på OO** (5–6 min) eller **Snabbduellen** (3–4 min). Båda har samma 15 ämnen och börjar med noll valda ämnen. Välj 1–3 ämnen genom att trycka på korten. Endast uttryckliga röster räknas.
- **Insikter**. Se antal röster och andelar per yrkesgrupp, hitta diskussionsfrågor och öppna artiklar i PubMed. Exempeldata visas separat och ingår aldrig i exporterna.
- **Artiklar**. Sök lokalt bland 103 kandidatartiklar och åtta tidigare diskuterade artiklar. Du kan öppna fliken under en runda och sedan återgå via Spela. En omladdning avslutar den pågående rundan.

## En dag på OO

I varje scen möter du patienten eller kollegorna och gör två val. Din yrkesroll avgör vilka handlingar du får välja mellan. Alternativen visas som korta rubriker. **Beskriv alla alternativ** öppnar beskrivningarna för samtliga alternativ på en gång och gäller resten av rundan. Tryck på **Fortsätt** för nästa replik. Sista repliken visas tillsammans med vägvalet eller följderna. Med tangentbordet fungerar även högerpil, Enter och mellanslag när repliken är i fokus. Vänsterpil går bakåt i samtalet. Öppna **Samtal** för att läsa om situationen och de repliker du har sett. **Ångra val** tar tillbaka det senaste beslutet och återställer balansen. När du går till nästa scen ligger dina tidigare vägval fast.

Öppna **Visa forskning** efter varje scen för att läsa om båda vägvalen. Om samma artikel passar båda visas den bara en gång. **Visa i artikelbanken** öppnar den aktuella artikeln med svensk sammanfattning och diskussionsfråga. **Läs också** ger ett kompletterande perspektiv när det finns. Du hittar samma artiklar i sammanfattningen både före och efter röstningen. Berättelsen är fiktiv. Texten vid varje artikel förklarar vad studien kan säga om situationen.

Rörelser och gradvis visning av repliker följer enhetens inställning för minskad rörelse. Ljud är avstängt från början.

## Snabbduellen

De 15 ämnena visas en gång var i fem slumpade grupper med tre bildkort. Varje kort visar bakgrunden till ämnet, en öppen fråga och var temat väcktes. Texten är densamma för alla yrkesroller. Tryck på ett kort för att välja ämnet. Tryck igen för att ta bort valet. Dina val ligger på tre fasta platser under korten. Du kan ta bort dem där, gå tillbaka eller hoppa över en grupp. Efter sista gruppen får du en följdfråga per valt ämne. Om du hoppade över alla grupper visas alla 15 ämnen som bildkort. **Visa bakgrund till alla ämnen** visar samma text där, även efter En dag på OO. Granska svaren och välj **Ändra ämnesval** om du vill byta ämne. Först när du väljer **Spara mitt svar** skickas rösterna.

Bakgrunden finns i fältet `whyNow` i `src/data/topics.ts`.

## Kliniska vinklar

Du får en följdfråga per valt ämne med tre alternativ i blandad ordning. Ändrar du dina ämnesval tas inaktuella svar bort. Välj **Visa exempel för alla alternativ** om du vill se ett exempel per svar utifrån din yrkesroll. Det finns en **Artikel**-knapp bredvid varje svar. Knappen öppnar en artikel i artikelbanken. Välj **Spela** för att gå tillbaka till samma fråga. För att välja ett svar trycker du på själva alternativet. Läsförslagen för dina svar finns också på granskningssidan och i bekräftelsen efter att du har sparat.

## Artikelurval från 16 december 2026

Ämnesrösterna avgör fortfarande vilka ämnen som går vidare. Inom varje ämne rangordnas artiklar för sig. [De 45 huvudartiklarna](docs/huvudartiklar.md) är de enda som kan vinna. Vägval som motsvarar huvudartiklar bidrar med högst en träff per artikel och svar. Tidigare inskickade vägval finns kvar. Kliniska vinklar räknas bara för valda ämnen.

- Mer än hälften av de synliga kliniska svaren på ett ämne ger artikeln företräde oavsett poäng. Exakt hälften räcker inte. Ämnesröster och artikelpoäng räknas separat.
- Dialogens utrymme är 5 gånger andelen dialogrundor av periodens alla inskickade svar, inklusive Snabbduellen och tidigare svar utan dialog i nämnaren. Finns inget synligt dialogval för ämnet blir utrymmet noll. Vid olika underlag för äldre yrkesgrenar används det största synliga antalet rundor för ämnet. Varje artikel får 5 gånger antalet svar med just den artikeln i dialogen delat med periodens alla svar.
- Kliniska vinklar får 85 poäng minus dialogens utrymme. Varje artikel får sin andel av svaren på ämnets följdfråga multiplicerad med det utrymmet. Vid 1 dialogrunda bland 20 svar ger detta högst 0,25 dialogpoäng och 84,75 kliniska poäng.
- Redaktionellt ges 7,5 poäng för grundförslaget, 3,75 för systematisk översikt, metaanalys eller randomiserad studie och 3,75 för relevans för alla yrken. Vid lika poäng prioriteras grundförslaget, sedan utgivningsår och lägst PMID. Utan underlag blir grundförslaget kvar.
- Offentliga svar döljs tills varje yrkesgrupp har minst tre svar. Ämnet behöver minst tre som valt det och tre som avstått. Varje kliniskt alternativ behöver minst tre svar. En artikel behöver minst tre dialogrundor med och tre utan träff. Dolda uppgifter ger inga poäng. Förslag utan synliga kliniska svar markeras som preliminära. Admin visar även små grupper och alla tre artiklarnas poäng per valt ämne.

## Uppdatering 15 december 2026

De 36 gemensamma handlingarna och de nio kliniska exemplen har anpassats till tre yrkesroller. Vid morgonstarten och lunchavlösningen får du tre gemensamma alternativ och ett för din yrkesroll med två egna fortsättningar. Alla alternativ visas på samma sätt utan yrkesetiketter. Spelet blandar ordningen vid första vägvalet i varje scen och behåller den när du ångrar dig. Öppnade artiklar registreras inte. Se artikelurvalet nedan för hur vägvalen används.

| Yrkesroll | Morgonstart | Lunchavlösning |
| --- | --- | --- |
| Operationssjuksköterska | Första kontrollräkningen | Överlämning av det sterila instrumentbordet |
| Anestesisjuksköterska | Kontinuitet i samtalet med Astrid | Avbrott vid överlämning av anestesiansvar |
| Undersköterska | Observationer inför säkerhetskontrollen | Samordning av materialärenden |

Jämför [frågorna och artiklarna för varje vägval](docs/artikelurval.md). Rollerna i artikelbanken anger möjlig relevans. De beskriver inte nödvändigtvis deltagarna i studien.

Rollbeskrivningarna utgår från [operationssjukvård](https://swenurse.se/publikationer/kompetensbeskrivning-for-sjukskoterskor-inom-operationssjukvard), [anestesisjukvård](https://aniva.se/wp-content/uploads/2021/01/Kompetensbeskrivning-Anestesi.pdf#page=7) och [Region Skånes beskrivning av undersköterskans arbete på OO i Malmö, C337617](https://www.skane.se/jobb-och-utbildning/lediga-jobb/id/?assign=d37744ef-c3cd-48a2-a4a2-608c2e773762&parentQueryReferer=true). Exemplen är fiktiva. Stäm av handlingarna med alla tre yrkesgrupperna och följ lokal arbetsfördelning och aktuella PM.

De 15 ämnena behåller sina id:n. Äldre direkta följdsvar redovisas under sina ursprungliga frågor utan poäng i den nya rankningen.

## Tolkning av svaren

Varje inskickat svar ger 1–3 röster. Varje valt ämne (`selected`) ger en röst. Äldre röster (`my_role` och `whole_team`) räknas på samma sätt. Yrkesgruppen bestäms vid starten. `skip` ingår i nämnaren. Saknade ämnen i äldre svar räknas inte. En person kan svara mer än en gång. Använd resultaten för planering och kontrollera att alla yrkesgrupper fått möjlighet att delta.

Rapporten gäller den aktuella insamlingsperioden i svensk tid. December–maj respektive juni–november är valda planeringsfönster. De styr vad som visas och raderar inget. Nya svar periodiseras efter mottagningstid på servern, äldre efter `created_at`. De ursprungliga 15 ämnes-id:na är oförändrade. Äldre röster uttrycker intresse för bredare teman. Bekräfta den mer specifika forskningsfrågan med deltagarna. Äldre svar på de tre följdfrågorna går inte att säkert skilja från spelhärledda svar och visas därför inte.

- I den offentliga vyn visas före tre svar per yrkesgrupp enbart det sammanlagda antalet svar. Varje ämne kräver minst tre val och tre avståenden. Rollfördelning kräver detsamma per roll. För följdfrågorna krävs minst tre per alternativ.
- Dolda ämnen kan vara populära. Tolka förslagen som preliminära och be teamet bekräfta dem. Vid lika antal röster avgör det oavrundade snittet av de tre rollernas andelar endast om alla jämförda ämnen har synliga rollandelar. Alla delade placeringar vid gränsen för de två träffarna lyfts till en separat omröstning.
- Gemensamt intresse kräver minst en tredjedel i varje grupp. Särskilt intresse kräver minst 25 procentenheters försprång framför nästa grupp. Det är gränser för planering, utan statistisk signifikansprövning.
- CSV innehåller bara redovisade ämnen. Utskriftsvyn ger ett mötesunderlag. [Urvalet av huvudartiklar](docs/huvudartiklar.md) är avsett för kritisk granskning. Förslag till ändrade rutiner går till ansvariga enligt lokala arbetssätt.

## Admin

Öppna [Insikter → Admin](https://jrnmendoza.github.io/evidenskompassen-oo/#admin) och ange den privata administratörsnyckeln. Välj mellan aktuell och föregående insamlingsperiod. Tabellen visar de faktiska röstetalen per ämne och yrkesgrupp, inklusive nollor. Äldre ämnesröster räknas med. Kliniska vinklar visar enbart direkta svar.

Små grupper kan göra enskilda svar igenkännbara. Dela varken nyckeln eller bilder av resultatvyn. Klicka på **Lås vyn** när du är klar. Vyn låses också när sidan döljs, vid omladdning, när du lämnar Admin och efter tio minuters inaktivitet. Appen lagrar varken nyckeln eller den privata rapporten i webbläsarens beständiga lagring.

### Behörighet och nyckelbyte

- Kör [03-admin.sql](docs/03-admin.sql) efter de två första migrationerna. Den separata funktionen `jc_admin_summary` kräver en 256-bitars slumpnyckel via POST. Den returnerar summerade värden utan svars-id:n eller tidsstämplar. Utan en registrerad nyckel är vyn låst. Behåll `jc_internal` utanför Data API. Ändra inte den publika rapportens gränser.
- Skapa första nyckeln lokalt med `node scripts/create-admin-key.mjs`. Filen skapas med behörighet 0600 under `~/.config/evidenskompassen-oo/`. Kör enbart den genererade SQL-satsen med kontrollsumman i projektets SQL Editor. Lägg aldrig nyckelfilen i projektet eller en länk.
- Vid byte, kör `node scripts/create-admin-key.mjs --rotate`. Spara den nya filen privat och kör den nya SQL-satsen. Föregående nyckel slutar då fungera för nya anrop. Om tillgång behöver stängas av direkt kan projektägaren köra `delete from jc_internal.admin_access where singleton`. Redan öppnade vyer kan fortsätta visa tidigare hämtade uppgifter tills de låses.
- Åtkomsten bygger på innehav av en privat nyckel. Den ger enbart läsning av den här sammanställningen. Inga extra rättigheter till enskilda rader tilldelas.

## Utveckling och test

Använd Node 22.12 eller senare. Kör `npm ci`, sedan `npm run review`. För en produktionsbyggnad, kör `npm run build`.

**Även en vanlig förhandsvisning använder produktionsdatabasen.** Använd `npm run review` för att prova appen utan att skicka något. Det bygget öppnas på http://127.0.0.1:4185, saknar inskick och har en säkerhetspolicy som stoppar all extern trafik.

`npm run playthrough -- http://127.0.0.1:4185/survey.html <mapp> 390x844` spelar alla sex vägar, sparar skärmbilder och räknar tryck, skärmar, ord och rullning. Tiden är en uppskattning från 230 ord/min, 0,7 s per tryck och 2 s per beslut. Skriptet blockerar extern trafik.

Testa inskick med Playwright som också blockerar extern trafik. Databastestet kör båda migrationerna mot en isolerad PostgreSQL-instans i minnet och kontrollerar bland annat befintliga röster, åtkomst, validering och små grupper.

```sh
npx playwright install --only-shell chromium webkit
npm run test:db
npm test
```

### Ämneskartan

Kartan visar hur de 15 ämnena, källorna och artiklarna hänger ihop. Den är den publicerade omröstningen för alla yrkesroller. I testbygget finns även En dag på OO och Snabbduellen. I kartan går det att välja 1–3 ämnen. En vald huvudartikel blir svaret på ämnets följdfråga och ger ämnet en röst. Övriga följdfrågor kommer efter kartan. Rösten har samma format och skickas på samma sätt som från Snabbduellen, så databasen behöver inte ändras. Vad någon tittar på i kartan sparas inte. Kartan visar inte vilken artikel som är redaktionens grundförslag, eftersom det kan påverka rösten.

Ämnen i kartan går att kasta. De studsar mot varandra och skärmens kanter och far sedan hem igen. Små ljus följer kopplingarna, lika många från och till varje ämne. Med minskad rörelse i enhetens inställningar är båda avstängda.

Ämneskartan är också ett eget spel med egen startsida: välj yrkesroll, utforska, rösta. Sidan finns både på startadressen och på `amneskartan.html`. Den skickar samma slags röst till samma tabell. `npm run amneskarta` bygger en prototyp i en enda fil, `dist-amneskarta/index.html`, och öppnar den på http://127.0.0.1:4187. Filen fungerar utan server och kan inte skicka eller spara svar. Länkarna till artiklarna kräver nätverk.

Kopplingarna kommer från projektets data: artikel till ämne, ämne till källa och diskuterad artikel till Journal Club. Beröringspunkterna, till exempel Höftfraktur, är valda för hand efter artiklarnas titlar och sammanfattningar. De finns i `src/map/graph.ts`. En ny artikel i banken måste läggas till där om den hör till en beröringspunkt. De två artiklarna om våldsutsatthet och oro för barn hör inte till något av de 15 ämnena och visas inte.

[Förslag till användartest](docs/pilot.md) finns för uppföljning med personal.

## Data och publicering

Klienten skickar de fem ursprungliga fälten `id, role, votes, scenarios, created_at` till `public.jc_responses` med `Prefer: return=minimal`. Versionsmarkören `x-client-info: evidenskompassen/3` kräver exakt en giltig artikel per valt ämne och tillåter högst tolv olika huvudartiklar som dialogval. Äldre klienter kan fortsätta skicka version 2. Den verifierar ingen identitet. I dialogläget skickas även fältet `dialogue` med unika, sorterade PMID från spelet. De kan indirekt avslöja vägval. Kompletterande artiklar, lokala mätare och fritext skickas inte. Rapporten läses via `GET /rest/v1/rpc/jc_summary`. Den har ingen radgräns för underlaget och tar inga filter. Begränsningarna minskar insyn i enskilda svar men ger ingen garanti mot återidentifiering eller upprepade inlämningar. En databasadministratör kan läsa originalrader.

Vid utebliven bekräftelse sparas om möjligt en kopia i `oo_jc_submissions_v1`. I kvittot kan man försöka igen med samma id så att samma svar högst kan registreras en gång. Lokala kopior kan ligga kvar på en delad enhet. `oo_jc_pending_v2` markerar obekräftade försök. Inga gamla svar skickas om automatiskt eller läggs till i rapporten. Den publicerade appen använder alltid Supabase enligt `src/config.ts`.

### Installation och uppgradering

1. **Endast ny installation** – kör [grundschemat](docs/supabase-schema.sql). Befintlig installation behåller tabell, id:n och alla svar.
2. Kör [01-summary.sql](docs/01-summary.sql) i rätt Supabase-projekt. Kontrollera antal och sammanställning. Håll `jc_internal` utanför de scheman som exponeras av Data API.
3. Kör [02-private.sql](docs/02-private.sql). Verifiera nekad radläsning, fungerande sammanställning, oförändrade befintliga svar och behörighet för nya inskick. Äldre klienter kan fortfarande skicka giltiga svar men måste laddas om för att se Insikter. Vid återställning behöver klienten behålla det nya rapportanropet.
4. Kör [03-admin.sql](docs/03-admin.sql) och därefter [04-article-interest.sql](docs/04-article-interest.sql) och [05-adaptive-readings.sql](docs/05-adaptive-readings.sql). Kör till sist [migreringen för ämneskort](supabase/migrations/20261217104314_neutral_topic_votes.sql) före publicering. Om 05 redan är installerad behövs bara den sista migreringen.
5. En push till `main` publicerar via [GitHub Actions](.github/workflows/deploy.yml) på [GitHub Pages](https://jrnmendoza.github.io/evidenskompassen-oo/). Kontrollera att kartan öppnas direkt och att administratörsvyn kan nås på `#admin`.
