window.scrollTo(0, 0);

/* ── Theme toggle (light / dark) ── */
const root = document.documentElement;
const themeToggle = document.getElementById('themeToggle');
const themeColorMeta = document.getElementById('themeColorMeta');

const THEME_COLORS = { dark: '#0a0a0f', light: '#fbfcfe' };

function applyTheme(theme, { animate = false } = {}) {
  if (animate) {
    root.classList.add('theme-switching');
    window.setTimeout(() => root.classList.remove('theme-switching'), 340);
  }

  root.setAttribute('data-theme', theme);
  if (themeColorMeta) themeColorMeta.setAttribute('content', THEME_COLORS[theme]);
  if (themeToggle) {
    const next = theme === 'dark' ? 'light' : 'dark';
    themeToggle.setAttribute('aria-label', `Switch to ${next} theme`);
  }
}

// Sync UI with the theme the inline <head> script already applied
applyTheme(root.getAttribute('data-theme') || 'dark');

themeToggle?.addEventListener('click', () => {
  const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  applyTheme(next, { animate: true });
  try { localStorage.setItem('theme', next); } catch { /* storage unavailable */ }
});

// Follow the OS preference until the visitor makes an explicit choice
window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', (e) => {
  let hasChoice = false;
  try { hasChoice = !!localStorage.getItem('theme'); } catch { /* storage unavailable */ }
  if (!hasChoice) applyTheme(e.matches ? 'light' : 'dark', { animate: true });
});

/* ── Footer year ── */
const footerYear = document.getElementById('footerYear');
if (footerYear) footerYear.textContent = String(new Date().getFullYear());

/* ── Nav scroll effect ── */
const nav = document.getElementById('nav');
window.addEventListener('scroll', () => {
  nav.classList.toggle('scrolled', window.scrollY > 40);
}, { passive: true });

/* ── Mobile hamburger ── */
const hamburger = document.getElementById('hamburger');
const mobileMenu = document.getElementById('mobileMenu');

hamburger.addEventListener('click', () => {
  const open = hamburger.classList.toggle('open');
  mobileMenu.classList.toggle('open', open);
  hamburger.setAttribute('aria-expanded', String(open));
});

document.querySelectorAll('.mobile-link').forEach(link => {
  link.addEventListener('click', () => {
    hamburger.classList.remove('open');
    mobileMenu.classList.remove('open');
    hamburger.setAttribute('aria-expanded', 'false');
  });
});


/* ── Intersection Observer: fade-up ── */
const io = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('visible');
    io.unobserve(entry.target);
  });
}, { threshold: 0.15 });

document.querySelectorAll('.fade-up').forEach(el => io.observe(el));

/* ── Add fade-up to sections ── */
const animTargets = [
  '.hero-badge', '.hero-title', '.hero-sub', '.hero-actions',
  '.about-text', '.skills-panel', '.extra-card',
  '.project-card', '.cert-card', '.channel-card', '.contact-form',
];
animTargets.forEach(sel => {
  document.querySelectorAll(sel).forEach((el, i) => {
    el.classList.add('fade-up');
    el.style.transitionDelay = `${i * 0.06}s`;
  });
});

// Re-observe after adding class
document.querySelectorAll('.fade-up').forEach(el => io.observe(el));

/* ── Portfolio filter ── */
const filterBtns = document.querySelectorAll('.filter-btn');
const projectCards = document.querySelectorAll('.project-card');

/* ── Mark the two most recent projects as "Latest" ──
   Derived from each card's .project-date so new projects pick this up on their
   own — no need to hand-edit classes when a project is added. Cards whose date
   isn't parseable (e.g. "Technique write-up") are treated as undated and never
   marked. */
const LATEST_COUNT = 2;
projectCards.forEach(card => card.classList.remove('featured'));
[...projectCards]
  .map(card => {
    const label = card.querySelector('.project-date')?.textContent.trim() ?? '';
    const time = Date.parse(label);
    return { card, time: Number.isNaN(time) ? -Infinity : time };
  })
  .filter(entry => entry.time !== -Infinity)
  .sort((a, b) => b.time - a.time)
  .slice(0, LATEST_COUNT)
  .forEach(entry => entry.card.classList.add('featured'));

filterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    filterBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const filter = btn.dataset.filter;
    projectCards.forEach(card => {
      const match = filter === 'all' || card.dataset.tags.includes(filter);
      card.classList.toggle('hidden', !match);
    });
  });
});

/* ── Contact ──
   The address is stored encoded and only put together when a visitor sends the form or
   asks to see it. That stops simple scrapers; it is not a secret. */
const address = () => [...atob('bW9jLmxpYW1nQDQyaHNhbml2YWluYWR1ZA==')].reverse().join('');

const contactForm = document.getElementById('contactForm');
contactForm?.addEventListener('submit', () => {
  contactForm.action = `https://formsubmit.co/${address()}`;
});

const showEmail = document.getElementById('showEmail');
showEmail?.addEventListener('click', () => {
  const link = document.createElement('a');
  link.href = `mailto:${address()}`;
  link.textContent = address();
  document.getElementById('emailOut').replaceChildren(link);
  showEmail.hidden = true;
  link.focus();
});

/* FormSubmit shows its captcha, then returns the visitor here with ?sent=1. */
if (new URLSearchParams(location.search).has('sent')) {
  document.getElementById('formNote').textContent = '✓ Message sent. I\'ll get back to you shortly.';
  history.replaceState(null, '', location.pathname);
  document.getElementById('contact').scrollIntoView();
}

/* ── Active nav link on scroll ── */
const sections = document.querySelectorAll('section[id]');
const navAs = document.querySelectorAll('.nav-links a');

const navIO = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    navAs.forEach(a => {
      a.style.color = a.getAttribute('href') === '#' + entry.target.id ? 'var(--text)' : '';
    });
  });
}, { rootMargin: '-40% 0px -55% 0px' });

sections.forEach(s => navIO.observe(s));

/* ── Demo video dialog ──
   Buttons with data-video open one shared <dialog>. The source is attached on
   open and removed on close, so nothing downloads until a visitor asks for it
   and the video stops when the dialog closes (Esc, ✕, or a click outside). */
const videoDialog = document.getElementById('video-dialog');
if (videoDialog && typeof videoDialog.showModal === 'function') {
  const player = videoDialog.querySelector('video');
  const title = videoDialog.querySelector('.video-dialog__title');
  document.querySelectorAll('.video-link[data-video]').forEach(btn => {
    btn.addEventListener('click', () => {
      title.textContent = btn.dataset.title || 'Demo';
      player.poster = btn.dataset.poster || '';
      player.src = btn.dataset.video;
      videoDialog.showModal();
      player.play().catch(() => {}); // autoplay may be blocked; controls remain
    });
  });
  videoDialog.querySelector('.video-dialog__close').addEventListener('click', () => videoDialog.close());
  videoDialog.addEventListener('click', e => { if (e.target === videoDialog) videoDialog.close(); });
  videoDialog.addEventListener('close', () => { player.pause(); player.removeAttribute('src'); player.load(); });
} else {
  // Very old browsers without <dialog>: open the file directly instead.
  document.querySelectorAll('.video-link[data-video]').forEach(btn => {
    btn.addEventListener('click', () => { window.location.href = btn.dataset.video; });
  });
}
