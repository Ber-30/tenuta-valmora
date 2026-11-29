(() => {
  'use strict';

  const measurementId = 'G-DERHMVGMK8';
  const disableKey = 'ga-disable-' + measurementId;
  const storageKey = 'valmora_cookie_consent';
  const version = 1;
  const homeScrollThreshold = 200;
  const isHome = document.body.dataset.page === 'home';
  let choice = readChoice();
  const purchaseEligible = consumePurchaseEligibility();
  let analyticsStarted = false;

  function readChoice() {
    try {
      const record = JSON.parse(localStorage.getItem(storageKey));
      return record?.version === version && typeof record.statistics === 'boolean' ? record : null;
    } catch {
      return null;
    }
  }

  function allowsAnalytics() {
    return choice?.statistics === true;
  }

  function clearAnalyticsCookies() {
    const names = document.cookie.split(';').map(cookie => cookie.split('=')[0].trim())
      .filter(name => /^_ga(?:_[A-Za-z0-9_]+)?$/.test(name));
    // GA4 uses path "/" and can set the cookie for the current or parent domain.
    const hostParts = location.hostname.split('.');
    for (const name of names) {
      const expired = name + '=; Max-Age=0; Path=/';
      document.cookie = expired;
      for (let i = 0; i < hostParts.length - 1; i++) {
        document.cookie = expired + '; Domain=' + hostParts.slice(i).join('.');
      }
    }
  }

  function consumePurchaseEligibility() {
    if (document.body.dataset.page !== 'ordine-confermato') return false;
    try {
      const orderKey = 'valmora_confirmed_order';
      const order = JSON.parse(sessionStorage.getItem(orderKey));
      if (order?.analyticsEligible !== true) return false;
      // A later opt-in or refresh must not replay this confirmation.
      order.analyticsEligible = false;
      sessionStorage.setItem(orderKey, JSON.stringify(order));
      return allowsAnalytics();
    } catch {
      return false;
    }
  }

  function startAnalytics() {
    if (!allowsAnalytics()) return;
    window[disableKey] = false;
    if (analyticsStarted) return;
    analyticsStarted = true;

    // Statistics consent does not authorize advertising cookies or uses.
    window.dataLayer = window.dataLayer || [];
    function applyConsent() { window.dataLayer.push(arguments); }
    applyConsent('consent', 'default', {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied'
    });

    const tag = document.createElement('script');
    tag.async = true;
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=G-DERHMVGMK8';
    document.head.append(tag);

    // Original GA4 initialization, shared across the six pages.
    const bootstrap = document.createElement('script');
    bootstrap.textContent = `
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());
    gtag('config', 'G-DERHMVGMK8');
  `;
    document.head.append(bootstrap);

    const gtag = window.gtag;
    window.gtag = function (command, eventName) {
      if (!allowsAnalytics()) return;
      if (command === 'event' && eventName === 'purchase' && !purchaseEligible) return;
      return gtag.apply(this, arguments);
    };

    const events = document.createElement('script');
    events.src = 'assets/js/analytics-events.js';
    document.head.append(events);
  }

  function stopAnalytics() {
    window[disableKey] = true;
    clearAnalyticsCookies();
  }

  window.ValmoraConsent = { allowsAnalytics };

  if (allowsAnalytics()) startAnalytics();
  else stopAnalytics();

  const banner = document.createElement('section');
  banner.className = 'cookie-banner';
  banner.setAttribute('aria-labelledby', 'cookie-banner-title');
  banner.hidden = true;
  banner.innerHTML = `
    <form class="cookie-banner__layout">
      <button type="button" class="cookie-banner__close" data-choice="close" aria-label="Chiudi e mantieni solo i necessari">&times;</button>
      <img class="cookie-banner__crest" src="assets/images/logo-valmora.svg" width="68" height="68" alt="">
      <div class="cookie-banner__content">
        <h2 id="cookie-banner-title">Le tue preferenze sui cookie</h2>
        <p>Usiamo tecnologie necessarie per far funzionare il sito e il carrello.</p>
        <div class="cookie-banner__options" role="group" aria-label="Categorie">
          <span class="cookie-banner__required">Necessari <span>Sempre attivi</span></span>
          <label class="cookie-banner__switch">
            <input name="statistics" type="checkbox" role="switch">
            <span class="cookie-banner__toggle" aria-hidden="true"></span>
            <span>Statistiche</span>
          </label>
        </div>
        <details class="cookie-banner__details">
          <summary>Mostra dettagli</summary>
          <p>Il sito ricorda la tua scelta e conserva il carrello nel browser. Se attivi le statistiche, Google Analytics misura le visualizzazioni e l’uso delle funzioni del sito.</p>
          <a href="informazioni.html#cookie">Leggi la sezione Cookie</a>
        </details>
      </div>
      <div class="cookie-banner__actions">
        <button type="button" class="cookie-banner__button" data-choice="accept">Accetta tutti</button>
        <button type="submit" class="cookie-banner__button cookie-banner__button--outline">Salva selezione</button>
        <button type="button" class="cookie-banner__button" data-choice="reject">Rifiuta</button>
      </div>
    </form>`;
  const header = document.querySelector('.site-header');
  const topbar = document.querySelector('.topbar');
  if (header) header.after(banner);
  else document.body.prepend(banner);

  const form = banner.querySelector('form');
  const statistics = form.elements.statistics;
  const dismiss = banner.querySelector('[data-choice="close"]');
  let opener = null;
  let frame = 0;

  function positionBanner() {
    const topbarBottom = topbar ? Math.max(0, topbar.getBoundingClientRect().bottom) : 0;
    const headerHeight = header?.offsetHeight || 0;
    banner.style.setProperty('--cookie-banner-top', Math.ceil(topbarBottom + headerHeight) + 'px');
  }

  function openBanner(trigger = null) {
    opener = trigger;
    statistics.checked = allowsAnalytics();
    banner.querySelector('details').open = false;
    dismiss.setAttribute('aria-label', trigger ? 'Chiudi le preferenze cookie' : 'Chiudi e mantieni solo i necessari');
    positionBanner();
    banner.hidden = false;
    if (trigger) dismiss.focus({ preventScroll: true });
  }

  function closeBanner() {
    banner.hidden = true;
    opener?.focus({ preventScroll: true });
    opener = null;
  }

  function saveChoice(statisticsAllowed) {
    const wasActive = allowsAnalytics();
    const record = { version, statistics: statisticsAllowed };
    // Keep the explicit choice in memory if browser storage is unavailable.
    let persisted = false;
    try {
      localStorage.setItem(storageKey, JSON.stringify(record));
      persisted = true;
    } catch {
      if (wasActive && !statisticsAllowed) {
        try {
          localStorage.removeItem(storageKey);
        } catch {
          // Measurement is still disabled for the rest of this page.
        }
      }
    }
    choice = record;
    if (statisticsAllowed) startAnalytics();
    else stopAnalytics();
    closeBanner();
    if (wasActive && !statisticsAllowed && analyticsStarted && persisted) location.reload();
  }

  banner.addEventListener('click', event => {
    const button = event.target.closest('[data-choice]');
    if (!button) return;
    if (button.dataset.choice === 'close' && opener) closeBanner();
    else saveChoice(button.dataset.choice === 'accept');
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    saveChoice(statistics.checked);
  });
  banner.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    event.stopPropagation();
    if (opener) closeBanner();
    else saveChoice(false);
  });

  document.addEventListener('click', event => {
    const trigger = event.target.closest('[data-cookie-preferences]');
    if (!trigger) return;
    event.preventDefault();
    openBanner(trigger);
  });

  function refreshBannerPosition() {
    frame = 0;
    if (banner.hidden && !choice && (!isHome || window.scrollY >= homeScrollThreshold)) openBanner();
    else if (!banner.hidden) positionBanner();
  }

  function onViewportChange() {
    if (frame || (banner.hidden && choice)) return;
    frame = requestAnimationFrame(refreshBannerPosition);
  }

  function syncStoredChoice() {
    const next = readChoice();
    // No stored preference is expected when a visitor intentionally uses a browser without storage.
    if (!next && !choice) return;
    if (next?.statistics === choice?.statistics && !!next === !!choice) return;
    const wasActive = allowsAnalytics();
    choice = next;
    if (allowsAnalytics()) startAnalytics();
    else stopAnalytics();
    if (choice) closeBanner();
    else refreshBannerPosition();
    if (wasActive && !allowsAnalytics() && analyticsStarted) location.reload();
  }

  window.addEventListener('scroll', onViewportChange, { passive: true });
  window.addEventListener('resize', onViewportChange, { passive: true });
  window.addEventListener('pageshow', event => {
    if (event.persisted) syncStoredChoice();
    refreshBannerPosition();
  });
  window.addEventListener('storage', event => {
    if (event.key === storageKey || event.key === null) syncStoredChoice();
  });
  refreshBannerPosition();
})();
