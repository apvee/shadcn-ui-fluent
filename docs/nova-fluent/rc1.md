# Verifiche per v1.0.0-rc.1

**Stato al 20 dicembre 2026** — Candidata verificata in locale, senza tag né pubblicazione. La verifica riguarda il tema installabile `fluent`. I controlli Base Nova rimangono quelli dell’app.

## Verifica conclusiva

Il commit `4291d22` identifica i sorgenti del tema installabile. La verifica conclusiva comprende anche il test di migrazione della licenza. Abbiamo verificato un clone locale pulito su macOS con Node 22.20.0, pnpm 10.33.4, installazione offline con lockfile bloccato e Chromium 148. Il [flusso CI](../../.github/workflows/ci.yml) su Ubuntu resta da eseguire.

| Suite | Superati |
|---|---:|
| Tema, registry, unità e contratti | 98 |
| Playground in Chromium con base `/shadcn-ui-fluent/` | 202 |
| Parità del catalogo e provider | 9 |
| Migrazione e ripristino | 6 |
| Applicazioni consumer | 4 |
| **Totale** | **319/319** |

Nessun test fallito o saltato. Verifiche TypeScript, build di produzione e `pnpm check:registry` superati. Il confronto del catalogo ha prodotto 194 coppie di immagini su 68 pagine. Il clone è rimasto pulito e i due JSON generati coincidono byte per byte con quelli del workspace.

**SHA-256 di `dist/registry/fluent.json`** — `9ef3f81f73381e7cb4265a54c3f6f0f0b698785adcdfbeac3b82cbfc431f9319`.

- **Tabelle.** I test di [composizione](../../playground/scripts/composition.test.ts) e [densità](../../playground/scripts/surface-states.test.ts) verificano l’altezza condivisa di intestazioni e righe, rispettivamente 45, 35 e 24 px in Medium, Small ed Extra small. Il pulsante di ordinamento occupa 44, 34 e 24 px al netto del divisore. La prova responsive verifica anche un’altezza personalizzata.
- **Licenza.** Il [testo MIT del progetto](../../LICENSE), la [copia del tema](../../theme/LICENSE) e la copia installabile riportano solo Apvee Solutions. Rispetto a `5dafd21` cambia solo questa intestazione nel file installabile. Gli avvisi di terze parti sono invariati.
- **Migrazione.** Nei tre percorsi CSS supportati la [prova di aggiornamento](../../scripts/fluent-upgrade.test.mjs) confronta la licenza installata con quella di `14eb354` prima di sostituirla. In presenza di modifiche locali non esaminate la prova interrompe la pulizia prima di scrivere. Verifica inoltre la corrispondenza con un’installazione pulita e il ripristino del backup originale.
- **Peso del CSS.** A parità di scansione del catalogo, il CSS compresso con gzip occupa 41.401 byte contro 30.826 di Nova e 52.779 di v0.9.0. I 10.575 byte aggiuntivi rispetto a Nova superano l’obiettivo indicativo di 3.000 byte.

Prima della versione stabile resta da riesaminare soprattutto la selezione da tastiera in Calendar. Le prove precedenti su Calendar e Toast sono riportate sotto.

## Verifiche precedenti del 19 dicembre 2026

I risultati seguenti si riferiscono al registry di `5053238`, prima delle ultime modifiche alle tabelle e al playground.

### 1. Checkout pulito e installazione indipendente

In un clone locale senza modifiche, con Node 22.20.0 e pnpm 10.33.4, abbiamo eseguito i passaggi di verifica della [CI](../../.github/workflows/ci.yml) su macOS. L’installazione di Chromium ha usato le librerie del sistema. La prova su Ubuntu in GitHub Actions resta separata.

| Suite su `5053238` | Superati |
|---|---:|
| Tema, registry, unità e contratti | 97 |
| Playground in Chromium con base `/shadcn-ui-fluent/` | 192 |
| Parità del catalogo e provider | 9 |
| Migrazione e ripristino | 6 |
| Applicazioni consumer | 4 |
| **Totale** | **308** |

Nessun errore o test saltato. Installazione con lockfile bloccato, verifiche TypeScript, build e controllo dei file generati riusciti. Il clone è rimasto pulito. I due JSON generati coincidono byte per byte con quelli del workspace. Il digest SHA-256 di `fluent.json` è `803d3bf688762ae6741b2f242bce3e494944cea28eb61cfb46d5b6eec2bd8d36`.

In un progetto Vite esterno al workspace abbiamo compilato con npm, React 19.2.3, Base UI 1.9.0, Fluent UI 9.75.3 e Tailwind 4.3.5 prima e dopo `shadcn add` sul JSON locale con CLI 4.24.1. Le dipendenze erano già presenti. La CLI ha scritto quattro sorgenti, tre licenze e aggiornato il CSS. Gli hash di Button, Calendar, Toast, Tooltip, `cn()`, manifest npm e lockfile sono rimasti invariati. npm segnala come deprecata la versione di riferimento di `tw-animate-css` (1.4.0).

### 2. Focus da tastiera

Abbiamo confrontato la stessa app in Nova senza tema, Document con Web Light e Section con Teams Dark. Chromium 148, Firefox 150 e WebKit 26.4 hanno dato lo stesso esito nelle nove combinazioni. Per Firefox abbiamo usato la [copia isolata della build Playwright](hardening.md). Abbiamo verificato il focus DOM, l’indicatore e la selezione separatamente.

- **Calendar Single** con `react-day-picker` 10.0.1. Dal 12 marzo 2026 selezionato, Freccia destra sposta `data-focused` sul 13. Il pulsante del 12 mantiene il focus. Invio deseleziona il 12 e lascia il focus su `body`. [CalendarDayButton](../../playground/src/components/ui/calendar.tsx#L181) crea il riferimento usato per il focus senza collegarlo al pulsante. In una copia temporanea, aggiungendo solo `ref={ref}` al Button, Freccia destra e Invio hanno spostato focus e selezione sul 13 in entrambe le configurazioni Fluent su tutti e tre i motori. La modifica è rimasta fuori dal registry e dal playground.
- **Toast**. Dal pulsante di apertura, Invio, F6, due Tab ed Escape ripristinano il focus iniziale in 9 casi su 9. Se il codice sposta direttamente il focus su Chiudi, Escape lo lascia su `body` in 9 casi su 9. Il viewport di Base UI 1.9.0 memorizza il precedente elemento attivo al passaggio con F6. Ripetere [entrambe le prove](../../playground/README.md#keyboard-and-narrow-screen-checks) al prossimo aggiornamento.

### 3. Contratto pubblico

La [guida v1](../../README.md#public-api-for-v1) elenca i due provider, i tipi delle proprietà, i raggi, i marcatori e le 51 classi, inclusi i 17 ruoli tipografici. I [test di installazione](../../scripts/install.test.mjs) verificano nome e tipo dell’item, destinazioni, dipendenze e licenze. A questi abbiamo aggiunto il [confronto dei tipi](../../theme/scripts/providers.types.ts) e un [test di corrispondenza fra classi e guida](../../scripts/fluent-baseline.test.mjs). Quest’ultimo ha rilevato 13 nomi prima ricavabili solo per convenzione.

In quella revisione il [costo aggiuntivo del CSS](states.md#peso-del-css) era di 10.587 byte gzip rispetto a Nova.
