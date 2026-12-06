// Vercel Serverless Function - Form Contatti -> Make
// Riceve i dati del form Contatti e li inoltra allo scenario Make
// "Valmora – Risposta form Contatti" (Google Sheets + Gmail).
// L'indirizzo del webhook esiste SOLO come variabile d'ambiente su Vercel
// (MAKE_WEBHOOK_URL): non va mai scritto nel codice.

const ALLOWED_ORIGIN = 'https://tenuta-valmora.vercel.app';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_NAME = 100;
const MAX_EMAIL = 200;
const MAX_MESSAGE = 2000;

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

  const MAKE_WEBHOOK_URL = process.env.MAKE_WEBHOOK_URL;
  if (!MAKE_WEBHOOK_URL) {
    return res.status(500).json({ success: false, error: 'Configurazione mancante' });
  }

  const body = req.body || {};
  const nome = String(body.nome || '').trim();
  const email = String(body.email || '').trim();
  const messaggio = String(body.messaggio || '').trim();

  // Stesse regole del form: Nome e mail obbligatori, messaggio facoltativo.
  if (!nome || nome.length > MAX_NAME) {
    return res.status(400).json({ success: false, error: 'Nome non valido' });
  }
  if (!email || email.length > MAX_EMAIL || !EMAIL_RE.test(email)) {
    return res.status(400).json({ success: false, error: 'Email non valida' });
  }
  if (messaggio.length > MAX_MESSAGE) {
    return res.status(400).json({ success: false, error: 'Messaggio troppo lungo' });
  }

  try {
    const response = await fetch(MAKE_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nome, email, messaggio, pagina: 'contatti' })
    });

    if (!response.ok) {
      return res.status(502).json({ success: false, error: 'Invio non riuscito' });
    }
    return res.status(200).json({ success: true });
  } catch (err) {
    return res.status(502).json({ success: false, error: 'Invio non riuscito' });
  }
}
