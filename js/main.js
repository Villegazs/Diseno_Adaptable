// Dra. Victoria Morales — single-page interactions
document.documentElement.classList.add('js');

const WHATSAPP_NUMBER = '573152932213';

document.addEventListener('DOMContentLoaded', () => {
  const header = document.getElementById('site-header');
  const nav = document.getElementById('main-nav');
  const toggle = document.getElementById('nav-toggle');
  if (!header || !nav || !toggle) return;

  // Mobile menu
  const setMenu = (open) => {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  };
  toggle.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

  // Header border once the page scrolls
  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // Reveal on scroll
  const revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  // Highlight the nav link of the section in view
  const links = [...nav.querySelectorAll('a[href^="#"]')];
  const sections = links.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        links.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === `#${entry.target.id}`));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach((s) => spy.observe(s));
  }

  // FAQ: one open at a time (fallback for browsers without <details name>)
  const details = document.querySelectorAll('.faq-list details');
  details.forEach((d) => d.addEventListener('toggle', () => {
    if (d.open) details.forEach((o) => { if (o !== d) o.open = false; });
  }));

  // "Ask a question" → WhatsApp
  const form = document.getElementById('ask-form');
  const input = document.getElementById('ask-input');
  const hint = document.getElementById('ask-hint');
  if (form) form.addEventListener('submit', (e) => {
    e.preventDefault();
    const question = input.value.trim();
    if (question.length < 10) {
      hint.textContent = 'Escribe una pregunta un poco más detallada (mínimo 10 caracteres).';
      input.focus();
      return;
    }
    hint.textContent = '';
    const message = `Hola Dra. Morales, tengo una pregunta:\n\n"${question}"\n\n¡Gracias!`;
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`, '_blank', 'noopener');
    form.reset();
  });

  // Footer year
  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
});
