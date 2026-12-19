# Stati e aspetto di Nova Fluent

La revisione successiva a `4cb6158` usa il tema installato di Microsoft Fluent UI React 9.75.3 e il comportamento di `main` a `3687075` come riferimenti. Il registry applica gli stati alle UI Base Nova attraverso CSS, con le [classi Fluent](../../README.md#fluent-classes) per le scelte di presentazione. I 64 file dei controlli, `cn()`, i provider e il lockfile restano invariati.

## Scelte di implementazione

- [Azioni](../../theme/scripts/actions.ts). Il cursore segue l’azione disponibile. Campi editabili, elementi disabilitati e trascinamento mantengono il proprio comportamento. Menu, Command, Select e Combobox distinguono evidenziazione, pressione e selezione. I valori `false` serializzati da Command non indicano una selezione. Toggle, Toggle Group, frecce di Carousel e Tabs usano i colori dei relativi stati.
- [Superfici](../../theme/scripts/surfaces.ts). Alert informativo usa la superficie neutra di MessageBar. Successo, avviso ed errore usano sfondo, bordo e icona semantici. Le card navigabili rispondono al link. La selezione segue la checkbox marcata. Il bordo è disegnato sopra il contenuto per non spostarlo. La superficie di Table rimane sul contenitore di scorrimento. Le intestazioni e i pulsanti di ordinamento hanno altezze di 32, 28 e 24 px nelle tre densità, con raggi di 12, 8 e 4 px nel tema del playground. I contenuti possono aumentare l’altezza.
- [Controlli](../../theme/scripts/controls.ts). Il colore della scrollbar segue `colorScrollbarOverlay`. Sono stati rivisti i bordi di Questionnaire, i cerchi di Slider, la pista e il cursore di Switch. Progress mantiene arrotondata l’estremità intermedia e in modalità indeterminata segue la direzione del testo. Spinner anima l’arco del tracciato SVG di Nova. Con movimento ridotto Progress pulsa sul posto e Spinner conserva la rotazione semplificata.
- [Composizione](../../theme/scripts/nova.ts). Drawer e Sheet usano lo sfondo di Dialog. L’indicatore della Sidebar si trova sul lato iniziale esterno, anche in RTL. Il bordo completo e arrotondato di Input Group con sottolineatura compare in caso di errore.
- [Classi](../../theme/scripts/appearances.ts). Toast e Sonner accettano `fluent-toast-inverted` per singola notifica. Il contenitore `fluent-typography` applica la [mappa semantica](../../README.md#typography) ai suoi discendenti. I 17 ruoli di `typographyStyles` si possono applicare anche singolarmente. Le utilità per stati, superfici, collegamenti e focus sono disponibili anche nelle composizioni dell’app.

## Verifiche

Typecheck e build con base `/shadcn-ui-fluent/` sono riusciti. **300 test superati, nessuno saltato**. Il totale comprende 97 test di base, 184 nel playground Chromium, 9 di parità e provider, 6 di migrazione e 4 consumer. Le ripetizioni su altri motori sono conteggiate a parte.

| Motore | Stati e geometrie | Combinazioni di personalizzazioni | Test consumer |
|---|---:|---:|---:|
| Chromium | 68/68 | 8/8 | 3/3 |
| Firefox | 68/68 | 8/8 | 3/3 |
| WebKit | 68/68 | 8/8 | 3/3 |

Ogni combinazione confronta 23 personalizzazioni con Nova in Document e Section, modalità chiara e scura, a 390 e 980 px. Il controllo da tastiera in WebKit su macOS usa Opzione+Tab per includere i pulsanti.

Il controllo dei [token](../../scripts/token-browser.test.mjs) ha trovato 134 variabili native referenziate dal CSS generato, tutte presenti in Web Light e Teams Dark. I test nel browser verificano anche sostituzioni locali, provider annidati, portali e cambio del brand. Le quattro animazioni sono presenti una sola volta dopo tre installazioni successive con e senza Prettier.

Per ripetere le verifiche usare i [comandi di progetto](../../CONTRIBUTING.md) e la [procedura per i tre motori](hardening.md#1-cascata-css-e-interazione-nei-tre-motori), aggiungendo `scripts/*-states.test.ts` alla selezione di file di layout. Per Firefox su macOS è stata usata la copia locale con directory dati dedicata descritta nella procedura.

Il confronto visivo in Chromium produce `dist/validation/catalog/index.html` con 194 coppie di immagini per 68 voci in chiaro e scuro. Gli scarti maggiori rispetto a v0.9.0 riguardano Typography (19,30% dei pixel in scuro e 19,06% in chiaro) e Progress (12,04% in scuro). Il confronto misura anche le modifiche volute, tra cui la scala tipografica e le estremità di Progress. Gli stati vengono verificati separatamente tramite interazioni e valori CSS calcolati.

## Peso del CSS

Byte gzip misurati da `pnpm test:fluent-consumer` sulle stesse [sei scansioni](../../scripts/fixtures/nova-fluent/measure.mjs) del rapporto precedente.

| Scansione | Nova | v0.9.0 | Dopo la revisione | Differenza da Nova |
|---|---:|---:|---:|---:|
| Nessuna UI | 2408 | 24250 | 10979 | +8571 |
| Button | 4207 | 26101 | 12790 | +8583 |
| Sei UI | 6586 | 28554 | 15281 | +8695 |
| Form | 8782 | 30731 | 17669 | +8887 |
| Scadenze | 8979 | 30826 | 17815 | +8836 |
| Catalogo | 30826 | 52779 | 40909 | +10083 |

Il catalogo aggiunge 3.956 byte gzip rispetto alla [misura precedente](results.md#peso). Lo scarto rispetto a Base Nova supera di 7.083 byte l’obiettivo indicativo di 3.000 byte. Una parte importante del costo esiste già nella scansione senza UI, perché le regole automatiche degli stati sono incluse nel tema anche se la pagina usa pochi controlli.
