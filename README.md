# Tenuta Valmora

**Nati dal vulcano.** Sito vetrina ed e-commerce di Tenuta Valmora, cantina di famiglia dei Colli Euganei dal 1928.

**Sito online:** [tenuta-valmora.vercel.app](https://tenuta-valmora.vercel.app)

> Progetto di gruppo a scopo didattico. La cantina, le persone, i vini e i dati aziendali sono immaginari. I pagamenti funzionano solo in modalità di prova: nessun addebito è reale.

---

## Il progetto

Tenuta Valmora è una cantina immaginaria di Teolo, sulle pendici dei Colli Euganei, guidata dalla stessa famiglia da quattro generazioni. Il sito racconta la sua storia e il suo territorio vulcanico e permette di acquistare online i suoi otto vini rossi.

L'obiettivo era costruire un sito completo e coerente: un'identità visiva unica su tutte le pagine, un negozio funzionante con carrello e pagamento di prova, e strumenti per misurare le visite nel rispetto della privacy.

## Cosa si può fare

- **Scoprire la cantina**: la storia della famiglia, la missione e i valori (Tradizione, Territorio, Cura).
- **Sfogliare il catalogo**: otto vini con foto, descrizione, note di degustazione e abbinamenti, filtrabili per tipologia e ordinabili per prezzo.
- **Acquistare**: carrello sempre disponibile, spedizione gratuita sopra i 99 €, pagamento di prova e pagina di conferma con il riepilogo dell'ordine.
- **Chiedere al Sommelier Virtuale**: un assistente che consiglia il vino giusto per un piatto o un'occasione.
- **Contattare la cantina**: recapiti, modulo con validazione dei campi e mappa illustrata per raggiungere la tenuta.

## Le pagine

| Pagina | Contenuto |
|---|---|
| `index.html` | Home: il video sui vigneti, la presentazione, i valori, i vini in evidenza, l'invito alla visita |
| `chi-siamo.html` | La famiglia, la linea del tempo delle quattro generazioni, la missione e i valori |
| `shop.html` | Il catalogo dei vini, con filtri, ordinamento e scheda di dettaglio |
| `contatti.html` | Recapiti, modulo di contatto e indicazioni per arrivare |
| `informazioni.html` | Condizioni di vendita, spedizioni, diritto di recesso, privacy e cookie |
| `ordine-confermato.html` | Riepilogo dell'ordine dopo il pagamento |
| `404.html` | Pagina mostrata per gli indirizzi che non esistono |

## Identità visiva

I colori sono presi dal logo e usati in modo uguale in tutto il sito.

| Colore | Codice | Uso |
|---|---|---|
| Bordeaux | `#5E1A28` | colore principale, titoli e bottoni |
| Bordeaux scuro | `#2E0C14` | footer e fasce scure |
| Vinaccia | `#8E4553` | etichette e dettagli |
| Rosa | `#CDAAB0` | linee sottili e accenti |
| Oro | `#B08D57` | solo linee e dettagli |
| Crema | `#F6F1E7` | sfondo di tutte le pagine |

- **Caratteri**: Cormorant Garamond per i titoli, Plus Jakarta Sans per il testo.
- **Stile**: titoli serif leggeri, etichette piccole in maiuscolo spaziato, bottoni rettangolari, molto spazio bianco, animazioni lente che accompagnano lo scorrimento.

## Tecnologie

- **HTML, CSS e JavaScript** senza framework.
- **Vercel** per la pubblicazione, con funzioni serverless nella cartella `api/`.
- **Stripe** in modalità test per i pagamenti.
- **OpenAI** per le risposte del Sommelier Virtuale.
- **Google Analytics 4**, attivato solo dopo il consenso ai cookie.

Header, menu e footer sono scritti una sola volta in `assets/js/layout.js` e `assets/css/layout.css` e compaiono uguali in tutte le pagine.

## Come funziona il pagamento di prova

1. Il cliente aggiunge i vini al carrello e apre la finestra di pagamento.
2. Il pulsante **"Autocompila con dati di prova"** compila tutti i campi.
3. Il browser invia al server solo i vini scelti e le quantità.
4. Il server (`api/create-payment-intent.js`) calcola i prezzi dal catalogo, aggiunge la spedizione e crea il pagamento di prova con Stripe.
5. Se il pagamento riesce, si apre la pagina di conferma; se non riesce, compare un messaggio di errore e nessun ordine viene registrato.

Il prezzo da pagare non viene mai preso dal browser, quindi non può essere modificato dal cliente.

## Privacy e cookie

All'ingresso un banner chiede il consenso. Google Analytics e gli eventi di misurazione si caricano solo se il visitatore accetta le statistiche. Le preferenze si possono cambiare in qualsiasi momento dal link **"Preferenze cookie"** nel footer.

## Struttura delle cartelle

```
/                   pagine HTML e vercel.json
api/                funzioni serverless (pagamento di prova, sommelier)
lib/                conoscenze del sommelier
assets/css/         fogli di stile
assets/js/          script (layout, carrello, pagamento, animazioni, cookie, sommelier)
assets/images/      logo, bottiglie e foto
assets/video/       video della Home
```

## Variabili d'ambiente

Da impostare nelle impostazioni del progetto su Vercel. Nessuna chiave è scritta nel codice.

| Variabile | A cosa serve |
|---|---|
| `STRIPE_SECRET_KEY` | chiave segreta di prova di Stripe per i pagamenti |
| `OPENAI_API_KEY` | chiave per le risposte del Sommelier Virtuale |
| `OPENAI_SOMMELIER_MODEL` | facoltativa: modello usato dal sommelier |

## Come lavoriamo

- `main` è la versione pubblicata: ogni modifica unita a `main` va online in automatico.
- Le modifiche si preparano su un branch separato, si apre una Pull Request e si controlla l'anteprima di Vercel prima di unirla.
- I messaggi di commit descrivono cosa cambia, per esempio `style: carrello nello stile del sito`.

## Provare il sito in locale

Le pagine si aprono con un qualsiasi server statico, per esempio:

```
python3 -m http.server
```

dalla cartella del progetto, poi `http://localhost:8000`. Il pagamento di prova e il Sommelier Virtuale rispondono solo dove sono attive le funzioni serverless, cioè sul sito pubblicato o con l'ambiente di sviluppo di Vercel.
