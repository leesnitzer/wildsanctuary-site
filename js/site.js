/* Wild Sanctuary — shared behaviour.
   Accessible navigation, planned admission totals, scroll reveals, and
   email preparation. Payments and automatic email delivery are not connected. */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)',
  ).matches;

  /* --- Reveal ----------------------------------------------------------- */
  function reveal() {
    var targets = document.querySelectorAll('.rise, .scale-col');
    if (!targets.length) return;

    if (reduceMotion || !('IntersectionObserver' in window)) {
      targets.forEach(function (el) {
        el.classList.add('seen');
      });
      return;
    }

    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('seen');
          io.unobserve(entry.target);
        });
      },
      { threshold: 0.15, rootMargin: '0px 0px -40px 0px' },
    );

    targets.forEach(function (el) {
      io.observe(el);
    });
  }

  /* --- Giving -----------------------------------------------------------
     Presets behave as a single-choice group, and submitting hands the chosen
     amount to the visitor's mail client. There is no payment processor yet,
     and the form says so rather than pretending. */
  function giving() {
    var buttons = Array.prototype.slice.call(
      document.querySelectorAll('.gift'),
    );
    if (!buttons.length) return;

    var custom = document.getElementById('gift-custom');
    var form = document.querySelector('[data-give]');
    var status = form ? form.querySelector('.form-status') : null;

    buttons.forEach(function (button) {
      button.addEventListener('click', function () {
        buttons.forEach(function (b) {
          b.setAttribute('aria-pressed', String(b === button));
        });
        if (custom) custom.value = '';
      });
    });

    /* Typing a custom amount clears the presets — one amount at a time. */
    if (custom) {
      custom.addEventListener('input', function () {
        if (custom.value.trim() === '') return;
        buttons.forEach(function (b) {
          b.setAttribute('aria-pressed', 'false');
        });
      });
    }

    function chosenAmount() {
      if (custom && custom.value.trim() !== '') {
        return custom.value.trim().replace(/^\$/, '');
      }
      var pressed = buttons.filter(function (b) {
        return b.getAttribute('aria-pressed') === 'true';
      })[0];
      return pressed ? pressed.getAttribute('data-amount') : '';
    }

    if (!form) return;

    form.addEventListener('submit', function (event) {
      event.preventDefault();

      var amount = chosenAmount();
      if (!amount) {
        if (status)
          status.textContent =
            'Choose an amount, or enter your own, and we will take it from there.';
        if (buttons[0]) buttons[0].focus();
        return;
      }

      var frequencyField = form.querySelector('[name="frequency"]');
      var frequency = frequencyField ? frequencyField.value : 'One-time gift';
      var subject = 'Wild Sanctuary — ' + frequency + ' of $' + amount;
      var body =
        'I would like to give $' +
        amount +
        ' toward reaching the land.\n\n' +
        'Frequency: ' +
        frequency +
        '\nPlease tell me how to send it.\n';

      window.location.href =
        form.getAttribute('data-give') +
        '?subject=' +
        encodeURIComponent(subject) +
        '&body=' +
        encodeURIComponent(body);

      if (status) {
        status.textContent =
          'Your email app should open with a $' +
          amount +
          ' gift ready to send. If it does not, call +1 704-771-9093.';
      }
    });
  }

  /* --- Inquiry forms ----------------------------------------------------
     Forms prepare an email for the visitor to review and send. */
  function contactForm() {
    document
      .querySelectorAll('[data-mailto]')
      .forEach(function (form, formIndex) {
        var status = form.querySelector('.form-status');
        var submitted = false;
        var fields = Array.from(
          form.querySelectorAll('input, select, textarea'),
        ).filter(function (field) {
          return field.willValidate;
        });
        var items = fields.map(function (field, index) {
          var label = field.labels && field.labels[0];
          if (field.required && label) {
            var required = document.createElement('span');
            required.className = 'field-required';
            required.textContent = ' (required)';
            required.setAttribute('aria-hidden', 'true');
            label.appendChild(required);
          }

          var error = document.createElement('p');
          error.id =
            (field.id || 'inquiry-' + formIndex + '-field-' + index) + '-error';
          error.className = 'field-error';
          error.hidden = true;
          field.parentElement.appendChild(error);
          return { field: field, error: error };
        });

        function errorMessage(field) {
          var value = field.value.trim();
          if (field.required && !value) {
            if (field.tagName === 'SELECT') return 'Choose an option.';
            if (field.name === 'name') return 'Enter your name.';
            if (field.type === 'email') return 'Enter your email address.';
            if (field.name === 'message') return 'Enter your message.';
            if (field.type === 'number') return 'Enter a number.';
            return 'Complete this field.';
          }
          if (field.validity.badInput) return 'Enter a valid number.';
          if (field.validity.typeMismatch && field.type === 'email') {
            return 'Enter an email address, such as name@example.com.';
          }
          if (field.validity.rangeUnderflow) {
            return 'Enter a number of at least ' + field.min + '.';
          }
          if (field.validity.rangeOverflow) {
            return 'Enter a number no greater than ' + field.max + '.';
          }
          if (field.validity.stepMismatch && field.step === '1') {
            return 'Enter a whole number.';
          }
          return field.validity.valid
            ? ''
            : field.validationMessage || 'Check this field.';
        }

        function validate(item) {
          var message = errorMessage(item.field);
          var descriptions = (item.field.getAttribute('aria-describedby') || '')
            .split(/\s+/)
            .filter(function (id) {
              return id && id !== item.error.id;
            });
          item.error.textContent = message;
          item.error.hidden = !message;
          if (message) {
            item.field.setAttribute('aria-invalid', 'true');
            descriptions.push(item.error.id);
          } else {
            item.field.removeAttribute('aria-invalid');
          }
          if (descriptions.length) {
            item.field.setAttribute('aria-describedby', descriptions.join(' '));
          } else {
            item.field.removeAttribute('aria-describedby');
          }
          return !message;
        }

        function updateSummary() {
          if (!status) return;
          var count = items.filter(function (item) {
            return !item.error.hidden;
          }).length;
          if (count) {
            var message =
              'Please correct ' +
              (count === 1
                ? 'the highlighted field.'
                : 'the ' + count + ' highlighted fields.');
            if (status.textContent !== message) status.textContent = message;
            status.setAttribute('data-state', 'error');
          } else if (status.getAttribute('data-state') === 'error') {
            status.textContent = '';
            status.removeAttribute('data-state');
          }
        }

        items.forEach(function (item) {
          item.field.addEventListener('blur', function () {
            if (submitted || item.field.value.trim() || !item.error.hidden) {
              validate(item);
              updateSummary();
            }
          });
          function onEdit() {
            if (status && status.getAttribute('data-state') === 'ready') {
              status.textContent = '';
              status.removeAttribute('data-state');
            }
            if (!item.error.hidden) {
              validate(item);
              updateSummary();
            }
          }
          item.field.addEventListener('input', onEdit);
          item.field.addEventListener('change', onEdit);
        });

        form.addEventListener('submit', function (event) {
          event.preventDefault();
          submitted = true;
          var invalid = items.filter(function (item) {
            return !validate(item);
          });
          if (invalid.length) {
            updateSummary();
            invalid[0].field.focus();
            return;
          }
          updateSummary();

          var data = new FormData(form);
          var name = (data.get('name') || '').toString().trim();
          var email = (data.get('email') || '').toString().trim();
          var topic = (data.get('topic') || '').toString().trim();
          var message = (data.get('message') || '').toString().trim();

          var subject = topic
            ? 'Wild Sanctuary — ' + topic
            : 'Wild Sanctuary enquiry';
          var body = [
            name ? 'From: ' + name : '',
            email ? 'Email: ' + email : '',
            topic ? 'About: ' + topic : '',
            data.get('plots') ? 'Plots requested: ' + data.get('plots') : '',
            '',
            message,
          ]
            .filter(Boolean)
            .join('\n');

          window.location.href =
            form.getAttribute('data-mailto') +
            '?subject=' +
            encodeURIComponent(subject) +
            '&body=' +
            encodeURIComponent(body);

          if (status) {
            status.textContent =
              'Your email app should open with this message ready to send. ' +
              'If it does not, call +1 704-771-9093 or write to guide@wildsanctuary.love.';
            status.setAttribute('data-state', 'ready');
          }
        });
      });
  }

  /* --- Nav ---------------------------------------------------------------
     Keep the forest visible through the bar until the lighter page surface
     reaches it. Home's cream fade starts before the photograph ends. */
  function stickyNav() {
    var nav = document.querySelector('.nav');
    if (!nav) return;
    var forest = document.querySelector('.hero-stage, .pagehead');
    if (!forest) {
      nav.classList.add('nav--solid');
      return;
    }
    var fadeHeight = 0;
    var framePending = false;

    function update() {
      framePending = false;
      var lightStart = forest.getBoundingClientRect().bottom - fadeHeight;
      nav.classList.toggle(
        'nav--solid',
        lightStart <= nav.getBoundingClientRect().bottom,
      );
    }

    function refresh() {
      var fade = parseFloat(
        getComputedStyle(forest).getPropertyValue('--forest-fade'),
      );
      fadeHeight = Number.isFinite(fade) ? fade : 0;
      update();
    }

    function onScroll() {
      if (framePending) return;
      framePending = true;
      window.requestAnimationFrame(update);
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', refresh);
    window.addEventListener('load', refresh);
    window.addEventListener('pageshow', refresh);
    if ('ResizeObserver' in window) {
      var observer = new ResizeObserver(refresh);
      observer.observe(nav);
      observer.observe(forest);
    }
    refresh();
  }

  /* --- Experience navigation ------------------------------------------- */
  function experienceMenu() {
    var toggle = document.querySelector('.subnav-toggle');
    if (!toggle) return;
    var menu = document.getElementById(toggle.getAttribute('aria-controls'));
    var group = toggle.closest('.nav-group');
    if (!menu || !group) return;

    function setOpen(open) {
      toggle.setAttribute('aria-expanded', String(open));
      menu.hidden = !open;
      group.classList.toggle('nav-submenu-open', open);
    }

    toggle.addEventListener('click', function () {
      setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });
    document.addEventListener('click', function (event) {
      if (!group.contains(event.target)) setOpen(false);
    });
    group.addEventListener('focusout', function (event) {
      if (!group.contains(event.relatedTarget)) setOpen(false);
    });
    group.addEventListener('keydown', function (event) {
      if (
        event.key === 'Escape' &&
        toggle.getAttribute('aria-expanded') === 'true'
      ) {
        event.stopPropagation();
        setOpen(false);
        toggle.focus();
      }
    });
  }

  /* --- Planned admission ------------------------------------------------
     A price preview only. No payment details are collected. */
  function admissionPreview() {
    document.querySelectorAll('[data-admission]').forEach(function (form) {
      var admission = form.querySelector('[name="admission"]');
      var quantity = form.querySelector('[name="quantity"]');
      var total = form.querySelector('[data-admission-total]');
      var unit = form.querySelector('[data-admission-unit]');
      if (!admission || !quantity || !total || !unit) return;

      function update() {
        var option = admission.options[admission.selectedIndex];
        var count = Number(quantity.value);
        var price = Number(option.getAttribute('data-price'));
        if (!quantity.validity.valid || !Number.isInteger(count) || count < 1) {
          total.textContent = '—';
          unit.textContent = 'Choose a whole-number quantity from 1 to 99.';
          return;
        }
        total.textContent = '$' + (price * count).toLocaleString('en-US');
        unit.textContent =
          admission.value === 'day'
            ? 'One-time access for ' +
              count +
              (count === 1 ? ' person' : ' people')
            : count +
              (count === 1 ? ' membership per year' : ' memberships per year');
      }

      form.addEventListener('submit', function (event) {
        event.preventDefault();
      });
      admission.addEventListener('change', update);
      quantity.addEventListener('input', update);
      update();
    });
  }

  /* --- Mobile menu -------------------------------------------------------
     Below 1100px the nav links leave the bar and open in a floating panel.
     All the motion is in CSS; this only owns the open/closed state, the scroll
     lock, and the ways out of it. */
  function mobileMenu() {
    var toggle = document.querySelector('.nav-toggle');
    var menu = document.getElementById('nav-menu');
    if (!toggle || !menu) return;

    var root = document.documentElement;
    /* Everything the overlay covers. Without this a keyboard user tabs straight
       off the last menu link and into page content they cannot see. */
    var behind = [
      document.getElementById('main'),
      document.querySelector('.footer'),
    ].filter(Boolean);

    function setOpen(open) {
      root.classList.toggle('is-menu-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      /* Keep the page still while the navigation panel has focus. */
      document.body.style.overflow = open ? 'hidden' : '';
      behind.forEach(function (el) {
        el.inert = open;
      });
    }

    function isOpen() {
      return toggle.getAttribute('aria-expanded') === 'true';
    }

    toggle.addEventListener('click', function () {
      setOpen(!isOpen());
    });

    /* Same-page anchors would otherwise leave the overlay covering the target */
    menu.addEventListener('click', function (event) {
      if (event.target.closest('a')) setOpen(false);
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && isOpen()) {
        setOpen(false);
        toggle.focus();
      }
    });

    /* Crossing back above the breakpoint leaves the links in the bar but the
       scroll lock still applied, so release it on resize. */
    window
      .matchMedia('(min-width: 1100px)')
      .addEventListener('change', function (event) {
        if (event.matches && isOpen()) setOpen(false);
      });
  }

  /* Wait for the canopy before opening; rest off screen and respect reduced motion. */
  function forestMotion() {
    var stage = document.querySelector('.hero-stage');
    if (!stage) return;

    var preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    var imageSource = document.querySelector('[data-forest-image]');
    var imageReady = !imageSource;
    var inView = true;

    function update() {
      stage.classList.toggle(
        'forest-motion-ready',
        imageReady && !preference.matches,
      );
      stage.classList.toggle(
        'forest-motion-paused',
        !inView || document.hidden,
      );
    }

    function imageLoaded() {
      imageReady = true;
      update();
    }

    if (imageSource) {
      var canopy = new Image();
      if (typeof canopy.decode !== 'function') {
        canopy.onload = imageLoaded;
        canopy.onerror = imageLoaded;
      }
      canopy.src = imageSource.href;
      if (typeof canopy.decode === 'function') {
        canopy.decode().then(imageLoaded, imageLoaded);
      }
    }

    preference.addEventListener('change', update);
    document.addEventListener('visibilitychange', update);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        inView = entries[0].isIntersecting;
        update();
      }).observe(stage);
    }
    update();
  }

  function init() {
    reveal();
    giving();
    contactForm();
    stickyNav();
    mobileMenu();
    experienceMenu();
    admissionPreview();
    forestMotion();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
