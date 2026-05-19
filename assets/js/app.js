/**
 * Hewad Trading — Premium Corporate Interactions
 */

(function () {
  'use strict';

  /* ------------------------------------------------------------------------
   * Navbar — sticky / scrolled state + mobile menu
   * --------------------------------------------------------------------- */
  const navbar = document.querySelector('.navbar');
  const navToggle = document.querySelector('.nav-toggle');
  const navMenu = document.querySelector('.nav-menu');

  const handleScroll = () => {
    if (window.scrollY > 60) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }

    const backToTop = document.querySelector('.back-to-top');
    if (backToTop) {
      backToTop.classList.toggle('visible', window.scrollY > 600);
    }
  };

  window.addEventListener('scroll', handleScroll, { passive: true });
  handleScroll();

  if (navToggle && navMenu) {
    navToggle.addEventListener('click', () => {
      navToggle.classList.toggle('active');
      navMenu.classList.toggle('open');
      document.body.style.overflow = navMenu.classList.contains('open')
        ? 'hidden'
        : '';
    });

    navMenu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        navToggle.classList.remove('active');
        navMenu.classList.remove('open');
        document.body.style.overflow = '';
      });
    });
  }

  /* ------------------------------------------------------------------------
   * Hero slideshow — crossfade with dot indicators + autoplay
   * --------------------------------------------------------------------- */
  const heroSlider = document.getElementById('heroSlider');
  if (heroSlider) {
    const slides = heroSlider.querySelectorAll('.hero-slide');
    const dots = document.querySelectorAll('.hero-dot');
    let current = 0;
    let timer = null;
    const INTERVAL = 6000;

    const goTo = (index) => {
      slides[current].classList.remove('active');
      if (dots[current]) dots[current].classList.remove('active');

      current = (index + slides.length) % slides.length;

      slides[current].classList.add('active');
      if (dots[current]) {
        // Force reflow so the progress animation restarts
        dots[current].classList.remove('active');
        void dots[current].offsetWidth;
        dots[current].classList.add('active');
      }
    };

    const next = () => goTo(current + 1);

    const startAuto = () => {
      stopAuto();
      timer = setInterval(next, INTERVAL);
    };
    const stopAuto = () => {
      if (timer) clearInterval(timer);
      timer = null;
    };

    dots.forEach((dot) => {
      dot.addEventListener('click', () => {
        const i = parseInt(dot.dataset.slide, 10);
        if (i === current) return;
        goTo(i);
        startAuto();
      });
    });

    // Pause on hover for desktop
    heroSlider.addEventListener('mouseenter', stopAuto);
    heroSlider.addEventListener('mouseleave', startAuto);

    // Pause when tab is hidden
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopAuto();
      else startAuto();
    });

    startAuto();
  }

  /* ------------------------------------------------------------------------
   * Reveal on scroll using IntersectionObserver
   * --------------------------------------------------------------------- */
  const revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && revealEls.length) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -60px 0px' }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('visible'));
  }

  /* ------------------------------------------------------------------------
   * Animated counters
   * --------------------------------------------------------------------- */
  const counters = document.querySelectorAll('[data-count]');
  if (counters.length && 'IntersectionObserver' in window) {
    const animate = (el) => {
      const target = parseInt(el.dataset.count, 10);
      const duration = 2000;
      const start = performance.now();

      const tick = (now) => {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = Math.floor(eased * target).toLocaleString();
        if (progress < 1) requestAnimationFrame(tick);
        else el.textContent = target.toLocaleString();
      };

      requestAnimationFrame(tick);
    };

    const counterObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            animate(entry.target);
            counterObs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.5 }
    );

    counters.forEach((el) => counterObs.observe(el));
  }

  /* ------------------------------------------------------------------------
   * Smooth scrolling for in-page anchor links
   * --------------------------------------------------------------------- */
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      if (id.length <= 1) return;
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      const offset = 80;
      const top = target.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top, behavior: 'smooth' });
    });
  });

  /* ------------------------------------------------------------------------
   * Back to top
   * --------------------------------------------------------------------- */
  const backToTop = document.querySelector('.back-to-top');
  if (backToTop) {
    backToTop.addEventListener('click', () =>
      window.scrollTo({ top: 0, behavior: 'smooth' })
    );
  }

  /* ------------------------------------------------------------------------
   * Form: floating select state + validation + submission
   * --------------------------------------------------------------------- */
  const form = document.getElementById('quoteForm');
  if (form) {
    // Mark selects with value so label floats
    form.querySelectorAll('select').forEach((sel) => {
      const sync = () => sel.classList.toggle('has-value', !!sel.value);
      sel.addEventListener('change', sync);
      sync();
    });

    const showError = (field, message) => {
      const group = field.closest('.form-group');
      group.classList.add('error');
      const errEl = group.querySelector('.form-error');
      if (errEl) errEl.textContent = message;
    };

    const clearError = (field) => {
      field.closest('.form-group').classList.remove('error');
    };

    form.querySelectorAll('input, select, textarea').forEach((f) => {
      f.addEventListener('input', () => clearError(f));
      f.addEventListener('change', () => clearError(f));
    });

    const validate = () => {
      let valid = true;
      const fields = form.querySelectorAll('[required]');
      fields.forEach((f) => {
        const value = (f.value || '').trim();
        if (!value) {
          showError(f, 'This field is required.');
          valid = false;
          return;
        }
        if (f.type === 'email') {
          const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
          if (!re.test(value)) {
            showError(f, 'Please enter a valid email address.');
            valid = false;
          }
        }
        if (f.type === 'tel') {
          const re = /^[\d\s+()-]{7,}$/;
          if (!re.test(value)) {
            showError(f, 'Please enter a valid phone number.');
            valid = false;
          }
        }
      });
      return valid;
    };

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const messageEl = form.querySelector('.form-message');
      messageEl.className = 'form-message';
      messageEl.textContent = '';

      if (!validate()) return;

      const submitBtn = form.querySelector('button[type="submit"]');
      const original = submitBtn.innerHTML;
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span class="spinner"></span> Sending...';

      try {
        const formData = new FormData(form);
        const response = await fetch('php/send-mail.php', {
          method: 'POST',
          body: formData,
        });

        let data;
        try {
          data = await response.json();
        } catch {
          data = { success: response.ok };
        }

        if (response.ok && data.success !== false) {
          messageEl.className = 'form-message success';
          messageEl.textContent =
            data.message ||
            'Thank you. Your quotation request has been received — our trade desk will respond within one business day.';
          form.reset();
          form
            .querySelectorAll('select')
            .forEach((s) => s.classList.remove('has-value'));
        } else {
          throw new Error(data.message || 'Submission failed');
        }
      } catch (err) {
        messageEl.className = 'form-message error';
        messageEl.textContent =
          'We could not send your request right now. Please email info@hewadtrading.com or call +1 (416) 720-8095.';
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = original;
      }
    });
  }

  /* ------------------------------------------------------------------------
   * Active nav link
   * --------------------------------------------------------------------- */
  const currentPath = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-menu a').forEach((link) => {
    const href = link.getAttribute('href');
    if (href === currentPath || (currentPath === '' && href === 'index.html')) {
      link.classList.add('active');
    }
  });

  /* ------------------------------------------------------------------------
   * Set footer year
   * --------------------------------------------------------------------- */
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();
})();
