(() => {
  'use strict';
  // Navigation belongs to the website, not to a simulated research system.
  const header = document.querySelector('#site-header');
  const menu = document.querySelector('#main-navigation');
  const menuToggle = document.querySelector('#menu-toggle');
  const mobile = window.matchMedia('(max-width: 640px)');
  function setMenu(open, restoreFocus = false) {
    header.classList.toggle('menu-open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.querySelector('.menu-caption').textContent = open ? 'Close' : 'Menu';
    menu.inert = mobile.matches && !open;
    if (restoreFocus) menuToggle.focus({preventScroll:true});
  }
  menuToggle.addEventListener('click', () => setMenu(menuToggle.getAttribute('aria-expanded') !== 'true'));
  menu.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMenu(false)));
  document.addEventListener('click', event => {
    if (header.classList.contains('menu-open') && !header.contains(event.target)) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && header.classList.contains('menu-open')) setMenu(false, true);
  });
  mobile.addEventListener('change', () => setMenu(false));
  setMenu(false);
  const progress = document.querySelector('#reading-progress');
  const backTop = document.querySelector('#back-top');
  const navigationLinks = [...menu.querySelectorAll('[data-section]')];
  const sections = navigationLinks.map(link => document.getElementById(link.dataset.section));
  let frame = null;
  function updateScroll() {
    frame = null;
    const y = window.scrollY;
    const total = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.transform = `scaleX(${total > 0 ? Math.min(1, Math.max(0, y / total)) : 0})`;
    header.classList.toggle('is-scrolled', y > 24);
    backTop.classList.toggle('visible', y > 550);
    backTop.tabIndex = y > 550 ? 0 : -1;
    let active = '';
    sections.forEach(section => {
      if (section.getBoundingClientRect().top <= 170) active = section.id;
    });
    if (y + window.innerHeight >= document.documentElement.scrollHeight - 8) active = 'about';
    navigationLinks.forEach(link => {
      if (link.dataset.section === active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  function scheduleScroll() { if (frame === null) frame = requestAnimationFrame(updateScroll); }
  window.addEventListener('scroll', scheduleScroll, {passive:true});
  window.addEventListener('resize', scheduleScroll, {passive:true});
  window.addEventListener('load', scheduleScroll);
  window.addEventListener('portfolio:content-updated', scheduleScroll);
  document.querySelectorAll('[data-filter], [data-view], details').forEach(element => {
    element.addEventListener(element.tagName === 'DETAILS' ? 'toggle' : 'click', scheduleScroll);
  });
  updateScroll();

  // Short, one-time reveals; content stays readable without JavaScript.
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!reducedMotion.matches && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
          observer.unobserve(entry.target);
        }
      });
    }, {threshold:0.08, rootMargin:'0px 0px 25px 0px'});
    document.querySelectorAll('.section-heading, .interest-card, .desk-intro, .publication-placeholder, .about-label, .about-copy').forEach(element => {
      element.classList.add('reveal-ready');
      observer.observe(element);
    });
  }
})();
