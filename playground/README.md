# Fluent Playground

[Apri Fluent Playground](https://apvee.github.io/shadcn-ui-fluent/)

App Vite per provare i componenti Base Nova con [il tema Fluent UI 9](../README.md). Il Playground usa il pacchetto in [theme/](../theme/) tramite `workspace:*`. Esegui i comandi dalla radice del repository con Node 22.20.0 e pnpm 10.33.4.

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm dev
```

Se una pagina rimane vuota e Vite risponde con `504 Outdated Optimize Dep`, ferma il server e riavvialo una volta con `pnpm --dir playground dev --force` sulla stessa porta. Ricarica la scheda. I test usano una cache separata per lasciare intatte le dipendenze del server attivo.

La galleria presenta 28 composizioni adattate dalla preview ufficiale. La sidebar contiene 68 pagine, che coprono tutte le 65 voci UI del mirror e le tre composizioni documentate Data Table, Date Picker e Typography. La pagina Button mostra la matrice di aspetto e dimensione e i casi con icone. Anche Direction e Form hanno una pagina con una composizione funzionante.

Il primo avvio usa Fluent UI 9 in chiaro. I selettori in alto salvano le preferenze nel browser. Con **Fluent UI 9** attivo, la pagina **FluentProvider** mostra un primario viola personalizzato. Apri il dialog e usa **Cambia accento** per confrontare il viola e il verde senza chiudere il dialog. Il testo nella nota rimane modificabile. Il toggle chiaro/scuro funziona anche con Nova.

Nella galleria, il selettore **Accento Fluent** confronta Blu Web, Viola Teams e Arancione Office. Cambia i fallback di primario, hover, pressed e ring in chiaro e scuro. Office usa la rampa della [revisione Fluent fissata](https://github.com/microsoft/fluentui/blob/60f9a22bc6e4d8428bd107f470a8a0487612c14f/packages/tokens/src/global/brandColors.ts) e un tono più scuro per l’hover del primario in chiaro e per il primario a riposo in scuro, così l’etichetta bianca rimane leggibile. [Licenza Fluent UI](LICENSE.fluentui.txt)

Con Fluent UI 9, attiva **Card** accanto al selettore della densità in **Data Table**, anche nell’esempio RTL. Solo la griglia assume l’aspetto di una Card. Passa da Medium a Small ed Extra small per confrontare i raggi di 12, 8 e 6 px. In fondo a **Table** gli stessi controlli agiscono sugli esempi con e senza checkbox. Cambiare aspetto o densità mantiene filtro, ordinamento, selezione e pagina corrente.

## Come verificare gli esempi

Parti dal [riferimento degli attributi del tema](../README.md#theme-attribute-reference). Il Playground mantiene le opzioni del tema sui componenti Base Nova. Per confrontare le rese usa le due coppie di tab nella testata, prima in chiaro e poi in scuro. Puoi aprire i percorsi indicati sotto dalla radice del server Vite.

| Pagina | Cosa provare |
|---|---|
| `?component=field`, `?component=label` | Confronta la descrizione prima e dopo il controllo, il messaggio di errore, la label disabilitata e i gruppi orizzontali. In Form prova `taken@example.com` e poi Reset. |
| `?component=alert` | Confronta `info`, `success`, `warning` ed `error` con il normale esempio Destructive. |
| `?component=card` | Confronta Filled, Filled alternative, Outline e Subtle. Prova il link, seleziona la checkbox e confronta le card disabilitate. |
| `?component=input`, `?component=combobox`, `?component=select`, `?component=native-select` | Confronta le quattro rese. Usa Tab per il focus e verifica errore e disabilitazione. |
| `?component=textarea`, `?component=input-group` | Underline è disponibile solo per la riga singola. Nei gruppi con area di testo verifica anche il pulsante Ripristina. |
| `?component=table`, `?component=data-table` | In Fluent verifica tutte le densità, attiva Card e seleziona le righe. Controlla che paginazione e filtri rimangano esterni alla superficie. |
| `?component=progress` | Confronta il valore numerico con `value={null}` e prova la preferenza di movimento ridotto. |
| `?view=provider` | Confronta il primario normale e quello nel dialog, anche dopo aver cambiato accento. |
| `?component=sidebar`, `?component=toast` | Confronta desktop e mobile nella Sidebar. In Toast verifica le sei posizioni e l’esempio Inverted. |

## Attributi interni al Playground

Questi attributi appartengono agli esempi. Il pacchetto del tema funziona senza importarli. Per le opzioni pubbliche, incluse `data-skin`, `data-token-boundary`, `data-intent`, `data-appearance`, `data-card-selection` e la densità della tabella, usa la [guida principale](../README.md#theme-attribute-reference).

| Attributo e destinazione | Valori, origine ed effetto |
|---|---|
| `data-skin` sulla radice e nelle anteprime Sidebar | `App` usa `fluent` o `nova`. Il valore esplicito `nova` serve ai selettori locali della demo Progress e ai controlli degli esempi Table. Il tema distribuito si attiva solo con `fluent`. |
| `data-gallery-accent` sulla radice | Solo nella galleria Fluent. `web` è il ripiego, `teams` e `office` selezionano gli altri preset in [gallery-accents.generated.css](src/demos/preview/gallery-accents.generated.css). I token del provider hanno precedenza sui fallback. |
| `data-component` su `main` | Nome della pagina, per esempio `progress`. Assente in galleria e nella pagina provider. In Nova [la demo Progress](src/demos/upstream/progress-example.css) aggiunge localmente il movimento quando Base UI genera `data-indeterminate` e il movimento è consentito. |
| `data-slot` su [Example](src/demos/example.tsx) e sulle sezioni Sidebar | `example-wrapper`, `example`, `example-content` identificano griglia, esempio e contenuto per il layout del Playground. |
| `data-example` su [AuditExamples](src/demos/AuditExamples.tsx) | Nome della demo aggiuntiva. Identifica l’esempio montato, senza variarne lo stile. |
| `data-rail` sull’iframe [Sidebar](src/demos/SidebarExamples.tsx) | `on` di default. `off` rimuove il bordo cliccabile su desktop. Il frame segue lo switch senza ricaricarsi. A pagina intera usa `?sidebar-preview=standard&rail=off`. La versione mobile e la barra permanente non usano il bordo. |
| `data-toast-positions` su [ToastViewport](src/demos/ToastExample.tsx) | La presenza abilita la [dissolvenza locale](src/demos/toast-positions.css) per la demo delle posizioni in Fluent. La posizione dipende dal layout del viewport. Lo swipe e il movimento ridotto hanno regole dedicate. |
| `data-demo-appearance` su [Toast](src/demos/audit-local/toast.tsx) | Solo `inverted` attiva i [colori invertiti](src/demos/audit-local/toast.css) in Fluent. In assenza dell’attributo rimane la resa ordinaria. |
| `data-testid` su [Button](src/ProviderExample.tsx) | `provider-primary` e `provider-portal-primary` identificano i due pulsanti per i test. Non modificano il tema. |

Frammenti TSX dalle rispettive demo. I nomi `skin`, `accent`, `showAccent`, `name` e `toast` provengono dal componente che li ospita. Ogni riga illustra un punto di applicazione indipendente.

```tsx
<>
  <div data-skin={skin} data-gallery-accent={showAccent ? accent : undefined} />
  <main data-component="progress"><Progress value={null} aria-label="Caricamento" /></main>
  <Example data-example={name} />
  <section data-slot="example"><iframe title="Sidebar" src="?sidebar-preview=standard" data-rail="off" /></section>
  <ToastViewport data-toast-positions="" />
  <Toast toast={toast} data-demo-appearance="inverted"><ToastTitle>Report pronto</ToastTitle></Toast>
  <Button data-testid="provider-primary">Azione primaria</Button>
  <Button data-testid="provider-portal-primary">Azione nel dialog</Button>
</>
```

### Attributi delle demo importate

Le demo shadcn mantengono le proprie convenzioni. I valori riportati qui descrivono gli esempi e non estendono l’API del tema.

- In RTL, `data-name="language-selector"` identifica il selettore e `data-lang` distingue `ar` ed `he`. Date Picker usa `data-empty` quando manca la data.
- In Message Scroller, `data-hidden` alterna invio e stop, `data-current` identifica il messaggio di riferimento e `data-on` accende gli indicatori. Sono flag booleani. `data-status` segue lo stato della chat. `data-block` identifica i blocchi di codice nel renderer Markdown.
- In Shortcuts, `data-size="xs"` riguarda `ItemGroup`. Il sorgente Bar Visualizer usa `data-highlighted` sulle barre e `data-state` per lo stato audio. Questo file non è tra le 28 composizioni montate dalla galleria.
- Le composizioni riusano anche `data-icon` con `inline-start` o `inline-end` per le icone, `data-disabled` e `data-invalid` su `Field`, `data-state="selected"` sulle righe e i normali slot `checkbox-group`, `calendar` e `input-group-control`. Nella demo del calendario persiano (`calendar-hijri`), `data-day`, `data-selected-single` e `data-range-start`, `data-range-middle`, `data-range-end` seguono il giorno e l’intervallo.
- Gli altri attributi generati da shadcn, Base UI o dalle dipendenze descrivono il DOM dei controlli, per esempio focus, apertura dei popup e scorrimento. Gli identificativi di file come `data-table-demo` e il tipo di messaggio `data-deployment` sono stringhe applicative.

## Provenienza e tema

I file in `src/components/ui/` sono gli output della CLI shadcn **4.24.1** installati dal mirror ufficiale Base Nova, commit `c666d3cf934de461faf5ebfb24717cf06ab3bbd5`. Sono inclusi tutti i 64 file UI del catalogo. Form è una voce di metadati nel registry. React 19.2.3 consente di usare i sorgenti Nova originali di Questionnaire e Message Scroller.

Le demo e le schede vengono dalla stessa revisione. Nel porting delle demo sono adattati i percorsi interni del sito, il layout della galleria e i collegamenti Next.js. Gli esempi di chat usano il trasporto simulato delle demo shadcn. Alcune immagini delle demo upstream mantengono URL esterni. Le licenze shadcn sono in [LICENSE.shadcn.md](LICENSE.shadcn.md).

`node playground/scripts/import-documented-examples.mjs <checkout-shadcn>` importa le anteprime Base UI di Data Table, Date Picker e Typography dalla revisione indicata sopra. Sono incluse 25 anteprime, comprese quelle RTL. Le composizioni riusano i controlli installati. Data Table usa TanStack Table 9.0.0 e il Date Picker in linguaggio naturale usa chrono-node 2.8.4, come nel lockfile upstream.

Il [pacchetto del tema](../theme/) fornisce i fallback Fluent e gli alias semantici. Il Playground importa quel pacchetto e genera separatamente i preset dimostrativi Teams e Office con `pnpm --dir playground gallery:accents`. Il portale condiviso colloca i popup nello stesso DOM del provider. Gli stati restano montati durante il cambio tema.

Nova usa il preset ufficiale neutral, Geist, Lucide, radius di default, menu default e accent subtle. Il tema Fluent mappa i colori, la palette dei grafici, i font, i raggi e le ombre sui token ufficiali. Le [densità delle tabelle](../README.md#table-density-and-states) seguono Fluent UI 9. L’ordinamento e la selezione restano gestiti dagli esempi.

La scala Fluent associa ogni raggio originale Nova al token ufficiale più vicino, a partire da una dimensione del carattere radice di 16 px. In caso di parità usa il raggio minore. Da `xs` a `4xl`, i valori Nova 2, 6, 8, 10, 14, 18, 22 e 26 px diventano 2, 6, 8, 8, 12, 16, 24 e 24 px. La base passa da 10 a 8 px. Le utility circolari conservano il comportamento Tailwind. I raggi pubblicati dal provider hanno precedenza sui fallback.

## Modificare il tema

Il Playground importa `@apvee/shadcn-ui-fluent/tailwind.css` direttamente dal workspace. Puoi provare le modifiche a `theme/css/` senza creare un archivio. Per modificare i token, intervieni sui sorgenti in `theme/scripts/` e rigenera il CSS con `pnpm build:theme`. Con `pnpm build:registry` aggiorni anche gli alias in `registry.json`.

## Verifiche

Dalla radice del workspace usa questi comandi per il solo Playground.

```sh
pnpm --dir playground test
pnpm build:playground
```

I test controllano anche il collegamento al tema, gli hash dei 64 componenti shadcn e i preset di accento della galleria. La build rigenera i preset del Playground, esegue il controllo TypeScript e produce `playground/dist/`.

Per includere tema e registry esegui `pnpm test`, `pnpm typecheck` e `pnpm build` dalla radice. Il [percorso di installazione locale](../README.md#try-the-registry-locally) serve a verificare gli artefatti della CLI in una seconda applicazione.

## GitHub Pages

Dopo i controlli su ogni push a `main`, GitHub Actions pubblica solo `playground/dist`. Le pull request e i tag eseguono i controlli senza pubblicare. Per verificare in locale gli stessi percorsi di Pages, esegui `PLAYGROUND_BASE=/shadcn-ui-fluent/ pnpm build` dalla radice.
