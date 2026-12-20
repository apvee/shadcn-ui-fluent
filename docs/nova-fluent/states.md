# Stati e aspetto di Nova Fluent

La revisione successiva a `4cb6158` usa il tema installato di Microsoft Fluent UI React 9.75.3 e il comportamento di `main` a `3687075` come riferimenti. Il registry applica gli stati alle UI Base Nova attraverso CSS, con le [classi Fluent](../../README.md#fluent-classes) per le scelte di presentazione. I 64 file dei controlli, `cn()`, i provider e il lockfile restano invariati.

## Seconda revisione del playground

Dopo `f6a41a7` abbiamo verificato nove casi su Chromium, Firefox e WebKit. Tutte le 27 esecuzioni sono passate. Le prove misurano in chiaro e scuro il colore durante la pressione del mouse e dopo il rilascio, quando il menu è aperto o la pagina corrente è selezionata.

- Calendar usa gli stati Subtle sulle frecce. Message Scroller usa quelli Secondary sul pulsante di scorrimento. Le sei varianti di Button distinguono la pressione tramite sfondo, bordo o testo.
- Navigation Menu, Menubar e Pagination distinguono hover, pressione e selezione. Quando il menu apre il popup alla pressione, il browser può mantenere lo stato `:active` sulla barra. La regola include anche questo caso.
- Nelle Tabs Line orizzontali lo spazio misurato fra testo e indicatore passa da 0,5 a 9,5 px nell’esempio del playground in Chromium. La variante standard mantiene i suoi 32 px.
- Toast e Sonner hanno lo stesso raggio di Alert, 8 px nel playground. Tooltip usa la superficie del provider e supporta [`fluent-tooltip-inverted`](../../playground/src/demos/local/extras/tooltip.tsx) anche sulla freccia.

## Scelte di implementazione

- [Azioni](../../theme/scripts/actions.ts). Il cursore segue l’azione disponibile. Campi editabili, elementi disabilitati e trascinamento mantengono il proprio comportamento. Menu, Command, Select e Combobox distinguono evidenziazione, pressione e selezione. I valori `false` serializzati da Command non indicano una selezione. Toggle, Toggle Group, frecce di Carousel e Tabs usano i colori dei relativi stati.
- [Superfici](../../theme/scripts/surfaces.ts). Alert informativo usa la superficie neutra di MessageBar. Successo, avviso ed errore usano sfondo, bordo e icona semantici. Le card navigabili rispondono al link. La selezione segue la checkbox marcata. Il bordo è disegnato sopra il contenuto per non spostarlo. La superficie di Table rimane sul contenitore di scorrimento. Nel playground intestazioni e righe condividono la stessa altezza di base, 45 px in Medium, 35 px in Small e 24 px in Extra small, divisore incluso. I pulsanti di ordinamento occupano l’altezza interna. I raggi della card sono rispettivamente 12, 8 e 4 px. I contenuti possono aumentare l’altezza.
- [Controlli](../../theme/scripts/controls.ts). Il colore della scrollbar segue `colorScrollbarOverlay`. Sono stati rivisti i bordi di Questionnaire, i cerchi di Slider, la pista e il cursore di Switch. Progress mantiene arrotondata l’estremità intermedia e in modalità indeterminata segue la direzione del testo. Spinner anima l’arco del tracciato SVG di Nova. Con movimento ridotto Progress pulsa sul posto e Spinner conserva la rotazione semplificata.
- [Composizione](../../theme/scripts/nova.ts). Drawer e Sheet usano lo sfondo di Dialog. L’indicatore della Sidebar si trova sul lato iniziale esterno, anche in RTL. Il bordo completo e arrotondato di Input Group con sottolineatura compare in caso di errore.
- [Classi](../../theme/scripts/appearances.ts). Toast e Sonner accettano `fluent-toast-inverted` per singola notifica. Il contenitore `fluent-typography` applica la [mappa semantica](../../README.md#typography) ai suoi discendenti. I 17 ruoli di `typographyStyles` si possono applicare anche singolarmente. Le utilità per stati, superfici, collegamenti e focus sono disponibili anche nelle composizioni dell’app.

## Verifiche

Typecheck e build con base `/shadcn-ui-fluent/` sono riusciti. **308 test superati, nessuno saltato**. Il totale comprende 97 test di base, 192 nel playground Chromium, 9 di parità e provider, 6 di migrazione e 4 consumer. Le ripetizioni su altri motori sono conteggiate a parte.

| Motore | Stati e geometrie | Combinazioni di personalizzazioni | Test consumer |
|---|---:|---:|---:|
| Chromium | 68/68 | 8/8 | 3/3 |
| Firefox | 68/68 | 8/8 | 3/3 |
| WebKit | 68/68 | 8/8 | 3/3 |

Ogni combinazione confronta 23 personalizzazioni con Nova in Document e Section, modalità chiara e scura, a 390 e 980 px. Nella seconda revisione abbiamo ripetuto i 68 test di stati e geometrie sui tre motori. Per le personalizzazioni e i test consumer, i risultati di Firefox e WebKit risalgono a `f6a41a7`. Il controllo da tastiera in WebKit su macOS usa Opzione+Tab per includere i pulsanti.

Il controllo dei [token](../../scripts/token-browser.test.mjs) ha trovato 137 variabili native referenziate dal CSS generato, tutte presenti in Web Light e Teams Dark. I test nel browser verificano anche sostituzioni locali, provider annidati, portali e cambio del brand. Le quattro animazioni sono presenti una sola volta dopo tre installazioni successive con e senza Prettier.

Per ripetere le verifiche usare i [comandi di progetto](../../CONTRIBUTING.md) e la [procedura per i tre motori](hardening.md#1-cascata-css-e-interazione-nei-tre-motori), aggiungendo `scripts/*-states.test.ts` alla selezione di file di layout. Per Firefox su macOS è stata usata la copia locale con directory dati dedicata descritta nella procedura.

Il confronto visivo in Chromium produce `dist/validation/catalog/index.html` con 194 coppie di immagini per 68 voci in chiaro e scuro. Gli scarti maggiori rispetto a v0.9.0 riguardano Typography (19,30% dei pixel in scuro e 19,06% in chiaro), Tooltip invertito (15,46% in chiaro) e Progress (12,04% in scuro). Gli stati vengono verificati separatamente tramite interazioni e valori CSS calcolati.

Il tooltip predefinito scambia esattamente i colori di sfondo e testo rispetto a v0.9.0. Il [test di parità](../../scripts/parity.test.mjs) verifica entrambi i colori e registra lo scarto in `catalog.json` sotto `defaultAppearance` (57,98% in chiaro e 46,58% in scuro). Per il confronto visivo a parità di aspetto usa la variante invertita, con la stessa soglia del resto del catalogo.

## Peso del CSS

Byte gzip misurati da `pnpm test:fluent-consumer` sulle stesse [sei scansioni](../../scripts/fixtures/nova-fluent/measure.mjs) del rapporto precedente.

| Scansione | Nova | v0.9.0 | Dopo la revisione | Differenza da Nova |
|---|---:|---:|---:|---:|
| Nessuna UI | 2408 | 24250 | 11538 | +9130 |
| Button | 4207 | 26101 | 13300 | +9093 |
| Sei UI | 6586 | 28554 | 15796 | +9210 |
| Form | 8782 | 30731 | 18192 | +9410 |
| Scadenze | 8979 | 30826 | 18348 | +9369 |
| Catalogo | 30826 | 52779 | 41413 | +10587 |

Il catalogo aggiunge 504 byte gzip rispetto a `f6a41a7` e 4.460 byte rispetto alla [misura iniziale](results.md#peso). Lo scarto rispetto a Base Nova supera di 7.587 byte l’obiettivo indicativo di 3.000 byte. Una parte importante del costo esiste già nella scansione senza UI, perché le regole automatiche degli stati sono incluse nel tema anche se la pagina usa pochi controlli. Renderle opzionali richiederebbe di aggiungere classi nelle applicazioni anche per ottenere i normali stati dei pulsanti.
