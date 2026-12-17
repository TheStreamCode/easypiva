import type { RoutePath } from '@/seo/routes';

export type GuideSection = {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
};

export const GUIDE_SOURCE_IDS = ['tuir-2026', 'tuiva-2026', 'inps-8-2026', 'inps-14-2026'] as const;

export type GuideSourceId = (typeof GUIDE_SOURCE_IDS)[number];

export type RouteGuide = {
  /** Route-specific explanation rendered below the tool. */
  sections: GuideSection[];
  /** Route-specific method paragraph(s) rendered before the shared profile note. */
  method: string[];
  /** Route-specific assumptions and exclusions of the simulation. */
  assumptions: string[];
  /** Official sources from the fiscal profile relevant to the route. */
  sourceIds: GuideSourceId[];
};

export const TRUST_SECTION_HEADING = 'Metodo, fonti e limiti';
export const MAINTAINER_ROLE = 'Ideatore e maintainer di EasyPIVA';

export const SITE_DISCLAIMER =
  'Le simulazioni e i documenti generati da EasyPIVA hanno finalità informative e indicative: non costituiscono consulenza fiscale, legale o contabile e non sostituiscono il parere di un commercialista o di un consulente del lavoro abilitato.';

export const ROUTE_GUIDES: Record<RoutePath, RouteGuide> = {
  '/': {
    sections: [
      {
        heading: 'Cosa puoi calcolare con EasyPIVA',
        paragraphs: [
          "EasyPIVA riunisce in un'unica applicazione gli strumenti per farsi un'idea del proprio anno da Partita IVA: il calcolatore del regime forfettario con imposta sostitutiva, contributi INPS e netto stimato; il simulatore dei contributi per Gestione Separata, Artigiani e Commercianti; il confronto semplificato tra forfettario e regime ordinario; il calcolo inverso di quanto fatturare per raggiungere un netto mensile; la pianificazione dei ricavi mese per mese rispetto alle soglie del forfettario; un preventivatore con anteprima A4 ed export PDF.",
          "Tutti i calcoli girano nel browser: non serve un account, non c'è un backend applicativo e i dati che inserisci non vengono inviati a un server. Le preferenze e la bozza del preventivo restano nella memoria locale del dispositivo.",
        ],
      },
      {
        heading: 'Come sono costruiti i numeri',
        paragraphs: [
          'Le regole fiscali sono raccolte in un profilo versionato (2026.1, in vigore dal 1° gennaio 2026), basato sul TUIR 2026 (D.Lgs. 117/2026), sul TU-IVA 2026 (D.Lgs. 10/2026) e sulle circolari INPS 8/2026 e 14/2026. Il profilo completo, lo storico delle modifiche e il checksum sono pubblicati nella pagina Informativa.',
          'Ogni strumento dichiara le proprie assunzioni qui sotto: le stime sono indicative e non sostituiscono la consulenza di un commercialista o di un consulente del lavoro abilitato.',
        ],
      },
      {
        heading: 'A chi è utile e quali sono i limiti',
        paragraphs: [
          'È pensato per chi ha una Partita IVA o la sta valutando e vuole una prima stima prima di parlarne con un professionista: professionisti, lavoratori autonomi, artigiani, commercianti e nuove attività.',
        ],
        bullets: [
          'I coefficienti ATECO stimano forfettariamente i costi: il netto dei calcolatori non li sottrae voce per voce.',
          "Il confronto con l'ordinario è semplificato: non include IRAP, INAIL, cassa professionale, acconti e detrazioni ulteriori.",
          "Il preventivatore genera un documento economico, non una fattura: per l'emissione valgono gli obblighi del TU-IVA 2026.",
          'Le stime non conoscono la tua situazione personale: detrazioni, altri redditi, addizionali locali e regole specifiche vanno verificate con un professionista.',
        ],
      },
    ],
    method: [
      'EasyPIVA applica le assunzioni fiscali 2026 versione 2026.1, in vigore dal 1° gennaio 2026 e riviste il 25 ottobre 2026. Le costanti (aliquote, soglie, coefficienti, minimali e massimali) vivono in un profilo versionato e ogni modifica produce una nuova versione documentata.',
    ],
    assumptions: [
      'I calcoli sono eseguiti interamente nel browser e non inviano dati a un server.',
      'Le fonti primarie sono il TUIR 2026, il TU-IVA 2026 e le circolari INPS 8/2026 e 14/2026.',
      'Le simulazioni sono indicative e non costituiscono consulenza fiscale, legale o contabile.',
    ],
    sourceIds: ['tuir-2026', 'tuiva-2026', 'inps-8-2026', 'inps-14-2026'],
  },

  '/calcolatore': {
    sections: [
      {
        heading: 'Come funziona il calcolo forfettario',
        paragraphs: [
          'Il calcolatore parte dai ricavi annui e applica il coefficiente di redditività della categoria ATECO scelta: il risultato è il reddito lordo forfettario. Per la categoria delle attività professionali, scientifiche e tecniche il coefficiente è 78%: con 50.000 € di ricavi il reddito lordo è 39.000 €.',
          "Sul reddito lordo vengono stimati i contributi INPS della cassa selezionata; l'imponibile è pari al reddito lordo meno i contributi. L'imposta sostitutiva è il 15% dell'imponibile, oppure il 5% per le nuove attività ammesse. Il netto stimato è dato da ricavi meno contributi e imposta: non sottrae i costi effettivi, perché il coefficiente ATECO li stima in modo forfettario.",
          'Esempio con i valori di questa simulazione: 50.000 € di ricavi, coefficiente 78%, Gestione Separata e aliquota ordinaria del 15%. Reddito lordo 39.000,00 €; contributi INPS 10.167,30 €; imponibile 28.832,70 €; imposta sostitutiva 4.324,91 €; netto stimato 35.507,80 €. Gli importi sono calcolati con il profilo 2026.1.',
        ],
      },
      {
        heading: 'Cosa inserire e quali limiti controllare',
        paragraphs: [
          'Il questionario in tre passaggi raccoglie i dati essenziali e mostra gli avvisi prima del riepilogo. Il calcolatore segnala i casi oltre soglia e, quando il regime non è applicabile, non permette di esportare il report PDF.',
        ],
        bullets: [
          'Ricavi o compensi annui e mesi di attività: il ragguaglio annuale dei ricavi è usato per valutare la soglia degli 85.000 €.',
          'Categoria ATECO: determina il coefficiente di redditività (per esempio 78% per le attività professionali, 40% per il commercio al dettaglio).',
          "Cassa INPS: Gestione Separata al 26,07%, oppure Artigiani e Commercianti con minimale, aliquota sull'eccedenza e massimale; per Artigiani e Commercianti puoi indicare l'anzianità al 31 dicembre 1995 e la riduzione del 35%.",
          'Contributi versati: se inserisci un importo maggiore di zero, il calcolatore usa quello al posto della stima della cassa.',
          "Nuova attività, spese per dipendenti e reddito da lavoro dipendente dell'anno precedente: il regime non è disponibile oltre 20.000 € di spese per dipendenti o 30.000 € di reddito da lavoro dipendente; superare 100.000 € di ricavi comporta l'uscita immediata, mentre oltre 85.000 € scatta l'uscita dall'anno successivo.",
        ],
      },
      {
        heading: 'Cosa non entra nella stima',
        paragraphs: [
          "La stima non considera IRAP, INAIL, cassa professionale, detrazioni personali, altri redditi, acconti e addizionali. I requisiti di accesso al regime e all'aliquota del 5% vanno verificati con un professionista.",
        ],
      },
    ],
    method: [
      "Il reddito lordo è ricavi × coefficiente ATECO dell'Allegato D del TUIR 2026. Su questo valore si applicano la stima dei contributi INPS e l'imposta sostitutiva; il netto risultante non sottrae i costi effettivi.",
    ],
    assumptions: [
      "Coefficienti di redditività dall'Allegato D del TUIR 2026.",
      'Imposta sostitutiva 15%, oppure 5% per le nuove attività ammesse.',
      'Contributi INPS stimati con il profilo 2026.1; il netto non sottrae i costi effettivi.',
      'Non include IRAP, INAIL, cassa professionale, detrazioni personali, acconti o addizionali.',
    ],
    sourceIds: ['tuir-2026', 'inps-8-2026', 'inps-14-2026'],
  },

  '/confronto': {
    sections: [
      {
        heading: 'Come viene costruito il confronto',
        paragraphs: [
          "Il confronto parte dagli stessi ricavi e dagli stessi costi reali per entrambi i regimi e applica la stessa gestione INPS. Per il forfettario calcola il reddito lordo con il coefficiente ATECO, i contributi sul reddito lordo, l'imposta sostitutiva al 15% o al 5% e sottrae i costi reali per confrontare il netto in cassa.",
          "Per il regime ordinario il reddito imponibile è dato da ricavi meno costi reali e contributi; sull'imponibile si applicano gli scaglioni IRPEF 2026 (23% fino a 28.000 €, 33% fino a 50.000 €, 43% oltre), la detrazione per redditi di lavoro autonomo dell'art. 13 TUIR 2026 e addizionali stimate con un'aliquota media del 2%. Il delta mostrato è la differenza di netto annuo tra i due regimi.",
          "Esempio: 50.000 € di ricavi, 10.000 € di costi reali, categoria professionale con coefficiente 78% e Gestione Separata. Il forfettario stima un netto di 25.507,80 €, l'ordinario 22.486,07 €: il forfettario risulta più conveniente di circa 3.021,72 € all'anno.",
        ],
      },
      {
        heading: 'Cosa non considera il confronto',
        paragraphs: [
          "È un confronto semplificato: non include IRAP, INAIL, cassa professionale, acconti, detrazioni ulteriori, addizionali regionali e comunali effettive né agevolazioni specifiche. La riduzione INPS del 35% viene applicata solo al forfettario, quando richiesta. L'aliquota media del 2% per le addizionali è un'approssimazione.",
          "Il forfettario non applica la rivalsa IVA sulle operazioni nazionali (art. 234 TUIR 2026): il confronto non calcola l'IVA. Oltre 100.000 € di ricavi il forfettario non è più disponibile e il confronto lo segnala; la soglia degli 85.000 €, che comporta l'uscita dall'anno successivo, va verificata con il calcolatore forfettario.",
        ],
      },
    ],
    method: [
      "Il confronto usa lo stesso profilo fiscale 2026.1 e la stessa gestione INPS per entrambi i regimi. Gli scaglioni IRPEF, la detrazione per lavoro autonomo e l'aliquota media delle addizionali sono quelli documentati nella pagina Informativa.",
    ],
    assumptions: [
      'Confronto a parità di ricavi e costi reali, con la stessa gestione INPS.',
      'IRPEF 2026 a scaglioni (23% / 33% / 43%), detrazione per lavoro autonomo art. 13 TUIR 2026 e addizionali stimate al 2%.',
      'Non include IRAP, INAIL, cassa previdenziale, acconti e detrazioni ulteriori.',
      'La riduzione INPS del 35% è applicata solo al forfettario quando selezionata.',
    ],
    sourceIds: ['tuir-2026', 'inps-8-2026', 'inps-14-2026'],
  },

  '/contributi': {
    sections: [
      {
        heading: 'Come si calcolano i contributi INPS 2026',
        paragraphs: [
          "La Gestione Separata applica un'aliquota del 26,07% sul reddito imponibile, fino al massimale di 122.295 €. Con un imponibile di 30.000 € il contributo annuo stimato è 7.821,00 €.",
          "Per Artigiani e Commercianti il contributo è composto da una quota fissa sul minimale di 18.808 € (4.521,36 € per gli Artigiani, 4.611,64 € per i Commercianti) e da una quota variabile sull'eccedenza: 24% per gli Artigiani e 24,48% per i Commercianti, con +1% oltre 56.224 €. Con un imponibile di 30.000 €: Artigiani 7.207,44 €, Commercianti 7.351,44 €. Il massimale è 93.707 € per chi aveva anzianità contributiva al 31 dicembre 1995 e 122.295 € negli altri casi.",
          "Con la riduzione del 35% per i forfettari con attività d'impresa, che va richiesta, il contributo fisso e quello variabile vengono ridotti della stessa quota. La stima è calcolata sul reddito imponibile indicato, non sui ricavi.",
        ],
      },
      {
        heading: 'Rate, riduzione e casi particolari',
        paragraphs: [
          'Per Artigiani e Commercianti il simulatore suddivide il contributo fisso in quattro rate (18 maggio, 20 agosto, 16 novembre 2026 e 16 febbraio 2027); il contributo variabile si versa con saldo e acconti. La Gestione Separata non ha rate fisse: si paga in percentuale sul reddito effettivo con saldo e acconti (giugno e novembre).',
          'Se scegli "Nessuna / cassa privata", il simulatore imposta i contributi INPS a zero: è il caso di chi non versa in una delle gestioni INPS considerate. La stima non include contributi pregressi, sanzioni, interessi o altre casse.',
        ],
      },
    ],
    method: [
      "La pagina applica le aliquote e i minimali del profilo 2026.1 al reddito imponibile che inserisci. Per Artigiani e Commercianti il contributo fisso è ripartito in quattro rate; il variabile dipende dall'eccedenza rispetto al minimale, fino al massimale.",
    ],
    assumptions: [
      'Aliquote, minimali e massimali provengono dal profilo 2026.1 e dalle circolari INPS 8/2026 e 14/2026.',
      'I contributi si applicano al reddito imponibile indicato, non ai ricavi.',
      "La riduzione del 35% spetta solo ai forfettari con attività d'impresa che l'hanno richiesta.",
      'Non include contributi pregressi, sanzioni, interessi o casse diverse da quelle simulate.',
    ],
    sourceIds: ['inps-8-2026', 'inps-14-2026', 'tuir-2026'],
  },

  '/quanto-fatturare': {
    sections: [
      {
        heading: 'Come funziona il calcolo inverso',
        paragraphs: [
          "Il simulatore parte dal netto mensile desiderato, lo moltiplica per 12 e cerca il fatturato annuo che, con il coefficiente ATECO, la cassa INPS e l'aliquota sostitutiva selezionati, lascia il netto obiettivo. È un calcolo inverso: invece di partire dai ricavi, si parte dall'obiettivo.",
          "Il netto stimato è dato da ricavi meno imposte e contributi e non sottrae i costi effettivi dell'attività: il coefficiente ATECO li stima forfettariamente. Per questo il fatturato necessario può sembrare più alto del netto che vuoi ottenere.",
          "Esempio: obiettivo di 2.000 € al mese (24.000 € all'anno), categoria professionale con coefficiente 78%, Gestione Separata e aliquota ordinaria del 15%. Servono circa 33.795 € di ricavi annui: la stima è di 2.923 € di imposte, 6.872 € di contributi e 7.435 € di costi forfettari.",
        ],
      },
      {
        heading: 'Quando il risultato non è applicabile',
        paragraphs: [
          "Se il fatturato necessario supera gli 85.000 €, il simulatore segnala che l'anno successivo uscirai dal regime forfettario; oltre 100.000 € segnala l'uscita immediata e la simulazione non è più considerata disponibile. In questi casi il risultato va letto come un'indicazione del fatto che l'obiettivo non è compatibile con il regime forfettario.",
          'La stima non considera costi effettivi, contributi pregressi, detrazioni extra, altri redditi, acconti o addizionali. Cambiare cassa, categoria ATECO o aliquota del 5% modifica il risultato: verifica sempre i requisiti con un professionista.',
        ],
      },
    ],
    method: [
      "Il calcolo inverso usa lo stesso impianto del calcolatore forfettario: coefficiente ATECO sul fatturato, contributi INPS calcolati sul reddito lordo e imposta sostitutiva sull'imponibile. Il risultato è il fatturato annuo che lascia il netto obiettivo, al lordo dei costi effettivi.",
    ],
    assumptions: [
      'Obiettivo annuo = netto mensile desiderato × 12.',
      'Stesso impianto del calcolatore forfettario: coefficiente ATECO, contributi INPS e imposta sostitutiva del 15% o del 5%.',
      'Il netto non sottrae i costi effettivi: il coefficiente ATECO li stima forfettariamente.',
      'Sopra 85.000 € o 100.000 € di ricavi il simulatore segnala i limiti del regime forfettario.',
    ],
    sourceIds: ['tuir-2026', 'inps-8-2026', 'inps-14-2026'],
  },

  '/pianificazione': {
    sections: [
      {
        heading: 'Come leggere la proiezione',
        paragraphs: [
          "Inserisci i ricavi previsti per ciascun mese dell'anno: la pagina somma i valori in una proiezione cumulata e confronta il totale con le due soglie del regime forfettario 2026. Il limite di permanenza è 85.000 € di ricavi: superarlo comporta l'uscita dal regime dall'anno successivo. Il limite di uscita immediata è 100.000 €: superarlo comporta l'uscita dal regime nell'anno in corso.",
          'Gli avvisi distinguono i due casi: oltre 85.000 € compare un avviso di attenzione, oltre 100.000 € un avviso critico. La proiezione non calcola imposta sostitutiva, contributi o netto: serve a monitorare i ricavi mese per mese e a capire quando avvicinarsi alle soglie.',
          'Esempio: 7.000 € al mese per dodici mesi danno 84.000 € di ricavi, sotto il limite di permanenza; 7.100 € al mese danno 85.200 €, oltre gli 85.000 €; 8.400 € al mese danno 100.800 €, oltre il limite di uscita immediata.',
        ],
      },
      {
        heading: 'Limiti e uso pratico',
        paragraphs: [
          "La somma cumulata non ragguaglia i mesi di attività: se l'attività è iniziata in corso d'anno o hai ricavi distribuiti in modo irregolare, verifica la soglia degli 85.000 € con il calcolatore forfettario, che ragguaglia i ricavi in base ai mesi di attività.",
          'La pagina non conosce incassi futuri, note di credito o situazioni particolari: inserisci i valori che vuoi monitorare e aggiorna la previsione quando hai dati più affidabili. Le soglie sono tratte dal TUIR 2026 e restano indicative rispetto alla tua situazione specifica.',
        ],
      },
    ],
    method: [
      'La proiezione somma i ricavi mensili inseriti e li confronta con le soglie del regime forfettario 2026. Non applica coefficienti, imposte o contributi: serve solo a monitorare il cumulato annuo.',
    ],
    assumptions: [
      'La proiezione somma i ricavi mensili inseriti senza ragguaglio dei mesi di attività.',
      "Soglie del regime forfettario 2026: 85.000 € per la permanenza e 100.000 € per l'uscita immediata (artt. 232-243 TUIR 2026).",
      'La pagina non calcola imposta sostitutiva, contributi o netto: usa il calcolatore forfettario per la stima completa.',
      'I valori sono indicativi e non sostituiscono la consulenza di un professionista.',
    ],
    sourceIds: ['tuir-2026'],
  },

  '/preventivo': {
    sections: [
      {
        heading: 'Cosa puoi fare con il preventivatore',
        paragraphs: [
          "Il preventivatore permette di compilare i dati del fornitore e del cliente, l'oggetto, il numero e la data del documento, una o più voci con descrizione, quantità e prezzo unitario, lo sconto percentuale, il trattamento IVA (nessuna IVA, 10% o 22%), le condizioni di pagamento, le note e un eventuale logo. L'anteprima A4 si aggiorna mentre scrivi e gestisce automaticamente la paginazione dei documenti lunghi.",
          "Quando il preventivo è pronto puoi esportarlo in PDF con un clic: l'export avviene interamente nel browser, senza account e senza inviare i dati a un server. Il PDF riproduce le pagine A4 dell'anteprima.",
        ],
      },
      {
        heading: 'Dove restano i dati e come funziona la bozza',
        paragraphs: [
          "La bozza viene salvata automaticamente nel localStorage del browser con un breve ritardo dopo ogni modifica e resta sul dispositivo finché non la cancelli. Può contenere dati personali o aziendali (nominativi, indirizzi, email, partita IVA, IBAN, note e logo): su un dispositivo condiviso è consigliabile cancellare i dati del sito al termine dell'uso.",
          "La pagina non richiede registrazione e non invia i dati inseriti a nessun server. Per il dettaglio su storage, privacy e diritti dell'utente consulta la pagina Informativa.",
        ],
      },
      {
        heading: 'IVA e limiti del documento',
        paragraphs: [
          "Il preventivo è un documento economico e non una fattura. Per il regime forfettario ricorda che non si applica la rivalsa IVA sulle operazioni nazionali (art. 234 TUIR 2026): quando scegli \"Nessuna IVA\" puoi indicare il motivo dell'esenzione o dell'operazione. Per l'emissione della fattura valgono gli obblighi del TU-IVA 2026, inclusa la fatturazione elettronica.",
          'Controlla sempre importi, dati anagrafici e trattamento IVA prima di inviare il documento a un cliente: EasyPIVA non svolge funzione di consulenza fiscale o legale.',
        ],
      },
    ],
    method: [
      'Il preventivatore compone un documento economico con anteprima A4 e paginazione nel browser. Imponibile, sconto percentuale, IVA e totale sono calcolati lato client; la bozza è conservata nel localStorage del dispositivo.',
    ],
    assumptions: [
      'Il preventivo è un documento economico, non una fattura né una parcella.',
      'Imponibile, sconto percentuale, IVA e totale sono calcolati nel browser e mostrati con arrotondamento ai centesimi.',
      'La bozza e il logo restano nel localStorage del dispositivo; nessun dato viene inviato a un server.',
      "Per l'emissione della fattura valgono gli obblighi del TU-IVA 2026, inclusa la fatturazione elettronica.",
    ],
    sourceIds: ['tuiva-2026', 'tuir-2026'],
  },

  '/informativa': {
    sections: [
      {
        heading: 'Come vengono riviste le assunzioni',
        paragraphs: [
          "Le aliquote, le soglie, i coefficienti ATECO, i minimali e i massimali usati dai calcolatori sono raccolti nel profilo fiscale 2026.1, in vigore dal 1° gennaio 2026 e rivisto il 25 ottobre 2026. Il profilo è versionato: ogni modifica produce una nuova versione e viene registrata nello storico delle assunzioni, così ogni stima resta ricondotta all'insieme di regole che l'ha prodotta.",
          'Il profilo completo è pubblicato come JSON e il suo checksum è mostrato in questa pagina. Le fonti primarie sono il TUIR 2026 (D.Lgs. 117/2026), il TU-IVA 2026 (D.Lgs. 10/2026) e le circolari INPS 8/2026 e 14/2026; i collegamenti sono raccolti qui sotto e nella sezione Fonti normative 2026.',
          'Le assunzioni vengono riviste quando cambiano norme o circolari: le modifiche a codice, test, storico e copy pubblica vengono coordinate prima del rilascio. I calcolatori fiscali non salvano i dati inseriti.',
        ],
      },
      {
        heading: 'Revisione editoriale e manutenzione',
        paragraphs: [
          'EasyPIVA è un progetto open source ideato e mantenuto da Michael Gasperini (Mikesoft), che cura il codice, le assunzioni fiscali documentate e la revisione editoriale dei contenuti. I contenuti vengono rivisti in occasione degli aggiornamenti normativi e dei rilasci; eventuali segnalazioni con fonti primarie verificabili possono essere aperte nel repository GitHub.',
          "Ultima revisione dei contenuti: 17 dicembre 2026. Le informazioni su questa pagina e le simulazioni dell'app hanno finalità informative e indicative: non costituiscono consulenza fiscale, legale o contabile e non sostituiscono il parere di un commercialista o di un consulente del lavoro abilitato.",
        ],
      },
    ],
    method: [
      'Questa pagina descrive il metodo, le fonti e i limiti delle simulazioni; il blocco riepiloga i riferimenti usati dai calcolatori. Le assunzioni fiscali sono centralizzate nel profilo 2026.1 e ogni modifica incrementa la versione.',
    ],
    assumptions: [
      'Le assunzioni fiscali in uso sono quelle del profilo 2026.1, in vigore dal 1° gennaio 2026.',
      'Il profilo è versionato e accompagnato da checksum e storico delle modifiche.',
      'Le fonti primarie sono TUIR 2026, TU-IVA 2026 e circolari INPS 8/2026 e 14/2026.',
      'Le simulazioni sono indicative e non costituiscono consulenza fiscale.',
    ],
    sourceIds: ['tuir-2026', 'tuiva-2026', 'inps-8-2026', 'inps-14-2026'],
  },
};

export function getRouteGuide(path: RoutePath): RouteGuide {
  return ROUTE_GUIDES[path];
}

export function guideText(path: RoutePath): string {
  const guide = ROUTE_GUIDES[path];
  return [
    ...guide.sections.flatMap((section) => [
      section.heading,
      ...section.paragraphs,
      ...(section.bullets ?? []),
    ]),
    ...guide.method,
    ...guide.assumptions,
  ].join(' ');
}
