import type { CandidateArticle } from '../types';

/**
 * 36 verifierade, peer-reviewed kandidatartiklar hämtade via PubMed (NCBI E-utilities)
 * för Operation Ortopedis 15 identifierade ämnen.
 * Alla PMID, DOI, titlar, författare och sammanfattningar är verifierade mot PubMed-abstracts.
 */
export const CANDIDATE_ARTICLES: CandidateArticle[] = [
  // 1. Preoperativ fasta, muntorrhet och förberedelser
  {
    id: 'cand-38741693',
    pmid: '38741693',
    title:
      'Preoperative fasting and the risk of pulmonary aspiration—a narrative review of historical concepts, physiological effects, and new perspectives',
    authors: 'Rüggeberg A, Meybohm P, Nickel EA',
    journal: 'BJA Open',
    year: 2024,
    doi: '10.1016/j.bjao.2024.100282',
    pubmedUrl: 'https://pubmed.ncbi.nlm.nih.gov/38741693/',
    studyType: 'Översiktsartikel',
    topicId: 'fasting-thirst-prep',
    primaryRoles: ['an_ssk', 'op_ssk', 'usk'],
    swedishSummary:
      'Visar att patienter trots 2-timmarsriktlinjer ofta fastar upp till 12 timmar i median p.g.a. organisatoriska hinder, utan evidens för att klara drycker ökar aspirationsrisken.',
    discussionPrompt:
      'Hur länge fastar våra patienter i praktiken — och hur kan avdelning och OO synka rutinerna?',
  },
  {
    id: 'cand-38187936',
    pmid: '38187936',
    title:
      "The effect of a 'Sip til Send' policy on patient satisfaction: a quality improvement project",
    authors: 'Wiles MD, Macdonald A',
    journal: 'Anaesthesia Reports',
    year: 2024,
    doi: '10.1002/anr3.12271',
    pubmedUrl: 'https://pubmed.ncbi.nlm.nih.gov/38187936/',
    studyType: 'Kvalitetsprojekt',
    topicId: 'fasting-thirst-prep',
    primaryRoles: ['an_ssk', 'usk', 'op_ssk'],
    swedishSummary:
      'Införande av ”Sip til Send” (små klunkar vatten fram till anrop till OP) ökade patientnöjdheten signifikant (p < 0,001). Nyckelfaktor var tydlig information till både vårdavdelning och anestesi.',
    discussionPrompt:
      'Skulle en tydligare liberal vätskepolicy kunna förbättra vårt PPM-resultat kring muntorrhet?',
  },
  {
    id: 'cand-37556617',
    pmid: '37556617',
    title: 'Clinical validation of the nursing diagnostic proposition perioperative thirst',
    authors: 'Nascimento LAD, Conchon MF, Garcia AKA et al.',
    journal: 'Revista Latino-Americana de Enfermagem',
    year: 2023,
    doi: '10.1590/1518-8345.6621.3974',
    pubmedUrl: 'https://pubmed.ncbi.nlm.nih.gov/37556617/',
    studyType: 'Klinisk valideringsstudie',
    topicId: 'fasting-thirst-prep',
    primaryRoles: ['an_ssk', 'usk'],
    swedishSummary:
      'Validerar omvårdnadsdiagnosen perioperativ törst hos 150 operationspatienter (62,6 % preop, 50,2 % postop) med nyckelsymtom som torra läppar, torr mun och tjock saliv.',
    discussionPrompt:
      'Hur uppmärksammar och lindrar vi perioperativ törst och muntorrhet strukturerat hos oss?',
  },

  // 2. Patientpositionering och tryckskadeprevention
  {
    id: 'cand-39164036',
    pmid: '39164036',
    title: 'Medical device-related pressure injuries in the operating room: A scoping review',
    authors: 'Tobiano G, Huang TY, Lee BO et al.',
    journal: 'Journal of Advanced Nursing',
    year: 2025,
    doi: '10.1111/jan.16400',
    pubmedUrl: 'https://pubmed.ncbi.nlm.nih.gov/39164036/',
    studyType: 'Scoping review',
    topicId: 'positioning-safety',
    primaryRoles: ['op_ssk', 'an_ssk', 'usk'],
    swedishSummary:
      'Kartlägger utrustningsrelaterade tryckskador på operationssal (incidens 0,56–24,5 %), riskfaktorer som operationstid och BMI samt förebyggande avlastning och förband.',
    discussionPrompt:
      'Vilka utrustningsdetaljer (t.ex. saturationsklämma, slangar, benstöd) behöver vi kontrollera rutinmässigt efter läggning?',
  },
  {
    id: 'cand-38393704',
    pmid: '38393704',
    title:
      'Operative Positioning and Intraoperative-Acquired Pressure Injury: A Retrospective Cohort Study',
    authors: 'Xu X, Miao M, Shi G et al.',
    journal: 'Advances in Skin & Wound Care',
    year: 2024,
    doi: '10.1097/ASW.0000000000000108',
    pubmedUrl: 'https://pubmed.ncbi.nlm.nih.gov/38393704/',
    studyType: 'Kohortstudie',
    topicId: 'positioning-safety',
    primaryRoles: ['op_ssk', 'usk', 'an_ssk'],
    swedishSummary:
      'Propensity-matchad studie (455 patienter) som visar 2,92 gånger högre risk för intraoperativ tryckskada i bukläge (p = 0,026) samt skyddseffekt av förebyggande skumförband.',
    discussionPrompt:
      'Hur kan Op-ssk, An-ssk och USK tillsammans kvalitetssäkra bukläge, sträckbord och litotomiläge?',
  },
  {
    id: 'cand-39884798',
    pmid: '39884798',
    title: 'Intraoperative Pressure Injury Prevention',
    authors: 'Peterson L',
    journal: 'Nursing Clinics of North America',
    year: 2025,
    doi: '10.1016/j.cnur.2024.07.004',
    pubmedUrl: 'https://pubmed.ncbi.nlm.nih.gov/39884798/',
    studyType: 'Översiktsartikel',
    topicId: 'positioning-safety',
    primaryRoles: ['op_ssk', 'usk', 'an_ssk'],
    swedishSummary:
      'Sammanfattar samverkan mellan patientfaktorer (ASA, ålder, BMI), kirurgiska faktorer (tid, hypotoni, hypotermi, blodförlust) och rätt val av positioneringshjälpmedel.',
    discussionPrompt:
      'Vilka högriskpatienter bör trigga extra tryckavlastning redan vid morgonens pulsmöte?',
  },

  // 3. Preoperativ smärtlindring vid amputation (gabapentin)
  {
    id: 'cand-41089633',
    pmid: '41089633',
    title:
      'The Role of Preemptive Perioperative Analgesia in Prevention of Chronic Phantom Pain: A Systematic Review and Meta-analysis',
    authors: 'Abrishami R, Azh N, Farhang Ranjbar M et al.',
    journal: 'Medical Journal of the Islamic Republic of Iran',
    year: 2025,
    doi: '10.47176/mjiri.39.92',
    pubmedUrl: 'https://pubmed.ncbi.nlm.nih.gov/41089633/',
    studyType: 'Systematisk översikt & metaanalys',
    topicId: 'amputation-gabapentin',
    primaryRoles: ['an_ssk', 'op_ssk'],
    swedishSummary:
      'GRADE-granskning av 20 RCT-studier (≥6 mån uppföljning): evidensen stödjer inte att preoperativ gabapentin, ketamin eller epidural blockad ensamt förebygger kronisk fantomsmärta.',
    discussionPrompt:
      'Vad säger GRADE-evidensen för vår aktuella SBAR om gabapentin inför amputation — nytta kontra biverkningar?',
  },
  {
    id: 'cand-41041431',
    pmid: '41041431',
    title:
      'Preventive Approach to Phantom Limb Pain in Lower Limb Ablation Surgery: A Systematic Review',
    authors: 'Johan MP, Singjie LC, Arifin J et al.',
    journal: 'Orthopedic Reviews',
    year: 2025,
    doi: '10.52965/001c.144735',
    pubmedUrl: 'https://pubmed.ncbi.nlm.nih.gov/41041431/',
    studyType: 'Systematisk översikt',
    topicId: 'amputation-gabapentin',
    primaryRoles: ['an_ssk', 'op_ssk', 'usk'],
    swedishSummary:
      'Jämför både kirurgiska (nervkoaptation/transposition) och icke-kirurgiska preventiva metoder (oral gabapentin, epidural dexmedetomidin/kalcitonin, spegelterapi) vid benamputation.',
    discussionPrompt:
      'Hur kombinerar kirurgi, anestesi och omvårdnad bäst åtgärderna kring amputationspatienten?',
  },

  // 4. Perioperativ hypotermi
  {
    id: 'cand-38340096',
    pmid: '38340096',
    title:
      'The Effect of Prewarming on Perioperative Hypothermia: A Systematic Review and Meta-analysis of Randomized Controlled Studies',
    authors: 'Uçak A, Tat Çatal A, Karadağ E et al.',
    journal: 'Journal of PeriAnesthesia Nursing',
    year: 2024,
    doi: '10.1016/j.jopan.2023.11.003',
    pubmedUrl: 'https://pubmed.ncbi.nlm.nih.gov/38340096/',
    studyType: 'Systematisk översikt & metaanalys',
    topicId: 'perioperative-hypothermia',
    primaryRoles: ['an_ssk', 'usk', 'op_ssk'],
    swedishSummary:
      'Metaanalys av 27 RCT-studier visar stark effekt av aktiv förvärmning före anestesi på både intraoperativ (Hedges g = 0,97) och postoperativ (g = 0,82) kroppstemperatur.',
    discussionPrompt:
      'Hur kan vi få in praktisk förvärmning av patient och operationsbord utan att fördröja salstiden?',
  },
  {
    id: 'cand-34299991',
    pmid: '34299991',
    title: 'Perioperative Hypothermia in Children',
    authors: 'Nemeth M, Miller C, Bräuer A',
    journal: 'Int J Environ Res Public Health',
    year: 2021,
    doi: '10.3390/ijerph18147541',
    pubmedUrl: 'https://pubmed.ncbi.nlm.nih.gov/34299991/',
    studyType: 'Översiktsartikel',
    topicId: 'perioperative-hypothermia',
    primaryRoles: ['an_ssk', 'usk', 'op_ssk'],
    swedishSummary:
      'Genomgång av värmebevarande kedja för barn: normotermi under transport, aktiv förvärmning före induktion, korrekt temperaturmätning och skydd mot överhettning.',
    discussionPrompt:
      'Vilka konkreta steg (t.ex. förvärmt bord, rätt mösstorlek, rumstemperatur) saknar vi i våra barnrutiner?',
  },

  // 5. KAD-säkerhet, överfylld blåsa och dokumentation
  {
    id: 'cand-37437464',
    pmid: '37437464',
    title:
      "Patients' experiences of urinary retention and bladder care - A qualitative study in orthopaedic care",
    authors: 'Winberg M, Hälleberg Nyman M, Fjordkvist E et al.',
    journal: 'International Journal of Orthopaedic and Trauma Nursing',
    year: 2023,
    doi: '10.1016/j.ijotn.2023.101034',
    pubmedUrl: 'https://pubmed.ncbi.nlm.nih.gov/37437464/',
    studyType: 'Svensk kvalitativ studie',
    isSwedish: true,
    topicId: 'catheter-bladder-safety',
    primaryRoles: ['usk', 'an_ssk', 'op_ssk'],
    swedishSummary:
      'Studie vid 17 svenska ortopedavdelningar (32 intervjuer + 122 enkäter): patienter efter höftkirurgi fick bristande information om bladderscan/blåsvård och kände inte till kopplingen till operationen.',
    discussionPrompt:
      'Hur säkerställer vi följsamhet till blåskontroll, fixerad KAD och tydlig information genom hela vårdkedjan?',
  },
  {
    id: 'cand-38831267',
    pmid: '38831267',
    title:
      'Risk factors for postoperative urinary retention in fragility hip fracture patients: a prospective study',
    authors: 'Tantigate D, Jansatjawan N, Adulkasem N et al.',
    journal: 'BMC Geriatrics',
    year: 2024,
    doi: '10.1186/s12877-024-05101-2',
    pubmedUrl: 'https://pubmed.ncbi.nlm.nih.gov/38831267/',
    studyType: 'Prospektiv kohortstudie',
    topicId: 'catheter-bladder-safety',
    primaryRoles: ['an_ssk', 'usk'],
    swedishSummary:
      'Prospektiv studie (145 höftfrakturpatienter): 15,2 % fick postoperativ urinretention. Starkaste riskfaktorerna var antikolinerga läkemedel (OR 11,9), prostatabesvär och långsam mobilisering.',
    discussionPrompt:
      'Vilka riskpatienter bör vi flagga särskilt för blåskontroll och katetersäkerhet redan på sal?',
  },
  {
    id: 'cand-35213416',
    pmid: '35213416',
    title: 'Postoperative Urinary Retention in Modern Rapid Recovery Total Joint Arthroplasty',
    authors: 'Bracey DN, Barry K, Khanuja HS et al.',
    journal: 'Journal of the AAOS',
    year: 2022,
    doi: '10.5435/JAAOS-D-21-00963',
    pubmedUrl: 'https://pubmed.ncbi.nlm.nih.gov/35213416/',
    studyType: 'Översiktsartikel',
    topicId: 'catheter-bladder-safety',
    primaryRoles: ['an_ssk', 'op_ssk', 'usk'],
    swedishSummary:
      'Går igenom urinretention vid modern proteskirurgi (5,5–46,3 %), påverkan av spinalanestesi/morfin och vätskevolym samt rutiner för intermittent vs. kvarliggande kateter.',
    discussionPrompt:
      'Hur påverkar anestesival och vätsketillförsel på sal risken för överfylld blåsa på postop?',
  },

  // 6. Säker kirurgi, märkning av infarter och överlämning
  {
    id: 'cand-37675871',
    pmid: '37675871',
    title:
      'Barriers and facilitators associated with the implementation of surgical safety checklists: A qualitative systematic review',
    authors: 'Paterson C, Mckie A, Turner M et al.',
    journal: 'Journal of Advanced Nursing',
    year: 2024,
    doi: '10.1111/jan.15841',
    pubmedUrl: 'https://pubmed.ncbi.nlm.nih.gov/37675871/',
    studyType: 'Kvalitativ systematisk översikt',
    topicId: 'safe-surgery-handover',
    primaryRoles: ['op_ssk', 'an_ssk', 'usk'],
    swedishSummary:
      'Syntes av 34 kvalitativa studier: hinder är hierarki, slentrian och dubbelarbete; framgångsfaktorer är tydligt ledarskap, lokala ambassadörer, återkoppling och lokal anpassning av checklistan.',
    discussionPrompt:
      'Vad behöver vi skruva på i vår egen användning av Löf:s checklista för säker kirurgi?',
  },
  {
    id: 'cand-38214596',
    pmid: '38214596',
    title:
      'Eliminating Hands-Off Handoffs: Improvement in Perioperative Handoff Communication With a Multidisciplinary Tool Initiative',
    authors: 'Ebertz DP, Steinhagen E, Alvarado CE et al.',
    journal: 'Journal for Healthcare Quality',
    year: 2024,
    doi: '10.1097/JHQ.0000000000000424',
    pubmedUrl: 'https://pubmed.ncbi.nlm.nih.gov/38214596/',
    studyType: 'Kvalitetsprojekt',
    topicId: 'safe-surgery-handover',
    primaryRoles: ['an_ssk', 'op_ssk', 'usk'],
    swedishSummary:
      'Ett strukturerat tvärprofessionellt överlämningsverktyg mellan OP och postop ökade andelen kompletta rapporter från 40 % till 74 % (p < 0,001) och stärkte både sjuksköterskors och anestesins upplevelse.',
    discussionPrompt:
      'Hur kan en gemensam struktur (t.ex. Head-to-Toe, infartsmärkning och narkotika) lyfta våra överlämningar till postop?',
  },

  // 7. Barnortopedi
  {
    id: 'cand-40410101',
    pmid: '40410101',
    title:
      'Impact of liberal preoperative clear fluid fasting regimens on the risk of pulmonary aspiration in children (EUROFAST): an international prospective cohort study',
    authors: 'Frykholm P, Modiri AR, Klaucane A et al.',
    journal: 'British Journal of Anaesthesia',
    year: 2025,
    doi: '10.1016/j.bja.2025.03.031',
    pubmedUrl: 'https://pubmed.ncbi.nlm.nih.gov/40410101/',
    studyType: 'Svenskledd kohortstudie',
    isSwedish: true,
    topicId: 'pediatric-ortho',
    primaryRoles: ['an_ssk', 'usk', 'op_ssk'],
    swedishSummary:
      '306 900 barnanestesier vid 31 kliniker (Uppsala-ledd): ≤1 timmes klar vätskefasta och sip-til-send var lika säkra som ≥2 timmar gällande aspiration (1,18 resp. 0,96 per 10 000, ingen mortalitet).',
    discussionPrompt:
      'Hur skapar vi trygga, evidensbaserade rutiner för barn inför utökad elektiv barnortopedi på OO?',
  },
  {
    id: 'cand-39556153',
    pmid: '39556153',
    title: 'Airway management in pediatrics: improving safety',
    authors: 'Zimmermann L, Maiellare F, Veyckemans F et al.',
    journal: 'Journal of Anesthesia',
    year: 2025,
    doi: '10.1007/s00540-024-03428-z',
    pubmedUrl: 'https://pubmed.ncbi.nlm.nih.gov/39556153/',
    studyType: 'Klinisk översikt',
    topicId: 'pediatric-ortho',
    primaryRoles: ['an_ssk', 'usk'],
    swedishSummary:
      'Går igenom nya europeiska ESAIC–BJA-riktlinjer för pediatrisk luftväg från bedömning till extubation med stort fokus på mänskliga faktorer, utrustning och lokal teamvana.',
    discussionPrompt:
      'Hur bygger vi upp teamtrygghet och rätt bemanning vid barninduktion och extubation i 1+1+1 (1 Op-ssk, 1 An-ssk och 1 USK på sal)?',
  },
  {
    id: 'cand-35075716',
    pmid: '35075716',
    title:
      'Effect of a game-based intervention on preoperative pain and anxiety in children: A systematic review and meta-analysis',
    authors: 'Suleiman-Martos N, García-Lara RA, Membrive-Jiménez MJ et al.',
    journal: 'Journal of Clinical Nursing',
    year: 2022,
    doi: '10.1111/jocn.16227',
    pubmedUrl: 'https://pubmed.ncbi.nlm.nih.gov/35075716/',
    studyType: 'Systematisk översikt & metaanalys',
    topicId: 'pediatric-ortho',
    primaryRoles: ['an_ssk', 'usk', 'op_ssk'],
    swedishSummary:
      'Metaanalys av 26 RCT-studier (2 525 barn): lekfulla och digitala avledningsinsatser vid anestesiinduktion minskade barns oro signifikant (mYPAS −10,62).',
    discussionPrompt:
      'Vilka enkla, barnvänliga hjälpmedel och miljöförbättringar kan vi införa i vår operationsmiljö?',
  },

  // 8. Infektionsprevention, hygien och cytostatika
  {
    id: 'cand-36801597',
    pmid: '36801597',
    title:
      'Traditional compared to modified method of disinfection before hip fracture surgery - Experiences of nursing personnel',
    authors: 'Probert N, Blomberg K, Wretenberg P et al.',
    journal: 'International Journal of Orthopaedic and Trauma Nursing',
    year: 2023,
    doi: '10.1016/j.ijotn.2023.101002',
    pubmedUrl: 'https://pubmed.ncbi.nlm.nih.gov/36801597/',
    studyType: 'Svensk kvalitativ studie',
    isSwedish: true,
    topicId: 'infection-implants',
    primaryRoles: ['op_ssk', 'usk', 'an_ssk'],
    swedishSummary:
      'Svensk fokusgruppsstudie om byte från helkroppsdesinfektion med 4 % klorhexidin till lokal desinfektion före höftfrakturkirurgi: mindre smärta för patienter, bättre arbetsmiljö och resurshushållning.',
    discussionPrompt:
      'Hur balanserar vi bästa infektionsprevention med patientkomfort och arbetsmiljö vid huddesinfektion?',
  },
  {
    id: 'cand-40503604',
    pmid: '40503604',
    title:
      'Effect of the number of door openings in the operating room on surgical site infections: individual-patient data meta-analysis',
    authors: 'Groenen H, Jalalzadeh H, Bontekoning N et al.',
    journal: 'BJS Open',
    year: 2025,
    doi: '10.1093/bjsopen/zraf044',
    pubmedUrl: 'https://pubmed.ncbi.nlm.nih.gov/40503604/',
    studyType: 'IPD-metaanalys',
    topicId: 'infection-implants',
    primaryRoles: ['op_ssk', 'usk', 'an_ssk'],
    swedishSummary:
      'Individdata från 4 412 patienter: varje extra dörröppning/timme ger en liten relativ ökning av SSI (OR 1,012), tydligast hos högriskpatienter — men svag evidens för strikt nollpolicy.',
    discussionPrompt:
      'Var gör våra hygieninsatser störst verklig nytta på implantatsal — dörröppningar, utrustningsrengöring eller klädsel?',
  },

  // 9. Arbetsmönster (1+1+1 & ute-team), rolltydlighet och lunchavlösning
  {
    id: 'cand-34032660',
    pmid: '34032660',
    title: 'Systematic Review of Intraoperative Anesthesia Handoffs and Handoff Tools',
    authors: 'Abraham J, Pfeifer E, Doering M et al.',
    journal: 'Anesthesia & Analgesia',
    year: 2021,
    doi: '10.1213/ANE.0000000000005367',
    pubmedUrl: 'https://pubmed.ncbi.nlm.nih.gov/34032660/',
    studyType: 'Systematisk översikt',
    topicId: 'workflow-roles',
    primaryRoles: ['an_ssk', 'op_ssk', 'usk'],
    swedishSummary:
      'Genomgång av 680 855 operationer: intraoperativa personalbyten/avlösningar kopplas till ökad risk i 7 av 8 registerstudier, medan checklistebaserade överlämningsverktyg tydligt förbättrar informationsöverföring.',
    discussionPrompt:
      'Hur gör vi lunch- och skiftavlösningar på sal både korta, trygga och standardiserade?',
  },
  {
    id: 'cand-37465651',
    pmid: '37465651',
    title:
      "Operating Room Nurses' Understanding of Their Roles and Responsibilities for Patient Care and Safety Measures in Intraoperative Practice",
    authors: 'Chellam Singh B, Arulappan J',
    journal: 'SAGE Open Nursing',
    year: 2023,
    doi: '10.1177/23779608231186247',
    pubmedUrl: 'https://pubmed.ncbi.nlm.nih.gov/37465651/',
    studyType: 'Kvalitativ studie',
    topicId: 'workflow-roles',
    primaryRoles: ['op_ssk', 'usk'],
    swedishSummary:
      'Identifierar sju kärnteman för patientsäkerhet på sal: preoperativ förberedelsetid, standardisering, tidshantering, adekvat bemanning och tydlig rollfördelning.',
    discussionPrompt:
      'Hur skyddar vi förberedelsetiden före nästa patient i vårt 1+1+1-upplägg (salsteam + delat ute-team över två salar)?',
  },

  // 10. Psykologisk trygghet, avvikelsekultur och Magnetmodellen
  {
    id: 'cand-39189845',
    pmid: '39189845',
    title: 'The Art of Speaking Up: Supporting a Culture of Safety in the OR',
    authors: 'Wright MI, Kernen K, Kouevi D',
    journal: 'AORN Journal',
    year: 2024,
    doi: '10.1002/aorn.14202',
    pubmedUrl: 'https://pubmed.ncbi.nlm.nih.gov/39189845/',
    studyType: 'Klinisk översikt',
    topicId: 'psych-safety',
    primaryRoles: ['op_ssk', 'an_ssk', 'usk'],
    swedishSummary:
      'Beskriver hur hierarki, ovana team och ”normalisering av avsteg” hindrar medarbetare från att säga ifrån på sal — och hur tvärprofessionell träning och ledarskap stärker tryggheten.',
    discussionPrompt:
      'Vad gör det lätt — eller svårt — för alla tre yrkesroller att säga ifrån på sal och skicka in SBAR?',
  },
  {
    id: 'cand-36620282',
    pmid: '36620282',
    title:
      'Patient safety and staff psychological safety: A mixed methods study on aspects of teamwork in the operating room',
    authors: 'Arad D, Finkelstein A, Rozenblum R et al.',
    journal: 'Frontiers in Public Health',
    year: 2022,
    doi: '10.3389/fpubh.2022.1060473',
    pubmedUrl: 'https://pubmed.ncbi.nlm.nih.gov/36620282/',
    studyType: 'Mixed-methods-studie',
    topicId: 'psych-safety',
    primaryRoles: ['op_ssk', 'an_ssk', 'usk'],
    swedishSummary:
      '2 184 direktobservationer i 29 sjukhus + 25 intervjuer: bristande teamwork vid incheckning fördubblar risken för brister under operation, medan stabil närvaro av samma personal ökar teamwork för sjuksköterskor med 24 %.',
    discussionPrompt:
      'Hur påverkar teamstabilitet och gemensam incheckning vår psykologiska trygghet under hela passet?',
  },
  {
    id: 'cand-37452720',
    pmid: '37452720',
    title: 'Debriefing to improve interprofessional teamwork in the operating room: A systematic review',
    authors: 'Skegg E, McElroy C, Mudgway M et al.',
    journal: 'Journal of Nursing Scholarship',
    year: 2023,
    doi: '10.1111/jnu.12924',
    pubmedUrl: 'https://pubmed.ncbi.nlm.nih.gov/37452720/',
    studyType: 'Systematisk översikt',
    topicId: 'psych-safety',
    primaryRoles: ['op_ssk', 'an_ssk', 'usk'],
    swedishSummary:
      'Systematisk översikt av 19 studier om rutinmässig debriefing på operationssal: stärker teamarbete, lärande och psykologisk trygghet, men hindras ofta av tidspress om inte ledning och uppföljning stöttar i vardagen.',
    discussionPrompt:
      'Hur får vi plats med korta, realistiska eftersamtal på sal utan att de stryks vid snabba byten?',
  },

  // 11. Grön operation
  {
    id: 'cand-35487421',
    pmid: '35487421',
    title:
      'Ecoresponsible actions in operating rooms: A health ecological and economic evaluation',
    authors: 'Rouvière N, Chkair S, Auger F et al.',
    journal: 'International Journal of Surgery',
    year: 2022,
    doi: '10.1016/j.ijsu.2022.106637',
    pubmedUrl: 'https://pubmed.ncbi.nlm.nih.gov/35487421/',
    studyType: 'Prospektiv pilotstudie (LCA)',
    topicId: 'green-or-materials',
    primaryRoles: ['op_ssk', 'usk', 'an_ssk'],
    swedishSummary:
      '13 tvärprofessionella miljöåtgärder i 24 universitetssjukhussalar under ett år (källsortering, minskat svinn, hållbara inköp) sparade 203 ton CO₂e och gav samtidigt ekonomiskt överskott.',
    discussionPrompt:
      'Vilka 2–3 praktiska åtgärder ger störst miljönytta per insats hos oss efter starten med källsortering?',
  },
  {
    id: 'cand-39039604',
    pmid: '39039604',
    title:
      'Developing the green operating room: exploring barriers and opportunities to reducing operating room waste',
    authors: 'Pillay L, Winkel KD, Kariotis T',
    journal: 'Medical Journal of Australia',
    year: 2024,
    doi: '10.5694/mja2.52394',
    pubmedUrl: 'https://pubmed.ncbi.nlm.nih.gov/39039604/',
    studyType: 'Systematisk översikt',
    topicId: 'green-or-materials',
    primaryRoles: ['op_ssk', 'usk', 'an_ssk'],
    swedishSummary:
      'Kartlägger varför engångsmaterial ofta prioriteras av vana och lyfter åtgärder som minskat överuttag, källsortering, omprövning av set och återanvändbara textilier.',
    discussionPrompt:
      'Vad lärde oss utvärderingen av engångsbäddset jämfört med flergångsmaterial i ljuset av denna evidens?',
  },

  // 12. Ergonomi, tunga galler och strålskydd
  {
    id: 'cand-35777184',
    pmid: '35777184',
    title:
      'Why multi-tier surgical instrument table matters? An ergonomic analysis from mento-physical demand perspectives',
    authors: 'Thakur K, Madhav Kuber P, Abdollahi M et al.',
    journal: 'Applied Ergonomics',
    year: 2022,
    doi: '10.1016/j.apergo.2022.103828',
    pubmedUrl: 'https://pubmed.ncbi.nlm.nih.gov/35777184/',
    studyType: 'Ergonomisk experimentstudie',
    topicId: 'ergonomics-radiation',
    primaryRoles: ['op_ssk', 'usk'],
    swedishSummary:
      'Utvärderar flervåningsbord (”dubbeldäckare”): gav 14 % lägre axelbelastning, 60 % färre gallerlyft, snabbare instrumenthantering och lägre både fysisk och kognitiv belastning.',
    discussionPrompt:
      'Hur passar dessa fynd in i vårt pågående arbete med standardiserad uppdukning och dubbeldäckare?',
  },
  {
    id: 'cand-33049927',
    pmid: '33049927',
    title:
      'Effect of an Ergonomics Educational Program on Musculoskeletal Disorders in Nursing Staff Working in the Operating Room: A Quasi-Randomized Controlled Clinical Trial',
    authors: 'Abdollahi T, Pedram Razi S, Pahlevan D et al.',
    journal: 'Int J Environ Res Public Health',
    year: 2020,
    doi: '10.3390/ijerph17197333',
    pubmedUrl: 'https://pubmed.ncbi.nlm.nih.gov/33049927/',
    studyType: 'Klinisk interventionsstudie',
    topicId: 'ergonomics-radiation',
    primaryRoles: ['op_ssk', 'usk', 'an_ssk'],
    swedishSummary:
      'Interventionsstudie på 74 operationssjuksköterskor/personal: riktad ergonomiutbildning minskade signifikant besvär i ländrygg, nacke, axlar, höft, handled och fotled inom tre månader.',
    discussionPrompt:
      'Vilka konkreta ergonomiska moment (tunga galler, röntgenförkläden, patientlyft) ger mest effekt att träna gemensamt?',
  },

  // 13. Handledning, introduktion och rotation
  {
    id: 'cand-38187220',
    pmid: '38187220',
    title:
      'Transition support arrangements to support new graduate & novice nurses entry into perioperative nursing: A scoping review',
    authors: 'Nijkamp N, Calleja P, Sahay A',
    journal: 'Heliyon',
    year: 2024,
    doi: '10.1016/j.heliyon.2023.e23316',
    pubmedUrl: 'https://pubmed.ncbi.nlm.nih.gov/38187220/',
    studyType: 'Scoping review',
    topicId: 'supervision-rotation',
    primaryRoles: ['op_ssk', 'an_ssk', 'usk'],
    swedishSummary:
      'Sammanställer 25 publikationer om introduktions- och handledningsprogram för att mildra ”transition shock”, stress och ensamhet hos nya kollegor på operationsavdelning.',
    discussionPrompt:
      'Hur säkrar vi tid för reflektion och trygg handledning för både nyanställda, studenter och roterande kollegor?',
  },
  {
    id: 'cand-40013687',
    pmid: '40013687',
    title:
      "Novice Perioperative Nurses' Perceptions of Nursing Competence and Strategies Used to Enhance Competence: A Phenomenographic Study",
    authors: 'Kwon SJ, Chang SO, Park BH',
    journal: 'AORN Journal',
    year: 2025,
    doi: '10.1002/aorn.14301',
    pubmedUrl: 'https://pubmed.ncbi.nlm.nih.gov/40013687/',
    studyType: 'Fenomenografisk studie',
    topicId: 'supervision-rotation',
    primaryRoles: ['op_ssk', 'an_ssk'],
    swedishSummary:
      'Utforskar hur nya operationssjuksköterskor bygger kompetens: prioritera i akuta lägen, hitta sin roll i salsteamet, befästa grundprinciper och kommunicera tydligt för patientsäkerhet.',
    discussionPrompt:
      'Vad behöver erfarna handledare och salsteam göra annorlunda under de första månaderna för en ny kollega?',
  },

  // 14. Dygnsvila, återhämtning och jourtid
  {
    id: 'cand-35896350',
    pmid: '35896350',
    title:
      'Pros and cons of quick returns—a cross-sectional survey among Swedish nurses and nurse assistants',
    authors: 'Öster K, Tucker P, Söderström M et al.',
    journal: 'Industrial Health',
    year: 2023,
    doi: '10.2486/indhealth.2022-0033',
    pubmedUrl: 'https://pubmed.ncbi.nlm.nih.gov/35896350/',
    studyType: 'Svensk enkätstudie',
    isSwedish: true,
    topicId: 'recovery-oncall',
    primaryRoles: ['op_ssk', 'an_ssk', 'usk'],
    swedishSummary:
      'Studie bland svenska sjuksköterskor och undersköterskor om kort dygnsvila (<11 h): 80 % fick för lite sömn, 72 % kände dagtrötthet och en tredjedel upplevde ökad risk för misstag.',
    discussionPrompt:
      'Hur påverkar vår nya 11-timmarsregel och kvälls-/nattpass både återhämtning och patientsäkerhet på OO?',
  },
  {
    id: 'cand-33648740',
    pmid: '33648740',
    title: 'Hip fracture surgery performed out-of-hours—A systematic review and meta-analysis',
    authors: 'Kim RG, An VVG, Petchell JF',
    journal: 'Injury',
    year: 2021,
    doi: '10.1016/j.injury.2021.02.049',
    pubmedUrl: 'https://pubmed.ncbi.nlm.nih.gov/33648740/',
    studyType: 'Systematisk översikt & metaanalys',
    topicId: 'recovery-oncall',
    primaryRoles: ['op_ssk', 'an_ssk', 'usk'],
    swedishSummary:
      'Metaanalys av 177 090 höftfrakturpatienter (13 studier): ingen ökad 30-dagarsmortalitet vid jour- eller helgoperation jämfört med dagtid när välfungerande rutiner finns för att klara <48 h.',
    discussionPrompt:
      'Hur fattar vi kloka, dialogbaserade beslut sent på kvällspasset som värnar både patient och utvilat team?',
  },

  // 15. Äldre, sköra traumapatienter & våldsutsatthet
  {
    id: 'cand-25867040',
    pmid: '25867040',
    title:
      'Experience of anaesthesia nurses of perioperative communication in hip fracture patients with dementia',
    authors: 'Krupic F, Eisler T, Sköldenberg O et al.',
    journal: 'Scandinavian Journal of Caring Sciences',
    year: 2016,
    doi: '10.1111/scs.12226',
    pubmedUrl: 'https://pubmed.ncbi.nlm.nih.gov/25867040/',
    studyType: 'Svensk kvalitativ studie',
    isSwedish: true,
    topicId: 'geriatric-delirium',
    primaryRoles: ['an_ssk', 'op_ssk', 'usk'],
    swedishSummary:
      'Intervjustudie med 10 anestesisjuksköterskor vid universitetssjukhus i Göteborg: tydlig, tålmodig kommunikation, avsatt tid och att bekräfta patientens upplevelse minskade oro kraftigt hos höftfrakturpatienter med demens på sal.',
    discussionPrompt:
      'Hur skapar hela salsteamet lugn och tydlig kommunikation för sköra höftfrakturpatienter med demens när schemat är pressat?',
  },
  {
    id: 'cand-37079704',
    pmid: '37079704',
    title:
      'Intimate Partner Violence in the Orthopaedic Patient Population: What Surgeons Need to Know',
    authors: 'Kunes JA, Ulrich MN, Orr CE et al.',
    journal: 'JBJS Reviews',
    year: 2023,
    doi: '10.2106/JBJS.RVW.22.00199',
    pubmedUrl: 'https://pubmed.ncbi.nlm.nih.gov/37079704/',
    studyType: 'Klinisk översikt',
    topicId: 'geriatric-delirium',
    primaryRoles: ['op_ssk', 'an_ssk', 'usk'],
    swedishSummary:
      'Visar att våld i nära relationer är vanligt men kraftigt underrapporterat bland ortopediska traumapatienter — strukturerad kunskap och tydliga remissvägar ökar upptäckten.',
    discussionPrompt:
      'Vilken roll har vi i det korta perioperativa mötet när skadebild eller beteende väcker oro för våld?',
  },
  {
    id: 'cand-34819655',
    pmid: '34819655',
    title: 'Orthopedic manifestations of child abuse',
    authors: 'Milner JD, Hartnett DA, DeFroda SF et al.',
    journal: 'Pediatric Research',
    year: 2022,
    doi: '10.1038/s41390-021-01850-7',
    pubmedUrl: 'https://pubmed.ncbi.nlm.nih.gov/34819655/',
    studyType: 'Översiktsartikel',
    topicId: 'geriatric-delirium',
    primaryRoles: ['op_ssk', 'an_ssk', 'usk'],
    swedishSummary:
      'Går igenom ortopediska skademönster som bör väcka misstanke om att barn far illa samt vikten av systematisk screening och anmälningsrutiner i traumavården.',
    discussionPrompt:
      'Hur stärker vi teamets trygghet inför införandet av Child Check och orosanmälan på ortopedisk OP?',
  },
];

export function getCandidatesForTopic(topicId: string): CandidateArticle[] {
  return CANDIDATE_ARTICLES.filter((c) => c.topicId === topicId);
}
