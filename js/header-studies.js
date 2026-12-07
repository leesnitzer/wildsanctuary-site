/* Wild Sanctuary header studies: styles and imagery change; source copy does not. */
(function () {
  'use strict';
  var copy = JSON.parse(document.getElementById('study-copy').textContent);
  var styles = ['mosaic', 'flow', 'immersive'];
  var descriptions = {
    mosaic: 'A continuous landscape through interlocking botanical shapes.',
    flow: 'A flowing landscape shaped by curves and open space.',
    immersive:
      'Full-width forest, softened light, and a gentle suggestion of movement.',
  };
  var pictures = {
    water: 'assets/photos/water/waterfall-green-forest.jpg',
    forest: 'assets/photos/trees/canopy-from-below-dramatic.jpg',
    leaves: 'assets/photos/trees/oak-leaves-close-up.jpg',
  };
  var suggested = { mosaic: 'water', flow: 'forest', immersive: 'forest' };
  var tabs = Array.from(document.querySelectorAll('.direction-tab'));
  var pagePicker = document.getElementById('page-picker');
  var imagePicker = document.getElementById('image-picker');
  var scene = document.querySelector('.header-scene');
  var panel = document.getElementById('header-preview');
  var sectionArt = document.querySelector('.section-art');
  var state = { style: 'immersive', page: 'index', image: 'auto' };

  function readView() {
    var params = new URLSearchParams(window.location.hash.slice(1));
    state.style = styles.includes(params.get('style'))
      ? params.get('style')
      : 'immersive';
    state.page = Object.prototype.hasOwnProperty.call(copy, params.get('page'))
      ? params.get('page')
      : 'index';
    state.image = Object.prototype.hasOwnProperty.call(
      pictures,
      params.get('image'),
    )
      ? params.get('image')
      : 'auto';
  }

  function render(announce) {
    var page = copy[state.page];
    scene.dataset.style = state.style;
    document.querySelector('.section-study').dataset.style = state.style;
    pagePicker.value = state.page;
    imagePicker.value = state.image;
    tabs.forEach(function (tab) {
      var selected = tab.dataset.style === state.style;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
    });
    panel.setAttribute('aria-labelledby', 'tab-' + state.style);
    document
      .querySelectorAll('.header-scene > .scene-art')
      .forEach(function (art) {
        art.hidden = !art.classList.contains('art--' + state.style);
      });
    document.querySelector('.scene-eyebrow').textContent = page.eyebrow;
    document.getElementById('scene-title').textContent = page.title;
    var lead = document.querySelector('.scene-lead');
    lead.textContent = page.lead;
    lead.hidden = !page.lead;
    document.getElementById('section-title').textContent = page.sectionTitle;
    var body = document.getElementById('section-copy');
    body.textContent = page.sectionBody;
    body.hidden = !page.sectionBody;
    document.querySelector('.scene-links a').hidden = state.page !== 'index';
    document.getElementById('direction-note').textContent =
      descriptions[state.style];
    var liveLink = document.getElementById('live-page-link');
    liveLink.href = page.url;
    liveLink.textContent = 'Open the current ' + page.label + ' page';
    var art = document.querySelector('.art--' + state.style);
    sectionArt.innerHTML = art.innerHTML
      .replace(/mosaic-cutout/g, 'section-mosaic-cutout')
      .replace(/flow-landscape-cutout/g, 'section-flow-landscape-cutout');
    var photo =
      pictures[state.image === 'auto' ? suggested[state.style] : state.image];
    document.querySelectorAll('.scene-image').forEach(function (image) {
      image.setAttribute(
        image.tagName.toLowerCase() === 'image' ? 'href' : 'src',
        photo,
      );
    });
    var params = new URLSearchParams({
      style: state.style,
      page: state.page,
      image: state.image,
    });
    history.replaceState(null, '', '#' + params.toString());
    if (announce) {
      document.querySelector('.study-status').textContent =
        tabs.find(function (tab) {
          return tab.dataset.style === state.style;
        }).textContent +
        ' — ' +
        page.label;
    }
  }

  tabs.forEach(function (tab, index) {
    tab.addEventListener('click', function () {
      state.style = tab.dataset.style;
      render(true);
    });
    tab.addEventListener('keydown', function (event) {
      var next;
      if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
      if (event.key === 'ArrowLeft')
        next = (index + tabs.length - 1) % tabs.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = tabs.length - 1;
      if (next === undefined) return;
      event.preventDefault();
      tabs[next].focus();
      state.style = tabs[next].dataset.style;
      render(true);
    });
  });
  pagePicker.addEventListener('change', function () {
    state.page = pagePicker.value;
    render(true);
  });
  imagePicker.addEventListener('change', function () {
    state.image = imagePicker.value;
    render(true);
  });
  document
    .querySelectorAll('a[href="#section-example"], a[href="#study-controls"]')
    .forEach(function (link) {
      link.addEventListener('click', function (event) {
        event.preventDefault();
        var destination = document.querySelector(link.getAttribute('href'));
        destination.tabIndex = -1;
        destination.focus({ preventScroll: true });
        destination.scrollIntoView({
          behavior: window.matchMedia('(prefers-reduced-motion: reduce)')
            .matches
            ? 'auto'
            : 'smooth',
        });
      });
    });
  window.addEventListener('hashchange', function () {
    if (!window.location.hash.startsWith('#style=')) return;
    readView();
    render(false);
  });
  readView();
  render(false);
})();
