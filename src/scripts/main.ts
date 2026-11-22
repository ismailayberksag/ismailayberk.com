// Page interactions: pixel art, scroll reveal, menu overlay, email.
import { drawAvatars, drawThumbs } from './pixel';

drawAvatars();
drawThumbs();

// Reveal on scroll
const revealObs = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      if (e.isIntersecting) { e.target.classList.add('in'); revealObs.unobserve(e.target); }
    }
  },
  { rootMargin: '0px 0px -6% 0px', threshold: 0 },
);
document.querySelectorAll('.reveal').forEach((el) => revealObs.observe(el));

// Full-screen menu
const menu = document.querySelector<HTMLElement>('[data-menu]');
const openBtn = document.querySelector<HTMLButtonElement>('[data-menu-open]');
const closeBtn = document.querySelector<HTMLButtonElement>('[data-menu-close]');
function setMenu(open: boolean) {
  if (!menu || !openBtn) return;
  menu.hidden = !open;
  openBtn.setAttribute('aria-expanded', String(open));
  document.body.classList.toggle('menu-open', open);
  (open ? closeBtn : openBtn)?.focus();
}
openBtn?.addEventListener('click', () => setMenu(true));
closeBtn?.addEventListener('click', () => setMenu(false));
menu?.querySelectorAll('[data-menu-link]').forEach((a) => a.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu && !menu.hidden) setMenu(false); });

// Email: assembled client-side to keep naive scrapers out
const box = document.querySelector<HTMLElement>('[data-email]');
if (box) {
  const email = `${box.dataset.u}@${box.dataset.d}`;
  const mailto = `mailto:${email}`;
  const text = box.querySelector('[data-email-text]');
  if (text) text.textContent = email;
  box.querySelectorAll<HTMLAnchorElement>('[data-email-link], [data-email-send]').forEach((a) => (a.href = mailto));

  const btn = box.querySelector<HTMLButtonElement>('[data-email-copy]');
  btn?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(email);
      btn.textContent = btn.dataset.copied!;
      setTimeout(() => (btn.textContent = btn.dataset.copy!), 1800);
    } catch {
      window.location.href = mailto;
    }
  });
}
