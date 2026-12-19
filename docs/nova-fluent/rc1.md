# Verifiche per v1.0.0-rc.1

Il 19 dicembre 2026 abbiamo verificato il registry di `5053238`. La candidatura riguarda il tema installabile. I controlli Base Nova rimangono quelli dell’app. Prima della v1 stabile va riesaminata in particolare la selezione da tastiera in Calendar.

## 1. Checkout pulito e installazione indipendente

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

## 2. Focus da tastiera

Abbiamo confrontato la stessa app in Nova senza tema, Document con Web Light e Section con Teams Dark. Chromium 148, Firefox 150 e WebKit 26.4 hanno dato lo stesso esito nelle nove combinazioni. Per Firefox abbiamo usato la [copia isolata della build Playwright](hardening.md). Abbiamo verificato il focus DOM, l’indicatore e la selezione separatamente.

- **Calendar Single** con `react-day-picker` 10.0.1. Dal 12 marzo 2026 selezionato, Freccia destra sposta `data-focused` sul 13. Il pulsante del 12 mantiene il focus. Invio deseleziona il 12 e lascia il focus su `body`. [CalendarDayButton](../../playground/src/components/ui/calendar.tsx#L181) crea il riferimento usato per il focus senza collegarlo al pulsante. In una copia temporanea, aggiungendo solo `ref={ref}` al Button, Freccia destra e Invio hanno spostato focus e selezione sul 13 in entrambe le configurazioni Fluent su tutti e tre i motori. La modifica è rimasta fuori dal registry e dal playground.
- **Toast**. Dal pulsante di apertura, Invio, F6, due Tab ed Escape ripristinano il focus iniziale in 9 casi su 9. Se il codice sposta direttamente il focus su Chiudi, Escape lo lascia su `body` in 9 casi su 9. Il viewport di Base UI 1.9.0 memorizza il precedente elemento attivo al passaggio con F6. Ripetere [entrambe le prove](../../playground/README.md#keyboard-and-narrow-screen-checks) al prossimo aggiornamento.

## 3. Contratto pubblico

La [guida v1](../../README.md#public-api-for-v1) elenca i due provider, i tipi delle proprietà, i raggi, i marcatori e le 51 classi, inclusi i 17 ruoli tipografici. I [test di installazione](../../scripts/install.test.mjs) verificano nome e tipo dell’item, destinazioni, dipendenze e licenze. A questi abbiamo aggiunto il [confronto dei tipi](../../theme/scripts/providers.types.ts) e un [test di corrispondenza fra classi e guida](../../scripts/fluent-baseline.test.mjs). Quest’ultimo ha rilevato 13 nomi prima ricavabili solo per convenzione.

Restano validi i [dati sul peso del CSS](states.md#peso-del-css). Il catalogo aggiunge 10.587 byte gzip rispetto a Nova, oltre l’obiettivo indicativo di 3.000 byte. Nessuna modifica alle funzionalità, ai file installabili o alle dipendenze.
