# Nova Fluent · Piano di implementazione

**Stato** — Incrementi 01–04 implementati e verificati localmente il 19 dicembre 2026. Nessuna pubblicazione. Il [rapporto di verifica](nova-fluent/results.md) e il [registro](#registro-delle-iterazioni) documentano i risultati. Il prototipo e le verifiche proposte di seguito conservano il contesto iniziale.

**Obiettivo della milestone** — Portare **tutti i controlli installabili tramite shadcn Base Nova** alla resa grafica di **`main` v0.9.0**, mantenendo i sorgenti originali, i provider attuali e le personalizzazioni tramite `className`. Chiudere con il catalogo verificato e il repository pulito.

**Architettura** — Il consumer installa i controlli da shadcn. Un unico item `registry:theme` aggiunge il tema al foglio CSS configurato e, nella versione proposta, installa anche i quattro sorgenti dei provider. I valori cambiano a runtime con il tema Microsoft.

**Riferimento grafico vincolante** — Usare la resa di [`main` a `3687075`](https://github.com/apvee/shadcn-ui-fluent/tree/36870754c8da05238bc986f94c9cc7a704b85cce), versione **0.9.0**. Il [tag `v0.9.0`](https://github.com/apvee/shadcn-ui-fluent/tree/v0.9.0) punta a `8deb062`. I due commit condividono lo stesso albero `theme/css` e gli stessi sorgenti UI. Per riprodurre le viste fissare il commit di `main`, anche se il branch avanza. Usare Nova originale per confrontare gli override espliciti del consumer.

**Riferimenti tecnici** — Provider e playground di `14eb354`, [revisione shadcn](../registry/upstream.json). Il precedente piano `docs/base-fluent-plan.md` descrive una strada alternativa. Le collezioni e la generazione dei controlli restano fuori da questa milestone.

**Ambiente di riferimento** — React 19.2.3, Base UI 1.9.0, Fluent UI React 9.75.3, shadcn CLI 4.24.1, Tailwind CSS 4.3.5 e Vite 8.4.2. Per Node e pnpm seguire [CONTRIBUTING.md](../CONTRIBUTING.md).

[Decisioni](#decisioni) · [Catalogo](#copertura-del-catalogo-base-nova) · [Architettura](#architettura) · [Risultati](#risultati-del-prototipo) · [Ottimizzazione](#budget-e-ottimizzazione) · [Iterazioni](#sequenza-di-consegna) · [Chiusura](#chiusura-della-milestone)

## Decisioni

| Ambito | Scelta per Nova Fluent |
|---|---|
| Controlli | Mantenere `style: "base-nova"`. Coprire l'intero catalogo installabile, oggi 64 moduli UI. Nessuna copia alternativa, trasformazione TSX, nuova prop o modifica a `cn()`. Le UI installate restano del consumer. |
| Provider | Conservare `FluentDocumentProvider`, `FluentSectionProvider`, `theme-mode.ts` e `radius-tokens.ts` invariati. Lasciare all'app la scelta di tema e modalità. |
| Distribuzione | Usare la proprietà `css` del tema shadcn. Evitare fogli Fluent separati, import manuali, plugin Tailwind e dipendenze runtime dal generatore. |
| Aspetto | Confrontare ogni controllo con `main` v0.9.0 a parità di contenuto, tema, stato e viewport. Preservare gerarchia, densità, stati e leggibilità. Accettare scostamenti minori documentati senza richiedere identità pixel per pixel. |
| Personalizzazione | Le proprietà esplicitamente richieste dal consumer devono restare modificabili. Verificare il risultato nel browser rispetto a Nova originale, inclusi stati e breakpoint. |
| Peso | **3 KB gzip aggiuntivi sono un obiettivo flessibile** rispetto a Nova a parità di scansione. Superarlo è ammesso quando il beneficio è verificato e il costo è stato ottimizzato e documentato. |
| Manutenzione | Ogni eccezione CSS deve risolvere una differenza osservabile e avere un caso di verifica. Se richiede di replicare la logica di un controllo, registrare il limite e riesaminare il beneficio. |

### Cosa controllare prima di estendere il tema

1. La reinstallazione dopo la formattazione del CSS può duplicare regole.
2. Un colore impostato soltanto a un breakpoint può perdere contro lo stile Fluent.
3. Un portale può ereditare colori o direzione dalla sezione sbagliata.
4. Una modifica di Nova può cambiare slot o classi usati dal tema senza causare errori di compilazione.
5. Un aggiornamento può lasciare vecchi alias o alterare gli stili del consumer fuori da `.fluent`.

## Copertura del catalogo Base Nova

Usare l'[indice ufficiale Base Nova](https://ui.shadcn.com/r/styles/base-nova/registry.json) per identificare gli item `registry:ui` e il [manifesto locale](../playground/src/demos/registry-install.json) per verificare i sorgenti della revisione fissata. Confrontare gli insiemi dei nomi e dei percorsi. Ripetere il confronto all'avvio, prima della chiusura e quando cambia la revisione upstream.

| Verifica iniziale con shadcn 4.24.1 | Risultato e conseguenza |
|---|---|
| Indice e [catalogo del playground](../playground/src/demos/catalog.generated.ts) | 65 voci UI. [`form`](https://ui.shadcn.com/r/styles/base-nova/form.json) non dichiara file. Conservare la [demo con Form di Base UI](../playground/src/demos/local/pages/form-example.tsx) e verificarne la composizione con Field e Input. |
| `add --all --dry-run` in un consumer Base Nova vuoto | 63 file UI e tre file di supporto. L'anteprima omette `sonner`, che si risolve con `add sonner --dry-run`. |
| `add` con i 64 nomi espliciti e `--dry-run` | 64 percorsi UI su 64 attesi, più `use-highlighted-code.ts`, `highlighter.tsx` e `use-mobile.ts`. L'anteprima verifica la risoluzione. Installazione, compilazione e resa richiedono le prove dell'incremento 04. |
| [Pagine documentate a parte](../playground/src/demos/documented/catalog.generated.ts) | Data Table, Date Picker e Typography completano le 68 pagine del catalogo. Verificare anche queste composizioni senza contarle come moduli UI installabili. |

Il numero 64 descrive il punto di partenza. Se il registry cambia, riconciliare aggiunte, rinomine e ritiri con il manifesto prima di dichiarare la copertura completa. Includere ogni nuovo controllo installabile e documentare la revisione verificata. Per i controlli assenti in v0.9.0 usare gli equivalenti visivi più vicini di quella versione e motivare la scelta.

Il consumer può installare un singolo controllo prima o dopo il tema. L'installazione completa serve al collaudo. Per i registry di terze parti verificare separatamente il riuso delle UI locali, i token semantici, il CSS fornito dal blocco e la destinazione dei portali.

## Architettura

```text
Consumer shadcn Base Nova
├── components/ui/                 controlli installati da shadcn
├── components/fluent/             quattro sorgenti dei provider
└── foglio CSS di components.json
    ├── configurazione e alias del consumer
    └── CSS aggiunto da registry:theme
        ├── variabili semantiche nello scope Fluent
        ├── @layer components
        ├── @layer utilities e @utility mirate
        └── media query per accessibilità
```

I percorsi illustrano il caso standard. Rispettare `aliases.components` e `tailwind.css` del progetto. Il nome **Nova Fluent** identifica il tema. Il consumer continua a usare i comandi shadcn ordinari per aggiungere, ad esempio, `button` o `input`.

### Contratto di installazione

| | Prova eseguita | Obiettivo da verificare |
|---|---|---|
| Item | [fluent.json](nova-fluent/baseline/fluent.json) con `type: "registry:theme"` e `css`. Validazione, build e installazione con la CLI fissata. | Un item con CSS, file dei provider, dipendenze e licenze necessarie. Nome pubblico e percorso da confermare nella prova di aggiornamento. |
| CSS di partenza | Progetto Tailwind 4 con variabili CSS, alias semantici Nova in `@theme inline`, variante `dark` e prefisso vuoto. | Verificare progetti reali e fogli personalizzati. Aggiungere `cssVars.theme` soltanto se un alias indispensabile manca e l'installazione conserva i valori del consumer. |
| Provider | Copie identiche ai sorgenti del repository, già presenti nell'app di prova. | Installarli tramite `files` nello stesso item, mantenendo gli import relativi e senza toccare `components/ui/`. |

La [copia del prototipo](nova-fluent/baseline/fluent.json) serve al confronto. Tenerla fuori dal processo di build. Il generatore definitivo dovrà produrre direttamente le regole necessarie, senza leggere Git, scaricare `main` o analizzare a ogni build gli otto fogli storici.

### Provider e confini del tema

- [Document](../theme/src/FluentDocumentProvider.tsx) controlla un solo documento. Gestisce classe del tema, `.fluent`, `.dark` e direzione su `html` per i portali in `body`. Verificare SSR, hydration e ripristino allo smontaggio.
- [Section](../theme/src/FluentSectionProvider.tsx) monta i figli sul client e mantiene una destinazione locale per i portali Base UI. Verificare sezioni annidate, temi opposti, RTL e cambio del brand senza effetti sul documento esterno.
- Conservare la risoluzione di [modalità](../theme/src/theme-mode.ts) e l'applicazione finale dei [raggi condivisi](../theme/src/radius-tokens.ts). Il tema deve seguire il provider attivo anche dopo un cambio a runtime.

Il prototipo dichiara 74 variabili su `.fluent`, sui provider Microsoft discendenti e sui confini `[data-token-boundary]`. Ad esempio, `--primary` usa `var(--colorBrandBackground)` e `--ring` usa `var(--colorCompoundBrandStroke)`. Il provider fornisce già i valori chiari, scuri e di brand. Questo permette di eliminare le palette di riserva e il passaggio intermedio attraverso gli alias `--fluent-*`. Preservare i valori globali di `:root` e `.dark` definiti dall'app.

### Come decidere dove intervenire

| Ordine | Meccanismo | Esempio |
|---|---|---|
| 1 | Riutilizzare i ruoli semantici Nova nello scope del provider | Colori di superficie, testo, brand e raggi |
| 2 | Applicare uno stile di base in `@layer components` su `data-slot` | Ombra della Card sostituibile con `shadow-none` |
| 3 | Correggere una utility predefinita solo quando è ancora presente dopo il merge delle classi | Hover del Button primario, linea di focus degli Input |
| 4 | Valutare una `@utility` mirata se migliora la precedenza o la scansione | Estensione di `border-input` per il colore del bordo inferiore |

Usare `:where()` per contenere la specificità. Una regola in `@layer components` può perdere contro le utility già incluse da Nova. In `@layer utilities` contano anche specificità e ordine di emissione. Limitare le dipendenze dalle classi esatte di Nova e registrarle nei test di aggiornamento.

Per Input e InputGroup il prototipo usa un solo gradiente per la linea di focus da 2 px. Lo sfondo resta una proprietà separata. Provare `bg-none`, `transition-none`, focus da tastiera, errore e disabled. Se il gradiente viene rimosso, deve restare un indicatore di focus visibile anche in modalità a contrasto forzato.

## Risultati del prototipo

### Confronto visivo

Da sinistra a destra si vedono il CSS di `main`, il prototipo precedente e il tema ridotto a partire da `main`. Le tre colonne usano gli stessi controlli e provider.

![Profilo in modalità scura con focus, errore e controlli disabilitati](nova-fluent/baseline/confronto-profilo-dark.png)

| Vista | Prototipo precedente | Nova Fluent |
|---|---:|---:|
| Profilo chiaro | 5,846% | 0,053% |
| Profilo scuro | 21,465% | 0,057% |
| Scadenze chiaro | 7,325% | 0,009% |
| Scadenze scuro | 12,620% | 0,007% |
| InputGroup con focus, scuro | 21,465% | 0,231% |
| Popover aperto, scuro | 19,587% | 1,045% |
| Dialog aperto, scuro | 69,508% | 1,570% |

Il [confronto in Chromium](nova-fluent/baseline/confronto-main.csv) conta i pixel con uno scarto superiore a 12 su 255 in almeno un canale RGB rispetto a `main`. Viewport di 380 × 470 px, esteso a 380 × 726 px per Scadenze. Una riga più alta sposta anche il contenuto successivo. Un focus mancante può invece alterare pochissimi pixel. Leggere sempre le immagini insieme agli stati calcolati e alle prove da tastiera.

### Personalizzazioni del consumer

Qui la prima colonna è **Nova originale**. Il confronto riguarda le proprietà che il consumer ha personalizzato. La seconda e la terza colonna mostrano il prototipo precedente e Nova Fluent.

![Personalizzazioni con className su campi, badge, pulsanti e superfici](nova-fluent/baseline/classe-main.png)

I [23 casi](nova-fluent/baseline/personalizzazioni-main.csv) includono 22 casi con classi e uno con `style` inline. Sono stati eseguiti in chiaro e scuro con Document a 980 px e Section a 390 px. Le proprietà verificate coincidono con Nova in **92 confronti su 92**. Nella prossima prova incrociare entrambi i provider con entrambe le larghezze per separare i due effetti.

| Caso | Esito osservato |
|---|---|
| `h-10 rounded-full`, colori espliciti in entrambe le modalità, focus personalizzato | Le proprietà richieste prevalgono e la linea Fluent può coesistere con il ring del consumer. |
| `bg-red-500 hover:bg-red-600`, `shadow-none ring-0`, `sm:max-w-3xl` | Rispettati nei casi provati su Button, Card e DialogContent. |
| `border-b-emerald-500` su Input | Il conflitto iniziale è stato risolto estendendo `border-input` con `border-block-end-color`. Prova aggiuntiva. |
| Solo `sm:bg-blue-200` su Input | Conflitto nel prototipo, esterno ai 92 confronti e risolto nell’incremento 03. `sm:bg-blue-200!` funziona nella prova. Il suffisso non serve nella versione finale per questo caso. |

### Peso del CSS

Valori in **byte gzip** delle build di produzione. Il campione a sei controlli comprende Button, Input, Checkbox, Switch, Dialog e Popover.

| Passaggio | CSS totale | Delta su Nova | Cosa abbiamo imparato |
|---|---:|---:|---|
| Nova | 6.586 | 0 | Base di confronto |
| CSS di `main` | 28.554 | +21.968 | Riferimento visivo |
| Token Microsoft diretti | 14.616 | +8.030 | Nessuna differenza nelle quattro viste iniziali, solo 24/92 personalizzazioni preservate |
| Alias ridotti | 13.412 | +6.826 | Resa ancora vicina, 28/92 personalizzazioni preservate |
| Regole ridotte | 9.144 | +2.558 | Scarto visibile sulla tabella e sullo stato di errore |
| Nova Fluent | 9.320 | **+2.734** | Correzioni mirate e 92/92 confronti superati |

**Conviene conservare gli ultimi 176 byte** nel campione a sei controlli. Recuperano la geometria della tabella, gli stati dei campi e il comportamento del bordo. Il prototipo precedente pesava 8.091 byte nello stesso campione.

| Sorgenti UI scansionate | Nova | CSS di `main` | Nova Fluent | Delta su Nova |
|---|---:|---:|---:|---:|
| Nessuna | 2.408 | 24.250 | 5.450 | +3.042 |
| Button | 4.207 | 26.101 | 6.837 | +2.630 |
| Sei controlli | 6.586 | 28.554 | 9.320 | +2.734 |
| Profilo | 8.782 | 30.731 | 11.622 | +2.840 |
| Scadenze | 8.979 | 30.826 | 11.762 | +2.783 |
| 64 controlli | 30.826 | 52.779 | 33.791 | +2.965 |

Le [misure complete](nova-fluent/baseline/riduzione-main.csv) includono CSS minificato, gzip e Brotli. Tailwind ha scansionato i provider in ogni build e le UI indicate tramite `@source` espliciti. La scansione completa misura il peso e non dimostra l'equivalenza visiva dei 64 controlli. Il JS dei provider, il JSON di installazione e le dipendenze hanno costi distinti.

**Costo fisso** — Le regole statiche su `data-slot` restano nel CSS anche senza Input. Una `@utility` può dipendere dalle classi rilevate, anche in sorgenti estranee a quel controllo. Verificare la presenza delle regole nel CSS emesso. La compressione congiunta spiega perché i delta gzip possono diminuire aggiungendo componenti.

### Budget e ottimizzazione

Misurare il delta come **CSS gzip con Nova Fluent meno CSS gzip con Nova originale**, con le stesse sorgenti, versioni, opzioni di build e compressione. Usare **3.000 byte** come soglia di attenzione per ogni scenario. Nella prova senza UI il delta di 3.042 byte supera già l'obiettivo di 42 byte. Il solo superamento genera una segnalazione e consente di proseguire.

1. A ogni iterazione confrontare il candidato con Nova e con l'ultima versione verificata. Registrare byte minificati, gzip e Brotli almeno per zero UI, Button, sei controlli e catalogo completo. Separare CSS statico, utility emesse su richiesta e JS dei provider.
2. Ottimizzare anche sotto soglia. Rimuovere duplicazioni, accorciare selettori e provare a eliminare regole o alias superflui uno alla volta. A parità di resa, comportamento e manutenibilità scegliere la soluzione più leggera.
3. Per ogni aumento motivare il beneficio. Se si supera il budget, riportare nel registro scenario, delta, eccedenza, alternativa più leggera provata e risultato che giustifica il costo residuo. Evitare compensazioni che nascondono regressioni in altri scenari.
4. Accettare lo sforamento quando serve a copertura, fedeltà a v0.9.0, accessibilità o compatibilità del consumer. Correggere gli aumenti evitabili prima della chiusura. Conservare tutti i controlli e gli stati necessari anche oltre la soglia.

## Sequenza di consegna

Applicare le regole del repository in `AGENTS.md`. Ogni esperimento parte dalla stessa versione verificata, modifica una sola scelta e registra l'esito prima di passare al successivo.

### 01 · Rendere ripetibile il confronto

- [x] In `scripts/fixtures/nova-fluent/` preparare tre ingressi CSS per Nova, `main` v0.9.0 a `3687075` e il candidato. Usare le stesse UI del [manifesto](../playground/src/demos/registry-install.json), la stessa applicazione e gli stessi provider. Attivare `data-skin="fluent"` solo per il CSS storico. Confrontare indice, file installabili e hash dei sorgenti prima della misura.
- [x] In `scripts/nova-fluent.test.mjs` riprodurre le scansioni della tabella con Vite, `source(none)`, `@source` espliciti e compressione Node. Profilo aggiunge InputGroup, Textarea, Card, Tabs e Badge ai sei controlli. Scadenze include la demo, Calendar, Input, Button, Card, DropdownMenu, Alert, Progress, Select, Table, Switch e Checkbox.
- [x] Riprodurre Profilo, Scadenze e le tre viste interattive in Chromium con font, date, viewport e animazioni controllati. Verificare prima uno scostamento intenzionale e poi ripristinare il candidato. Registrare versioni e differenze rispetto ai CSV.

**Verifica proposta** — `node --test scripts/nova-fluent.test.mjs` deve produrre misure e confronti ripetibili in due esecuzioni. I risultati storici restano immutati.

### 02 · Verificare il contratto della CLI

- [x] Estendere [install.test.mjs](../scripts/install.test.mjs) con un consumer che contiene già alias personalizzati e una UI modificata. Provare `src/index.css`, `app/globals.css` e `src/app/globals.css`. Confrontare hash, dipendenze e CSS prima e dopo l'installazione.
- [x] Riprodurre il problema di reinstallazione. Tre installazioni con Prettier a 80 colonne hanno mantenuto 82 regole. A 120 colonne il conteggio è passato da 82 a 101 e poi a 120, con 82 regole distinte. Provare prima a semplificare i selettori sensibili agli a capo. Controllare anche la reinstallazione senza formatter.
- [x] Adattare [generate.mjs](../scripts/generate.mjs) e [check-registry.mjs](../scripts/check-registry.mjs) per provare un item completo. Riutilizzare i riferimenti tipizzati di [tailwind.ts](../theme/scripts/tailwind.ts) e i quattro file di [theme/src](../theme/src/). Conservare le licenze. Generare `registry.json` e i JSON di distribuzione tramite la pipeline esistente.

**Verifica** — `pnpm build:registry`, `pnpm check:registry` e `pnpm test:registry`. Attesi un tema funzionante nei tre percorsi, nessun controllo scritto, alias preservati e nessuna regola duplicata nelle configurazioni dichiarate compatibili. Tenere aperta la decisione di pubblicazione finché la reinstallazione è instabile.

### 03 · Migliorare la precedenza e ridurre il costo fisso

- [x] Aggiungere alla prova del consumer un Input con solo `sm:bg-blue-200` e uno con `dark:sm:bg-green-800`. Controllare il colore sotto e sopra `sm`, sul campo normale e in focus. Confrontare una regola meno specifica e una `@utility` mirata. Scartare soluzioni che richiedono un elenco di breakpoint o l'analisi di `className`.
- [x] Ripetere i 23 casi originali nelle otto combinazioni di provider, modalità e viewport. Tenere separati i nuovi casi. Provare anche classi di default rimosse da `cn()`, utility applicate a un elemento esterno e temi annidati.
- [x] Misurare un gruppo di regole alla volta con zero UI, Button, sei controlli e catalogo completo. Iniziare da regole ripetute sui campi e dalle variabili prive di consumatori dimostrati. Annotare regole effettivamente eliminate, byte risparmiati e costo in selettori aggiunti.

**Verifica** — Ripetere il confronto dell'incremento 01. Conservare una semplificazione solo se rimangono leggibili gli stati, funzionano gli override già verificati e il miglioramento è misurabile. Documentare le eccezioni residue con un esempio minimo.

### 04 · Completare il catalogo e verificare la migrazione

- [x] Con [provider-browser.test.mjs](../scripts/provider-browser.test.mjs) e [token-browser.test.mjs](../scripts/token-browser.test.mjs) verificare Document, Section, Teams, cambio brand, portali, due root, direzione e smontaggio. Controllare separatamente il focus restituito al trigger e quello del campo dentro InputGroup.
- [x] Installare con la CLI in un consumer pulito React 19 tutti i nomi espliciti ricavati dal manifesto, incluse le dipendenze. Confrontare i file risultanti con l'installazione Nova di riferimento. Provare sia tema prima delle UI sia tema aggiunto dopo. Segnalare ogni modulo mancante o modificato dal tema.
- [x] Usare il playground con il tema installato. Generare dal catalogo una riga di verifica per ogni controllo con nome, percorso, esito di installazione, demo, confronto chiaro e scuro con v0.9.0, stati applicabili, override e differenze motivate. Verificare anche i componenti che ereditano tutto dai token senza CSS dedicato.
- [x] Partire dalle differenze maggiori su Dialog e Popover. Procedere per famiglie fino a esaurire il catalogo. Provare riposo, hover, pressione, focus da tastiera, disabled, errore, selezione e apertura quando applicabili. Per i componenti senza superficie propria verificare l'effetto sulla composizione.
- [x] Installare un blocco reale di terze parti che usi Base Nova con una UI locale personalizzata e una dipendenza mancante. Controllare file, import, alias, lockfile e CSS aggiunto. Provare con Document e Section, includendo un overlay. Registrare eventuali limiti di stili espliciti e portali autonomi.
- [x] Estendere [fluent-baseline.test.mjs](../scripts/fluent-baseline.test.mjs) per segnalare la perdita di slot e classi predefinite usati dal tema. Verificare che un aggiornamento Nova lasci utilizzabili i controlli anche quando una personalizzazione smette di applicarsi.
- [x] Provare con [fluent-upgrade.test.mjs](../scripts/fluent-upgrade.test.mjs) la migrazione dai due item attuali, `theme` e `theme-src-app`. Individuare import, alias `--nova-*` e regole residue. Confrontare con un'installazione pulita. Rimuovere solo quanto riconosciuto come precedente e preservare le modifiche locali.

**Verifica** — Eseguire `pnpm build`, `pnpm typecheck`, `pnpm test`, `pnpm test:providers`, `pnpm test:fluent-consumer` e `pnpm test:fluent-upgrade` dopo aver adeguato i test al nuovo contratto. Registrare a parte le verifiche di React 18.3.1 e i [limiti dei ref](../README.md#react-1831-and-refs) ereditati dai controlli originali.

## Verifiche e rilascio

- [x] Verificare tastiera, focus visibile, contrasto, forced colors, reduced motion, zoom e RTL sulle schermate rappresentative. Una regressione di accessibilità richiede una correzione anche quando la differenza in pixel è minima.
- [x] Controllare gli stili fuori da `.fluent`, gli alias di un'app esistente e le utility applicate a markup esterno con slot omonimi. Distinguere il tema locale dall'[isolamento completo del CSS](embedded.md).
- [x] Confrontare CSS e JS separatamente su un consumer reale con scansione automatica. Motivare gli scostamenti dal budget e riportare i costi della configurazione vuota.
- [x] Prima di ritirare i percorsi precedenti, provare installazione, aggiornamento e ripristino su copie del consumer. Aggiornare README, guida embedded e playground con comandi verificati, versioni supportate e limiti noti.

### Chiusura della milestone

- [x] **Copertura completa.** Il rapporto contiene tutti i moduli installabili della revisione verificata, oggi 64/64, con zero controlli mancanti o da valutare. Form e le tre pagine documentate restano raggiungibili. Ogni differenza visiva da `main` v0.9.0 è corretta o motivata.
- [x] **Qualità e peso.** Installazione, reinstallazione, migrazione, accessibilità e personalizzazioni sono verificate. Tutte le eccedenze sul budget flessibile sono misurate, ottimizzate e motivate. Il solo numero di byte non blocca il rilascio.
- [x] **Un solo percorso di produzione.** Dopo la verifica di migrazione e ripristino, eliminare codice morto, fogli e generatori superati, dipendenze inutilizzate, configurazioni e istruzioni obsolete. Allineare script, lockfile, CI e documentazione. Conservare licenze, test utili e riferimenti storici necessari, separati dalla build.
- [x] **Repository pulito.** Rimuovere residui di prova, duplicati e output accidentali della milestone. Versionare solo sorgenti, manifesti e prove intenzionali. Riconciliare i file preesistenti con chi li ha creati, senza cancellare lavoro altrui né nascondere modifiche con nuove esclusioni.
- [x] **Verifica da checkout pulito.** Con Node e pnpm fissati eseguire `pnpm install --frozen-lockfile`, build, controlli dei tipi e suite applicabili della [CI](../.github/workflows/ci.yml), incluse le prove browser. Rigenerare il registry e ripetere i controlli. A modifiche consolidate, `git diff --check HEAD` e `git diff --exit-code HEAD` devono riuscire, e `git status --porcelain --untracked-files=all` deve essere vuoto sia nel checkout verificato sia nel ramo di consegna.

### Registro delle iterazioni

Usare una riga per decisione. Conservare il riferimento iniziale e aggiungere i nuovi risultati in ordine, indicando anche i tentativi scartati quando evitano di ripetere una prova.

| Iterazione | Modifica | Delta gzip su Nova | Evidenza | Decisione |
|---|---|---:|---|---|
| 00 | Riduzione progressiva del CSS di `main` v0.9.0 | +2.734 B su sei UI, +2.965 B sul catalogo, +3.042 B senza UI | 92/92 confronti, sette viste, conflitto su `sm:bg-*` e duplicazioni a 120 colonne | Riferimento iniziale. Riesaminare i 42 B di eccedenza senza UI nell'incremento 03. |
| 01 | Riproduzione con font e rasterizzazione fissi | +2.965 B | Due esecuzioni identiche, 18/18 pesi gzip. La Card alterata cambia 110.350 pixel, il ripristino zero | Conservare i CSV originali. Le differenze di font e puntatore sono nel [rapporto](nova-fluent/results.md#confronti-nel-browser). |
| 02 | Un item `fluent` con provider e licenze | +2.950 B | A 120 colonne le sole classi con escape lasciano 14 selettori instabili. Un commento mirato stabilizza il confronto letterale della CLI | Generare con Prettier in sviluppo. Preservare gli alias dell’app, incluso `--font-heading`. |
| 03a | Utility di sfondo con marcatore | +3.324 B | Ridurre la specificità da sola lascia vincere lo sfondo Nova. Le utility ripristinano gli 8 stati responsive attivi | Cercare un equivalente senza variabile emessa. |
| 03b | Filtro di compilazione su colore e modificatore | +3.302 B | −22 B sul catalogo, invariato senza UI | Usare l’ordinamento di Tailwind fissato e coprirlo con prove browser. |
| 03c | Unire focus ed espansione, togliere tre variabili dei campi | +3.279 B | −23 B anche senza UI, costo fisso +2.982 B | Conservare la regola condivisa. |
| 03d | Eliminare durate e taglie di testo non usate nelle sette viste | +3.226 B | −53 B sul catalogo | Ripristinare poi 3xl e 4xl per Typography. |
| 03e | Rimuovere i selettori per intenti estranei a Nova | +3.162 B | 184/184 verifiche originarie e 32/32 responsive. Rimangono 16 conflitti in 24 nuove prove | Tenere la semplificazione e correggere la precedenza. |
| 03f | Applicare lo sfondo base tramite la classe di scope e limitare il caso scuro | +2.934 B | 24/24 risolti. Da 1.933 a 1.922 selettori. +10 B senza UI, −228 B sul catalogo | Base per il confronto completo. |
| 04a | Estendere contrasto, tipografia, geometria e indicatori di focus | +4.489 B | La versione 03f lasciava 19 coppie oltre il 10% e problemi di leggibilità | Dare priorità ad accessibilità e gerarchia di v0.9.0. |
| 04b | Correggere misure, direzione e stati nei layout composti | +4.828 B | Prove di larghezza, zoom e orientamento. 2.000 selettori a catalogo completo | Usare come riferimento per le cinque rimozioni indipendenti seguenti. |
| 04b-radius | Togliere sei raggi inutilizzati | +4.790 B | −38 B, alias inline del consumer invariati | Accettare, conservare il raggio del Badge. |
| 04b-type | Togliere 5xl | +4.817 B | −11 B, nessun uso dimostrato | Accettare. |
| 04b-nobar | Togliere la regola per input disabilitato | +4.792 B | −36 B, perdita del trattamento dedicato nel gruppo | Scartare per la leggibilità dei campi disabilitati. |
| 04b-nomedia | Togliere le media query | +4.250 B | −578 B, perdita di focus a colori forzati e movimento ridotto | Scartare. |
| 04b-noutility | Togliere le utility | +4.276 B | −552 B, perdita di bordo inferiore e precedenza responsive | Scartare. |
| 04c | Integrare le riduzioni compatibili e le correzioni di layout | +4.958 B | Gerarchia dei titoli, celle e spaziatura a 200%, confronto chiaro e scuro | Conservare la densità verificata e gli inset logici. |
| 04d | Limitare le correzioni ai valori predefiniti e allo scope attivo | +5.060 B | Prove responsive su campi, tabella e add-on. `md:fluent` esterno non attiva dimensioni parziali | Evitare correzioni globali. |
| 04e | Correggere focus Menubar, testo invalido, stati disabilitati, link e giorno selezionato | +5.166 B | Il testo invalido ereditava rosso con contrasto 2,40 a 1. Il link scuro passa da 2,18 a 5,18 a 1 | Conservare bordo e messaggio di errore, testo del campo neutro. |
| 04f | Distinguere le personalizzazioni su un solo asse o lato | +5.400 B | Cinque correzioni su Field, Alert, Alert Dialog e InputGroup. −32 B senza UI | Restano da verificare i ripristini di valore al breakpoint. |
| 04g | Legare gap e padding al layout base | +5.491 B | `md:gap-2` e `md:p-4` tornano a 8 e 16 px. Spostare tutto lo scope prima degli assi rompeva tre prove di geometria | Conservare la precedenza mirata. +91 B sul catalogo, invariato senza UI. |
| 04h-1 | Correggere il focus invalido e le varianti Button con filtri di ordinamento | +6.731 B | Risolti 16 conflitti in 48 verifiche e il focus senza gradiente. Il selettore hover compare 20 volte | Cercare un filtro per singola dichiarazione. |
| 04h-2 | Combinare i filtri e comporre manualmente l’anello | +6.789 B | Più byte e maggiore dipendenza dalla struttura delle ombre Tailwind | Scartare. |
| 04h | Proteggere le varianti responsive di Button e il focus invalido senza gradiente | +6.127 B | Confrontati sfondi, hover e ring con Nova. Focus visibile con `aria-invalid` e `bg-none` | Tenere 4 occorrenze del selettore, pressione inclusa, e la composizione Tailwind dell’anello (+636 B sul catalogo). |

Dopo la riga 00 il delta della tabella si riferisce ai 64 controlli. Il [registro numerico](nova-fluent/measurements.csv) riporta i byte minificati, gzip e Brotli, il confronto con Nova e con l’iterazione di riferimento, l’eccedenza oltre 3.000 B e, dove contati, i selettori emessi. Le scansioni `none`, `button`, `six`, `form`, `extra` e `all` corrispondono a nessuna UI, Button, sei controlli, Profilo, Scadenze e catalogo. Le rimozioni isolate usano le quattro scansioni minime. Il [rapporto finale](nova-fluent/results.md) separa il costo del CSS installato da quello del JS e documenta gli scostamenti per controllo.
