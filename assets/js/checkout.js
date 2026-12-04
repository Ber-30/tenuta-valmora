// ==========================================================================
// TENUTA VALMORA - STRIPE TEST CHECKOUT ENGINE
// Integrato con API Stripe Backend reale (registra la transazione in Dashboard)
// ==========================================================================

const STRIPE_PUBLISHABLE_KEY = 'pk_test_51UcT3aDodjpmDiIwIRVNqCkihxdiOZKFZJK2trWQr293aCe9wAcvkbSCN4yDNBGv0HKvDmvDdhYMa4jfSTATJ5yf00wRgKJqtX';
const STRIPE_ACCOUNT_ID = 'acct_1UcT3aDodjpmDiIw';

function openCheckoutModal() {
  const cart = window.getCart ? window.getCart() : [];
  if (cart.length === 0) {
    alert('Il tuo carrello è vuoto: aggiungi prima qualche bottiglia dallo shop.');
    return;
  }

  const modalBackdrop = document.getElementById('checkout-modal-backdrop');
  if (modalBackdrop) {
    updateCheckoutSummary();
    modalBackdrop.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
}

function closeCheckoutModal() {
  const modalBackdrop = document.getElementById('checkout-modal-backdrop');
  if (modalBackdrop) {
    modalBackdrop.classList.remove('open');
    document.body.style.overflow = '';
  }
}

function updateCheckoutSummary() {
  const totals = window.getCartTotals ? window.getCartTotals() : { subtotal: 0, shipping: 0, total: 0 };
  const subtotalEl = document.getElementById('checkout-subtotal-val');
  const shippingEl = document.getElementById('checkout-shipping-val');
  const totalEl = document.getElementById('checkout-total-val');
  const payBtnText = document.getElementById('checkout-pay-btn-text');

  // Prezzi all'italiana (28,00 €) con formatPrice di products.js
  const euro = value => window.formatPrice ? window.formatPrice(value) : value.toFixed(2).replace('.', ',') + '\u00a0€';
  if (subtotalEl) subtotalEl.textContent = euro(totals.subtotal);
  if (shippingEl) shippingEl.textContent = totals.isFreeShipping ? 'Gratuita' : euro(totals.shipping);
  if (totalEl) totalEl.textContent = euro(totals.total);
  if (payBtnText) payBtnText.textContent = 'Paga ora';

  const stripeKeyBadge = document.getElementById('stripe-connected-badge');
  if (stripeKeyBadge) {
    stripeKeyBadge.textContent = `🟢 Account Stripe Connesso (${STRIPE_ACCOUNT_ID})`;
  }
}

// Compilazione rapida con credenziali di test Stripe
function autofillStripeTestData() {
  document.getElementById('checkout-first-name').value = 'Marco';
  document.getElementById('checkout-last-name').value = 'Rossi';
  document.getElementById('checkout-email').value = 'marco.rossi.test@example.com';
  document.getElementById('checkout-phone').value = '+39 340 1234567';
  document.getElementById('checkout-address').value = 'Via Monte Ceva 15';
  document.getElementById('checkout-city').value = 'Abano Terme';
  document.getElementById('checkout-zip').value = '35031';
  document.getElementById('checkout-province').value = 'PD';
  document.getElementById('checkout-card-number').value = '4242 4242 4242 4242';
  document.getElementById('checkout-card-exp').value = '12/28';
  document.getElementById('checkout-card-cvc').value = '123';
  document.getElementById('checkout-card-name').value = 'MARCO ROSSI';
  
  window.showToast('Dati di prova compilati.', false);
}

// Elaborazione pagamento con chiamata reale all'API Stripe e timeout di sicurezza
function handleCheckoutSubmit(e) {
  e.preventDefault();

  const form = document.getElementById('checkout-form');
  if (!form.checkValidity()) {
    form.reportValidity();
    return;
  }

  const cardNumber = document.getElementById('checkout-card-number').value.replace(/\s+/g, '');
  if (cardNumber.length < 15) {
    alert('Inserisci un numero di carta valido (per la prova: 4242 4242 4242 4242).');
    return;
  }

  const overlay = document.getElementById('checkout-processing-overlay');
  const statusText = document.getElementById('checkout-processing-status');
  if (overlay) overlay.classList.add('active');

  if (statusText) statusText.innerHTML = `Pagamento in corso…<br><small class="checkout-status-note">Non chiudere la finestra.</small>`;

  const totals = window.getCartTotals();
  const cart = window.getCart();
  const firstName = document.getElementById('checkout-first-name').value;
  const lastName = document.getElementById('checkout-last-name').value;
  const customerEmail = document.getElementById('checkout-email').value;
  const customerName = `${firstName} ${lastName}`;
  // Il server riceve solo ID e quantità: i prezzi li ricalcola lui.
  // (verifica che gli elementi del carrello abbiano i campi "id" e "quantity")
  const items = cart.map(i => ({ id: i.id, qty: i.quantity }));

  let isFinalized = false;

  function failOrder(message) {
    if (isFinalized) return;
    isFinalized = true;
    if (statusText) {
      statusText.innerHTML = `Pagamento non riuscito<br><small class="checkout-status-note checkout-status-note--error">${message}</small>`;
    }
    setTimeout(() => { if (overlay) overlay.classList.remove('active'); }, 2500);
  }

  function finalizeOrder(stripePaymentId, serverTotals) {
    if (isFinalized) return;
    isFinalized = true;

    // I totali mostrati nella conferma sono quelli calcolati dal server
    const confirmedTotals = {
      ...totals,
      subtotal: serverTotals.subtotal,
      shipping: serverTotals.shipping,
      total: serverTotals.amount,
      isFreeShipping: serverTotals.shipping === 0
    };

    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const orderId = `TV-2026-${randomSuffix}`;

    const orderPayload = {
      orderId: orderId,
      analyticsEligible: window.ValmoraConsent?.allowsAnalytics() === true,
      stripePaymentId: stripePaymentId,
      stripeAccount: STRIPE_ACCOUNT_ID,
      date: new Date().toISOString(),
      customer: {
        firstName: firstName,
        lastName: lastName,
        email: customerEmail,
        phone: document.getElementById('checkout-phone').value,
        address: document.getElementById('checkout-address').value,
        city: document.getElementById('checkout-city').value,
        zip: document.getElementById('checkout-zip').value,
        province: document.getElementById('checkout-province').value,
        notes: document.getElementById('checkout-notes') ? document.getElementById('checkout-notes').value : ''
      },
      payment: {
        method: 'Stripe Test Card',
        last4: cardNumber.slice(-4),
        status: 'Succeeded (Test Mode)'
      },
      items: cart,
      totals: confirmedTotals
    };

    sessionStorage.setItem('valmora_confirmed_order', JSON.stringify(orderPayload));
    window.clearCart();

    if (statusText) statusText.innerHTML = `Pagamento confermato.<br><small class="checkout-status-note">Ti portiamo al riepilogo dell'ordine…</small>`;

    setTimeout(() => {
      window.location.href = `ordine-confermato.html?orderId=${encodeURIComponent(orderId)}`;
    }, 600);
  }

  // Timeout: il server su Vercel può impiegare qualche secondo al primo avvio
  const controller = new AbortController();
  const timeoutId = setTimeout(() => {
    controller.abort();
    failOrder('Il server non ha risposto in tempo. Riprova.');
  }, 15000);

  // Chiamata backend: crea il pagamento di test su Stripe con importo calcolato dal server
  fetch('/api/create-payment-intent', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      items: items,
      customerEmail: customerEmail,
      customerName: customerName
    }),
    signal: controller.signal
  })
  .then(res => res.json())
  .then(data => {
    clearTimeout(timeoutId);
    if (data.success && data.paymentIntentId && data.status === 'succeeded') {
      finalizeOrder(data.paymentIntentId, data);
    } else {
      console.warn('Pagamento non riuscito:', data);
      failOrder(typeof data.error === 'string' ? data.error : 'Pagamento non riuscito. Riprova.');
    }
  })
  .catch(err => {
    clearTimeout(timeoutId);
    console.warn('Errore di connessione al backend:', err);
    failOrder('Errore di connessione. Riprova.');
  });
}

// Inizializzazione Listener Checkout
document.addEventListener('DOMContentLoaded', () => {
  const closeBtn = document.getElementById('checkout-close-btn');
  if (closeBtn) closeBtn.addEventListener('click', closeCheckoutModal);

  const backdrop = document.getElementById('checkout-modal-backdrop');
  if (backdrop) {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeCheckoutModal();
    });
  }

  const form = document.getElementById('checkout-form');
  if (form) form.addEventListener('submit', handleCheckoutSubmit);

  const autofillBtn = document.getElementById('stripe-autofill-btn');
  if (autofillBtn) autofillBtn.addEventListener('click', autofillStripeTestData);

  // Formattazione carta di credito in tempo reale
  const cardInput = document.getElementById('checkout-card-number');
  if (cardInput) {
    cardInput.addEventListener('input', (e) => {
      let val = e.target.value.replace(/\D/g, '').substring(0, 16);
      let formatted = val.match(/.{1,4}/g)?.join(' ') || val;
      e.target.value = formatted;
    });
  }

  // Formattazione scadenza MM/AA
  const expInput = document.getElementById('checkout-card-exp');
  if (expInput) {
    expInput.addEventListener('input', (e) => {
      let val = e.target.value.replace(/\D/g, '').substring(0, 4);
      if (val.length >= 3) {
        val = val.substring(0, 2) + '/' + val.substring(2);
      }
      e.target.value = val;
    });
  }
});

// Esporta globalmente
window.STRIPE_ACCOUNT_ID = STRIPE_ACCOUNT_ID;
window.openCheckoutModal = openCheckoutModal;
window.closeCheckoutModal = closeCheckoutModal;
window.autofillStripeTestData = autofillStripeTestData;
