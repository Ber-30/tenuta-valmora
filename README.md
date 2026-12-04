# Tenuta Valmora

Progetto universitario di gruppo: sito vetrina ed e-commerce di Tenuta Valmora, una cantina immaginaria dei Colli Euganei.

## Pagine

- `index.html`: Home, con la tenuta, i vini in evidenza, il territorio e le visite.
- `chi-siamo.html`: la famiglia, la linea del tempo delle generazioni, la missione e i valori.
- `shop.html`: il catalogo dei vini, con filtri, ordinamento, schede di dettaglio e carrello.
- `contatti.html`: recapiti, modulo per scriverci e indicazioni per raggiungere la cantina.
- `informazioni.html`: condizioni di vendita, spedizioni, diritto di recesso, privacy e cookie.
- `ordine-confermato.html`: riepilogo dell'ordine dopo il pagamento di prova.
- `404.html`: pagina mostrata per gli indirizzi inesistenti.

## Tecnologie

- HTML, CSS e JavaScript senza framework.
- Pubblicazione su Vercel.
- Funzioni serverless in `api/`: una per il pagamento di prova con Stripe, una per il sommelier virtuale.

## Pagamenti

Il sito funziona solo in modalità di prova: nessun addebito è reale. Per pagare si usano le carte di test (per esempio `4242 4242 4242 4242`, con una scadenza futura e un CVC qualsiasi). Nella finestra di pagamento il pulsante "Autocompila con dati di prova" compila tutti i campi.

## Struttura delle cartelle

```
/                     pagine HTML, vercel.json
api/                  funzioni serverless (pagamento di prova, sommelier)
lib/                  conoscenze del sommelier
assets/css/           fogli di stile
assets/js/            script delle pagine (header e footer, carrello, pagamento, animazioni, sommelier, cookie)
assets/images/        logo, bottiglie e foto delle pagine
assets/video/         video della Home
```

## Variabili d'ambiente su Vercel

| Variabile | Uso |
|---|---|
| `STRIPE_SECRET_KEY` | chiave segreta di prova per il pagamento |
| `OPENAI_API_KEY` | chiave per le risposte del sommelier virtuale |
| `OPENAI_SOMMELIER_MODEL` | facoltativa: modello usato dal sommelier |

Le chiavi segrete non vanno mai scritte nel codice: si impostano solo come variabili d'ambiente.

## Prova in locale

Le pagine si aprono con un qualsiasi server statico, per esempio `python3 -m http.server` dalla cartella del progetto. Il pagamento di prova e il sommelier rispondono solo dove sono attive le funzioni serverless.
