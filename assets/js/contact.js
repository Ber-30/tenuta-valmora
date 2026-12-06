// ==========================================================================
// TENUTA VALMORA - VALIDAZIONE E INVIO FORM CONTATTI
// Requisito: Il form non può essere inviato se non compilati almeno Nome e La tua mail
// Invio: /api/contact -> scenario Make (Google Sheets + Gmail)
// ==========================================================================

document.addEventListener('DOMContentLoaded', () => {
  const contactForm = document.getElementById('contact-form');
  if (!contactForm) return;

  const nameInput = document.getElementById('contact-name');
  const emailInput = document.getElementById('contact-email');
  const messageInput = document.getElementById('contact-message');

  const nameError = document.getElementById('contact-name-error');
  const emailError = document.getElementById('contact-email-error');
  const successBox = document.getElementById('contact-success-box');

  function validateEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(String(email).toLowerCase());
  }

  // Messaggio di errore sotto il pulsante, se l'invio non riesce
  function showSendError(text) {
    let box = document.getElementById('contact-send-error');
    if (!box) {
      box = document.createElement('p');
      box.id = 'contact-send-error';
      box.setAttribute('role', 'alert');
      box.style.color = '#5E1A28';
      box.style.marginTop = '1rem';
      contactForm.appendChild(box);
    }
    box.textContent = text;
    box.style.display = text ? 'block' : 'none';
  }

  contactForm.addEventListener('submit', (e) => {
    e.preventDefault();
    let isValid = true;

    // Reset errori precedenti
    if (nameError) nameError.style.display = 'none';
    if (emailError) emailError.style.display = 'none';
    nameInput.style.borderColor = '';
    emailInput.style.borderColor = '';

    // Validazione Nome
    const nameVal = nameInput.value.trim();
    if (!nameVal) {
      isValid = false;
      if (nameError) {
        nameError.textContent = 'Il campo "Nome" è obbligatorio.';
        nameError.style.display = 'block';
      }
      nameInput.style.borderColor = '#5E1A28';
    }

    // Validazione La tua mail
    const emailVal = emailInput.value.trim();
    if (!emailVal) {
      isValid = false;
      if (emailError) {
        emailError.textContent = 'Il campo "La tua mail" è obbligatorio.';
        emailError.style.display = 'block';
      }
      emailInput.style.borderColor = '#5E1A28';
    } else if (!validateEmail(emailVal)) {
      isValid = false;
      if (emailError) {
        emailError.textContent = 'Inserisci un indirizzo email valido (es. nome@dominio.it).';
        emailError.style.display = 'block';
      }
      emailInput.style.borderColor = '#5E1A28';
    }

    // Se non valido, blocca l'invio
    if (!isValid) {
      return;
    }

    // Se valido: invio reale allo scenario Make tramite /api/contact
    const submitBtn = document.getElementById('contact-submit-btn');
    const originalText = submitBtn ? submitBtn.innerHTML : '';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span>Invio in corso...</span>';
    }
    showSendError('');

    fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nome: nameVal,
        email: emailVal,
        messaggio: messageInput ? messageInput.value.trim() : ''
      })
    })
      .then((response) => {
        if (!response.ok) throw new Error('Invio non riuscito');

        // GA4: la richiesta conta solo se è stata davvero consegnata
        if (window.gtag) gtag('event', 'generate_lead', { form_name: 'contatti' });

        contactForm.style.display = 'none';
        if (successBox) {
          successBox.style.display = 'block';
          const clientNameDisplay = document.getElementById('success-client-name');
          const clientEmailDisplay = document.getElementById('success-client-email');
          if (clientNameDisplay) clientNameDisplay.textContent = nameVal;
          if (clientEmailDisplay) clientEmailDisplay.textContent = emailVal;
        }
      })
      .catch(() => {
        showSendError('Non siamo riusciti a inviare il messaggio. Riprova tra qualche minuto oppure scrivici a tenutavalmora@gmail.com.');
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = originalText;
        }
      });
  });
});
