# Nova Fluent · Risultati della verifica

Le [verifiche per v1.0.0-rc.1](rc1.md) coprono l’installazione indipendente, il focus da tastiera e il contratto pubblico del registry.

La [revisione degli stati interattivi](states.md) aggiorna le misure di peso, gli esempi e i risultati dopo il controllo del playground. Le tabelle sotto descrivono la versione precedente alla revisione.

Le [quattro verifiche per la v1.0.0](hardening.md) estendono queste misure a Firefox, WebKit, Next.js, SPFx, aggiornamenti delle dipendenze e primo utilizzo del playground.

Il 19 dicembre 2026 la CLI ha risolto e installato **64 moduli su 64**. Il [manifesto](../../playground/src/demos/registry-install.json) corrisponde a Base Nova `c666d3cf934de461faf5ebfb24717cf06ab3bbd5`. L’[indice](https://ui.shadcn.com/r/styles/base-nova/registry.json) contiene anche Form senza file. Il playground lo compone con Base UI e aggiunge Data Table, Date Picker e Typography. Nessuna modifica nei controlli, in `cn()` o nei quattro sorgenti dei provider.

## Installazione e aggiornamento

Node 22.20.0, pnpm 10.33.4, shadcn 4.24.1, Tailwind 4.3.5, Vite 8.4.2, React 19.2.3, Base UI 1.9.0, Fluent UI React 9.75.3, Chromium 148.0.7778.96 con Playwright 1.60.0. Il [generatore](../../scripts/generate.mjs) produce un item `registry:theme` con CSS, quattro sorgenti e tre licenze. Nessun import manuale o riscrittura degli alias. Il workspace dei provider è privato.

- Verifica in rete con `node scripts/fixtures/nova-fluent/catalog.mjs`. In due app React vuote, con e senza `--font-heading: var(--font-sans)` in `@theme inline`, eseguire `shadcn add` con i nomi espliciti del [catalogo verificato](../../scripts/fixtures/nova-fluent/catalog.mjs), incluso Sonner. I tre supporti sono `src/lib/highlighter.tsx`, `src/hooks/use-mobile.ts` e `src/hooks/use-highlighted-code.ts`. Installate le dipendenze con npm 11.19.1. La ripetizione ha riutilizzato i pacchetti già installati con npm in modalità `package-lock-only` e verificato il lockfile e la compilazione TypeScript. La CLI ha risolto input-otp 1.5.0, react-resizable-panels 4.27.5 e sonner 2.0.8. Per la riproducibilità delle immagini il playground mantiene rispettivamente 1.4.2, 4.11.2 e 2.0.7.
- Installato `dist/registry/fluent.json` prima e dopo i controlli in entrambe le configurazioni. In ciascuna sequenza tutti i 64 file coincidono con la relativa installazione Nova. Con alias coincidono anche i 64 hash del manifesto. Senza alias la CLI toglie `font-heading` dai titoli di Alert Dialog, Card, Dialog, Drawer, Empty, Questionnaire e Sheet già nella prova Nova. I restanti 57 hash coincidono. Lasciare la scelta dell’alias all’app evita di cambiare i sorgenti in base all’ordine di installazione.
- `pnpm test:registry` verifica tre percorsi CSS, alias e UI personalizzati. Tre passaggi per percorso senza formatter o con Prettier 3.9.9 a 80 e 120 colonne, 27 installazioni senza duplicati. La CLI confronta il testo dei selettori. Il generatore stabilizza quelli che Prettier spezza in modo diverso con un commento vuoto interno. Sul consumer completo, `add --diff` per il CSS rileva solo formattazione e per Section nessuna modifica. Altri formatter richiedono una verifica dedicata.
- `pnpm test:fluent-upgrade` riproduce la [migrazione manuale](../../README.md#migrating-from-pre-v1) da `theme` e `theme-src-app` di `14eb354`. Controlla l’identità con una nuova installazione, il ripristino completo e tre arresti su modifiche non riconosciute. I valori che il vecchio item aveva sovrascritto richiedono il CSS precedente. Rispondere esplicitamente alla richiesta sui provider locali. Con stdin chiuso la CLI può terminare con codice zero prima di applicare il tema.
- Il [blocco ReUI Command](https://reui.io/r/base-nova/c-command-2.json) installato dal JSON originale ha riusato il Button locale con `rounded-full` e `data-local`. Aggiunti Command, Dialog, Input, InputGroup, Textarea e `cmdk@1.1.1` al lockfile. Import e alias locali conservati. Il blocco non aggiunge CSS. La direttiva `use client` si trova in InputGroup anziché in Command già prima del tema, rispetto all’installazione congiunta delle 64 UI. Apertura, filtro Billing, Escape e ritorno al trigger verificati su Nova e sui due provider, chiaro e scuro. Il portale di Section conserva il brand senza modificare html. Il blocco mantiene il suo colore esplicito di selezione. Non copre portali autonomi o CSS di altri registry.

## Peso

Valori in byte nel formato **minificato / gzip / Brotli**. I sei scenari di `pnpm test:fluent-consumer` scansionano sempre i provider. La [fixture Vite](../../scripts/fixtures/nova-fluent/measure.mjs) fissa le sorgenti e comprime gli asset con Node. L’obiettivo flessibile è 3.000 B gzip aggiuntivi.

| Scansione | Nova | v0.9.0 | Nova Fluent | Δ gzip | Oltre 3.000 |
|---|---:|---:|---:|---:|---:|
| Nessuna UI | 9262 / 2408 / 2058 | 194371 / 24250 / 18703 | 39991 / 7419 / 6533 | +5011 | 2011 |
| Button | 20407 / 4207 / 3677 | 205326 / 26101 / 20062 | 51686 / 8961 / 7832 | +4754 | 1754 |
| Sei UI | 36504 / 6586 / 5805 | 221542 / 28554 / 22088 | 68851 / 11514 / 9946 | +4928 | 1928 |
| Profilo | 55596 / 8782 / 7687 | 240787 / 30731 / 23907 | 90624 / 13916 / 11788 | +5134 | 2134 |
| Scadenze | 50750 / 8979 / 7880 | 235852 / 30826 / 24025 | 83351 / 13986 / 11959 | +5007 | 2007 |
| Catalogo | 213201 / 30826 / 23916 | 398977 / 52779 / 39912 | 257449 / 36953 / 28046 | +6127 | 3127 |

Nel consumer reale Vite ha mantenuto le esportazioni delle 64 UI. Tailwind ha scansionato automaticamente `src` con la stessa struttura, i tre supporti e i file dei provider. Il JS iniziale comprende React DOM e l’app minima. Document aggiunge il provider e `webLightTheme`.

| Alias titolo | Configurazione | CSS | JS |
|---|---|---:|---:|
| Presente | Nova | 213553 / 30932 / 24012 | 1293857 / 392804 / 322759 |
| Presente | Nova + Document | 213553 / 30932 / 24012 | 1335705 / 406854 / 333555 |
| Presente | Fluent + Document | 257640 / 37004 / 28109 | 1335705 / 406854 / 333555 |
| Assente | Nova | 213476 / 30906 / 23961 | 1293766 / 392784 / 323094 |
| Assente | Nova + Document | 213476 / 30906 / 23961 | 1335614 / 406826 / 333562 |
| Assente | Fluent + Document | 257563 / 36987 / 28143 | 1335614 / 406826 / 333562 |

Con e senza alias il costo aggiuntivo del CSS è rispettivamente 6.072 e 6.081 B gzip, 3.072 e 3.081 oltre obiettivo. Il JS aumenta di 14.050 e 14.042 B gzip per Document. L’installazione del solo CSS non aggiunge JS. Il JSON dell’item con i sorgenti pesa 54.359 B prima della compressione e non è un asset runtime.

### Scelte di costo

Il [registro](../nova-fluent-plan.md#registro-delle-iterazioni) e le [misure per scenario](measurements.csv) documentano le prove intermedie. Rispetto ai 52.779 B gzip di v0.9.0, il catalogo completo risparmia 15.826 B (30,0%). Con sei controlli il risparmio è di 17.040 B (59,7%). La configurazione da +2.934 B sul catalogo lasciava problemi di contrasto, focus, zoom, direzione e gerarchia di Alert Dialog. Fra le 194 coppie iniziali, 19 superavano il 10% di scarto. Input OTP scuro arrivava al 27,90%.

Sulla variante intermedia da +4.828 B, togliere le media query riduceva il delta a +4.250 B e cancellava fra l’altro gli indicatori a colori forzati. Togliere invece le utility su richiesta riduceva il delta a +4.276 B e perdeva linea inferiore e precedenza responsive. Senza UI le stesse rimozioni portavano da +4.764 a +4.247 e +4.421 B. I risparmi non sono sommabili. Restano statiche le regole su slot e gli stili per l’accessibilità. Le utility dipendono anche dalle classi dei provider ed estranee ai controlli. Già Button richiama `border-input`.

Rimossi i sei alias di raggio inutilizzati nella configurazione Nova e la scala 5xl senza consumatori, rispettivamente 38 e 11 B gzip risparmiati in prove separate sul catalogo. Mantenuti 3xl e 4xl per Typography. In un’app con alias inline, `rounded-xl` può risultare 11,2 px anziché 12. Il Badge usa direttamente il raggio da 6 px. La scelta preserva gli alias del consumer.

## Confronti nel browser

Le due esecuzioni iniziali sul prototipo hanno riprodotto i 18 pesi gzip delle tre varianti. Rispetto al [CSV visivo](baseline/confronto-main.csv), in ordine di tabella, le differenze iniziali erano +28, +32, 0, 0, +38, +241 e +2 pixel. Geist è fissato anche sul body dei portali e il puntatore rimane sul trigger. La colonna finale confronta la versione consegnata con il CSV originale.

I [sette confronti](../../scripts/fixtures/nova-fluent/visual.mjs) usano il CSS storico di `36870754c8da05238bc986f94c9cc7a704b85cce`, le stesse UI, Geist e provider, data fissa e movimento ridotto. Una modifica intenzionale della Card ha superato la soglia su 110532 pixel. Dopo il ripristino zero pixel cambiati rispetto al candidato iniziale. Si contano i pixel con uno scarto assoluto maggiore di 12 in almeno un canale RGB.

| Vista | Modalità | Pixel totali | Nova vs v0.9 | Fluent vs v0.9 | Scarto Fluent | Δ pixel sul prototipo |
|---|---|---:|---:|---:|---:|---:|
| profilo | light | 178600 | 27259 | 725 | 0.406% | +630 |
| profilo | dark | 178600 | 114243 | 350 | 0.196% | +249 |
| scadenze | light | 275880 | 23825 | 26 | 0.009% | +0 |
| scadenze | dark | 275880 | 207048 | 838 | 0.304% | +820 |
| gruppo | dark | 178600 | 114243 | 668 | 0.374% | +255 |
| popover | dark | 178600 | 115674 | 2324 | 1.301% | +458 |
| dialog | dark | 178600 | 100112 | 2997 | 1.678% | +193 |

Profilo cambia soprattutto per peso del Badge e contrasto delle schede inattive. Scadenze scuro usa un indicatore di progresso più leggibile. Nei ritagli di Popover e Dialog incide anche il pulsante sotto il puntatore. Il catalogo sotto misura separatamente le superfici aperte.

I 23 casi originali incrociati con Document e Section, chiaro e scuro, 390 e 980 px danno 184/184. Separatamente passano 32 confronti a riposo e in focus per `sm:bg-blue-200` e `dark:sm:bg-green-800`, 24 per `disabled:bg-transparent`, `dark:bg-transparent` e `bg-input`, più otto confronti sull’opacità di Previous disabilitato. Con il solo `sm:bg-blue-200` in scuro prevale lo stile scuro predefinito anche in Nova. L’ordinamento di `@utility` usa `--tw-sort` di Tailwind 4.3.5. Ripetere le prove a ogni aggiornamento. La [prova sugli assi](../../playground/scripts/composition.test.ts) confronta anche gap, padding e inset parziali su Field, Alert, Alert Dialog e InputGroup. Per esempio `gap-y-1 md:gap-2` passa da 4 a 8 px, `py-0 md:p-4` da 0 a 16 px. Le regole di spaziatura di Field e Alert Dialog dipendono dal layout Nova `flex` e `grid`.

Altri 48 confronti su Button verificano lo sfondo di outline, l’hover e lo spessore dell’anello del primario con `sm:` e `dark:sm:`. Passano anche 24 stati del primario standard e 16 confronti da tastiera dell’Input invalido con `bg-none`. In quest’ultimo caso il focus mostra un anello da 3 px o il contorno a colori forzati, distinti dallo stato a riposo.

I filtri Tailwind `--value` e `--modifier` nel secondo argomento di `var()` limitano la generazione delle singole dichiarazioni di sfondo. Il valore residuo, per esempio `primary 80`, serve alla selezione e non costituisce un colore di riserva. Occorre un tema Microsoft completo che definisca i token di stato e trasparenza.

Il [contratto](../../scripts/fluent-baseline.test.mjs) segnala la perdita di slot e classi per modulo. Il parser TypeScript riconosce le stringhe letterali JSX, CVA e useRender. Raggruppa le varianti dello stesso slot e associa il modulo per prefisso più specifico. Rivedere il controllo se cambia la convenzione upstream. Simulando la perdita dei riferimenti su Input e Button il campo resta editabile e Invio attiva il pulsante.

Le prove coprono SSR e hydration di Document, Section annidate, due root, Teams, cambio brand a popup aperto, direzione, smontaggio e ritorno del focus. Verificati tastiera, focus di InputGroup con e senza gradiente, contrasto di testi e indicatori campionati in sei palette, colori forzati, movimento ridotto e ingrandimento al 200%. La prova client con React 18.3.1 è limitata alle [sezioni isolate](../embedded.md). Restano i [limiti dei ref](../../README.md#react-1831-and-refs). Il perimetro non comprende una certificazione di accessibilità, tutti i browser o un host SharePoint reale.

A 320 px con radice a 32 px, Calendar With Presets scorre nel contenitore e Questionnaire Resume manda le azioni a capo in entrambe le direzioni. Sono adattamenti delle [demo](../../playground/src/layout.css). Per popup stretti, icone fisiche e altre composizioni RTL restano utili gli override dell’app. ButtonGroup conserva i raggi fisici di Nova anche in RTL. Il contrasto dei placeholder disabilitati resta attenuato. La destinazione dei portali indipendenti spetta all’app. Per isolare anche il CSS globale vedere la [guida embedded](../embedded.md).

## Catalogo

[Prova ripetibile](../../scripts/parity.test.mjs) con `pnpm build` e `pnpm test:parity`. Il confronto alterna i fogli a DOM invariato su Chromium 820 × 900. Le immagini esterne usano lo stesso avatar locale. I ritagli coprono il primo esempio indicato, fino al limite della viewport. I file e le proprietà per stato sono in `dist/validation/catalog/catalog.json`, le coppie PNG in `dist/validation/catalog/index.html`. Delle 194 coppie esaminate, 77 non hanno pixel sopra soglia. Solo Collapsible scuro supera il 10% di scarto, per il colore richiesto dalla demo. Le percentuali riportano riposo ed eventuale apertura o selezione. Il controllo automatico del 50% intercetta perdite macroscopiche del tema. La valutazione visiva considera anche contenuto, leggibilità, stati e densità.

Stati rilevati nei due temi, con confronto degli stili calcolati per 136 base, 96 hover, 88 pressione, 94 focus, 24 errore, 42 disabilitato, 38 apertura, 26 selezione. Ogni pagina verifica in entrambi i temi un override sul nodo campione dopo il merge con `cn()`. Command impone già `rounded-xl!`, quindi il suo caso usa l’opacità. Le prove del consumer verificano a parte il passaggio reale di `className` in React.

I percorsi sono relativi al playground. «OK» indica file installato identico a Nova nei due ordini e hash coincidente con il manifesto con alias titolo. Le composizioni non aggiungono moduli installabili.

| Modulo o pagina | Percorso e installazione | Demo | Chiaro % | Scuro % | Stati | Override OK | Valutazione |
|---|---|---|---:|---:|---|---|---|
| accordion | OK `src/components/ui/accordion.tsx` | `?component=accordion#example-basic` | 0.00 / 5.57 | 0.00 / 5.54 | base, hover, pressione, focus, disabilitato, apertura | `rounded-full` | Focus di Nova più largo sul trigger aperto. |
| alert | OK `src/components/ui/alert.tsx` | `?component=alert#example-basic` | 0.77 | 1.01 | base | `rounded-full` | Inset logico e bordo del messaggio. Le azioni lunghe vanno a capo. |
| alert-dialog | OK `src/components/ui/alert-dialog.tsx` | `?component=alert-dialog#example-basic` | 0.00 / 0.06 | 0.00 / 0.51 | base, hover, pressione, focus, apertura | `rounded-full` | Stesso titolo e padding di 24 px. Raggio calcolato da Nova. |
| aspect-ratio | OK `src/components/ui/aspect-ratio.tsx` | `?component=aspect-ratio#example-16-9` | 0.00 | 0.00 | base | `rounded-full` | Nessuno scarto sopra soglia nel campione. |
| attachment | OK `src/components/ui/attachment.tsx` | `?component=attachment#example-files` | 0.11 | 0.13 | base, hover, pressione, focus | `rounded-full` | Raggio Nova. Testo di errore con colore di stato leggibile. |
| avatar | OK `src/components/ui/avatar.tsx` | `?component=avatar#example-sizes` | 0.00 | 0.00 | base | `rounded-full` | Nessuno scarto sopra soglia nel campione. |
| badge | OK `src/components/ui/badge.tsx` | `?component=badge#example-variants` | 5.10 | 7.77 | base | `rounded-full` | Link e distruttivo usano inchiostri con maggiore contrasto sul tema scuro. |
| breadcrumb | OK `src/components/ui/breadcrumb.tsx` | `?component=breadcrumb#example-basic` | 0.00 | 0.00 | base, hover, pressione, focus | `rounded-full` | Nessuno scarto sopra soglia nel campione. |
| bubble | OK `src/components/ui/bubble.tsx` | `?component=bubble#example-sizes` | 0.08 | 0.06 | base | `rounded-full` | Raggio Nova e testo distruttivo con contrasto verificato. |
| button | OK `src/components/ui/button.tsx` | `?component=button#example-variants-sizes` | 0.00 | 6.04 | base, hover, pressione, focus, errore, disabilitato | `rounded-full` | Link e azione distruttiva usano colori di primo piano. Disabled outline conserva l’opacità Nova. |
| button-group | OK `src/components/ui/button-group.tsx` | `?component=button-group#example-basic` | 0.00 | 0.00 | base, hover, pressione, focus | `rounded-full` | Nessuno scarto sopra soglia nel campione. |
| calendar | OK `src/components/ui/calendar.tsx` | `?component=calendar#example-single` | 0.02 / 0.02 | 0.02 / 0.02 | base, hover, pressione, focus, disabilitato, selezione | `rounded-full` | Giorno selezionato chiaro anche sotto il puntatore. Contorno di focus di Nova. |
| card | OK `src/components/ui/card.tsx` | `?component=card#example-default-size` | 0.00 | 0.00 | base | `rounded-full` | Scarto inferiore allo 0,005% per bordi e arrotondamenti. |
| carousel | OK `src/components/ui/carousel.tsx` | `?component=carousel#example-basic` | 0.23 | 0.24 | base, hover, pressione, focus | `rounded-full` | Previous disabilitato conserva la riduzione di opacità di Nova. |
| chart | OK `src/components/ui/chart.tsx` | `?component=chart#example-area-chart` | 0.00 | 0.00 | base | `rounded-full` | Scarto inferiore allo 0,005% per bordi e arrotondamenti. |
| checkbox | OK `src/components/ui/checkbox.tsx` | `?component=checkbox#example-basic` | 0.00 / 0.51 | 0.00 / 0.50 | base, hover, pressione, focus, errore, disabilitato, selezione | `rounded-full` | Anello di focus Nova sulla selezione. Indicatore misto visibile anche a colori forzati. |
| code-block | OK `src/components/ui/code-block.tsx` | `?component=code-block#example-plain` | 5.87 | 5.75 | base | `rounded-full` | Bordo e tratto del testo monospaziato di Nova. Segno di rimozione con colore di stato. |
| collapsible | OK `src/components/ui/collapsible.tsx` | `?component=collapsible#example-file-tree` | 1.91 / 4.01 | 1.87 / 10.09 | base, hover, pressione, focus, apertura | `rounded-full` | La demo imposta text-foreground sui file. Mantenuta la richiesta esplicita al posto del blu storico. |
| combobox | OK `src/components/ui/combobox.tsx` | `?component=combobox#example-basic` | 0.06 / 0.61 | 0.06 / 0.56 | base, hover, pressione, focus, errore, disabilitato, apertura, selezione | `rounded-full` | Bordo e ombra del popup, testo disabilitato senza doppia attenuazione. |
| command | OK `src/components/ui/command.tsx` | `?component=command#example-inline` | 6.70 | 7.35 | base, hover, pressione, focus | `opacity-60` | Conservato bg-input/30 esplicito sul gruppo di ricerca. Il focus resta sul gruppo. |
| context-menu | OK `src/components/ui/context-menu.tsx` | `?component=context-menu#example-basic` | 0.00 / 0.00 | 0.00 / 0.00 | base, hover, apertura | `rounded-full` | Nessuno scarto sopra soglia nel campione. |
| data-table | Composizione | `?component=data-table#example-demo` | 5.53 / 5.85 | 5.53 / 5.66 | base, hover, pressione, focus, selezione | `rounded-full` | Colonna di selezione da 44 px a 16 px di base. Badge con tinte Nova, anello e bordi delle righe. |
| date-picker | Composizione | `?component=date-picker#example-demo` | 0.61 / 0.00 | 0.88 / 0.00 | base, hover, pressione, focus, apertura | `rounded-full` | Differenza sul trigger. Calendario aperto allineato. |
| dialog | OK `src/components/ui/dialog.tsx` | `?component=dialog#example-with-form` | 0.00 / 0.06 | 0.00 / 0.02 | base, hover, pressione, focus, apertura | `rounded-full` | Riservato spazio solo sul titolo per il pulsante di chiusura. |
| direction | OK `src/components/ui/direction.tsx` | `?component=direction#example-rtl` | 0.94 | 0.92 | base, hover, pressione, focus | `rounded-full` | Spaziature Nova e indicatori direzionali, verificati anche in RTL. |
| drawer | OK `src/components/ui/drawer.tsx` | `?component=drawer#example-demo` | 0.00 / 0.00 | 0.00 / 0.01 | base, hover, pressione, focus, apertura | `rounded-full` | Demo Header and Footer con titolo, descrizione e azioni. Raggio Nova. |
| dropdown-menu | OK `src/components/ui/dropdown-menu.tsx` | `?component=dropdown-menu#example-basic` | 0.00 / 0.18 | 0.00 / 0.32 | base, hover, pressione, focus, apertura | `rounded-full` | Ombra del popup e focus delle voci. |
| empty | OK `src/components/ui/empty.tsx` | `?component=empty#example-basic` | 0.41 | 0.42 | base | `rounded-full` | Raggi Nova sulla superficie interna. |
| field | OK `src/components/ui/field.tsx` | `?component=field#example-input-fields` | 0.31 | 0.38 | base, hover, pressione, focus, errore, disabilitato | `rounded-full` | Label regolare e didascalia 12/16. Errore sul bordo e sul messaggio. |
| form | Composizione | `?component=form#example-submit-and-validate` | 0.02 | 0.02 | base, hover, pressione, focus, errore | `rounded-full` | Form di Base UI, Field e Input con validazione. Varia il bordo del campo. |
| hover-card | OK `src/components/ui/hover-card.tsx` | `?component=hover-card#example-sides` | 0.00 / 0.19 | 0.00 / 0.17 | base, hover, focus, apertura | `rounded-full` | Ombra e raggio del popup di Nova. |
| input | OK `src/components/ui/input.tsx` | `?component=input#example-basic` | 0.04 | 0.03 | base, hover, pressione, focus, errore, disabilitato | `rounded-full` | Linea inferiore sul bordo, senza raddoppiare il ring. |
| input-group | OK `src/components/ui/input-group.tsx` | `?component=input-group#example-basic` | 3.99 | 4.08 | base, hover, pressione, focus, errore, disabilitato | `rounded-full` | Rimossa la doppia attenuazione del testo disabilitato. Il placeholder resta tenue. Spazi logici in RTL. |
| input-otp | OK `src/components/ui/input-otp.tsx` | `?component=input-otp#example-form` | 0.00 | 0.00 | base, hover, pressione, focus, disabilitato | `rounded-full` | Scarto inferiore allo 0,005% per bordi e arrotondamenti. |
| item | OK `src/components/ui/item.tsx` | `?component=item#example-default` | 0.00 | 0.00 | base | `rounded-full` | Nessuno scarto sopra soglia nel campione. |
| kbd | OK `src/components/ui/kbd.tsx` | `?component=kbd#example-basic` | 0.00 | 0.00 | base | `rounded-full` | Nessuno scarto sopra soglia nel campione. |
| label | OK `src/components/ui/label.tsx` | `?component=label#example-with-checkbox` | 0.00 / 0.49 | 0.00 / 0.49 | base, hover, pressione, focus, selezione | `rounded-full` | Varia l’anello della casella associata. |
| marker | OK `src/components/ui/marker.tsx` | `?component=marker#example-markers` | 0.11 | 0.11 | base | `rounded-full` | Piccola differenza sul separatore. Contrasto forzato verificato. |
| menubar | OK `src/components/ui/menubar.tsx` | `?component=menubar#example-basic` | 0.00 / 0.00 | 0.00 / 0.54 | base, hover, pressione, focus, apertura | `rounded-full` | Focus da tastiera con sfondo e ring, ombra del menu. |
| message | OK `src/components/ui/message.tsx` | `?component=message#example-message` | 0.06 | 0.04 | base | `rounded-full` | Raggi e colori dei controlli interni. |
| message-scroller | OK `src/components/ui/message-scroller.tsx` | `?component=message-scroller#example-chat` | 0.00 | 0.00 | base, hover, pressione, focus | `rounded-full` | Scarto inferiore allo 0,005% per bordi e arrotondamenti. |
| native-select | OK `src/components/ui/native-select.tsx` | `?component=native-select#example-basic` | 0.04 | 0.03 | base, hover, pressione, focus, errore, disabilitato, selezione | `rounded-full` | Bordo inferiore. Chevron fisico di Nova. |
| navigation-menu | OK `src/components/ui/navigation-menu.tsx` | `?component=navigation-menu#example-basic` | 0.00 / 0.54 | 0.00 / 0.54 | base, hover, focus, disabilitato, apertura | `rounded-full` | Raggio e ombra del pannello aperto. |
| pagination | OK `src/components/ui/pagination.tsx` | `?component=pagination#example-basic` | 0.00 | 0.00 | base, hover, pressione, focus, disabilitato | `rounded-full` | Nessuno scarto sopra soglia nel campione. |
| popover | OK `src/components/ui/popover.tsx` | `?component=popover#example-basic` | 0.00 / 0.00 | 0.00 / 0.00 | base, hover, pressione, focus, apertura | `rounded-full` | Nessuno scarto sopra soglia nel campione. |
| progress | OK `src/components/ui/progress.tsx` | `?component=progress#example-progress-bar` | 0.00 | 6.03 | base | `rounded-full` | In scuro aumenta il contrasto della barra. Movimento ridotto verificato. |
| questionnaire | OK `src/components/ui/questionnaire.tsx` | `?component=questionnaire#example-standalone` | 1.50 / 2.88 | 1.48 / 2.86 | base, hover, pressione, focus, disabilitato, selezione | `rounded-full` | Spazi, contorni di scelta e leggibilità degli errori. |
| radio-group | OK `src/components/ui/radio-group.tsx` | `?component=radio-group#example-basic` | 0.00 / 0.00 | 0.00 / 0.00 | base, hover, pressione, focus, errore, disabilitato, selezione | `rounded-full` | Nessuno scarto sopra soglia nel campione. |
| resizable | OK `src/components/ui/resizable.tsx` | `?component=resizable#example-horizontal` | 0.00 | 0.00 | base, hover, pressione, focus | `rounded-full` | Nessuno scarto sopra soglia nel campione. |
| scroll-area | OK `src/components/ui/scroll-area.tsx` | `?component=scroll-area#example-vertical` | 0.12 | 0.13 | base | `rounded-full` | Thumb con tratto accessibile in entrambe le modalità. |
| select | OK `src/components/ui/select.tsx` | `?component=select#example-basic` | 1.12 / 0.17 | 1.34 / 0.20 | base, hover, pressione, focus, errore, disabilitato, apertura, selezione | `rounded-full` | Bordo, allineamento e ombra del popup. |
| separator | OK `src/components/ui/separator.tsx` | `?component=separator#example-horizontal` | 0.00 | 0.00 | base | `rounded-full` | Nessuno scarto sopra soglia nel campione. |
| sheet | OK `src/components/ui/sheet.tsx` | `?component=sheet#example-with-form` | 0.00 / 0.26 | 0.00 / 0.01 | base, hover, pressione, focus, apertura | `rounded-full` | Raggio e spazio riservato per la chiusura sul titolo. |
| sidebar | OK `src/components/ui/sidebar.tsx` | `?sidebar-preview=standard` | 1.32 | 3.29 | base, hover, pressione, focus | `rounded-full` | Indicatore attivo interno al pulsante, resiste al clipping. Conservati gli inset Nova in modalità icona. |
| skeleton | OK `src/components/ui/skeleton.tsx` | `?component=skeleton#example-avatar` | 0.00 | 0.00 | base | `rounded-full` | Nessuno scarto sopra soglia nel campione. |
| slider | OK `src/components/ui/slider.tsx` | `?component=slider#example-range` | 0.00 | 1.14 | base, hover, pressione, focus, disabilitato | `rounded-full` | In scuro aumenta il contrasto della traccia attiva. |
| sonner | OK `src/components/ui/sonner.tsx` | `?component=sonner#example-basic` | 0.00 / 0.00 | 0.00 / 0.00 | base, hover, pressione, focus, apertura | `rounded-full` | Nessuno scarto sopra soglia nel campione. |
| spinner | OK `src/components/ui/spinner.tsx` | `?component=spinner#example-basic` | 0.74 | 0.74 | base | `rounded-full` | Icona nel colore del testo con animazione Nova. |
| switch | OK `src/components/ui/switch.tsx` | `?component=switch#example-basic` | 0.00 / 0.67 | 0.00 / 0.66 | base, hover, pressione, focus, errore, disabilitato, selezione | `rounded-full` | Focus di Nova e corsa logica del cursore per RTL e zoom. |
| table | OK `src/components/ui/table.tsx` | `?component=table#example-basic` | 1.09 | 2.31 | base | `rounded-full` | Bordo incluso nel calcolo dell’altezza delle celle. La tabella può crescere col contenuto. |
| tabs | OK `src/components/ui/tabs.tsx` | `?component=tabs#example-basic` | 1.32 / 1.14 | 0.45 / 0.54 | base, hover, pressione, focus, disabilitato, selezione | `rounded-full` | Maggior contrasto per i trigger inattivi. |
| textarea | OK `src/components/ui/textarea.tsx` | `?component=textarea#example-basic` | 0.03 | 0.02 | base, hover, pressione, focus, errore, disabilitato | `rounded-full` | Bordo inferiore e linea di focus come negli Input. |
| toast | OK `src/components/ui/toast.tsx` | `?component=toast#example-basic` | 0.00 / 2.82 | 0.00 / 2.79 | base, hover, pressione, focus, apertura | `rounded-full` | Raggio Nova e ombra del popup. Posizionamento del portale gestito dalla demo. |
| toggle | OK `src/components/ui/toggle.tsx` | `?component=toggle#example-basic` | 3.27 / 7.53 | 3.31 / 7.54 | base, hover, pressione, focus, disabilitato, selezione | `rounded-full` | Focus e superficie di selezione Nova. Stato premuto visibile a colori forzati. |
| toggle-group | OK `src/components/ui/toggle-group.tsx` | `?component=toggle-group#example-basic` | 0.42 / 4.48 | 0.44 / 4.46 | base, hover, pressione, focus, disabilitato, selezione | `rounded-full` | Anello sul segmento attivo e superficie Nova. |
| tooltip | OK `src/components/ui/tooltip.tsx` | `?component=tooltip#example-basic` | 0.00 / 2.35 | 0.00 / 2.29 | base, hover, focus, apertura | `rounded-full` | Raggio e ombra della superficie. |
| trace | OK `src/components/ui/trace.tsx` | `?component=trace#example-rows` | 0.00 / 5.58 | 0.00 / 5.53 | base, hover, pressione, focus, apertura | `rounded-full` | Focus del trigger e tratto del testo. Stati di errore e attesa più leggibili. |
| typography | Composizione | `?component=typography#example-demo` | 0.00 | 0.00 | base | `rounded-full` | Nessuno scarto sopra soglia nel campione. |

## Verifica di integrazione

Checkout separato del codice `6d156b1`, Node 22.20.0 e pnpm 10.33.4 su macOS. Installazione con lockfile congelato, controllo dei tipi, build con `PLAYGROUND_BASE=/shadcn-ui-fluent/`, Chromium, rigenerazione e verifica del registry. La procedura è in [CONTRIBUTING.md](../../CONTRIBUTING.md). Il confronto storico e la migrazione richiedono la cronologia Git completa.

| Comando | Prove superate |
|---|---:|
| `pnpm test` | 97/97 |
| `pnpm --dir playground test:browser` | 158/158 |
| `pnpm test:parity` con `test:providers` | 2/2 + 6/6 |
| `pnpm test:fluent-upgrade` | 6/6 |
| `pnpm test:fluent-consumer` | 4/4 |

Le due esecuzioni del catalogo, nel ramo di consegna e nel checkout pulito, hanno prodotto 388 PNG identici byte per byte. Le prove sul registry pubblico, il blocco ReUI e la compilazione separata con React 18.3.1 sono aggiuntive rispetto alle suite automatiche.
