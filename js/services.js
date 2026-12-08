/* Native section links remain usable without JavaScript. */
(function () {
  'use strict';
  var index = document.querySelector('.service-index');
  if (!index) return;
  var masthead = document.querySelector('.nav');
  var bar = document.querySelector('.service-index-bar');
  var summary = index.querySelector('summary');
  var current = index.querySelector('.service-index-current');
  var links = Array.from(index.querySelectorAll('a[href^="#"]'));
  var sections = links.map(function (link) {
    return document.getElementById(link.hash.slice(1));
  });
  var ticking = false;

  function mastheadBottom() {
    var gap = parseFloat(
      getComputedStyle(document.documentElement).getPropertyValue('--nav-gap'),
    );
    return masthead.getBoundingClientRect().bottom + gap;
  }

  function updateCurrent() {
    ticking = false;
    var offset = mastheadBottom() + bar.offsetHeight + 24;
    var active = 0;
    sections.forEach(function (section, i) {
      if (section && section.getBoundingClientRect().top <= offset) active = i;
    });
    links.forEach(function (link, i) {
      if (i === active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    current.textContent = links[active].textContent;
  }

  function scheduleUpdate() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(updateCurrent);
  }

  function updateOffset() {
    document.documentElement.style.setProperty(
      '--service-masthead-height',
      mastheadBottom() + 'px',
    );
    scheduleUpdate();
  }

  links.forEach(function (link) {
    link.addEventListener('click', function (event) {
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      var section = document.getElementById(link.hash.slice(1));
      if (!section) return;
      index.open = false;
      var heading = section.querySelector('h2') || section;
      heading.setAttribute('tabindex', '-1');
      // Keep native fragment history and scrolling; move reading focus afterward.
      window.requestAnimationFrame(function () {
        heading.focus({ preventScroll: true });
      });
    });
  });
  index.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape' || !index.open) return;
    event.preventDefault();
    index.open = false;
    summary.focus();
  });
  document.addEventListener('click', function (event) {
    if (!index.contains(event.target)) index.open = false;
  });
  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', updateOffset);
  window.addEventListener('hashchange', scheduleUpdate);
  if ('ResizeObserver' in window) {
    new ResizeObserver(updateOffset).observe(masthead);
  }
  updateOffset();
})();
