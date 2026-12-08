// ==========================================================================
// TENUTA VALMORA - VERIFICA DELLA MAGGIORE ETÀ
// Alla prima visita chiede se il visitatore ha almeno 18 anni.
// La risposta "Sì" viene ricordata nel browser; con "No" il sito resta coperto.
// Non tocca Google Analytics: il tracciamento resta legato solo al consenso
// cookie (cookie-consent.js), che compare dopo la conferma dell'età.
// ==========================================================================

(function () {
  'use strict';

  const STORAGE_KEY = 'valmora_eta_confermata';
  const root = document.documentElement;

  function isConfirmed() {
    try {
      return localStorage.getItem(STORAGE_KEY) === 'si';
    } catch (e) {
      return false;
    }
  }

  function saveConfirmation() {
    try {
      localStorage.setItem(STORAGE_KEY, 'si');
    } catch (e) {
      // Browser senza memoria disponibile: la conferma vale solo per questa pagina.
    }
  }

  if (isConfirmed()) return;

  // Attiva subito il blocco, prima che la pagina venga mostrata (niente "lampi").
  root.classList.add('age-gate-active');

  const style = document.createElement('style');
  style.textContent = `
    html.age-gate-active, html.age-gate-active body { overflow: hidden !important; }
    html.age-gate-active body { visibility: hidden; }
    .age-gate {
      visibility: visible;
      position: fixed;
      inset: 0;
      z-index: 10000;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 1.5rem;
      background: var(--color-wine-deep, #24070E);
      color: var(--color-cream, #F6F1E7);
      font-family: var(--font-sans, 'Plus Jakarta Sans', sans-serif);
      text-align: center;
    }
    .age-gate__box { max-width: 30rem; width: 100%; }
    .age-gate__logo { width: 84px; height: 84px; margin: 0 auto 1.25rem; display: block; }
    .age-gate__eyebrow {
      margin: 0 0 0.75rem;
      font-size: 0.75rem;
      letter-spacing: 0.22em;
      text-transform: uppercase;
      color: var(--color-gold, #B08D57);
    }
    .age-gate__title {
      margin: 0 0 1rem;
      font-family: var(--font-serif, 'Cormorant Garamond', Georgia, serif);
      font-size: clamp(2rem, 5vw, 2.75rem);
      font-weight: 500;
      line-height: 1.1;
      color: inherit;
    }
    .age-gate__text { margin: 0 0 2rem; font-size: 1rem; line-height: 1.6; opacity: 0.9; }
    .age-gate__actions { display: flex; flex-wrap: wrap; gap: 0.75rem; justify-content: center; }
    .age-gate__btn {
      min-width: 11rem;
      padding: 0.9rem 1.5rem;
      border: 1px solid var(--color-gold, #B08D57);
      background: transparent;
      color: inherit;
      font: inherit;
      font-size: 0.8rem;
      font-weight: 600;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      cursor: pointer;
      transition: background 0.2s ease, color 0.2s ease;
    }
    .age-gate__btn--primary { background: var(--color-gold, #B08D57); color: var(--color-wine-deep, #24070E); }
    .age-gate__btn:hover, .age-gate__btn:focus-visible {
      background: var(--color-gold-hover, #C5A059);
      color: var(--color-wine-deep, #24070E);
      outline: none;
    }
    .age-gate__note { margin: 2rem 0 0; font-size: 0.75rem; letter-spacing: 0.08em; opacity: 0.65; }
    @media (max-width: 480px) { .age-gate__btn { width: 100%; } }
  `;
  document.head.appendChild(style);

  function buildGate() {
    const gate = document.createElement('div');
    gate.className = 'age-gate';
    gate.setAttribute('role', 'dialog');
    gate.setAttribute('aria-modal', 'true');
    gate.setAttribute('aria-labelledby', 'age-gate-title');
    gate.innerHTML = `
      <div class="age-gate__box">
        <img class="age-gate__logo" src="/assets/images/logo-valmora.svg" alt="Tenuta Valmora">
        <p class="age-gate__eyebrow">Tenuta Valmora · Colli Euganei</p>
        <h2 class="age-gate__title" id="age-gate-title">Hai almeno 18 anni?</h2>
        <p class="age-gate__text" id="age-gate-text">Per visitare il sito e acquistare i nostri vini devi aver compiuto la maggiore età.</p>
        <div class="age-gate__actions" id="age-gate-actions">
          <button type="button" class="age-gate__btn age-gate__btn--primary" data-age="si">Sì, ho almeno 18 anni</button>
          <button type="button" class="age-gate__btn" data-age="no">No</button>
        </div>
        <p class="age-gate__note">Il vino va gustato con moderazione. Bevi responsabilmente.</p>
      </div>`;

    document.body.appendChild(gate);

    const title = gate.querySelector('#age-gate-title');
    const text = gate.querySelector('#age-gate-text');
    const actions = gate.querySelector('#age-gate-actions');

    function showDenied() {
      title.textContent = 'Ci vediamo più avanti';
      text.textContent = 'Il sito di Tenuta Valmora è riservato ai maggiorenni. Ti aspettiamo quando avrai compiuto 18 anni.';
      actions.innerHTML = '<button type="button" class="age-gate__btn" data-age="indietro">Torna alla domanda</button>';
      actions.querySelector('button').focus();
    }

    function showQuestion() {
      title.textContent = 'Hai almeno 18 anni?';
      text.textContent = 'Per visitare il sito e acquistare i nostri vini devi aver compiuto la maggiore età.';
      actions.innerHTML =
        '<button type="button" class="age-gate__btn age-gate__btn--primary" data-age="si">Sì, ho almeno 18 anni</button>' +
        '<button type="button" class="age-gate__btn" data-age="no">No</button>';
      actions.querySelector('button').focus();
    }

    gate.addEventListener('click', function (event) {
      const button = event.target.closest('[data-age]');
      if (!button) return;
      const choice = button.getAttribute('data-age');
      if (choice === 'si') {
        saveConfirmation();
        gate.remove();
        root.classList.remove('age-gate-active');
      } else if (choice === 'no') {
        showDenied();
      } else {
        showQuestion();
      }
    });

    // Il focus resta dentro la finestra finché non si risponde.
    gate.addEventListener('keydown', function (event) {
      if (event.key !== 'Tab') return;
      const buttons = gate.querySelectorAll('button');
      if (!buttons.length) return;
      const first = buttons[0];
      const last = buttons[buttons.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });

    gate.querySelector('button').focus();
  }

  if (document.body) buildGate();
  else document.addEventListener('DOMContentLoaded', buildGate);
})();
