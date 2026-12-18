// Home page animation. Everything here is decoration: the page reads fine without it.

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const spring = 'cubic-bezier(.34, 1.56, .64, 1)';
const rise = [{ opacity: 0, transform: 'translateY(28px)' }, { opacity: 1, transform: 'none' }];

// Equalizer bars: give each its own rhythm.
for (const eq of document.querySelectorAll('.eq')) {
  for (let i = 0; i < Number(eq.dataset.bars); i++) {
    const bar = document.createElement('i');
    bar.style.setProperty('--h', 0.3 + 0.7 * Math.abs(Math.sin(i * 1.7)));
    bar.style.animationDelay = `${-(i * 0.37) % 1.4}s`;
    eq.append(bar);
  }
}

if (!still) {
  const title = document.querySelector('h1');
  title.replaceChildren(...title.textContent.split(' ').flatMap((word) => {
    const span = document.createElement('span');
    span.textContent = word;
    span.style.display = 'inline-block';
    return [span, ' '];
  }));
  [...title.children].forEach((word, i) => word.animate(rise,
    { duration: 600, delay: i * 90, easing: spring, fill: 'backwards' }));
}

function countUp(el) {
  const end = Number(el.dataset.count);
  if (still) return;
  let from = null;
  requestAnimationFrame(function step(now) {
    from ??= now;
    const p = Math.min((now - from) / 1200, 1);
    el.textContent = Math.round(end * p);
    if (p < 1) requestAnimationFrame(step);
  });
}

// Reveal each group when it scrolls into view; CSS keys its loops off `.in`.
const reveal = new IntersectionObserver((entries) => {
  for (const { isIntersecting, target } of entries) {
    if (!isIntersecting) continue;
    reveal.unobserve(target);
    target.classList.add('in');
    target.querySelectorAll('[data-count]').forEach(countUp);
    if (still) continue;
    [...target.querySelectorAll(':scope > li, :scope > .tile')].forEach((item, i) => {
      item.getAnimations().forEach((a) => a.cancel());
      item.style.opacity = '';
      item.animate(rise, { duration: 600, delay: i * 180, easing: spring, fill: 'backwards' });
    });
  }
}, { threshold: 0.25 });

for (const group of document.querySelectorAll('[data-reveal]')) {
  if (!still) for (const item of group.querySelectorAll(':scope > li, :scope > .tile')) item.style.opacity = 0;
  reveal.observe(group);
}
