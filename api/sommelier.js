const { guides, catalog, instructions, scopeReply } = require('../lib/sommelier-knowledge.js');
const wineFallback = require('../lib/sommelier-wine-fallback.js');

const productIds = new Set(catalog.map(product => product.id));
const linkIds = new Set(['shop']);
const rateWindow = 60_000;
const rateEntries = new Map();
const byteLimit = 48_000;
const messageLimit = 1200;
const answerLimit = 2000;

function rateLimited(ip, now) {
  for (const [key, entry] of rateEntries) {
    if (entry.until <= now) rateEntries.delete(key);
  }
  let entry = rateEntries.get(ip);
  if (!entry) {
    if (rateEntries.size >= 1000) return true;
    entry = { until: now + rateWindow, count: 0 };
    rateEntries.set(ip, entry);
  }
  return ++entry.count > 10;
}

function validConversation(messages) {
  if (!Array.isArray(messages) || messages.length < 1 || messages.length > 11 || messages.length % 2 === 0) return false;
  return messages.every((message, index) => {
    const role = index % 2 === 0 ? 'user' : 'assistant';
    const max = role === 'user' ? messageLimit : answerLimit;
    return message?.role === role && typeof message.content === 'string' && message.content.trim().length > 0 && message.content.length <= max;
  });
}

const format = {
  type: 'json_schema',
  name: 'sommelier_reply',
  strict: true,
  schema: {
    type: 'object',
    additionalProperties: false,
    required: ['inScope', 'answer', 'productIds', 'links'],
    properties: {
      inScope: { type: 'boolean' },
      answer: { type: 'string' },
      productIds: { type: 'array', items: { type: 'string', enum: [...productIds] } },
      links: { type: 'array', items: { type: 'string', enum: [...linkIds] } }
    }
  }
};

function safeIds(values, allowed) {
  return Array.isArray(values) ? [...new Set(values.filter(value => allowed.has(value)))].slice(0, 2) : [];
}

function respondWithoutAI(res, messages) {
  const reply = wineFallback(messages[messages.length - 1].content);
  if (reply) return res.status(200).json({ ...reply, answer: reply.answer.slice(0, answerLimit) });
  return res.status(503).json({
    error: 'La chat IA non è disponibile in questo momento. Puoi chiedermi di abbinamenti, servizio, conservazione o delle bottiglie Valmora, oppure usare le domande rapide.'
  });
}

module.exports = async function sommelier(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Usa il metodo POST.' });
  }
  const origin = req.headers.origin;
  if (origin && origin !== 'https://' + req.headers.host && origin !== 'http://' + req.headers.host) {
    return res.status(403).json({ error: 'Origine della richiesta non consentita.' });
  }
  if (!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] || '')) {
    return res.status(415).json({ error: 'Formato della richiesta non valido.' });
  }

  let body = req.body;
  try {
    if (Number(req.headers['content-length']) > byteLimit || Buffer.byteLength(typeof body === 'string' ? body : JSON.stringify(body ?? null)) > byteLimit) {
      return res.status(413).json({ error: 'La conversazione è troppo lunga.' });
    }
    if (typeof body === 'string') body = JSON.parse(body);
  } catch {
    return res.status(400).json({ error: 'Richiesta non valida.' });
  }
  if (body?.topic !== undefined) {
    // I widget già aperti possono ancora inviare le vecchie domande rapide.
    if (['orari', 'spedizioni', 'resi', 'storia', 'contatti'].includes(body.topic)) return res.status(200).json(scopeReply);
    if (typeof body.topic !== 'string' || !Object.hasOwn(guides, body.topic)) {
      return res.status(400).json({ error: 'Domanda rapida non riconosciuta.' });
    }
    const { answer, links } = guides[body.topic];
    return res.status(200).json({ answer, links, productIds: [] });
  }
  if (!validConversation(body?.messages)) {
    return res.status(400).json({ error: 'Scrivi una domanda di massimo 1200 caratteri.' });
  }

  const key = process.env.GROQ_API_KEY;
  if (!key) return respondWithoutAI(res, body.messages);
  const ip = req.headers['x-vercel-forwarded-for'] || req.socket?.remoteAddress || 'unknown';
  if (rateLimited(ip, Date.now())) {
    res.setHeader('Retry-After', '60');
    return res.status(429).json({ error: 'Troppe domande in poco tempo. Riprova tra un minuto o usa le domande rapide.' });
  }

  try {
    const response = await fetch('https://api.groq.com/openai/v1/responses', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: process.env.GROQ_SOMMELIER_MODEL || 'openai/gpt-oss-20b',
        instructions,
        input: body.messages.map(({ role, content }) => ({ role, content: content.trim() })),
        max_output_tokens: 850,
        reasoning: { effort: 'low' },
        text: { format }
      }),
      signal: AbortSignal.timeout(17_000)
    });
    if (!response.ok) {
      console.warn('[sommelier] Groq HTTP', response.status);
      return respondWithoutAI(res, body.messages);
    }
    const data = await response.json();
    const parts = (data.output || []).filter(item => item.type === 'message').flatMap(item => item.content || []);
    if (data.status === 'incomplete') return respondWithoutAI(res, body.messages);
    if (parts.some(part => part.type === 'refusal')) {
      return res.status(200).json(scopeReply);
    }
    const result = JSON.parse(parts.filter(part => part.type === 'output_text').map(part => part.text).join(''));
    if (result.inScope !== true) return res.status(200).json(scopeReply);
    if (typeof result.answer !== 'string' || !result.answer.trim()) throw new Error('Empty answer');
    return res.status(200).json({
      answer: result.answer.trim().slice(0, answerLimit),
      productIds: safeIds(result.productIds, productIds),
      links: safeIds(result.links, linkIds)
    });
  } catch (error) {
    console.warn('[sommelier] Provider unavailable:', error.name);
    return respondWithoutAI(res, body.messages);
  }
};
