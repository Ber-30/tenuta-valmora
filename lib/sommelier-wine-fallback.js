const { catalog } = require('./sommelier-knowledge.js');
const currency = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' });

const wineTopics = [
  [/\b(?:conserv\w*|dura\w*|frigorifero|frigo)\b/, /\b(?:vin[oi]|ross[oi]|bianch[oi]|rosat[oi]|spumant[ei]|bottigli[ae])\b/,
    'Per una bottiglia aperta, rimettila in frigo ben chiusa, anche se è un rosso. Un vino fermo mantiene in genere il suo profilo per circa 2–4 giorni, secondo lo stile e come è stato conservato. Per le bollicine usa un tappo specifico. Una bottiglia ancora chiusa va invece tenuta al buio, al fresco e a temperatura stabile.'],
  [/\b(?:serv\w*|temperatur[ae])\b/, /\b(?:vin[oi]|ross[oi]|bianch[oi]|rosat[oi]|spumant[ei])\b/,
    'Come punto di partenza, servi gli spumanti a 6–10 °C, i bianchi leggeri a 8–10 °C e quelli più strutturati a 10–13 °C. Per i rossi prova 12–15 °C se leggeri e 15–18 °C se strutturati. Regolati in base allo stile e assaggia man mano che il vino si scalda nel calice.'],
  [/\b(?:decant\w*|ossigen\w*|arieggi\w*)\b/, null,
    'Un rosso giovane e strutturato può aprirsi con un po’ d’aria: assaggialo e valuta se lasciarlo nel calice o nel decanter. Con una bottiglia invecchiata, decanta solo per separare i sedimenti, se necessario, e assaggia subito: un vino maturo può perdere profumi rapidamente.'],
  [/\b(?:docg?|igt|dop|igp|denominazion\w*)\b/, null,
    'DOC e DOCG sono menzioni italiane per vini DOP, con aree di produzione e regole definite in un disciplinare. IGT corrisponde alla categoria europea IGP, con un legame geografico e regole in genere più flessibili. La denominazione non indica da sola quale vino ti piacerà di più.'],
  [/\b(?:tannin\w*|astringen\w*)\b/, null,
    'I tannini contribuiscono alla sensazione asciutta o ruvida sulle gengive, simile a quella del tè molto infuso. Nei rossi provengono soprattutto da bucce e vinaccioli; anche il legno può contribuire. L’acidità si distingue perché fa salivare.'],
  [/\b(?:vinificazion\w*|macerazion\w*|fermentazion\w*)\b/, null,
    'Durante la fermentazione alcolica i lieviti trasformano gli zuccheri dell’uva in alcol e anidride carbonica. La macerazione è il contatto con le parti solide dell’uva: nei rossi permette di estrarre colore, tannini e altri composti delle bucce. Tempi e metodi dipendono dallo stile che si vuole ottenere.'],
  [/\b(?:degust\w*|assagg\w*)\b/, /\b(?:come|modo|iniziare)\b/,
    'Osserva il colore, annusa prima a calice fermo e poi dopo averlo fatto ruotare. Con un piccolo sorso, valuta acidità, dolcezza, corpo e, nei rossi, tannini. Nota quanto durano le sensazioni dopo aver deglutito. Parti da quello che percepisci, anche con parole semplici.'],
  [/\b(?:brut|extra dry|demi sec|dosaggio)\b/, null,
    'Nelle bollicine europee, Brut è in genere più secco di Extra Dry: il primo ha meno di 12 g/l di zuccheri secondo la definizione di categoria, l’altro da 12 a 17 g/l. Anche l’acidità influisce sulla dolcezza percepita.']
];

const wineStyles = [
  [/\bbarolo\b/, 'Il Barolo è un rosso piemontese prodotto con uve Nebbiolo, in genere con acidità e tannini marcati.'],
  [/\bchianti\b/, 'Il Chianti è un rosso toscano a base di Sangiovese, spesso fresco e con note di ciliegia. Il Chianti Classico è una denominazione distinta.'],
  [/\bprosecco\b/, 'Il Prosecco è prodotto soprattutto con uva Glera ed è spesso fresco e fruttato. Per la versione spumante è comune la presa di spuma in autoclave.'],
  [/\bchampagne\b/, 'Lo Champagne viene dalla regione omonima in Francia. La seconda fermentazione avviene in bottiglia e i vitigni principali sono Chardonnay, Pinot Noir e Meunier.'],
  [/\bmerlot\b/, 'Il Merlot tende a dare rossi fruttati, rotondi e con tannini più morbidi, secondo il clima e la vinificazione.'],
  [/\bcabernet sauvignon\b/, 'Il Cabernet Sauvignon tende a dare rossi strutturati, con tannini marcati e note di ribes nero.'],
  [/\bcarmenere\b/, 'Il Carmenère può esprimere frutti scuri, spezie e note vegetali come il peperone, che cambiano con la maturità dell’uva.']
];

const dishPairings = [
  [/\b(?:pizza|margherita)\b/, 'Con una margherita prova un rosato fresco o un rosso leggero: l’acidità accompagna il pomodoro e rinfresca la bocca dopo la mozzarella.'],
  [/\b(?:pesce|sushi|crostacei|frutti di mare|orata|branzino)\b/, 'Per pesce delicato, sushi o crostacei prova un bianco secco e fresco oppure delle bollicine Brut. Con un pesce saporito alla griglia puoi valutare anche un rosato.'],
  [/\b(?:bistecc\w*|fiorentina|tagliata|brasat\w*|carne rossa)\b/, 'Per bistecca o brasato, prova un rosso di buon corpo come un Cabernet Sauvignon: ha struttura per un piatto intenso e i tannini si accompagnano bene alle parti più grasse.'],
  [/\b(?:risotto ai funghi|funghi|porcini)\b/, 'Con i funghi prova un Pinot Nero o un altro rosso di medio corpo con buona freschezza. Per un risotto molto cremoso, può funzionare anche un bianco strutturato.'],
  [/\b(?:dolce|dessert|cioccolato|tiramisu)\b/, 'Con un dessert scegli un vino almeno altrettanto dolce. Con il cioccolato fondente, ad esempio, puoi provare un rosso dolce o un Porto Ruby.']
];

function normalize(text) {
  return text.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/[^\p{L}\d]+/gu, ' ').trim();
}

function catalogReply(text) {
  const hasShopContext = /\b(?:vostr[ioae]|catalogo|shop|tenuta valmora|in vendita)\b/.test(text);
  const wantsWine = /\b(?:vin[oi]|ross[oi]|bianch[oi]|rosat[oi]|spumant[ei]|bottigli[ae]|catalogo)\b/.test(text);
  if (!hasShopContext || !wantsWine) return null;

  if (/\b(?:bianco|bianchi|rosat[oi]|spumant[ei]|bollicine|vini dolci|vino dolce)\b/.test(text)) {
    return { answer: 'Il catalogo di Tenuta Valmora è dedicato ai rossi dei Colli Euganei. Puoi consultare lo shop per scegliere fra le nostre bottiglie.', productIds: [], links: ['shop'] };
  }

  const budget = text.match(/\b(budget(?: di)?|fino a|al massimo|sotto|entro) (?:i |le )?(\d+)\b/);
  const grape = text.match(/\b(?:merlot|carmenere|cabernet sauvignon|cabernet franc)\b/);
  const available = catalog.filter(product => {
    if (budget) {
      const limit = Number(budget[2]);
      if (product.price > limit || (budget[1] === 'sotto' && product.price === limit)) return false;
    }
    return !grape || normalize(product.grapes).includes(grape[0]);
  }).sort((a, b) => a.price - b.price);
  if (!available.length) {
    return { answer: 'Nel catalogo attuale non trovo un vino che rispetti questi criteri. Puoi indicarmi un altro vitigno o un budget diverso?', productIds: [], links: ['shop'] };
  }
  const choices = available.slice(0, 2);
  const items = choices.map(product => `${product.name} ${product.vintage} (${currency.format(product.price)})`).join(' e ');
  const answer = `Due opzioni dal catalogo, in ordine di prezzo: ${items}.`;
  return { answer: choices.length === 2 ? answer : `Un’opzione dal catalogo: ${items}.`, productIds: choices.map(product => product.id), links: ['shop'] };
}

function wineFallback(question) {
  const text = normalize(question);
  const namedProducts = catalog.filter(product => (' ' + text + ' ').includes(' ' + normalize(product.name) + ' ')).slice(0, 2);
  const wantsPairing = /\b(?:abbin\w*|accompagn\w*|bere|bevo|che vino|quale vino|va bene con)\b/.test(text);
  const wantsTasting = /\b(?:gusto|sapore|profum\w*|arom\w*|tannic\w*|degustazion\w*)\b/.test(text);
  const answers = wineTopics
    .filter(([topic, context]) => topic.test(text) && (!context || context.test(text)))
    .slice(0, 2)
    .map(([, , answer]) => answer);
  if (namedProducts.length) {
    for (const product of namedProducts) {
      const details = [`${product.name} ${product.vintage}, ${product.appellation}. Vitigni: ${product.grapes}. Prezzo in catalogo: ${currency.format(product.price)}.`];
      if (wantsTasting && product.tastingNotes?.taste) details.push(product.tastingNotes.taste);
      if (wantsPairing) details.push('Abbinamenti dal catalogo: ' + product.pairing);
      answers.push(details.join(' '));
    }
  } else {
    const pairings = wantsPairing ? dishPairings.filter(([pattern]) => pattern.test(text)) : [];
    if (!answers.length && !pairings.length) {
      const fromCatalog = catalogReply(text);
      if (fromCatalog) return fromCatalog;
    }
    answers.push(...wineStyles.filter(([pattern]) => pattern.test(text)).slice(0, 2).map(([, answer]) => answer));
    answers.push(...pairings.slice(0, 2).map(([, answer]) => answer));
  }
  if (!answers.length) return null;
  return { answer: answers.join('\n\n'), productIds: namedProducts.map(product => product.id), links: namedProducts.length ? ['shop'] : [] };
}

module.exports = wineFallback;
