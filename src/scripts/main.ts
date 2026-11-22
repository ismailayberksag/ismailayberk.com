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

// YouTube: the list is baked in at build time; refresh it from the cached /api/youtube endpoint.
type Video = { id: string; title: string; url: string; thumb: string; published: string };
const videoList = document.querySelector<HTMLUListElement>('[data-videos]');
const videoEmpty = document.querySelector<HTMLElement>('[data-videos-empty]');

function renderVideos(list: HTMLUListElement, videos: Video[]) {
  const locale = list.dataset.locale || 'tr-TR';
  list.replaceChildren(
    ...videos.map((v) => {
      const li = document.createElement('li');
      const a = Object.assign(document.createElement('a'), { className: 'video', href: v.url, target: '_blank', rel: 'noopener' });
      const thumb = Object.assign(document.createElement('span'), { className: 'video-thumb' });
      const img = Object.assign(document.createElement('img'), { src: v.thumb, alt: '', width: 480, height: 360, loading: 'lazy', decoding: 'async', referrerPolicy: 'no-referrer' });
      const play = Object.assign(document.createElement('span'), { className: 'play' });
      play.setAttribute('aria-hidden', 'true');
      thumb.append(img, play);
      const title = Object.assign(document.createElement('span'), { className: 'video-title', textContent: v.title });
      const time = Object.assign(document.createElement('time'), {
        dateTime: v.published,
        textContent: new Date(v.published).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' }),
      });
      a.append(thumb, title, time);
      li.append(a);
      return li;
    }),
  );
}

if (videoList) {
  fetch('/api/youtube')
    .then((r) => (r.ok ? r.json() : null))
    .then((data: { videos?: Video[] } | null) => {
      const fresh = data?.videos ?? [];
      if (!fresh.length) return; // keep the build-time list
      const current = [...videoList.querySelectorAll('a.video')].map((a) => (a as HTMLAnchorElement).href).join();
      if (current !== fresh.map((v) => v.url).join()) renderVideos(videoList, fresh);
      if (videoEmpty) videoEmpty.hidden = true;
    })
    .catch(() => {});
}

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
