# Base Fluent · Piano di implementazione

**Stato** — Piano aggiornato dopo la revisione finale di `14eb354`. Implementazione da avviare. Gli incrementi preliminari richiedono prove riproducibili su casi minimi. Le verifiche di rilascio si eseguono sugli artefatti definitivi. I risultati già citati riguardano il prodotto attuale o prototipi isolati. Percorsi futuri e namespace `@fluent` restano da realizzare.

**Obiettivo** — Distribuire esclusivamente tramite registry shadcn 64 componenti React modificabili, derivati da shadcn Base e stilizzati con Tailwind CSS 4 secondo Fluent UI 9. L'applicazione installa i sorgenti e monta il provider adatto. Il generatore rimane uno strumento privato di sviluppo.

**Prima fase · Migrazione architetturale** — I 12 incrementi puntano a conservare la qualità visiva della versione pubblicata su `main` (tema `0.9.0`, commit `36870754c8da05238bc986f94c9cc7a704b85cce`). Fluent UI 9 resta il design system di riferimento. La prima versione non richiede una corrispondenza pixel per pixel. Il [perfezionamento dei singoli controlli](#perfezionamento-dei-singoli-controlli) è rinviato alla fase successiva.

[Regole di lavoro](#regole-di-lavoro) · [Decisioni](#decisioni) · [Sequenza](#sequenza-di-consegna) · [React 18](#compatibilità-con-react-18) · [Generatore](#generatore) · [Distribuzione](#distribuzione) · [Foundation](#foundation) · [64 componenti](#catalogo-dei-64-componenti) · [Terze parti](#controlli-di-terze-parti) · [Playground](#playground-base-fluent) · [Rilascio](#verifiche-e-rilascio)

## Regole di lavoro

Le regole di [AGENTS.md](../AGENTS.md) si applicano a tutti i 12 incrementi.

### 1. Think Before Coding
- State assumptions explicitly; ask when requirements or tradeoffs are ambiguous.
- Flag simpler alternatives or push back before writing code if warranted.

### 2. Simplicity First
- Implement the minimum change that solves the request.
- Avoid speculative abstractions, extra flags, or defensive scaffolding for impossible states.

### 3. Surgical Changes
- Limit edits to files and lines tied directly to the task.
- Match local conventions; remove unused imports/variables introduced by your edits without refactoring unrelated code.

### 4. Goal-Driven Execution
- Define concrete verification criteria up front (tests, commands, expected outputs).
- For multi-step work, outline brief steps with checks and iterate until verified.

## Decisioni

| Ambito | Contratto per la prima versione |
|---|---|
| Distribuzione | Un endpoint di registry, un item per UI e due collezioni obbligatorie in v1, `@fluent/react18` per i 62 controlli compatibili e `@fluent/all` per tutti i 64. Nessun pacchetto npm proprietario, import CSS proprietario manuale o installazione preliminare della Foundation. |
| Installazione | Progetto shadcn Base inizializzato con i [prerequisiti CSS](#prerequisiti-css-del-consumer) e il namespace configurato. Ogni UI dipende da `@fluent/foundation` e dai propri item interni qualificati. Il consumer sceglie e monta Document o Section. |
| Foundation | Item `registry:lib` con quattro sorgenti, `cssVars.theme` e `css`. Microsoft fornisce i valori runtime. La Foundation espone la semantica shadcn, lo scope e il minimo indispensabile per l'interoperabilità. |
| Ambienti | Collaudare la Foundation, entrambi i provider e i [62 controlli previsti per React 18](#compatibilità-con-react-18) su React 18 e 19. Verificare l'intero catalogo con `@fluent/all` su React 19. Dichiarare per item i requisiti aggiuntivi delle dipendenze esterne. Nessun vincolo di installazione, build, test o rilascio legato a SPFx o ad altri ambienti di hosting. |
| Provider | Document gestisce un documento e supporta SSR e hydration. Section monta i figli sul client e gestisce il tema locale e la destinazione dei portali Base UI. L'isolamento completo del CSS è un'integrazione avanzata facoltativa. Preservare `radius-tokens.ts` invariato e applicarlo per ultimo in entrambi. |
| Qualità visiva | Confrontare i controlli con la resa Fluent di `main`. Accettare piccoli scostamenti motivati di spaziatura, ombre o proporzioni se restano coerenti gerarchia, densità e leggibilità degli stati. Correggere sempre regressioni di accessibilità, comportamento e compatibilità, anche se presenti nel riferimento. |
| Sorgenti | Usare Base originale per impostazione predefinita. Consentire eccezioni locali minime per vincoli visivi, accessibilità e compatibilità React dimostrati. Preservare API, primitive, slot, composizione e default. Nessuna nuova prop pubblica prevista. |
| Stile | Style Map nativa shadcn, classi statiche e variabili Microsoft dirette. Nessuna riscrittura AST proprietaria o dipendenza runtime dal generatore. Zero utility pubbliche obbligatorie salvo necessità di accessibilità dimostrate. I 17 ruoli tipografici restano separati e facoltativi per il consumer. |
| Interoperabilità | Mantenere `base-nova` nella configurazione di riferimento. Garantire la disponibilità dei ruoli nello scope. Verificare separatamente il markup esterno, gli alias del consumer e le dipendenze omonime. |
| Playground | Vite e React, unicamente Base Fluent. Installare dal registry costruito. Tenere Nova e i confronti Microsoft nelle prove interne. |

### Organizzazione proposta

Un solo flusso di generazione alimenta gli item, la documentazione e i controlli di coerenza. Evitare elenchi di componenti mantenuti in parallelo.

| Input o percorso futuro | Responsabilità |
|---|---|
| [`registry/upstream.json`](../registry/upstream.json) e cache verificata | Versionare provenienza, checksum e strumenti. Ricostruire la cache locale di Base, Nova e licenze alla prima preparazione. Riutilizzarla nelle build successive senza includerla in Git. |
| `registry/foundation/providers/` | Document, Section, `theme-mode.ts` e `radius-tokens.ts`. Generare le proprietà CSS degli item direttamente dai dati necessari. |
| `registry/base/ui/` | Sole eccezioni, con hash e motivazione nel manifesto di generazione. Nessuna seconda copia integrale di Base. |
| `registry/styles/fluent/` | Mappe native organizzate per componente o gruppo coeso. Estrarre frammenti condivisi solo dopo aver verificato duplicazioni stabili. |
| `registry/base-fluent/ui/` e `registry/hooks/` | TSX generati e hook necessari, inizialmente `use-mobile.ts`. Versionare i sorgenti degli hook mantenuti a mano. Generare i TSX in fase di build e versionarli solo se serve la revisione diretta delle differenze o la distribuzione dal repository. |
| `scripts/` | Riutilizzare la pipeline esistente con sincronizzazione esplicita, generazione selettiva o completa e controllo senza scritture. Evitare un comando e un generatore per ogni sottosistema. |
| `registry.json` e `dist/registry/` | Manifesto generato dal grafo verificato e JSON pubblicabili prodotti dalla CLI. Il playground legge i metadati da questo catalogo. Escludere `dist/` dal controllo versione. |
| `playground/` e `scripts/fixtures/` | Versionare demo, documentazione e prove. Ricostruire le UI installate del playground durante la preparazione, evitando di mantenere in Git una seconda copia dei 64 controlli. |

## Sequenza di consegna

**P0** blocca l'avvio della migrazione dei componenti. Si possono eseguire le prove necessarie per chiuderlo. **P1** va risolto prima della fase che ne dipende. **P2** indica un miglioramento consigliato, **P3** un'ottimizzazione facoltativa. Conservare il prodotto precedente per confronto e ripristino in ambienti separati. Ogni incremento richiede esiti ripetibili prima di procedere.

| Fatto | Incremento | Condizione per procedere |
|---|---|---|
| [ ] | 01 · Provenienza e baseline | 64 input verificati, grafo, API, riferimento visivo di `main`, difetti iniziali e misure riproducibili |
| [ ] | 02 · Compatibilità e accessibilità | Contratto React 18 definito e casi minimi di ref, selezione, focus e portali dimostrati in isolamento |
| [ ] | 03 · Generatore e limiti dei marker | Parità Nova 64/64, output deterministico e posizioni fuori mappa identificate per componente |
| [ ] | 04 · Installazione verticale | CLI reale su tre layout, CSS standard, provider e controllo campione, reinstallazione, conflitti e percorso di pubblicazione verificati in locale |
| [ ] | 05 · Foundation e provider | Contratto CSS minimo, contrasto, focus, SSR di Document, montaggio client di Section e portali verificati senza typography |
| [ ] | 06 · Otto pilota | 8 UI installabili e accessibili, incluse Calendar e Combobox, primo blocco esterno limitato ai pilota e prova con due root React. React 18 verificato per 8 controlli su 62 |
| [ ] | 07 · Primitive e form | Altre 22 UI, 30 totali, inclusa la verifica di InputOTP. React 18 verificato per 30 controlli su 62 |
| [ ] | 08 · Overlay e feedback | Altre 12 UI, 42 totali, con prove di portali, navigazione da tastiera e Sonner. React 18 verificato per 42 controlli su 62 |
| [ ] | 09 · Layout, navigazione e dati | Altre 15 UI, 57 totali, temi annidati e layout complessi verificati. React 18 verificato per 57 controlli su 62 |
| [ ] | 10 · AI e catalogo completo | Ultime 7 UI, di cui 5 anche per React 18. Collaudati `@fluent/react18` con 62 UI, `@fluent/all` con 64 UI, interoperabilità ed estensione typography separata |
| [ ] | 11 · Playground e transizione | Sito Fluent installato dal registry, artefatto Pages completo, migrazione e ritiro dei vecchi percorsi provati in ambiente isolato |
| [ ] | 12 · Accettazione e rilascio | Matrice completa, misure, aggiornamento e ripristino superati prima del ritiro definitivo |

### Incremento 01 · Provenienza e baseline

- [ ] Bloccare `c666d3cf934de461faf5ebfb24717cf06ab3bbd5`. Verificare SHA-256 dell'archivio, documentare cosa viene sottoposto a hash per `registrySha256` e `schemaSha256` e conservare licenze e attribuzioni. Estrarre `apps/v4/registry/bases/base/ui`, metadati, hook e `style-nova.css`. Fallire per file mancanti o duplicati.
- [ ] Fissare Node 22.20.0, pnpm 10.33.4, shadcn 4.24.1, `@shadcn/registry` 0.3.1, Tailwind 4.3.5, Base UI 1.9.0, Fluent React 9.75.3, React Theme 9.2.3 e React 19.2.3. Affiancare React e React DOM 18.3.1 con i relativi tipi. Usare `latest` in una prova separata. Provare gli aggiornamenti di Base UI e degli altri strumenti indipendentemente dalla migrazione.
- [ ] Inventariare i 64 input e verificare la baseline contro gli [hash Nova installati](../playground/src/demos/registry-install.json). Registrare export, tipi, default CVA, ref, slot, attributi, composizioni `render`, dipendenze e classi esterne ai marker. Distinguere comportamento upstream da difetti da correggere.
- [ ] Ricostruire il grafo dagli import e confrontarlo con i metadati upstream. Nella revisione risultano 32 archi locali diretti incluso `use-mobile` e 14 dipendenze dirette da Button. Verificare anche la risoluzione di `cn` e i relativi merge con le versioni della CLI e del consumer.
- [ ] Acquisire le schermate del playground di `main` alla revisione fissata, con lo stile Fluent attivo. Registrare tema, dimensioni della finestra, contenuti e stati per ripetere il confronto nelle stesse condizioni. Per gli stati assenti dalle demo usare lo stesso esempio nei due ambienti. Mantenere il riferimento fisso durante la migrazione.
- [ ] Usare Nova per verificare API e comportamento. Tenere separate le misure tecniche della revisione `14eb354` dal riferimento visivo di `main`. Fissare i riferimenti per gli [scenari di misura](#misure-e-limiti). Censire per comportamento gli [otto fogli e i 15 modificatori](#ritiro-degli-otto-fogli-di-override).
- [ ] Eseguire e registrare `pnpm test`, `pnpm build:registry`, `pnpm test:parity`, `pnpm test:fluent-consumer` e `pnpm test:fluent-upgrade` sulla baseline isolata. Conservare revisione, lockfile e artefatti precedenti. I test parziali della revisione non sostituiscono questa esecuzione.

### Incremento 02 · Compatibilità e accessibilità

#### Compatibilità con React 18

**La prima versione deve offrire `@fluent/react18` con tutti i controlli compatibili con React 18.** Per la revisione fissata l'obiettivo è di **62 UI su 64**, oltre alla Foundation, a entrambi i provider e alle dipendenze transitive. Usare React e React DOM 18.3.1 con i relativi tipi per il collaudo.

La verifica preliminare delle dipendenze ha rilevato un vincolo React 19 in `@shadcn/react@0.3.1`, usato solo da **MessageScroller** e **Questionnaire**. Questi due item restano disponibili singolarmente e in `@fluent/all` su React 19. Per gli altri 62 l'analisi dei peer indica compatibilità potenziale. La conferma richiede le prove sui sorgenti installati.

| Incremento | UI da collaudare anche su React 18 | Nuove UI | Totale progressivo |
|---|---|---:|---:|
| 06 | Tutti i pilota | 8 | 8 |
| 07 | Tutte le primitive e i form | 22 | 30 |
| 08 | Tutti gli overlay e i controlli di feedback | 12 | 42 |
| 09 | Tutti i controlli di layout, navigazione e dati | 15 | 57 |
| 10 | Attachment, Bubble, CodeBlock, Message, Trace | 5 | 62 |

Nel [catalogo](#catalogo-dei-64-componenti) ogni scheda indica la versione React richiesta. I [23 controlli della CI](#test-e-ci) costituiscono soltanto la selezione per le regressioni frequenti.

**Criterio di rilascio.** Nell'incremento 02 riprodurre i casi minimi. Negli incrementi 06–10 collaudare progressivamente ciascun item previsto per React 18 in isolamento. Nell'incremento 10 installare anche l'intera collezione in un consumer React 18 pulito. Richiedere installazione senza forzature, typecheck, build e prove di comportamento e accessibilità applicabili. Un'incompatibilità in uno dei 62 controlli o nelle sue dipendenze blocca il rilascio fino alla correzione. Evitare esclusioni silenziose.

Registrare nel manifesto la compatibilità per item e ricavare dal grafo i requisiti transitivi. Generare da questi dati le due collezioni, le prove e le indicazioni del playground. A ogni aggiornamento riesaminare tutti gli item, inclusi quelli esclusi, e aggiornare la raccolta con ogni controllo che supera il collaudo React 18.

#### Prove minime di compatibilità

| Priorità e riscontro della revisione | Prova minima richiesta e decisione |
|---|---|
| P0 · In React 18 i ref di Button e Input non raggiungevano il DOM. In React 19 sì. | Verificare i ref pubblici e quelli passati da `render` lungo tutta la catena, inclusi InputGroup e trigger. Provare [`forwardRef`](https://react.dev/reference/react/forwardRef) soltanto nei wrapper interessati. Conservare tipi e composizione in entrambe le versioni. |
| P0 · In React 18 la Combobox standard duplicava un ID e la scelta Sales lasciava il campo vuoto. La composizione [ProjectCombobox](../playground/src/ProjectCombobox.tsx) funzionava. | Usare la composizione come controllo di confronto. Provare il percorso standard con ID univoci, label, selezione visibile, cancellazione e tastiera. Verificare sia input nativo sia composizione con wrapper. |
| P0 · Calendar aggiornava `data-focused` con Freccia destra senza spostare `document.activeElement` su entrambe le versioni. | Controllare il ref di `CalendarDayButton` fino al Button effettivo. Riprodurre il passaggio 1 → 2 febbraio 2026, anche con cambio mese, frecce e ritorno del focus. Richiedere coerenza tra focus DOM e giorno indicato. |
| P0 · Un FluentProvider annidato produceva trigger `#123456` e popup `#0f6cbd`. La destinazione del portale manteneva il tema esterno. | Definire come percorso supportato una Section dedicata al sottoalbero con overlay a tema diverso o un container locale esplicito già supportato. Dimostrare corrispondenza tra trigger e popup. Documentare il limite del solo provider Microsoft annidato. |
| P1 entro l’incremento 10 · `@shadcn/react@0.3.1` dichiara React opzionale `>=19`. Su React 18.3.1 npm ha restituito `ERESOLVE` per MessageScroller e Questionnaire. | Tenere questa dipendenza nei soli item interessati. Verificare che `@fluent/react18` si installi su React 18 senza `--force` o `--legacy-peer-deps`. Documentare i requisiti dei due item e collaudare `@fluent/all` su React 19. |

- [ ] Preparare un consumer React 18 pulito e riprodurre i casi minimi con i sorgenti disponibili. Negli incrementi 06–10 verificare progressivamente tipi, ref, peer e dipendenze transitive degli item installati. Nei 62 item destinati a React 18 escludere API riservate a React 19 e controllare la presenza di una sola copia di React nel bundle.
- [ ] Provare due root React 18 indipendenti, entrambe le sequenze di smontaggio e un host con tema opposto. Usare una fixture browser generica per controllare tema, destinazione dei portali e ritorno del focus. Tenere separata la [prova avanzata di isolamento CSS](#isolamento-css-avanzato).
- [ ] Chiudere i P0 con casi riproducibili e soluzioni dimostrate in isolamento. Ripetere i casi sugli item emessi negli incrementi 06–10.

#### Contratto delle API e di className

Preservare export, tipi, varianti, default e comportamento effettivo di shadcn Base. Verificare separatamente le funzionalità della primitiva sottostante. Nella prova TypeScript e di rendering React 19 sui wrapper Nova, Button, Checkbox, Switch e Separator accettavano una callback `className` nei tipi senza eseguirla. Il Button Base UI la eseguiva. Badge e Input accettavano solo la stringa nei tipi provati.

- [ ] P1 · A partire dai pilota provare stringhe e callback dove ammesse dai tipi. Verificare il risultato dopo CVA, `cn` e `mergeProps`, anche con `render`. Documentare nella API Reference i limiti ereditati. Correggere localmente le callback necessarie a composizioni reali, evitando un helper runtime generalizzato. Bloccare eventuali regressioni rispetto alle composizioni funzionanti.

## Generatore

### Incremento 03 · Generatore e limiti dei marker

1. Rigenerare Nova dai 64 Base con [le API shadcn](https://ui.shadcn.com/docs/registry/api-reference). Confrontare prima l'output della trasformazione, poi il risultato installato. Separare formattazione, direttive client, alias, icone, font, menu e RTL applicati dalla CLI dalle differenze comportamentali. Nella revisione i 64 confronti dopo normalizzazione hanno dato esito positivo. Conservare anche hash degli output esatti per la riproducibilità.
2. Usare `transformStyle` da `shadcn/utils` con la mappa nativa dei marker. Usare `createStyleMap` per leggere gli stili CSS shadcn con `@apply`, incluso Nova. Per Fluent preferire mappe dirette se evitano parsing o perdita d'informazione. Evitare un linguaggio intermedio. Una definizione CSS per marker, varianti Tailwind complete dentro `@apply`. Più selettori, pseudo-classi CSS e definizioni ripetute non preservano automaticamente la semantica della cascata.
3. Inventariare in sola lettura ogni occorrenza, contesto e classe esterna. Distinguere le utility che producono dichiarazioni dai riferimenti strutturali come `group`, `group/button` e `peer`. Per questi ultimi verificare l'effetto sulle varianti dipendenti, senza richiedere una regola CSS autonoma. Fallire per marker sconosciuti, residui inattesi dopo la CLI, utility necessarie assenti dal CSS compilato, token inesistenti e cambiamenti API non approvati.
4. Usare l'originale finché una prova dimostra la necessità di una copia. Per motivi visivi ammettere una copia solo se la mappa nativa lascia una regressione significativa rispetto a `main`. Evitare copie, alias, utility o override dedicati a differenze estetiche marginali. Spostare solo i gruppi visivi incompatibili in marker riconosciuti. Per stringhe non visitate preferire classi statiche nella copia o un'espressione supportata verificata. Per difetti funzionali registrare la modifica minima separatamente dallo stile. Allegare hash, motivazione, diff, test, marker aggiunti e condizione per tornare all'originale.
5. Confrontare due generazioni complete byte per byte dopo formattazione, poi generazione singola e completa. Verificare che il controllo `--check` rilevi divergenze senza scrivere. Ispezionare gli import finali in un consumer isolato senza dipendenze dal workspace o dal generatore.

#### Casi da verificare nella trasformazione

| Evidenza sulla revisione fissata | Controllo obbligatorio |
|---|---|
| 493 occorrenze, 460 nomi distinti. 33 occorrenze di `cn-font-heading`, `cn-menu-target`, `cn-rtl-flip` e `cn-menu-translucent`. 61 dei 456 nomi ordinari senza definizione Nova. | Riservare i marker speciali alla CLI, incluso `cn-logical-sides` quando presente. Classificare esplicitamente le assenze. Non imporre una corrispondenza uno a uno. |
| Indicatori ripetuti in Accordion, ContextMenu e DropdownMenu. `cn-toast` condiviso da Toast e Sonner. Cinque file senza marker. | Controllare ogni occorrenza per componente. Ammettere file invariati. Separare le mappe in caso di collisione. |
| P1 per componente · Nella prova `classNames` di Calendar perdeva `cn-calendar-dropdown-root`, `cn-calendar-caption` e `cn-calendar-caption-label` senza applicare lo stile. `containerClassName` di InputOTP e `toastOptions.classNames.toast` di Sonner conservavano marker. | Usare una classe sentinella distinta per posizione. Verificare sia la sua presenza nel TSX installato sia l'effetto visibile dopo compilazione. Coprire le tre posizioni di Calendar nell'incremento 06, InputOTP nell'incremento 07 e Sonner nell'incremento 08. Se necessario usare espressioni supportate o classi statiche in una copia minima. La verifica del focus DOM di Calendar resta P0 nell'incremento 02. |
| Una classe originaria `disabled:opacity-50` ha prevalso su `disabled:opacity-100` nella mappa. L'inventario rileva opacità disabled esterna in 20 controlli. | Testare l'ordine effettivo del merge con varianti identiche e responsive. Rimuovere alla fonte il conflitto dimostrato. La traslazione attiva del Button proviene dallo stile Nova e da sola non richiede una copia. |

**Regole per l'output.** Mantenere classi complete e statiche. Lasciare layout e comportamento alla primitiva. Usare classi semantiche per seguire le scelte del consumer, `bg-(--primary)` per il ruolo locale e variabili native per valori Fluent precisi. Verificare gli stati combinati e `className` a valle di CVA, `cn` e `mergeProps`. Per Button preservare `Button`, `buttonVariants`, sei varianti e otto dimensioni. Esempio parziale per lo stato principale.

```text
bg-(--colorBrandBackground) text-(color:--colorNeutralForegroundOnBrand)
hover:bg-(--colorBrandBackgroundHover)
active:bg-(--colorBrandBackgroundPressed)
disabled:bg-(--colorNeutralBackgroundDisabled)
disabled:text-(color:--colorNeutralForegroundDisabled)
```

## Distribuzione

### Incremento 04 · Installazione verticale

Provare il percorso completo con i quattro sorgenti attuali, CSS rappresentativo e un controllo campione, prima di estendere il catalogo. Simulare le due collezioni con item di prova fino all'incremento 10. Usare [lo schema degli item](https://ui.shadcn.com/docs/registry/registry-item-json), [il namespace](https://ui.shadcn.com/docs/registry/namespace) e [la configurazione del consumer](https://ui.shadcn.com/docs/components-json).

#### Prerequisiti CSS del consumer

Usare un progetto shadcn Base inizializzato con Tailwind 4, `cssVariables: true` e gli import standard necessari nel foglio configurato in `components.json`.

```css
@import "tailwindcss";
@import "tw-animate-css";
@import "shadcn/tailwind.css";
```

Nella prova con il solo Tailwind mancavano `animate-in`, `data-open:animate-in` e `shimmer`. Anche il selettore di `data-open` cambiava. Verificare le utility effettivamente compilate in Dialog, DropdownMenu e Trace quando disponibili. Documentare eventuali prerequisiti mancanti senza duplicare queste regole nella Foundation o aggiungere import proprietari.

#### Item e dipendenze

| Item previsto | Contenuto | Quando installarlo |
|---|---|---|
| `@fluent/foundation` | `registry:lib` con provider, regole CSS, alias, dipendenze esterne e licenze | Automatica con ogni controllo. Installazione diretta disponibile per chi usa solo la Foundation |
| `@fluent/typography` | 17 ruoli via `css` e `@utility` in un item separato | Facoltativo dopo la Foundation |
| `@fluent/<componente>` | 64 item UI con sorgenti e dipendenze | Su richiesta |
| `@fluent/react18` | Tutte le UI compatibili con React 18 (62 previste), Foundation e hook transitivi | Collezione per React 18, utilizzabile anche su React 19 |
| `@fluent/all` | 64 componenti UI, Foundation e hook transitivi | Catalogo completo su React 19 |
| `@fluent/use-mobile` | Hook richiesto da Sidebar | Dipendenza del controllo |

Il catalogo finale della prima versione prevede **69 item** (64 UI, Foundation, typography, react18, all e use-mobile), più l'indice. Escludere dal conteggio gli installer precedenti `theme` e `theme-src-app`, da conservare durante la transizione fino al collaudo della migrazione.

- [ ] Mantenere inizialmente `style: "base-nova"` in `components.json`. Base Fluent identifica lo stile generato internamente. Configurare il namespace sull'endpoint effettivo e collaudarlo con la CLI bloccata.
- [ ] Usare gli alias dell'app per UI, hook e provider. Mantenere `@components/fluent/` per provider e helper. Evitare destinazioni CSS e import tramite alias del bundler. Preservare licenze e attribuzioni.
- [ ] Usare dipendenze del registry per le UI interne e dipendenze npm per librerie esterne. Verificare Calendar → Button, Combobox → InputGroup → Button/Input/Textarea, Sidebar → Sheet/Tooltip/Input/Separator/Skeleton/Button/use-mobile.
- [ ] Generare la dipendenza diretta da `@fluent/foundation` per tutti i 64 item UI, anche quando già presente transitivamente. Per esempio, Calendar richiede Foundation e Button, che a sua volta richiede Foundation. Tenere la Foundation indipendente dai controlli per evitare cicli.
- [ ] Confrontare `registry.json` con i JSON costruiti e i contenuti sorgente. Verificare i file mancanti od obsoleti e l'assenza di riferimenti al generatore nel codice distribuito.

- [ ] Tenere distinti il tipo dell'item e quelli dei file. Usare `registry:component` per i provider TSX e `registry:lib` per gli helper TS, con destinazioni sotto `@components/fluent/`. In modalità `tsx: false` i file `registry:file` della prova cambiavano estensione mantenendo sintassi TS. Richiedere compilazione effettiva di JS e JSX se dichiarati supportati.
- [ ] Provare progetti isolati dai workspace con alias `@`, `~` e UI personalizzata, `rsc` attivo e disattivo, RTL, icone, prefisso Tailwind, variabili CSS e più blocchi `@theme inline`. La prova con prefisso ha lasciato stringhe Calendar parzialmente trasformate. Pubblicare le configurazioni superate e i limiti, inclusa la necessità di variabili CSS. Verificare che gli import risolvano anche dopo lo spostamento dei file.
- [ ] Eseguire i comandi su progetti puliti con CLI fissata e poi con `latest`. Tracciare la versione risolta. Confrontare pacchetti già presenti e versioni richieste, perché una dipendenza senza versione può lasciare installata una release incompatibile. Controllare peer, lockfile, typecheck e build con dipendenze reali.

Dopo l'inizializzazione shadcn e la configurazione di `@fluent`, scegliere uno dei primi tre comandi in base alla versione di React e ai controlli necessari. L'estensione tipografica è facoltativa.

```sh
npx shadcn@latest add @fluent/button
npx shadcn@latest add @fluent/react18
npx shadcn@latest add @fluent/all
npx shadcn@latest add @fluent/typography
```

La CLI copia i sorgenti. Il cliente monta `FluentDocumentProvider` o `FluentSectionProvider` con un tema Microsoft completo nel punto appropriato dell'applicazione. Documentare questo passaggio nel playground.

#### Generazione del CSS nel registry

1. Generare `@fluent/foundation` come `registry:lib`. Includere in `files` provider e helper con le attribuzioni necessarie. Dichiarare le dipendenze esterne in `dependencies`.
2. Fornire gli alias mancanti tramite `cssVars.theme` con chiavi senza trattini iniziali. Rispettare gli alias esistenti del consumer sia in installazione diretta sia transitiva. Evitare di scrivere direttamente una mappa di dichiarazioni sotto `css["@theme inline"]`, che nella prova ha prodotto un errore di parsing.
3. Generare in `css` selettori brevi e stabili per i token locali e i confini annidati, le regole iniziali, le media query separate e gli eventuali fallback di accessibilità. Evitare selettori complessi sensibili alla formattazione e media query annidate dentro le utility.
4. Delegare alla CLI la scelta del foglio indicato in `components.json` da `tailwind.css`. Usare lo stesso endpoint per `src/index.css`, `app/globals.css` e `src/app/globals.css`. Applicare lo stesso metodo alla tipografia opzionale.
5. Validare il manifesto con `shadcn registry validate` e `shadcn build`. Installare dai JSON prodotti, compilare le applicazioni e verificare gli stili calcolati prima di ritirare i due installer storici.

#### Pubblicazione su GitHub Pages

La CI attuale conserva `dist/registry/` tra gli artefatti temporanei e pubblica su Pages solo `playground/dist/`. Utilizzare lo stesso hosting per sito e JSON, senza backend aggiuntivo. Nell'incremento 04 provare in locale la struttura pubblica prevista, incluso il prefisso del progetto. Esempio di configurazione da verificare prima della pubblicazione.

```json
{
  "registries": {
    "@fluent": "https://apvee.github.io/shadcn-ui-fluent/r/{name}.json"
  }
}
```

- [ ] Servire l'indice e gli item generati sotto `r/`. Verificare che gli URL diretti e transitivi restituiscano i JSON corretti anche sotto `/shadcn-ui-fluent/`. Usare lo stesso endpoint nei tre layout.
- [ ] Nell'incremento 11 includere `dist/registry/` in `playground/dist/r/` dopo la build Vite e prima del caricamento dell'artefatto Pages. Provare l'installazione contro l'artefatto servito via HTTP in locale.
- [ ] Nell'incremento 12 conservare per ciascuna release supportata un archivio immutabile dei JSON. Ricostruire a ogni deployment anche `r/v/{versione}/` dagli archivi, così la sostituzione del sito preserva gli URL precedenti. Per fissare una versione cambiare il percorso del namespace e verificare che la catena delle dipendenze resti sulla stessa release. Collaudare anche il ripristino di `r/` dall'archivio precedente.

#### Evidenze preliminari e verifiche da ripetere

La revisione ha usato CLI 4.24.1, endpoint simulato, provider reali, 64 sorgenti Nova rigenerati e CSS parziale. Il prototipo precedente all'introduzione di `@fluent/react18` ha validato 68 item e prodotto 69 JSON incluso l'indice. Installazione Button → All, typecheck isolato, build Vite e Next.js e una prova di hydration con Dialog hanno dato esito positivo. La seconda disposizione Next.js riusava dipendenze della prima. Ripetere le prove con progetti indipendenti, endpoint pubblicabile e artefatti Fluent finali.

| Osservazione | Verifica da automatizzare |
|---|---|
| Con i vecchi import servivano due profondità di percorso. Cambiare apici poteva duplicare l'import. Un alias Vite diverso da `@` ha invalidato il percorso basato su `@/`. | Verificare zero import proprietari, nessun file CSS aggiuntivo e conservazione degli import dell'host nei tre layout. |
| Con regole dirette e media query separate, Button → All → Input ha prodotto CSS identico dopo la prima aggiunta nei tre layout. | Ripetere l'installazione in ordini diversi, con e senza `@theme inline`, includendo typography e formatter. Contare anche le regole equivalenti dopo la normalizzazione. |
| La CLI ha duplicato un selettore riformattato su più righe e una media query annidata in una utility. | Verificare la stabilità dei selettori separati e delle media query dopo formattazione. Provare focus normale e inset in forced colors. |
| Con `registry:theme` l'alias personalizzato è stato sostituito solo nell'installazione diretta. Con `registry:lib` è stato conservato nei due percorsi testati. | Confrontare installazione diretta, singolo controllo e ciascuna collezione su consumer distinti. Verificare anche la conservazione di alias estranei alla Foundation. |
| Con alias inline preesistenti il browser ha mostrato Geist e 6,4 px anziché Arial e 6 px. Un colore fisso ha prevalso su `bg-primary`. I riferimenti diretti hanno risolto i valori attesi. | Verificare token diretti e classi semantiche dentro e fuori dal provider, su temi annidati e al cambio di brand. Documentare le differenze intenzionali. |
| Una dichiarazione modificata a mano dentro un selettore gestito è stata ripristinata dalla CLI. | Documentare la personalizzazione tramite tema del provider, boundary o regole separate. Confrontare le modifiche locali prima degli aggiornamenti. |
| Rispondendo No al conflitto, la CLI ha conservato il provider modificato e installato il controllo. Con `--overwrite` lo ha sostituito. | Provare entrambi i provider personalizzati e confrontare gli hash. Evitare `--overwrite` globale. |
| In assenza di input, `-y` ha potuto restituire codice 0 senza creare il nuovo controllo. | In CI controllare anche la presenza e il contenuto di tutti gli output richiesti. Segnalare installazioni parziali e conflitti irrisolti. |
| Prettier 3.10.3 ha cambiato i byte, con risultato uguale dopo nuova formattazione. `@property` si è duplicato e con più `@theme inline` la CLI ha modificato il primo. | Evitare `@property` proprietari. Controllare struttura CSS normalizzata, ordine delle regole, valori calcolati e stabilità dopo formatter. Ispezionare il risultato di tutti i blocchi tema. |

Ripetere almeno Foundation → Calendar → collezione, Button → collezione → Input e collezione → Calendar, con e senza typography, anche dopo personalizzazioni locali. Provare `@fluent/react18` su React 18 e 19 e `@fluent/all` su React 19. Contare le dichiarazioni gestite per selettore e contesto. Verificare gli hash dei sorgenti e i cambiamenti del manifest npm. Bloccare la pubblicazione per installazioni parziali, anche con codice di uscita zero. Usare item campione nell'incremento 04 e i JSON definitivi nell'incremento 10.

## Foundation

### Incremento 05 · Foundation e provider

#### Ruoli semantici e alias

Distinguere tre livelli. I **32 ruoli** sono il contratto di interoperabilità shadcn. Le dichiarazioni locali `--primary` e, dove lette direttamente, `--color-primary` risolvono il tema nel sottoalbero. Le [registrazioni del tema Tailwind](https://tailwindcss.com/docs/theme) in `cssVars.theme` rendono disponibili le utility Tailwind nel foglio condiviso. Contare le tre categorie separatamente.

- [ ] Conservare le otto coppie fondo/testo di background, card, popover, primary, secondary, muted, accent e destructive, più border, input, ring, cinque chart e otto sidebar. Verificare `--destructive-foreground` e il fallback su `--primary-foreground`. Censire i lettori diretti, incluso Drawer con `--color-popover`.
- [ ] Mantenere un'unica tabella di associazione tra i 32 ruoli e i token Fluent. Derivare le dichiarazioni locali e le registrazioni `cssVars.theme` necessarie a coprire le utility supportate. Lasciare alla CLI la fusione con gli alias presenti. Confrontare prima e dopo l'installazione su consumer standard e personalizzati. Il numero di alias effettivamente aggiunti è una misura da riportare, senza quota prefissata. Preservare il comportamento degli alias del consumer fuori scope.
- [ ] P1 · Il valore corrente di `--destructive` (`#c50f1f`) su `#292929` in dark produce circa 2,4:1 come testo, contro 6,07:1 per bianco sul fondo rosso. Separare uso come superficie e testo negli item Fluent usando il token Microsoft adatto al contesto. Verificare anche `text-destructive` e `bg-destructive` dei controlli esterni. Scegliere una coppia semantica accessibile per gli usi dichiarati o documentare le combinazioni non supportate prima del rilascio. Provare temi Web, Teams e personalizzati.
- [ ] Confrontare alias predefiniti e fissi con variabili dirette nel browser. Nella prova `bg-primary`, `font-sans` e `rounded-md` hanno mantenuto `#abcdef`, Arial e 11 px, mentre i riferimenti Microsoft davano `#0f6cbd`, Segoe UI e 6 px. Evitare di sovrascrivere il tema globale per ottenere fedeltà locale.

| Area | Scelta minima da provare | Condizione per rimuovere la logica precedente |
|---|---|---|
| Colori | Ruoli shadcn e token Microsoft diretti per stati, link, intent e superfici con testo abbinato. | Eliminare le 286 tonalità sintetiche di 26 famiglie e l'interpolazione. Lasciare a Tailwind i colori espliciti. |
| Spaziatura | Utility native o `px-(--spacingHorizontalM)` e `py-(--spacingVerticalS)`, rispettivamente 12 e 8 px nella prova. | Inventariare 20 alias direzionali, ritirare 42 ridefinizioni, conversioni e `--nova-x/y-*`. Eliminare il trattamento dei relativi scope interni solo dopo verifica del CSS compilato per le sezioni isolate. |
| Font | Ereditare la famiglia dal provider. Per corrispondenza esatta usare `font-(family-name:--fontFamilyBase)`, dimensione, interlinea e peso Microsoft. | Evitare di ridefinire la scala globale, pesi sintetici e dimensioni estreme. Verificare valori calcolati anche con font radice diverso da 16 px. |
| Raggi | Mantenere `--radius` locale per i lettori diretti e `rounded-(--borderRadiusLarge)` per misure precise. | Verificare le scale Tailwind preesistenti e gli effetti sui componenti esterni prima di omettere gli otto alias. |
| Elevation | `shadow-(--shadow8)` e analoghi nativi. Nella prova l'ombra conviveva con ring, la tinta richiede verifica separata. | Verificare `shadow-none`, colori, ring e modificatori. Ritirare inset, tint, intercettazione di `shadow-*` e scala duplicata salvo requisiti dimostrati. |
| Stroke e movimento | Riferimenti diretti a colore, spessore, durata e curva dove servono. Mantenere i valori funzionali delle primitive per gesture e posizionamento. | Togliere `--nova-time-*` e gli override globali di animazioni Tailwind e tw-animate-css. Verificare `motion-reduce`, transizioni di uscita e smontaggio. |

#### Provider, scope e portali

- [ ] Trasferire da `theme/src/` i quattro sorgenti preservando direttive client, import locali, tema completo, direzione esplicita o ereditata e `DirectionProvider`. `mode` esplicito prevale. Conservare inferenza deterministica da esadecimale opaco e fallback light, documentando `mode` per CSS variables, trasparenze e colori non riconosciuti.
- [ ] Conservare [`radius-tokens.ts`](../theme/src/radius-tokens.ts) **invariato**. Applicare `SHADCN_FLUENT_RADIUS_TOKENS` per ultimo in entrambi i provider. `borderRadiusLarge`, `borderRadiusXLarge` e `borderRadius2XLarge` valgono 6, 8 e 12 px anche con tema personalizzato. Verificare l'effetto sui controlli Fluent UI 9 nativi che ereditano quel tema.
- [ ] Conservare `.fluent` come confine interno applicato dai provider. Ricalcolare le espressioni semantiche su `.fluent`, `.fluent .fui-FluentProvider` e `.fluent [data-token-boundary]`. Nella prova un override del brand rimaneva blu finché non veniva ricalcolato il ruolo. Verificare anche il nodo di confine, i suoi figli e la precedenza su `:root` e `.dark`. Sorvegliare il nome della classe Microsoft a ogni aggiornamento.
- [ ] **Document** supporta il rendering del contenuto sul server e la successiva hydration. Consentire un solo proprietario per documento. Gestire classi Fluent, classe del tema, dark e `dir` su `html` per i portali su `body`. Ripristinare valori preesistenti allo smontaggio. Allineare direzione e modalità iniziali tra SSR e client. Verificare primo frame, hydration, cambio tema e documenti degli iframe.
- [ ] **Section** monta i figli dopo la disponibilità dell'host sul client. In SSR verificare il contenitore senza figli e il successivo montaggio senza errori di hydration. Conservare il contenitore distaccato con tema, `color-scheme`, tipografia e direzione locali. Verificare cleanup, tabulazione fuori dall'overlay e assenza di modifiche permanenti a `html`. Verificare il tema dei portali Base UI nella Section più vicina. Distinguere il ricalcolo dei token nel DOM dal tema del portale distaccato.
- [ ] P1 · Il ponte `Popover.Root` chiuso con `Popover.Portal keepMounted` e `createPortal` dipende dall'instradamento sul portale padre di Base UI 1.9. Isolare questa dipendenza in Section. A ogni aggiornamento di Base UI verificare apertura, tema, chiusura e ripristino del focus dei portali dentro Section. Provare anche i portali dei controlli Microsoft nativi. Sostituire il ponte solo dopo una prova equivalente con API pubbliche. Per portali esterni configurare il container se disponibile.
- [ ] P1 · La classe `.dark` di un antenato attivava `dark:*` anche nella Section light. Usare token locali per gli stati Fluent e provare temi opposti in entrambe le direzioni. Documentare il limite delle varianti globali applicate da terzi.

#### Isolamento CSS avanzato

Il provider gestisce tema, direzione e portali Base UI. L'isolamento di Preflight, utility globali, layer e stili di terzi dipende dalla build dell'host. Tenere [la guida embedded](embedded.md) e `scripts/scope-section.mjs` come esempio facoltativo, fuori dalla Foundation, dall'installazione standard e dai requisiti di rilascio delle due collezioni.
- [ ] Per l'esempio avanzato provare un foglio condiviso delimitato da `@scope`, con limiti sulle sezioni annidate e variante dark relativa allo scope. Il trasformatore attuale rifiuta il selettore globale `.dark`. Documentare la configurazione richiesta e la compatibilità dei browser. Lasciare all'host la precedenza CSS, il coordinamento dei modali, la condivisione di Keyborg tra bundle e i prefissi distinti per gli ID. Verificare focus, scroll e ripristino di `aria-hidden` nella fixture dedicata quando si modifica l'esempio.

#### Focus senza utility proprietarie

- [ ] P1 · Sostituire `fluent-focus` e `fluent-focus-inset` con classi statiche `focus-visible`, outline, stroke Microsoft, offset positivo o negativo e `forced-colors` con `Highlight`. Il caso semplice ha funzionato in Chromium. Verificare il bersaglio reale, `focus-within` sui gruppi, clipping, shell con overflow, menu, celle e stato invalid. Evitare un ring come unica indicazione e la rimozione dell'outline senza alternativa. Espandere le classi ripetute durante la generazione. Ammettere una utility obbligatoria solo a fronte di un problema di accessibilità riprodotto e irrisolvibile con le classi locali.

## Catalogo dei 64 componenti

Le schede **React 18 e 19** identificano i 62 controlli previsti sia in `@fluent/react18` sia in `@fluent/all`. Le schede **Solo React 19** identificano i due controlli esclusi da `@fluent/react18` per i vincoli delle dipendenze attuali. Le etichette indicano gli ambienti da verificare. Spuntare ogni casella solo dopo il collaudo in tutti gli ambienti indicati.

**Criterio per ciascuna casella.** Documentare sorgente, marker e classi esterne, API, dipendenze e differenze rispetto a Nova. Installare l'item isolato, compilare senza i vecchi fogli e senza typography, provare le personalizzazioni e confrontare la resa con le schermate Fluent di `main` raccolte nell'incremento 01. Verificare rest, hover, pressed, focus, selected, checked, indeterminate, expanded, open, disabled nativo e ARIA, read-only, invalid e loading quando applicabili, anche in combinazione.

**Esito visivo.** Annotare nella scheda eventuali scostamenti accettati e la loro motivazione. Correggere prima di chiudere il gruppo i problemi che compromettono l'uso o la coerenza del controllo, come testo troncato, disallineamenti che rompono il layout o stati selezionati indistinguibili. Le sole rifiniture estetiche possono essere rinviate senza bloccare la chiusura della scheda.

**Strategia comune ai 64 controlli.** Partire sempre da Base originale. Le sigle riportano le valutazioni preliminari della revisione. **O** indica 18 casi ordinari, **V** 32 casi con una verifica mirata e **L** 14 possibili eccezioni locali. Nessuna sigla autorizza automaticamente una copia. Per le differenze visive provare la mappa nativa e accettare gli scostamenti marginali rispetto a `main`. Per i problemi funzionali verificare composizione, ref e dipendenze. Introdurre una copia solo per un problema riprodotto e documentato. Trattare le verifiche di ogni gruppo come P1 prima di chiuderlo.

### Incremento 06 · Otto pilota

- [ ] `button.tsx` — **L** · **React 18 e 19** · Ref fino al DOM, `render`, CVA, icone, opacità disabled, invalid e focus.
- [ ] `input.tsx` — **L** · **React 18 e 19** · Ref React 18, file, placeholder, altezza, invalid, disabled e differenza tra campo autonomo e gruppo.
- [ ] `textarea.tsx` — **V** · **React 18 e 19** · Ridimensionamento, testo multilinea, focus nel gruppo, opacità e ref.
- [ ] `input-group.tsx` — **V** · **React 18 e 19** · Button, Input e Textarea, gestione degli addon, click, inoltro dei ref e focus sul contenitore.
- [ ] `checkbox.tsx` — **V** · **React 18 e 19** · Checked, indeterminate, disabled, contrasto di bordo e indicatore, nome accessibile.
- [ ] `dialog.tsx` — **V** · **React 18 e 19** · Portale, overlay, pulsante di chiusura, focus trap, Escape e ritorno al trigger. Provare larghezze responsive.
- [ ] `calendar.tsx` — **L** · **React 18 e 19** · DayPicker, tre stringhe `classNames` non trasformate, `buttonVariants`, ref del giorno, locale, selezioni singole e intervalli, settimana e cambio mese da tastiera.
- [ ] `combobox.tsx` — **L** · **React 18 e 19** · Composizione con InputGroup e Button, ref, ID, trigger, input, clear, opzioni e popup. Ripetere la prova Sales su React 18 e 19.

Richiedere Document e Section, temi chiaro, scuro e personalizzato, tastiera, RTL, forced colors, reduced motion e override tramite `className`. Ripetere le prove su due root React indipendenti. Usare un primo blocco esterno che riusi soltanto Button e Input personalizzati, senza dipendenze da UI di fasi successive. Procedere solo con tutti gli otto pilota verificati.

### Incremento 07 · Primitive e form

- [ ] `separator.tsx` — **O** · **React 18 e 19** · Senza marker, `bg-border`, spessore, orientamento e semantica.
- [ ] `label.tsx` — **V** · **React 18 e 19** · Associazione al campo, peso e disabled ereditato.
- [ ] `toggle.tsx` — **L** · **React 18 e 19** · `toggleVariants`, pressed, stato selezionato e opacità esterna.
- [ ] `badge.tsx` — **O** · **React 18 e 19** · Varianti, icone e contrasto delle coppie colore/testo.
- [ ] `skeleton.tsx` — **O** · **React 18 e 19** · Contrasto, pulsazione e reduced motion.
- [ ] `spinner.tsx` — **L** · **React 18 e 19** · Senza marker, `size-4 animate-spin`, nome accessibile e fallback statico.
- [ ] `avatar.tsx` — **O** · **React 18 e 19** · Bordi, ritaglio, immagine assente e testo alternativo.
- [ ] `kbd.tsx` — **O** · **React 18 e 19** · Proporzioni, caratteri e combinazioni di tasti.
- [ ] `aspect-ratio.tsx` — **O** · **React 18 e 19** · Senza marker, rapporto geometrico e comportamento responsive.
- [ ] `direction.tsx` — **O** · **React 18 e 19** · Re-export Base UI senza marker, propagazione della direzione ed eventuale override locale.
- [ ] `collapsible.tsx` — **O** · **React 18 e 19** · Senza marker, trigger, apertura, contenuto e stato controllato.
- [ ] `marker.tsx` — **O** · **React 18 e 19** · `markerVariants`, separator, border, pseudo-elementi, collegamenti e RTL.
- [ ] `button-group.tsx` — **V** · **React 18 e 19** · Separator, bordi condivisi, raggi, ordine e clipping del focus.
- [ ] `toggle-group.tsx` — **V** · **React 18 e 19** · `toggleVariants`, selezione singola e multipla, orientamento e tastiera.
- [ ] `field.tsx` — **V** · **React 18 e 19** · Label, Separator, descrizione, errori, associazioni e stati del gruppo.
- [ ] `input-otp.tsx` — **L** · **React 18 e 19** · `input-otp`, residuo in `containerClassName`, `has-disabled`, caret, slot, incolla e focus reale.
- [ ] `native-select.tsx` — **V** · **React 18 e 19** · Wrapper, menu nativo, freccia, tastiera e colori di sistema.
- [ ] `radio-group.tsx` — **V** · **React 18 e 19** · Indicatori, navigazione con frecce e stato disabled.
- [ ] `switch.tsx` — **V** · **React 18 e 19** · Dimensioni di track e thumb, traslazione, RTL e contrasto.
- [ ] `slider.tsx` — **V** · **React 18 e 19** · Range, thumb multipli, valori accessibili, orientamento e tastiera.
- [ ] `progress.tsx` — **O** · **React 18 e 19** · Valore, indicatore e aggiornamento della posizione.
- [ ] `select.tsx` — **V** · **React 18 e 19** · Trigger, larghezza e altezza disponibili, indicatori, lista lunga, opzione disabilitata, typeahead, portale e ritorno del focus.

### Incremento 08 · Overlay e feedback

- [ ] `tooltip.tsx` — **V** · **React 18 e 19** · Superficie invertita, focus, tempi e chiusura con Escape.
- [ ] `popover.tsx` — **V** · **React 18 e 19** · Posizione, ombra, collisioni, portale dentro Section e dismiss.
- [ ] `hover-card.tsx` — **O** · **React 18 e 19** · Superficie, apertura e movimento tra trigger e contenuto.
- [ ] `dropdown-menu.tsx` — **V** · **React 18 e 19** · Sottomenu, indicatori ripetuti, voci disabilitate, selezione e frecce.
- [ ] `context-menu.tsx` — **V** · **React 18 e 19** · Coordinate, apertura da tastiera, indicatori ripetuti e sottomenu.
- [ ] `menubar.tsx` — **V** · **React 18 e 19** · Composizione con DropdownMenu, navigazione tra menu e RTL.
- [ ] `command.tsx` — **V** · **React 18 e 19** · `cmdk`, Dialog e InputGroup, ricerca, elemento attivo, lista vuota e tastiera.
- [ ] `alert-dialog.tsx` — **V** · **React 18 e 19** · Button, azioni, focus iniziale e annullamento.
- [ ] `sheet.tsx` — **V** · **React 18 e 19** · Overlay laterale, Button, lato logico, scroll e chiusura.
- [ ] `drawer.tsx` — **V** · **React 18 e 19** · Drawer Base UI, snap point, handle, modalità modale, direzione, gesture e `--color-popover`. Conservare le trasformazioni della primitiva.
- [ ] `toast.tsx` — **L** · **React 18 e 19** · Manager Base UI, viewport, annuncio, intent, Button e chiusura. Separare le durate visuali dalle formule di altezza, impilamento e swipe. Verificare i due modificatori.
- [ ] `sonner.tsx` — **L** · **React 18 e 19** · `sonner`, `next-themes` e `cn-toast` in `toastOptions`. Verificare modalità esplicita, variabili locali, icone e precedenza delle props. Provare il funzionamento senza un secondo gestore del tema prima di eliminare una dipendenza.

### Incremento 09 · Layout, navigazione e dati

- [ ] `card.tsx` — **V** · **React 18 e 19** · Superfici, spaziatura tra slot e tre modificatori.
- [ ] `alert.tsx` — **V** · **React 18 e 19** · Intent, icone, semantica e contrasto del testo.
- [ ] `empty.tsx` — **O** · **React 18 e 19** · Gerarchia, icone, testo e layout.
- [ ] `item.tsx` — **O** · **React 18 e 19** · Separator, azioni, slot e composizione.
- [ ] `accordion.tsx` — **V** · **React 18 e 19** · Trigger, icone ripetute, tastiera e transizioni in altezza.
- [ ] `breadcrumb.tsx` — **O** · **React 18 e 19** · Pagina corrente, separatori, link e RTL.
- [ ] `navigation-menu.tsx` — **L** · **React 18 e 19** · CVA, opacità, indicatori, focus dei link, transizioni direzionali, viewport e portale.
- [ ] `pagination.tsx` — **O** · **React 18 e 19** · Button, pagina corrente, link e nomi accessibili.
- [ ] `tabs.tsx` — **L** · **React 18 e 19** · `tabsListVariants`, orientamento, indicatore, stato attivo, disabled e navigazione.
- [ ] `table.tsx` — **V** · **React 18 e 19** · `className` è sulla tabella, il wrapper controlla lo scroll. Provare densità, intestazioni, checkbox, righe selezionate, ordinamento accessibile nella composizione e aspetto card. Se occorre intervenire sul wrapper usare un'eccezione locale motivata.
- [ ] `scroll-area.tsx` — **V** · **React 18 e 19** · Scrollbar, clipping, focus, orientamento e RTL.
- [ ] `resizable.tsx` — **V** · **React 18 e 19** · `react-resizable-panels`, handle, focus, tastiera e direzione.
- [ ] `carousel.tsx` — **V** · **React 18 e 19** · Embla, Button, orientamento, navigazione e disabilitazione ai limiti.
- [ ] `sidebar.tsx` — **L** · **React 18 e 19** · Hook `use-mobile`, Sheet e Tooltip, larghezze, cookie, scorciatoia, modalità controllata, responsive, RTL e collisioni tra più root.
- [ ] `chart.tsx` — **L** · **React 18 e 19** · Recharts, colori delle serie, tooltip, ID, dimensioni SSR e CSS generato da ChartStyle. Verificare il selettore `.dark` quando il grafico light è dentro un host dark.

### Incremento 10 · AI e catalogo completo

- [ ] `attachment.tsx` — **O** · **React 18 e 19** · File, anteprime, troncamento e azioni Button.
- [ ] `bubble.tsx` — **O** · **React 18 e 19** · Superfici, allineamento e messaggi lunghi.
- [ ] `code-block.tsx` — **V** · **React 18 e 19** · Copia con Button, overflow e focus. Verificare separatamente il costo dell'evidenziazione.
- [ ] `message.tsx` — **O** · **React 18 e 19** · Header, avatar, footer, allineamento e composizione con Streamdown.
- [ ] `message-scroller.tsx` — **V** · **Solo React 19** · `@shadcn/react`, Button, scorrimento durante streaming e ritorno in fondo. Applicare la matrice React dell'incremento 02.
- [ ] `questionnaire.tsx` — **V** · **Solo React 19** · `@shadcn/react`, Button, focus tra passi, invio, disabled e compatibilità dei peer.
- [ ] `trace.tsx` — **L** · **React 18 e 19** · Collapsible, focus sui discendenti interattivi, errore, shimmer e reduced motion.

Totali progressivi **8, 30, 42, 57, 64**. Ricalcolare l'ordine topologico a ogni revisione. Validare il grafo a partire dai sorgenti effettivi. I metadati upstream includono Chart → Card e CodeBlock → use-highlighted-code anche in assenza dei corrispondenti import UI. Escludere dipendenze dei soli esempi, inclusi highlighter e Shiki, dopo typecheck e build isolati. Registrare la motivazione e riesaminare a ogni sincronizzazione.

#### Estensione tipografica facoltativa

Completare `@fluent/typography` in questo incremento, dopo aver verificato i 64 controlli senza l'estensione. L'item fa parte del catalogo della prima versione, ma la sua installazione resta facoltativa e separata da entrambe le collezioni.

- [ ] Conservare i 17 ruoli di `typographyStyles` in `@fluent/typography` come estensione per chi vuole i nomi Fluent. Nessuna UI dipende da questo item. Migrare `fluent-type-*` a `fluent-*`, senza safelist globale. Provare installazione separata, varianti responsive, personalizzazioni e assenza del provider.
- [ ] La tabella indica equivalenze nominali. Misurare famiglia, peso, dimensione e line-height contro Microsoft. Nella prova `text-sm` dava 14/20 px. Per Base100 usare `text-(length:--fontSizeBase100) leading-(--lineHeightBase100)`, pari a 10/14 px nel tema provato. Usare valori diretti quando la scala del consumer diverge.

| Utility opzionale | Equivalenza da verificare | Peso |
|---|---|---|
| `fluent-body-1` | `text-sm` | `font-normal` |
| `fluent-body-1-strong` | `text-sm` | `font-semibold` |
| `fluent-body-1-stronger` | `text-sm` | `font-bold` |
| `fluent-body-2` | `text-base` | `font-normal` |
| `fluent-caption-1` | `text-xs` | `font-normal` |
| `fluent-caption-1-strong` | `text-xs` | `font-semibold` |
| `fluent-caption-1-stronger` | `text-xs` | `font-bold` |
| `fluent-caption-2` | `Base100` | `font-normal` |
| `fluent-caption-2-strong` | `Base100` | `font-semibold` |
| `fluent-subtitle-1` | `text-lg` | `font-semibold` |
| `fluent-subtitle-2` | `text-base` | `font-semibold` |
| `fluent-subtitle-2-stronger` | `text-base` | `font-bold` |
| `fluent-title-1` | `text-3xl` | `font-semibold` |
| `fluent-title-2` | `text-2xl` | `font-semibold` |
| `fluent-title-3` | `text-xl` | `font-semibold` |
| `fluent-large-title` | `text-4xl` | `font-semibold` |
| `fluent-display` | `text-5xl` | `font-semibold` |

Confrontare dimensione e interlinea, in ordine da xs a 5xl, con Base200, Base300, Base400, Base500, Base600, Hero700, Hero800, Hero900 e Hero1000. Verificare indipendentemente i 17 ruoli contro il tema Microsoft installato.

### Controlli di terze parti

Lo stile dichiarato dal registry esterno è un primo indizio. Verificare quali primitive usa, quali file importa e quali dipendenze installa. Mantenere gli alias UI del consumer, gli export pubblici (incluso `buttonVariants`), le varianti CVA e gli slot usati dai blocchi esterni.

| Caso | Comportamento atteso e limite |
|---|---|
| Blocco Base Nova con import locali | Se importa il Button locale già installato e il file viene preservato, usa il nostro Button. Verificare anche props, varianti e classi che il blocco applica dall'esterno. |
| Markup proprio con token shadcn | La Foundation fornisce i ruoli semantici nello scope. Hover, densità e dimensioni restano quelli definiti dall'autore. |
| Colori numerici, valori arbitrari o CSS proprio | Rispettare le scelte esplicite. Controllare contrasto, cascata e modifiche a `:root`, `@theme inline` e import globali. |
| Altro stile basato su Base UI | Verificare helper, nomi delle varianti, classi specifiche dello stile e struttura degli slot. Registrare la compatibilità per blocco e versione provati. |
| Radix o altra primitiva | Preferire la variante Base UI quando disponibile. Provare la convivenza dei controlli autonomi. Segnalare incompatibilità come `asChild` rispetto a `render`, attributi di stato o gestione dei portali. Nessun adattatore automatico previsto. |
| Portale autonomo fuori da una Section | Verificare l'ereditarietà effettiva dei token. Configurare il container se supportato, altrimenti documentare il limite. |

#### Installazione di un blocco esterno

Il namespace `@fluent` identifica i nostri item. Una voce semplice come `button` nelle `registryDependencies` di un altro registry può risolversi sul registry ufficiale. Con la CLI 4.24.1 il blocco esterno provato ha richiesto Button, Field, Label e Separator da Base Nova. Non risulta un reindirizzamento ufficiale automatico verso `@fluent/button`. Qualificare tutte le dipendenze sotto il nostro controllo.

1. Ispezionare file, dipendenze dirette e transitive e modifiche CSS con `--dry-run`, `--diff` e `--view` della CLI fissata. Annotare i file locali già modificati.
2. Confrontare i percorsi effettivi con gli alias UI. Per i controlli mancanti disponibili nel catalogo installare prima le corrispondenti versioni Fluent. Se è già presente una versione Nova o personalizzata, esaminare la differenza e decidere se mantenerla o migrarla.
3. Ripetere l'anteprima e installare il blocco preservando i file condivisi. Evitare `--overwrite` globale. Se il conflitto resta ambiguo, provare l'installazione in un consumer isolato e integrare le differenze esplicitamente.
4. Verificare i file effettivamente installati, l'assenza di import proprietari e di regole Fluent duplicate, gli alias, il lockfile e il typecheck. Segnalare eventuali controlli Nova residui e provarli nel tema attivo.

Esempio per il collaudo completo nell'incremento 10, con Foundation e Button già installati. Il blocco di prova richiede anche Input, Label e Card. Sostituire `@example/login-form` con un item del registry di test configurato.

```sh
npx shadcn@4.24.1 add @example/login-form --dry-run
npx shadcn@4.24.1 add @fluent/input @fluent/label @fluent/card
npx shadcn@4.24.1 add @example/login-form --dry-run
npx shadcn@4.24.1 add @example/login-form
```

#### Collezioni `@fluent/react18` e `@fluent/all`

Pubblicare entrambe le collezioni nella prima versione. Ciascun comando deve funzionare da solo in un progetto compatibile senza Foundation preinstallata. Provare la CLI fissata e ripetere le verifiche dell'incremento 04 con i JSON finali.

```sh
npx shadcn@4.24.1 add @fluent/react18
npx shadcn@4.24.1 add @fluent/all
```

- [ ] Generare le `registryDependencies` di entrambe le collezioni dallo stesso catalogo, qualificando ogni item con `@fluent/` e includendolo una sola volta. Riutilizzare gli stessi sorgenti per entrambe le versioni di React. Lasciare ai singoli item la risoluzione di hook e dipendenze esterne.
- [ ] Verificare che `@fluent/react18` installi 62 UI e che nel grafo risolto siano assenti MessageScroller, Questionnaire, `@shadcn/react` e ogni altro requisito esclusivo di React 19. Controllare anche la versione effettiva di React nel consumer dopo l'installazione.
- [ ] Verificare che `@fluent/all` installi tutte le 64 UI su React 19. Nello stesso ambiente provare anche il passaggio da `@fluent/react18` a `@fluent/all` preservando i sorgenti condivisi personalizzati.
- [ ] Per entrambe le collezioni risolvere la Foundation tramite le UI ed escludere typography e altre collezioni. Verificare un'unica definizione per ogni regola gestita, la conservazione dei provider alla risposta No e la presenza di tutti i controlli previsti dopo la reinstallazione.
- [ ] Documentare le due collezioni e l'installazione mirata. Misurare dipendenze npm e CSS generato anche quando l'app importa solo Button. `@fluent/react18` comprende anche componenti con dipendenze pesanti come Chart con Recharts. Per ridurre i pacchetti installati e il CSS scansionato da Tailwind consigliare i singoli item.

Le collezioni riducono le dipendenze mancanti, ma i conflitti sui file esistenti richiedono comunque verifica. Riesaminare le API ufficiali a ogni aggiornamento della CLI. Evitare CLI proprietarie e riscritture dei sorgenti di terzi.

## Playground Base Fluent

### Incremento 11 · Playground e transizione

Il playground pubblico diventa la documentazione interattiva del registry. Mantenere Vite, React, navigazione, gallery, caricamento differito, anteprime responsive, sorgenti copiabili e riferimenti API. Esporre un solo catalogo di 64 componenti Fluent. Gestire Form, Data Table, Date Picker e Typography come guide o composizioni separate dal conteggio degli item UI.

#### Migrazione del tema e delle anteprime

- [ ] Installare provider, CSS e controlli dal registry costruito. Confrontare i file con un consumer pulito, tenendo conto delle trasformazioni della CLI. Rimuovere gli import del pacchetto proprietario. Preparare le UI prima del typecheck, della generazione delle API e dell'avvio di Vite, anche da checkout pulito. Riutilizzare gli artefatti locali della build per evitare che la pubblicazione dipenda da un registry già online.
- [ ] In `App.tsx` usare `FluentDocumentProvider` locale con tema completo, modalità e direzione. Ritirare la gestione duplicata di `CatalogDocument` e dello scope dopo aver verificato portali, primo rendering e anteprime. Usare `FluentSectionProvider` negli esempi di isolamento.
- [ ] In `Header.tsx`, `usePlaygroundTheme.ts` e `providerThemes.ts` eliminare selettore Nova/Fluent, stato `skin`, palette condizionale e sincronizzazione dello skin. Ignorare la vecchia preferenza `shadcn-ui-fluent-skin` anche al primo accesso.
- [ ] Conservare light/dark, accento, brand personalizzato e RTL. Verificare che gli iframe Sidebar seguano il proprio documento anche con più schede aperte e che le anteprime autonome funzionino.
- [ ] Spostare confronti Nova e Microsoft, prove degli override storici e casi limite nelle fixture interne. Escludere i relativi esempi dal grafo di import e dalla scansione Tailwind del sito pubblico. Conservare separatamente sorgenti upstream, hash e prove di regressione.

#### Contenuti pubblici

| Sezione | Contenuto |
|---|---|
| Guida iniziale | Introduzione, installazione, configurazione del registry e guida ai controlli esterni con un blocco reale, dipendenze condivise, conflitti e limiti |
| Foundation | Temi, colori semantici, token Microsoft, tipografia opzionale, raggi, ombre, movimento e focus. Aggiornare le guide delle utility ritirate. |
| Provider | Document, Section, temi personalizzati e annidati, portali e più root React nella stessa pagina |
| Componenti | Per ogni pagina mostrare anteprima e codice, comando copiabile, uso, varianti, dimensioni e stati applicabili, dipendenze e API. Derivare nomi e comandi dal manifesto e verificare le API rispetto agli export generati. |
| Gallery | Composizioni applicative con i controlli installati e un esempio di integrazione esterna |

Riutilizzare gli esempi upstream compatibili. Per quelli che contengono alternative come `style-nova:*` o `style-vega:*`, adattare solo la copia pubblica o preparare una demo locale. Mostrare il codice effettivamente eseguito. Evitare duplicati e conservare i test tecnici fuori dal catalogo.

- [ ] Generare catalogo, comandi, dipendenze dirette e transitive dallo stesso manifesto. Riutilizzare l'estrazione TypeScript per la API Reference dai sorgenti installati. Controllare manualmente default CVA, overload, `render` e comportamenti non ricavabili dai tipi.
- [ ] Tenere una demo essenziale per componente e aggiungere esempi solo per stati, API o composizioni distinti. Escludere dalla scansione del sito le fixture `audit-upstream`, che nella revisione comprendevano 106 TSX. Misurare il CSS generato, il JS iniziale e i caricamenti differiti di grafici, AI e codice. Verificare che un cambio di rotta non carichi l'intero catalogo.
- [ ] Mostrare comandi mirati, `@fluent/react18`, `@fluent/all` e requisiti React di ogni item. Segnalare le operazioni manuali di montaggio del provider e rimandare alla guida avanzata per l’isolamento CSS completo. Provare copia e installazione in un consumer indipendente.
- [ ] Assemblare e verificare il [sito e il registry su Pages](#pubblicazione-su-github-pages) nello stesso artefatto. Escludere le fixture interne dalla pubblicazione.

### Ritiro degli otto fogli di override

Iniziare l'inventario nell'incremento 01, trasferire i comportamenti insieme a ciascuna UI negli incrementi 06–10 e provare ora il prodotto senza il vecchio motore. La revisione ha contato 469 regole in 2.507 righe. Verificare le funzionalità coperte anche dove non esiste un modificatore pubblico.

Conservare dove possibile i 15 nomi esistenti tramite varianti locali, ad esempio `[&.fluent-card-outline]:shadow-none`. Verificare anche selettori che agiscono su discendenti o contenitori. Documentare una migrazione per ogni incompatibilità. Le nuove proprietà React sono rinviate.

| Componente | Modificatori da coprire |
|---|---|
| Card | `fluent-card-filled-alternative`, `fluent-card-outline`, `fluent-card-subtle` |
| Fields | `fluent-field-underline`, `fluent-field-filled-darker`, `fluent-field-filled-lighter` |
| Alert | `fluent-intent-info`, `fluent-intent-success`, `fluent-intent-warning`, `fluent-intent-error` |
| Table | `fluent-table-small`, `fluent-table-extra-small`, `fluent-table-card` |
| Toast | `fluent-toast-inverted`, `fluent-toast-fade` |

Raggruppare le regole per comportamento osservabile, inclusi focus, stati, densità, modificatori, temi, accessibilità e composizioni. Riutilizzare i test dei componenti per coprire ciascun gruppo senza introdurre un test per ciascuna delle 469 regole. Motivare le rimozioni intenzionali e verificare il risultato senza il vecchio import. Rimandare il ritiro definitivo all'incremento 12.

- [ ] `actions.css` → Button, Toggle, gruppi e composizioni interattive.
- [ ] `fields.css` → campi, selezioni, indicatori, stati di errore e wrapper.
- [ ] `surfaces.css` → Card, Dialog, Popover e superfici.
- [ ] `navigation.css` → menu, Tabs, Sidebar, indicatori e RTL.
- [ ] `feedback.css` → Alert, Toast, Spinner, Badge, Progress e animazioni.
- [ ] `calendar.css` → Calendar, DayPicker e selezioni.
- [ ] `table.css` → densità, contenitore, righe e ordinamento.
- [ ] `focus.css` → classi locali per focus esterno, interno e composito, con prove di forced colors e clipping.

### Preparazione del ritiro del pacchetto

1. Migrare test consumer, provider, SSR, isolamento tra root React e CI. Sostituire le prove del tarball con installazione, upgrade e ripristino da registry. Preservare i controlli dell'archivio upstream. Spostare gli strumenti di sviluppo necessari nel workspace privato principale.
2. Provare da checkout pulito la rimozione di build ESM, dichiarazioni di distribuzione, prepack, workspace `theme`, installer `theme` e `theme-src-app` e riferimenti attivi al pacchetto. Verificare lockfile, documentazione e pipeline. Conservare gli artefatti precedenti fino all'accettazione finale.

## Verifiche e rilascio

### Incremento 12 · Accettazione e rilascio

| Prova | Evidenza richiesta |
|---|---|
| Generazione | 64 input e 64 output univoci, nessun marker inatteso, due build equivalenti, nessuna dipendenza interna mancante |
| Continuità visiva | Confronto con la versione Fluent di `main` per i 64 controlli, senza regressioni significative. Valutare gli scostamenti nel contesto d'uso. Una differenza tra pixel da sola non blocca il rilascio. |
| API | Typecheck, export, proprietà, ref, varianti e default conservati. Esempi originali compatibili. Verificare anche la gestione di `className` come stringa e, se ammessa dai tipi, come callback. Documentare le limitazioni ereditate. |
| Installazione | Verificare Foundation, Button, Calendar ed entrambe le collezioni su Vite e Next.js nei tre percorsi CSS con gli alias previsti e le versioni React supportate dal framework. Provare ciascun item in isolamento. Ripetere reinstallazione e aggiornamento. Richiedere 62 UI distinte per `@fluent/react18` e 64 per `@fluent/all`, senza UI Nova implicite. |
| Personalizzazione | `Button` con `bg-red-500 hover:bg-red-600`, `Input` con `h-10 rounded-full`, `Card` con `shadow-none border-0`, `DialogContent` con `sm:max-w-3xl` contro `sm:max-w-sm`. Provare anche `max-w-3xl` senza prefisso, che nella prova lasciava 384 px a desktop. Verificare stili calcolati e merge allo stesso breakpoint. |
| Tema | Light, dark, Teams, brand, cambio runtime, provider annidati e presenza o assenza dello scope per controlli esterni. Document con contenuto SSR e hydration, Section con montaggio client dei figli. |
| Accessibilità | Tastiera, focus trap e ripristino, contrasto, forced colors, reduced motion, ARIA, zoom, dimensione font radice, responsive e RTL |
| Isolamento del tema | In una pagina con due root React indipendenti verificare temi opposti, direzione, focus, apertura e chiusura dei popup e smontaggio in entrambi gli ordini. La prova della build CSS isolata resta separata e facoltativa. |
| Terze parti | Nova originale, altro stile Base UI, Radix, Streamdown, Sonner, Recharts, DayPicker, Microsoft nativi e almeno un blocco proveniente da registry esterno |
| Conflitti tra registry | Fixture indipendente con dipendenza diretta già personalizzata, transitiva mancante, CSS aggiuntivo e reinstallazione. Confrontare hash prima e dopo, verificare la provenienza dei nuovi file e provare il blocco in light e dark. |
| Playground pubblico | 64 pagine coerenti col manifesto, comandi verificati, nessun selettore di stile. Provare preferenza Nova preesistente, temi, iframe, RTL, navigazione, frammenti, codice copiabile e layout mobile. |
| Compatibilità | Distinguere componenti che riusano UI locali, componenti semantici e markup con classi esplicite. Controllare letture dirette di variabili e portali autonomi |
| Distribuzione | Sito e JSON raggiungibili dal percorso Pages configurato, inclusa la versione precedente quando disponibile. Nessun pacchetto proprietario, vecchio foglio di override, import CSS proprietario o regola Fluent duplicata. Nessun requisito di typography per i 64 controlli. |
| Compatibilità React | Verificare i 62 controlli di `@fluent/react18` con Foundation e provider su React 18 e 19 e tutti i 64 item UI su React 19. Verificare ref reali, ID, selezione, focus del calendario, assenza di errori di hydration e peer risolti senza forzature. |
| Accessibilità visiva | Applicare [WCAG 2.2](https://www.w3.org/TR/WCAG22/) a livello AA. Verificare almeno 4,5:1 per testo normale, 3:1 per testo grande e indicazioni grafiche pertinenti, focus visibile e non interamente oscurato. Includere controlli manuali oltre alle prove automatiche. |

### Misure e limiti

Usare le stesse dipendenze, sorgenti scansionate, build di produzione e impostazioni di compressione. Separare CSS e JS, valori minificati, gzip e Brotli. Registrare dipendenze dirette e transitive, regole CSS, peso dei JSON, tempi di generazione e compilazione. Ripetere con typography. I sei controlli di riferimento sono Button, Input, Checkbox, Switch, Dialog e Popover.

| Scenario | Prodotto attuale completo | Senza gli otto override | Prototipo semantico minimo |
|---|---:|---:|---:|
| Nessun controllo | 16.224 | 5.040 | 1.736 |
| Button | 18.103 | 6.990 | 3.566 |
| Sei controlli | 20.563 | 9.538 | 5.947 |
| Selezione di 20 | 24.563 | 13.544 | 9.661 |
| Catalogo completo | 45.715 | 34.462 | 29.708 |

Misure di revisione in **byte CSS gzip**, ottenute in memoria con i sorgenti Nova. Il prototipo minimo esclude comportamenti che verranno trasferiti nei componenti. Questi valori servono a isolare i costi e non costituiscono previsioni del risultato finale.

In una prova Vite distinta, con l'app che importava soltanto Document e Button, il JS gzip è rimasto a 87.341 byte. Passando dalla scansione mirata a tutti i controlli, il CSS gzip è salito da 3.936 a 30.730 byte. Misurare entrambe le collezioni con un solo controllo importato. Rilevare separatamente il costo dei 62 controlli di `@fluent/react18`. La selezione storica di 20 serve solo al confronto delle misure. Separare costo di installazione, scansione Tailwind e codice eseguito. Per confrontare i provider misurare app vuota, Document, Document con Button e Section con Button nello stesso formato di build.

- [ ] Confrontare i risultati con i riferimenti fissati nell'incremento 01. Spiegare ogni aumento, misurare i benefici a parità funzionale e correggere dipendenze inutili o regressioni prive di motivazione. Conservare risultati e configurazioni riproducibili.

#### Obiettivi misurabili

| Indicatore | Obiettivo della prima versione |
|---|---|
| Pacchetti npm proprietari, import CSS proprietari manuali, fogli di override distribuiti | Zero per ciascuna voce |
| Utility proprietarie obbligatorie | Zero, salvo eccezioni di accessibilità dimostrate |
| Trasformatori AST proprietari, dipendenze runtime e JS del generatore nel consumer | Zero per ciascuna voce |
| Copie Base locali | Motivazione, diff e prova riproducibile per ogni copia. Nessuna quota preventiva |
| Foundation | 32 ruoli semantici. Riportare gli alias necessari, quelli già presenti e quelli effettivamente aggiunti |
| CSS gzip di Foundation sola e Foundation con Button | Inferiore al prodotto precedente a parità di funzionalità e di configurazione. Valutare e motivare ogni scostamento prima del rilascio |
| Catalogo e distribuzione | 64 UI, 69 item complessivi, 70 JSON incluso l'indice, un solo endpoint per tutti i framework a parità di versione |

### Test e CI
Riutilizzare le stesse fixture nei tre livelli. Eseguire i collaudi mirati quando si chiude l'incremento interessato e riservare le ripetizioni complete alle release e agli aggiornamenti upstream.

| Livello | Frequenza | Copertura |
|---|---|---|
| Strutturale | Ogni modifica | Generazione deterministica, controllo delle differenze, schema, grafo, marker, tipi e assenza di riferimenti al generatore |
| Funzionale | Ogni pull request | Provider e selezione di 23 controlli su React 18 e 19. Verificare le UI disponibili nella fase corrente e quelle modificate. Provare installazione mirata, `@fluent/react18` su React 18 e `@fluent/all` su React 19 con CLI fissata, simulando le collezioni fino all'incremento 10 |
| Completo | Release e aggiornamenti upstream | Tutti i 62 item compatibili in isolamento su React 18 e tutti i 64 su React 19, collezioni nei rispettivi ambienti, migrazione, configurazioni, confronti visivi e prova con CLI `latest` |

La selezione per le prove frequenti comprende i seguenti 23 controlli. La verifica completa delle collezioni resta obbligatoria per il rilascio.

| Incremento | Controlli da aggiungere alle prove frequenti della CI | Totale progressivo |
|---|---|---:|
| 06 | Button, Input, Textarea, InputGroup, Checkbox, Dialog, Calendar, Combobox | 8 |
| 07 | Separator, Label, Badge, Skeleton, Avatar, RadioGroup, Switch, Select | 16 |
| 08 | Tooltip, Popover, DropdownMenu | 19 |
| 09 | Card, Alert, Tabs, Table | 23 |

Concentrare le combinazioni dei tre percorsi CSS su Foundation, Button, Calendar e le due collezioni. Aggiungere casi per singola UI solo quando una dipendenza specifica o una regressione lo richiede. Misurare la durata dei job rispetto al limite attuale di 15 minuti della CI. Evitare snapshot duplicati del solo testo CSS.

### Aggiornamenti e ripristino

**Installazione nuova.** La CLI installa la Foundation insieme al controllo e aggiunge gli alias mancanti. Il consumer monta il provider appropriato.

**Migrazione dalla versione precedente.** Sia il registry di `main` sia quello di `14eb354` dichiarano 53 alias, dei quali 21 contengono riferimenti `--nova-*`. La conservazione degli alias preesistenti con `registry:lib` può lasciare questi riferimenti dopo il ritiro del vecchio CSS. Predisporre una guida con confronto prima e dopo, senza introdurre un migratore proprietario.

| Dichiarazioni storiche da confrontare | Quantità | Azione nel consumer |
|---|---:|---|
| `shadow-*` e `inset-shadow-*` | 7 + 3 | Ripristinare gli alias originali del consumer o i default Tailwind per le sole dichiarazioni introdotte dal vecchio tema |
| `font-sans`, `font-heading`, `font-mono` | 3 | Verificare le famiglie personalizzate e la resa fuori scope prima della pulizia |
| `radius-xs` fino a `radius-4xl` | 8 | Verificare la scala del consumer e i raggi dei provider dopo il ripristino |

- [ ] Provare la migrazione da `main` e dalla configurazione con provider di `14eb354`. Confrontare le dichiarazioni con il manifesto della versione di provenienza in tutti i blocchi `@theme inline`. Conservare e riconciliare manualmente le personalizzazioni. Rimuovere solo le dichiarazioni obsolete riconosciute, verificare gli alias colore e confrontare il risultato con un'installazione pulita. Controllare anche gli stili calcolati fuori dallo scope Fluent.

- [ ] Per ogni nuova revisione confrontare hash, componenti, marker, classi esterne, API, dipendenze e token Microsoft. Segnalare le copie locali divergenti per revisione manuale. Rigenerare e collaudare prima di cambiare la revisione bloccata.
- [ ] Aggiornare README, CONTRIBUTING, guida alle sezioni isolate e playground. Pubblicare una tabella di migrazione per utility ritirate, nomi tipografici, densità, varianti e import. Descrivere i limiti dei portali e la diversa gestione dello stile fuori dal provider.
- [ ] Trattare il passaggio come incompatibile con il vecchio modello. Conservare la versione precedente del registry e la corrispondenza tra revisioni. Definire il numero di release in base allo stato delle pubblicazioni.
- [ ] Provare l'upgrade in una copia del consumer con modifiche locali. Confrontare i file prima di sovrascriverli, preservare le personalizzazioni e rimuovere i vecchi import solo dopo aver verificato le regole integrate e l'assenza di dipendenze residue dai fogli precedenti. In caso di regressione ripristinare insieme sorgenti UI, provider, CSS, configurazione, dipendenze e lockfile della precedente istantanea verificata.

- [ ] Confrontare le regole gestite nella versione precedente e rimuovere esplicitamente quelle obsolete. La reinstallazione non garantisce la pulizia delle vecchie dichiarazioni. Verificare il [ripristino dell'endpoint versionato](#pubblicazione-su-github-pages) con tutte le dipendenze sulla stessa versione.
- [ ] Ripetere i comandi pubblici per Button, `@fluent/react18`, `@fluent/all` e typography contro l'endpoint definitivo. Ritirare i vecchi percorsi solo dopo installazione, aggiornamento e ripristino riusciti. Archiviare risultati delle prove, differenze visuali motivate, configurazioni supportate e costi misurati.

### Decisioni da chiudere per fase

| Priorità | Entro | Evidenza richiesta |
|---|---|---|
| P0 | 02 | Casi minimi React 18, ref fino al DOM, selezione in Combobox, focus DOM in Calendar e corrispondenza del tema tra trigger e portale dimostrati |
| P1 | 03 | Parità Nova, determinismo, distinzione tra classi strutturali e utility, inventario delle posizioni fuori mappa |
| P1 | 04–05 | Prerequisiti CSS, configurazioni CLI, percorso Pages locale, alias effettivi, idempotenza, contrasto, contratti dei provider e focus accessibile |
| P1 | 06–09 | Confronti con `main`, API e modificatori verificati per gruppo. Posizioni fuori mappa di Calendar, InputOTP e Sonner coperte nei rispettivi incrementi. Prove React 18 su 57 controlli completate entro l’incremento 09 |
| P1 | 10 | Ultimi sette confronti con `main`, peer dei componenti AI, `@fluent/react18` collaudato con 62 controlli, `@fluent/all` con 64 su React 19 ed estensione typography collaudata a parte |
| P1 | 11–12 | Migrazione dei consumer e pulizia dei vecchi alias, isolamento dei temi tra root React, pubblicazione su Pages, aggiornamento e ripristino prima del ritiro definitivo |
| P2 | 11–12 | Riduzione delle demo e delle copie persistenti, tempi della CI e benefici misurati |
| P3 | Dopo le misure | Ulteriori composizioni condivise motivate da duplicazioni reali |

**Completamento** — Chiudere i 12 incrementi e le 64 schede solo con prove registrate. Il registry deve installare la Foundation, ogni singolo componente e le due collezioni negli ambienti dichiarati, senza pacchetti proprietari, import CSS proprietari, gli otto fogli precedenti o la necessità di typography. La prima versione richiede `@fluent/react18` con 62 controlli collaudati su React 18 e 19, `@fluent/all` con 64 controlli su React 19 e il comportamento invariato di `radius-tokens.ts`.

## Perfezionamento dei singoli controlli

Dopo la prima versione, valutare un controllo alla volta in base agli scostamenti annotati e al riscontro degli utilizzatori. Quando esiste un equivalente Fluent UI 9, confrontarlo a parità di tema, dimensione e stato. Intervenire solo dove il miglioramento percepibile giustifica il costo di manutenzione, preferendo modifiche locali alla Style Map. Verificare nuovamente accessibilità, API e composizioni interessate prima di aggiornare il riferimento visivo del controllo.
