# Verifiche per Nova Fluent v1.0.0

Il 19 dicembre 2026 abbiamo verificato il tema di `15e168f` con Node 22.20.0 e pnpm 10.33.4. Il registry, i provider, i controlli Base Nova e il lockfile sono rimasti invariati. Il playground include le due correzioni descritte sotto. La verifica riguarda l’installazione locale del [registry](../../README.md#try-the-registry-locally).

**Regressione completata con 273 test superati e nessuna omissione.** Typecheck e build con base `/shadcn-ui-fluent/` sono riusciti. I [comandi di verifica](../../CONTRIBUTING.md) coprono 97 test di base, 158 del playground in Chromium, 8 di parità e provider, 6 di migrazione e 4 consumer. Le ripetizioni su altri motori e versioni sono conteggiate a parte.

## 1. Cascata CSS e interazione nei tre motori

| Motore Playwright 1.60.0 | Layout | Combinazioni di override | Test consumer | Primo utilizzo |
|---|---:|---:|---:|---|
| Chromium 148.0.7778.96 | 47/47 | 8/8 | 3/3 | Desktop e mobile |
| Firefox 150.0.2 | 47/47 | 8/8 | 3/3 | Desktop e mobile |
| WebKit 26.4 | 47/47 | 8/8 | 3/3 | Desktop e mobile |

Ogni motore ha confrontato 23 personalizzazioni con Nova in otto combinazioni di Document e Section, chiaro e scuro, 390 e 980 px. Sono 184 confronti per motore, oltre alle verifiche responsive, degli sfondi annidati e degli stati dei pulsanti. I tre test consumer coprono idratazione, portali, RTL, cambio di brand, zoom, focus da tastiera, movimento ridotto e colori forzati emulati.

Per ripetere il sottoinsieme di layout dopo la build, installare i [browser di Playwright](https://playwright.dev/docs/browsers) e scegliere il motore.

```sh
pnpm --dir playground exec playwright install chromium firefox webkit
cd playground
for engine in chromium firefox webkit; do
  LAYOUT_BROWSER=$engine node --test scripts/geometry.test.ts scripts/composition.test.ts \
    scripts/field-geometry.test.ts scripts/surface-geometry.test.ts scripts/layout.test.ts || exit 1
done
```

Le copie temporanee di [overrides.mjs](../../scripts/fixtures/nova-fluent/overrides.mjs) e [fluent-consumer.test.mjs](../../scripts/fluent-consumer.test.mjs) usano il motore selezionato e percorsi assoluti. Le asserzioni sono invariate. Su macOS 27 Firefox si bloccava prima della prima pagina. Una copia della build 1522 con directory dati dedicata ha permesso di completare le prove senza cambiare i permessi di sistema, come descritto nella [segnalazione Playwright](https://github.com/microsoft/playwright/issues/42768). Il confronto pixel per pixel delle sette viste e la suite completa del playground restano su Chromium.

## 2. Installazione in due progetti

**Next.js 16.2.7 App Router.** In un’app React 19.2.3 con Fluent UI 9.75.3 abbiamo installato il JSON locale, Button, Input e Dialog. Quattro build di produzione sono riuscite, comprese le prove con Base UI 1.10.0 risolta dalla CLI e 1.9.0 del playground. Il tema scuro e il trigger erano presenti nell’HTML senza JavaScript. Streaming, idratazione e navigazione tra pagine statiche e dinamiche hanno mantenuto il tema. Il dialogo è rimasto montato passando fra Web Dark, Web Light e Teams Light. Escape ha restituito il focus al trigger 12 volte su 12.

**SPFx 1.24.2 e React 18.3.1.** La CLI ha installato il tema nella soluzione con dipendenze locali e palette neutra di prova. TypeScript, Heft in produzione e creazione del pacchetto `.sppkg` sono riusciti. Con JSX classico il compilatore segnalava TS2686 sui provider e su Button. Serve [configurare il runtime JSX](../../README.md#multiple-roots-and-sharepoint-framework). Con dipendenze collegate a React 19 è stato necessario risolvere anche `react/jsx-runtime` sulla versione 18.3.1 dell’host. React DOM 17.0.1 non espone `react-dom/client`.

Chromium ha eseguito due istanze dello stesso bundle AMD con caricatore e classe base di SharePoint simulati. Il foglio CSS circoscritto era fornito separatamente dall’host. Isolamento dei colori, cambio tema a popup aperto, Escape, Tab e smontaggio in entrambi gli ordini sono riusciti. Restano da validare sul tenant reale la conversione del tema e la gestione di focus e portali tra bundle indipendenti.

## 3. Aggiornamento delle dipendenze

In due copie isolate abbiamo confrontato shadcn 4.24.0 → 4.24.1, Tailwind CSS e relativo plugin Vite 4.3.4 → 4.3.5 e Vite 8.4.2 → 8.4.4. Per shadcn e Tailwind le versioni fissate erano già le ultime stabili disponibili. La simulazione misura il passaggio dalla patch precedente.

- 46 test su 46 per configurazione. Le 21 immagini Chromium delle sette viste sono identiche tra le due configurazioni. I 20 CSS coincidono dopo aver uniformato la versione nel commento iniziale di Tailwind.
- La reinstallazione ha conservato i 64 controlli, incluso Button personalizzato, e il provider modificato localmente rifiutando la sovrascrittura. Quattro alterazioni volontarie a slot e classi di Input, Badge, Button e Dialog sono state rilevate.
- Con `--font-heading: var(--font-sans)` in `@theme inline` coincidono 64 hash su 64. Senza il token coincidono 57 hash perché la CLI rimuove `font-heading` da sette titoli già in Nova. Il controllo dei sorgenti ha riutilizzato due dipendenze presenti, `react-day-picker` e `recharts`.
- Il [costo aggiuntivo gzip](results.md#peso) rispetto a Nova resta fra 4.754 e 6.127 byte. Supera la soglia di attenzione di 3.000 byte anche prima dell’aggiornamento. Il catalogo completo rimane a 36.953 byte contro 52.779 della v0.9.0.

## 4. Primo utilizzo del playground

La revisione ha seguito il percorso di uno sviluppatore dalla pagina iniziale al codice di un componente. Due problemi riprodotti prima delle modifiche sono ora coperti da test.

- Con `Dialog` e Invio si apriva Alert Dialog. La [ricerca](../../playground/src/navigation.ts) dà precedenza al nome esatto e conserva i risultati parziali. Verificato anche `Select` rispetto a Native Select.
- Il comando più visibile richiedeva che la versione fosse già sul branch predefinito. L’[introduzione](../../playground/src/Introduction.tsx) mostra prima la build locale e il comando da eseguire nell’app con il percorso del JSON.

Nella build con base `/shadcn-ui-fluent/` abbiamo verificato a 1280 × 720 e 390 × 844 la pagina iniziale e l’installazione. Su desktop abbiamo modificato il nome del progetto, cambiato tema senza perdere il testo, aperto Dialog da tastiera e chiuso Chat Settings con Escape. Il focus è tornato al pulsante. Abbiamo aperto il sorgente completo e filtrato le prop per `onOpenChange`. Su mobile la ricerca di Select ha aperto il componente corretto. Nessun errore di pagina nei tre motori.
