// Vercel Serverless Function - Stripe (modalità test)
// L'importo viene calcolato SOLO qui sul server: il browser invia soltanto
// gli ID dei prodotti e le quantità, mai i prezzi.

const ALLOWED_ORIGIN = 'https://tenuta-valmora.vercel.app';

// Listino in CENTESIMI. Le chiavi devono coincidere con gli ID usati nello shop.
// Gli ID e i prezzi devono restare allineati a products.js.
const CATALOG = {
  'valmora-rosso-doc': 2800,              // 28,00 €
  'eremo-san-giorgio-cabernet': 4500,     // 45,00 €
  'vulcano-nero-carmenere': 5200,         // 52,00 €
  'canto-autunno-merlot': 3800,           // 38,00 €
  'quattro-generazioni-superiore': 8500,  // 85,00 €
  'vento-di-collina-merlot': 2600,        // 26,00 €
  'pietra-viva-cabernet-franc': 3200,     // 32,00 €
  'monte-alto-rosso-riserva': 4200        // 42,00 €
};

const SHIPPING_CENTS = 790;            // 7,90 €
const FREE_SHIPPING_FROM_CENTS = 9900; // gratis da 99,00 €
const MAX_QTY_PER_ITEM = 24;
const MAX_LINES = 20;

function setCors(res) {
  res.setHeader('Access-Control-Allow-Origin', ALLOWED_ORIGIN);
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

export default async function handler(req, res) {
  setCors(res);

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Metodo non consentito' });
  }

  // La chiave segreta esiste SOLO come variabile d'ambiente su Vercel.
  const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;
  if (!STRIPE_SECRET_KEY) {
    return res.status(500).json({ success: false, error: 'Configurazione pagamenti mancante' });
  }

  try {
    const { items, customerEmail, customerName } = req.body || {};

    // 1) Validazione del carrello
    if (!Array.isArray(items) || items.length === 0 || items.length > MAX_LINES) {
      return res.status(400).json({ success: false, error: 'Carrello non valido' });
    }

    let subtotalCents = 0;
    for (const item of items) {
      const unitCents = CATALOG[item && item.id];
      const qty = Number(item && item.qty);
      if (unitCents === undefined || !Number.isInteger(qty) || qty < 1 || qty > MAX_QTY_PER_ITEM) {
        return res.status(400).json({ success: false, error: 'Prodotto o quantità non validi' });
      }
      subtotalCents += unitCents * qty;
    }

    // 2) Spedizione e totale calcolati dal server
    const shippingCents = subtotalCents >= FREE_SHIPPING_FROM_CENTS ? 0 : SHIPPING_CENTS;
    const totalCents = subtotalCents + shippingCents;

    // 3) Validazione dati cliente
    const email = String(customerEmail || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ success: false, error: 'Email non valida' });
    }
    const name = String(customerName || 'Cliente').trim().slice(0, 80);

    // 4) Creazione del pagamento di test su Stripe
    const stripeParams = new URLSearchParams({
      amount: String(totalCents),
      currency: 'eur',
      description: `Ordine Tenuta Valmora (${name} - ${email})`,
      payment_method: 'pm_card_visa', // carta di test Stripe
      confirm: 'true',
      return_url: 'https://tenuta-valmora.vercel.app/ordine-confermato.html',
      receipt_email: email,
      'metadata[items]': JSON.stringify(items).slice(0, 450)
    });

    const response = await fetch('https://api.stripe.com/v1/payment_intents', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${STRIPE_SECRET_KEY}`,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: stripeParams.toString()
    });

    const stripeData = await response.json();

    if (!response.ok) {
      console.error('Errore Stripe:', stripeData.error);
      return res.status(502).json({ success: false, error: 'Pagamento non riuscito' });
    }

    // Il front-end mostra gli importi calcolati dal server
    return res.status(200).json({
      success: true,
      paymentIntentId: stripeData.id,
      status: stripeData.status,
      subtotal: subtotalCents / 100,
      shipping: shippingCents / 100,
      amount: stripeData.amount / 100
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, error: 'Errore interno' });
  }
}
