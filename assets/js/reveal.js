// Tenuta Valmora: titoli riga per riga e comparse ripetute delle pagine interne.
// Stessa logica di splitLines() in assets/js/home.js (la Home usa la sua copia).
//
// Si configura dagli attributi dello script, così ogni pagina tiene le sue classi e i suoi stili:
//   <script src="assets/js/reveal.js" data-prefix="about"
//           data-titles=".about-page main h1, .about-page main h2"
//           data-exclude=".about-history"></script>
//   data-prefix   righe "<prefisso>-line" e "<prefisso>-line__inner" con la variabile --<prefisso>-i,
//                 comparse sugli elementi con l'attributo data-<prefisso>-reveal
//   data-titles   titoli da dividere in righe (facoltativo)
//   data-exclude  titoli da saltare se si trovano dentro questo selettore (facoltativo)
//
// Gli elementi si nascondono solo quando lo script aggiunge "has-reveals" al body:
// senza JavaScript, senza IntersectionObserver o con movimento ridotto tutto resta visibile.

(() => {
  const script = document.currentScript;
  const prefix = script && script.dataset.prefix;
  if (!prefix) return;
  const titlesSelector = script.dataset.titles || '';
  const excludeSelector = script.dataset.exclude || '';

  function start() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;

    // Titoli riga per riga: le righe si ricalcolano al cambio di larghezza e al caricamento dei font.
    const lineTitles = titlesSelector
      ? [...document.querySelectorAll(titlesSelector)].filter(title => !excludeSelector || !title.closest(excludeSelector))
      : [];
    const sourceKey = prefix + 'Source';
    const escapeHtml = text => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const splitLines = title => {
      if (title[sourceKey] === undefined) title[sourceKey] = title.innerHTML;
      title.innerHTML = title[sourceKey];
      const words = [];
      let spaceBefore = false;
      [...title.childNodes].forEach(node => {
        if (node.nodeType === 1 && node.tagName === 'BR') { spaceBefore = true; return; }
        if (node.nodeType !== 1 && node.nodeType !== 3) return;
        const italic = node.nodeType === 1 && node.tagName === 'EM';
        const holder = document.createDocumentFragment();
        node.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) { spaceBefore = true; holder.appendChild(document.createTextNode(' ')); return; }
          const span = document.createElement('span');
          span.textContent = part;
          holder.appendChild(span);
          words.push({ el: span, text: part, italic, space: spaceBefore });
          spaceBefore = false;
        });
        if (italic) { node.textContent = ''; node.appendChild(holder); }
        else title.replaceChild(holder, node);
      });
      const lines = [];
      let lastTop = null;
      words.forEach(word => {
        const top = word.el.offsetTop;
        if (lastTop === null || Math.abs(top - lastTop) > 4) { lines.push([]); lastTop = top; }
        lines[lines.length - 1].push(word);
      });
      title.innerHTML = lines.map((line, index) => {
        let html = '';
        let open = false;
        line.forEach((word, i) => {
          if (open && !word.italic) { html += '</em>'; open = false; }
          if (i > 0 && word.space) html += ' ';
          if (!open && word.italic) { html += '<em>'; open = true; }
          html += escapeHtml(word.text);
        });
        if (open) html += '</em>';
        return `<span class="${prefix}-line"><span class="${prefix}-line__inner" style="--${prefix}-i:${index}">${html}</span></span>`;
      }).join(' ');
    };
    const splitAllTitles = () => lineTitles.forEach(splitLines);
    if (lineTitles.length) {
      splitAllTitles();
      let lastWidth = innerWidth;
      let splitTimer;
      addEventListener('resize', () => {
        if (innerWidth === lastWidth) return;
        lastWidth = innerWidth;
        clearTimeout(splitTimer);
        splitTimer = setTimeout(splitAllTitles, 150);
      });
      if (document.fonts) document.fonts.ready.then(splitAllTitles);
    }

    // Come REPLAY = true in home.js: entra quando una parte è nello schermo,
    // si azzera solo quando è uscito del tutto, poi rientra scorrendo in su o in giù.
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) entry.target.classList.add('is-visible');
      });
    }, { threshold: .12, rootMargin: '0px 0px -8% 0px' });
    const resetObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) entry.target.classList.remove('is-visible');
      });
    }, { threshold: 0 });
    document.querySelectorAll(`[data-${prefix}-reveal]`).forEach(el => {
      revealObserver.observe(el);
      resetObserver.observe(el);
    });
    document.body.classList.add('has-reveals');
  }

  // Incluso in fondo al body (come le copie che sostituisce): parte subito, prima del primo disegno.
  // Se fosse incluso nel <head>, aspetta che la pagina sia pronta.
  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start);
})();
