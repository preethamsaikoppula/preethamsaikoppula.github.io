/**
 * Preetham Koppula — Portfolio Interactivity & Motion System
 * Includes: Page transitions (bfcache-safe), mobile nav, scroll & image reveals,
 * restrained hero parallax, 500+ counter animation, accordions, filters,
 * and 4-category contact builder.
 * Vanilla JavaScript, zero dependencies, GitHub Pages compatible.
 */

(function () {
  'use strict';

  document.documentElement.classList.add('js-enabled');

  var prefersReducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 0. Homepage Cinematic Opening Sequence (Session-Once, Zero Scroll-Lock)
     ====================================================================== */
  function initOpeningSequence() {
    var curtain = document.querySelector('[data-home-intro]');
    if (!curtain) return;

    var seen = false;
    try {
      seen = sessionStorage.getItem('pk_intro_seen') === '1';
    } catch (e) {
      seen = false;
    }

    if (prefersReducedMotion || seen || window.pageYOffset > 120) {
      curtain.hidden = true;
      return;
    }

    try {
      sessionStorage.setItem('pk_intro_seen', '1');
    } catch (e) {
      /* ignore storage restrictions */
    }

    var timers = [];
    var finished = false;
    var skipBtn = curtain.querySelector('[data-intro-skip]');

    var isMobileViewport = window.innerWidth < 768;
    var exitDelay = isMobileViewport ? 340 : 520;
    var wordmarkAt = isMobileViewport ? 20 : 30;
    var frameAt = isMobileViewport ? 300 : 520;
    var expandAt = isMobileViewport ? 660 : 1220;
    var revealHeroAt = isMobileViewport ? 940 : 1780;
    var finishAt = isMobileViewport ? 1160 : 2180;
    var failsafeAt = isMobileViewport ? 1800 : 3000;

    function cleanup() {
      if (finished) return;
      finished = true;
      timers.forEach(clearTimeout);
      document.body.classList.remove('intro-pending-hero');
      curtain.classList.add('is-exiting');
      setTimeout(function () {
        curtain.classList.remove('is-running', 'stage-wordmark', 'stage-frame', 'stage-expand', 'is-exiting');
        curtain.hidden = true;
      }, exitDelay);
    }

    document.body.classList.add('intro-pending-hero');
    curtain.hidden = false;
    curtain.classList.add('is-running');

    timers.push(setTimeout(function () {
      curtain.classList.add('stage-wordmark');
    }, wordmarkAt));

    timers.push(setTimeout(function () {
      curtain.classList.add('stage-frame');
    }, frameAt));

    timers.push(setTimeout(function () {
      curtain.classList.add('stage-expand');
    }, expandAt));

    timers.push(setTimeout(function () {
      document.body.classList.remove('intro-pending-hero');
    }, revealHeroAt));

    timers.push(setTimeout(cleanup, finishAt));
    timers.push(setTimeout(cleanup, failsafeAt));

    if (skipBtn) {
      skipBtn.addEventListener('click', cleanup);
    }

    document.addEventListener('keydown', function onIntroKey(event) {
      if (event.key === 'Escape' && !finished) {
        cleanup();
        document.removeEventListener('keydown', onIntroKey);
      }
    });
  }

  /* 1. Subtle Page Transitions (Preserves Back/Forward bfcache)
     ====================================================================== */
  function initPageTransitions() {
    window.addEventListener('pageshow', function () {
      document.body.classList.remove('is-leaving');
    });

    if (prefersReducedMotion) return;

    document.addEventListener('click', function (event) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      var link = event.target.closest('a');
      if (!link) return;

      var href = link.getAttribute('href');
      if (
        !href ||
        href.charAt(0) === '#' ||
        href.indexOf('mailto:') === 0 ||
        href.indexOf('tel:') === 0 ||
        link.target === '_blank' ||
        link.hasAttribute('download')
      ) {
        return;
      }

      try {
        var url = new URL(link.href, window.location.href);
        if (url.origin !== window.location.origin) return;
        if (url.pathname === window.location.pathname && url.hash) return;
      } catch (e) {
        return;
      }

      event.preventDefault();
      document.body.classList.add('is-leaving');
      setTimeout(function () {
        window.location.href = link.href;
      }, 170);
    });
  }

  /* 2. Restrained Parallax for Full-Bleed Heroes (Desktop only, motion-safe)
     ====================================================================== */
  function initParallax() {
    var nodes = document.querySelectorAll('[data-parallax-bg]');
    if (!nodes.length || prefersReducedMotion) return;

    var ticking = false;

    function update() {
      ticking = false;
      if (window.innerWidth < 768) {
        nodes.forEach(function (el) {
          el.style.transform = '';
        });
        return;
      }

      var scrollY = window.pageYOffset || document.documentElement.scrollTop || 0;
      nodes.forEach(function (el) {
        var parent = el.parentElement;
        if (!parent) return;
        var maxOffset = 26;
        var rect = parent.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > window.innerHeight) return;
        var shift = Math.max(-maxOffset, Math.min(maxOffset, scrollY * 0.08));
        el.style.transform = 'translate3d(0, ' + shift.toFixed(1) + 'px, 0)';
      });
    }

    function requestTick() {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    }

    window.addEventListener('scroll', requestTick, { passive: true });
    window.addEventListener('resize', requestTick, { passive: true });
  }

  /* 3. Animated Mobile Navigation Overlay (Safe Rapid-Tap & A11y Focus Lock)
     ====================================================================== */
  function initMobileNav() {
    var toggle = document.querySelector('[data-nav-toggle]');
    var drawer = document.querySelector('[data-mobile-drawer]');
    if (!toggle || !drawer) return;

    var mainEl = document.getElementById('main-content');
    var footerEl = document.querySelector('.site-footer');
    var closeTimer = null;
    var isOpenState = false;

    function setBackgroundBlocked(blocked) {
      [mainEl, footerEl].forEach(function (el) {
        if (!el) return;
        if (blocked) {
          el.setAttribute('aria-hidden', 'true');
          if ('inert' in el) el.inert = true;
        } else {
          el.removeAttribute('aria-hidden');
          if ('inert' in el) el.inert = false;
        }
      });
    }

    function setOpen(isOpen, options) {
      options = options || {};
      if (closeTimer) {
        clearTimeout(closeTimer);
        closeTimer = null;
      }

      isOpenState = isOpen;
      toggle.setAttribute('aria-expanded', String(isOpen));
      toggle.setAttribute('aria-label', isOpen ? 'Close navigation menu' : 'Open navigation menu');

      if (isOpen) {
        drawer.hidden = false;
        drawer.setAttribute('aria-hidden', 'false');
        document.documentElement.classList.add('nav-scroll-locked');
        document.body.classList.add('nav-open');
        setBackgroundBlocked(true);

        if (prefersReducedMotion || options.immediate) {
          drawer.classList.add('is-open');
        } else {
          void drawer.offsetWidth;
          window.requestAnimationFrame(function () {
            if (isOpenState) {
              drawer.classList.add('is-open');
            }
          });
        }

        if (options.focusFirstLink) {
          var firstLink = drawer.querySelector('a');
          if (firstLink) {
            setTimeout(function () {
              if (isOpenState) firstLink.focus();
            }, prefersReducedMotion ? 0 : 120);
          }
        }
      } else {
        drawer.classList.remove('is-open');
        drawer.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('nav-open');
        document.documentElement.classList.remove('nav-scroll-locked');
        setBackgroundBlocked(false);

        if (prefersReducedMotion || options.immediate) {
          drawer.hidden = true;
        } else {
          closeTimer = setTimeout(function () {
            if (!isOpenState) {
              drawer.hidden = true;
            }
            closeTimer = null;
          }, 430);
        }
      }
    }

    drawer.setAttribute('aria-hidden', String(drawer.hidden));

    toggle.addEventListener('click', function () {
      setOpen(!isOpenState, { focusFirstLink: !isOpenState && !window.matchMedia('(pointer: coarse)').matches });
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && isOpenState) {
        setOpen(false);
        toggle.focus();
      }
    });

    var drawerLinks = drawer.querySelectorAll('a');
    drawerLinks.forEach(function (link) {
      link.addEventListener('click', function () {
        setOpen(false, { immediate: true });
      });
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth >= 960 && isOpenState) {
        setOpen(false, { immediate: true });
      }
    });

    window.addEventListener('pageshow', function () {
      if (isOpenState || document.body.classList.contains('nav-open')) {
        setOpen(false, { immediate: true });
      }
    });
  }

  /* 4. Scroll-Based Content & Image Reveals
     ====================================================================== */
  function initScrollReveal() {
    var items = document.querySelectorAll('[data-reveal], [data-reveal-image]');
    if (!items.length) return;

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      items.forEach(function (el) {
        el.classList.add('is-visible');
      });
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );

    items.forEach(function (el) {
      observer.observe(el);
    });
  }

  /* 5. 500+ Statistic Counting Animation (Always ends at exact 500+)
     ====================================================================== */
  function initCountUpStats() {
    var counters = document.querySelectorAll('[data-count-target]');
    if (!counters.length) return;

    function animateValue(el, target) {
      if (prefersReducedMotion || !('requestAnimationFrame' in window)) {
        el.textContent = String(target);
        return;
      }

      var duration = 1100;
      var startTime = null;

      function step(timestamp) {
        if (!startTime) startTime = timestamp;
        var elapsed = timestamp - startTime;
        var progress = Math.min(elapsed / duration, 1);
        var eased = 1 - Math.pow(1 - progress, 3);
        var current = Math.round(eased * target);
        el.textContent = String(progress < 1 ? current : target);

        if (progress < 1) {
          window.requestAnimationFrame(step);
        }
      }

      el.textContent = '0';
      window.requestAnimationFrame(step);
    }

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      counters.forEach(function (el) {
        var target = parseInt(el.getAttribute('data-count-target'), 10);
        if (!isNaN(target)) el.textContent = String(target);
      });
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            var target = parseInt(entry.target.getAttribute('data-count-target'), 10);
            if (!isNaN(target)) {
              animateValue(entry.target, target);
            }
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.25 }
    );

    counters.forEach(function (el) {
      observer.observe(el);
    });
  }

  /* 6. Accordions (Training Syllabus Modules)
     ====================================================================== */
  function initAccordions() {
    var triggers = document.querySelectorAll('[data-accordion-trigger]');
    if (!triggers.length) return;

    triggers.forEach(function (trigger) {
      var panelId = trigger.getAttribute('aria-controls');
      var panel = document.getElementById(panelId);
      var icon = trigger.querySelector('[data-accordion-icon]');
      if (!panel) return;

      trigger.addEventListener('click', function () {
        var isExpanded = trigger.getAttribute('aria-expanded') === 'true';
        var nextState = !isExpanded;
        trigger.setAttribute('aria-expanded', String(nextState));
        panel.hidden = !nextState;
        if (icon) {
          icon.textContent = nextState ? '-' : '+';
        }
      });
    });
  }

  /* 7. Project Category Filtering
     ====================================================================== */
  function initProjectFilters() {
    var filterButtons = document.querySelectorAll('[data-filter]');
    var projectCards = document.querySelectorAll('[data-category]');
    var countEl = document.querySelector('[data-project-count]');
    if (!filterButtons.length || !projectCards.length) return;

    function applyFilter(category) {
      var visibleCount = 0;

      projectCards.forEach(function (card) {
        var cardCategories = (card.getAttribute('data-category') || '').split(/\s+/);
        var match = category === 'all' || cardCategories.indexOf(category) !== -1;
        card.hidden = !match;
        if (match) visibleCount += 1;
      });

      filterButtons.forEach(function (btn) {
        var isActive = btn.getAttribute('data-filter') === category;
        btn.setAttribute('aria-pressed', String(isActive));
      });

      if (countEl) {
        countEl.textContent = visibleCount + (visibleCount === 1 ? ' entry shown' : ' entries shown');
      }
    }

    filterButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyFilter(btn.getAttribute('data-filter'));
      });
    });
  }

  /* 8. Contact Page — Mailto Composer, Clipboard & Conditional OTHER Field
     (Explicitly opens email client or copies text; no fake form backend)
     ====================================================================== */
  function initContactTools() {
    var copyEmailBtns = document.querySelectorAll('[data-copy-email]');
    copyEmailBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var email = btn.getAttribute('data-copy-email');
        if (!email || !navigator.clipboard) return;
        navigator.clipboard.writeText(email).then(function () {
          var original = btn.textContent;
          btn.textContent = 'Copied';
          setTimeout(function () {
            btn.textContent = original;
          }, 2000);
        });
      });
    });

    var composer = document.querySelector('[data-enquiry-composer]');
    if (!composer) return;

    var typeSelect = composer.querySelector('#enquiry-type');
    var otherFieldWrap = composer.querySelector('[data-other-field]');
    var otherInput = composer.querySelector('#enquiry-other-details');
    var nameInput = composer.querySelector('#enquiry-name');
    var orgInput = composer.querySelector('#enquiry-org');
    var messageInput = composer.querySelector('#enquiry-message');
    var openMailBtn = composer.querySelector('[data-open-mailto]');
    var copyBriefBtn = composer.querySelector('[data-copy-brief]');
    var statusBox = composer.querySelector('[data-composer-status]');
    var trackButtons = document.querySelectorAll('[data-select-track]');

    function syncOtherVisibility() {
      if (!typeSelect || !otherFieldWrap) return;
      var isOther = typeSelect.value === 'other';
      otherFieldWrap.hidden = !isOther;
      if (otherInput) {
        otherInput.required = isOther;
      }
    }

    if (typeSelect) {
      typeSelect.addEventListener('change', syncOtherVisibility);
    }

    trackButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var track = btn.getAttribute('data-select-track');
        if (typeSelect && track) {
          typeSelect.value = track;
          syncOtherVisibility();
          if (track === 'other' && otherInput) {
            otherInput.focus();
          } else if (messageInput) {
            messageInput.focus();
          }
        }
      });
    });

    var params = new URLSearchParams(window.location.search);
    var presetType = params.get('type');
    if (presetType && typeSelect) {
      var optionExists = Array.prototype.some.call(typeSelect.options, function (opt) {
        return opt.value === presetType;
      });
      if (optionExists) {
        typeSelect.value = presetType;
      }
    }

    var presetTopic = params.get('topic');
    if (presetTopic && messageInput && !messageInput.value) {
      messageInput.value = 'Enquiry regarding: ' + presetTopic + '\n\n';
    }

    syncOtherVisibility();

    function showStatus(msg) {
      if (!statusBox) return;
      statusBox.textContent = msg;
      statusBox.hidden = false;
    }

    function buildEnquiry() {
      var targetEmail = composer.getAttribute('data-target-email') || 'preethamsaikoppula@gmail.com';
      var selectedValue = typeSelect ? typeSelect.value : 'freelance';
      var typeLabel = typeSelect ? typeSelect.options[typeSelect.selectedIndex].text : 'General Enquiry';
      var senderName = nameInput ? nameInput.value.trim() : '';
      var senderOrg = orgInput ? orgInput.value.trim() : '';
      var otherDetails = otherInput ? otherInput.value.trim() : '';
      var details = messageInput ? messageInput.value.trim() : '';

      var subject = '[' + typeLabel + '] Enquiry for Preetham Koppula';
      if (senderName) {
        subject += ' - ' + senderName;
      }

      var lines = [
        'Enquiry Category: ' + typeLabel,
        'Name: ' + (senderName || '[Not provided]'),
        'Organisation / Institution: ' + (senderOrg || '[Not provided]')
      ];

      if (selectedValue === 'other') {
        lines.push('');
        lines.push('Custom Requirement / Subject (Other):');
        lines.push(otherDetails || '[Please specify your custom requirement]');
      }

      lines.push('');
      lines.push('Details & Context:');
      lines.push(details || '[Please add project scope, timeline, or learning goals]');

      var body = lines.join('\n');
      var mailtoHref =
        'mailto:' +
        encodeURIComponent(targetEmail) +
        '?subject=' +
        encodeURIComponent(subject) +
        '&body=' +
        encodeURIComponent(body);

      return {
        subject: subject,
        body: body,
        mailtoHref: mailtoHref
      };
    }

    if (openMailBtn) {
      openMailBtn.addEventListener('click', function () {
        var data = buildEnquiry();
        window.location.href = data.mailtoHref;
        showStatus('Opening your default email application with the drafted message.');
      });
    }

    if (copyBriefBtn) {
      copyBriefBtn.addEventListener('click', function () {
        var data = buildEnquiry();
        var fullText = 'Subject: ' + data.subject + '\n\n' + data.body;
        if (navigator.clipboard) {
          navigator.clipboard.writeText(fullText).then(function () {
            showStatus('Enquiry text copied to your clipboard. You can paste it into any email client.');
          });
        } else {
          showStatus('Clipboard access is unavailable in this browser. Please use the email client button or direct mailto links above.');
        }
      });
    }
  }

  /* 9. Full-Screen Image Lightbox Viewer
     ====================================================================== */
  function initLightbox() {
    var triggers = document.querySelectorAll('[data-lightbox-src]');
    if (!triggers.length) return;

    var modal = document.createElement('div');
    modal.className = 'lightbox';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Enlarged project visual preview');
    modal.hidden = true;

    modal.innerHTML =
      '<div class="lightbox__header">' +
        '<span class="lightbox__caption" data-lightbox-caption></span>' +
        '<button class="lightbox__close" type="button" data-lightbox-close>Close [Esc]</button>' +
      '</div>' +
      '<div class="lightbox__stage">' +
        '<img class="lightbox__img" src="" alt="" data-lightbox-img>' +
      '</div>';

    document.body.appendChild(modal);

    var imgEl = modal.querySelector('[data-lightbox-img]');
    var captionEl = modal.querySelector('[data-lightbox-caption]');
    var closeBtn = modal.querySelector('[data-lightbox-close]');
    var lastTrigger = null;

    function closeLightbox() {
      modal.hidden = true;
      imgEl.removeAttribute('src');
      if (lastTrigger && typeof lastTrigger.focus === 'function') {
        lastTrigger.focus();
      }
      lastTrigger = null;
    }

    triggers.forEach(function (trigger) {
      trigger.addEventListener('click', function () {
        lastTrigger = trigger;
        var src = trigger.getAttribute('data-lightbox-src');
        var alt = trigger.getAttribute('data-lightbox-alt') || 'Enlarged preview';
        var caption = trigger.getAttribute('data-lightbox-caption') || alt;
        imgEl.setAttribute('src', src);
        imgEl.setAttribute('alt', alt);
        captionEl.textContent = caption;
        modal.hidden = false;
        closeBtn.focus();
      });
    });

    closeBtn.addEventListener('click', closeLightbox);
    modal.addEventListener('click', function (event) {
      if (event.target === modal || event.target.classList.contains('lightbox__stage')) {
        closeLightbox();
      }
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !modal.hidden) {
        closeLightbox();
      }
    });
  }

  /* 10. Current Year in Footer
     ====================================================================== */
  function initFooterYear() {
    var yearNodes = document.querySelectorAll('[data-current-year]');
    var year = String(new Date().getFullYear());
    yearNodes.forEach(function (node) {
      node.textContent = year;
    });
  }

  /* Initialize */
  document.addEventListener('DOMContentLoaded', function () {
    initOpeningSequence();
    initPageTransitions();
    initParallax();
    initMobileNav();
    initScrollReveal();
    initCountUpStats();
    initAccordions();
    initProjectFilters();
    initLightbox();
    initContactTools();
    initFooterYear();
  });
})();
