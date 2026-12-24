/* Shared chrome for the standalone pages: the columns lift when the page opens, and drop before leaving for
   another page of the site, so moving between the main site and these pages reads as one transition. */
(() => {
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;
  const panels = [...document.querySelectorAll('.x-panels i')];
  const move = (cover, dur) => Promise.all(panels.map((p, i) => {
    const n = panels.length, d = (cover ? i : n - 1 - i) * 32;
    p.style.transformOrigin = cover ? 'bottom' : 'top';
    return p.animate([{ transform: `scaleY(${cover ? 0 : 1})` }, { transform: `scaleY(${cover ? 1 : 0})` }],
      { duration: dur, delay: d, easing: 'cubic-bezier(.77,0,.18,1)', fill: 'forwards' }).finished;
  }));
  const reveal = () => { if (!root.classList.contains('x-enter')) return; root.classList.remove('x-enter'); if (!RM) { panels.forEach(p => p.style.transform = 'scaleY(1)'); move(false, 750); } };
  if (document.readyState === 'complete') setTimeout(reveal, 80); else addEventListener('load', () => setTimeout(reveal, 80));
  setTimeout(reveal, 2500);                                           // never leave the page covered
  addEventListener('pageshow', e => { if (e.persisted) panels.forEach(p => { p.getAnimations().forEach(a => a.cancel()); p.style.transform = 'scaleY(0)'; }); });
  document.addEventListener('click', e => {
    const a = e.target.closest('a'); if (!a || RM || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button || a.target || a.hasAttribute('download')) return;
    if (a.origin !== location.origin || (a.pathname === location.pathname && a.hash)) return;
    e.preventDefault();
    move(true, 650).then(() => { location.href = a.href; });
  });
  const foot = document.querySelector('.x-foot');      // fixed readouts step aside when the footer arrives
  if (foot) new IntersectionObserver(es => root.classList.toggle('x-foot-in', es[0].isIntersecting), { threshold: .08 }).observe(foot);
  const f = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' });
  const tick = () => document.querySelectorAll('[data-x-clock]').forEach(el => el.textContent = f.format(new Date()));
  tick(); setInterval(tick, 10000);
})();
