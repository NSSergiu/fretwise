// The shared header: Learn/Practice menus, the finish picker and the GitHub star count.
const REPO = 'NSSergiu/Guitar-theory';
const root = document.documentElement;
const buttons = [...document.querySelectorAll('.menu-btn')];
const panel = (b) => document.getElementById(b.getAttribute('aria-controls'));

function toggle(button, open) {
  button.setAttribute('aria-expanded', open);
  panel(button).hidden = !open;
}
function closeAll(except) {
  for (const b of buttons) if (b !== except) toggle(b, false);
}

for (const b of buttons) {
  b.addEventListener('click', () => {
    closeAll(b);
    toggle(b, b.getAttribute('aria-expanded') !== 'true');
  });
  // Tabbing out of an open menu closes it.
  b.closest('.menu').addEventListener('focusout', (e) => {
    if (e.relatedTarget && !b.closest('.menu').contains(e.relatedTarget)) toggle(b, false);
  });
}
document.addEventListener('click', (e) => { if (!e.target.closest('.menu')) closeAll(); });
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  const open = buttons.find((b) => b.getAttribute('aria-expanded') === 'true');
  if (open) { closeAll(); open.focus(); }
});

// Mark the page we're on, and its menu.
const here = location.pathname.split('/').pop() || 'index.html';
for (const a of document.querySelectorAll('.drop a')) {
  if (a.getAttribute('href') !== here) continue;
  a.setAttribute('aria-current', 'page');
  a.closest('.menu').querySelector('.menu-btn').classList.add('here');
}

// Finish picker. The inline script in <head> applied the saved finish before the page drew.
const themeColor = document.querySelector('meta[name="theme-color"]');
const paintThemeColor = () => { themeColor.content = getComputedStyle(root).getPropertyValue('--band').trim(); };
const current = document.querySelector(`.finish-picker input[value="${root.dataset.finish}"]`)
  || document.querySelector('.finish-picker input');
current.checked = true;
paintThemeColor();
document.querySelector('.finish-picker').addEventListener('change', (e) => {
  root.dataset.finish = e.target.value;
  try { localStorage.setItem('finish', e.target.value); } catch { /* private mode: still applies for this page */ }
  paintThemeColor();
});

// Star count, fetched once per visit. Any failure just leaves the number off.
async function showStars() {
  let n = sessionStorage.getItem('stars');
  if (n === null) {
    const res = await fetch(`https://api.github.com/repos/${REPO}`);
    // A failure is remembered too ('' = no count), so a private repo isn't asked again on every page.
    n = res.ok ? String((await res.json()).stargazers_count) : '';
    sessionStorage.setItem('stars', n);
  }
  if (!n) return;
  for (const el of document.querySelectorAll('[data-stars] .stars-n')) {
    el.textContent = n;
    el.hidden = false;
  }
}
showStars().catch(() => {});
