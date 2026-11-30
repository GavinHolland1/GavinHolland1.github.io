/* ========================================
   NAVBAR — scroll shadow
======================================== */
const navbar = document.getElementById('navbar');

window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 8);
}, { passive: true });

/* ========================================
   HAMBURGER MENU
======================================== */
const hamburger = document.getElementById('hamburger');
const navLinks = document.getElementById('nav-links');

hamburger.addEventListener('click', () => {
  const isOpen = navLinks.classList.toggle('open');
  hamburger.classList.toggle('open', isOpen);
  hamburger.setAttribute('aria-expanded', String(isOpen));
});

navLinks.querySelectorAll('.nav-link').forEach(link => {
  link.addEventListener('click', () => {
    navLinks.classList.remove('open');
    hamburger.classList.remove('open');
    hamburger.setAttribute('aria-expanded', 'false');
  });
});

/* ========================================
   ACTIVE NAV LINK ON SCROLL
======================================== */
const sections = document.querySelectorAll('section[id]');
const navLinkEls = document.querySelectorAll('.nav-link');

const sectionObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      navLinkEls.forEach(link => {
        link.classList.toggle('active', link.getAttribute('href') === '#' + entry.target.id);
      });
    }
  });
}, {
  threshold: 0.35,
  rootMargin: `-${72}px 0px 0px 0px`
});

sections.forEach(s => sectionObserver.observe(s));

/* ========================================
   EXPIRING PROMOS — hide anything past its data-expires date
======================================== */
document.querySelectorAll('[data-expires]').forEach(el => {
  const end = new Date(el.getAttribute('data-expires') + 'T23:59:59');
  if (new Date() > end) el.remove();
});

/* ========================================
   QUOTE FORM — sends directly (Web3Forms), falls back to email draft
   To turn on direct sending, replace the key below with your Web3Forms access key.
======================================== */
const WEB3FORMS_KEY = '0c9af96c-2abd-43b0-91af-5860b9e0018d';
const QUOTE_EMAIL   = 'refindclean25@gmail.com';
const QUOTE_PHONE   = '(517) 518-4816';

const quoteForm = document.getElementById('quote-form');

if (quoteForm) {
  const serviceSel = document.getElementById('service-needed');
  const dateInput  = document.getElementById('preferred-date');
  const dateHint   = document.getElementById('date-hint');
  const typeSel    = document.getElementById('property-type');
  const successBox = document.getElementById('form-success');
  const noteEl     = document.getElementById('form-note');
  const submitBtn  = quoteForm.querySelector('button[type="submit"]');
  const isSpring   = (v) => v.indexOf('Spring 2027') === 0;

  // Spring 2027 requests can only pick dates from April 1 on
  const syncDate = () => {
    if (isSpring(serviceSel.value)) {
      dateInput.min = '2027-04-01';
      if (dateInput.value && dateInput.value < '2027-04-01') dateInput.value = '';
      dateHint.hidden = false;
    } else {
      dateInput.removeAttribute('min');
      dateHint.hidden = true;
    }
  };
  serviceSel.addEventListener('change', syncDate);

  // Links from the home page pre-select the offer (contact.html?service=winter / spring)
  const wanted = new URLSearchParams(window.location.search).get('service');
  const prefix = wanted === 'winter' ? 'Winter Special' : wanted === 'spring' ? 'Spring 2027' : '';
  if (prefix) {
    const opt = Array.from(serviceSel.options).find(o => o.value.indexOf(prefix) === 0);
    if (opt) {
      serviceSel.value = opt.value;
      if (wanted === 'winter') typeSel.value = 'Residential';
      syncDate();
    }
  }

  const openEmailDraft = (subject, body) => {
    window.location.href =
      'mailto:' + QUOTE_EMAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  };

  quoteForm.addEventListener('submit', async function (e) {
    e.preventDefault();

    const name         = document.getElementById('name').value.trim();
    const phone        = document.getElementById('phone').value.trim();
    const email        = document.getElementById('email').value.trim();
    const propertyType = typeSel.value;
    const service      = serviceSel.value;
    const date         = dateInput.value;
    const message      = document.getElementById('message').value.trim();

    if (!name || !phone || !email || !propertyType || !service) {
      alert('Please fill in all required fields.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      alert('Please enter a valid email address so we can reply to you.');
      return;
    }

    const tag = service.indexOf('Winter Special') === 0 ? ' [WINTER PROMO]'
              : isSpring(service)                        ? ' [SPRING 2027]' : '';
    const subject = 'Quote Request' + tag + ' — ' + name + ' (' + propertyType + ')';

    const lines = [
      'Name: ' + name,
      'Phone: ' + phone,
      'Email: ' + email,
      'Property Type: ' + propertyType,
      'Service Needed: ' + service,
      date    ? 'Preferred Date: ' + date : '',
      message ? '\nMessage:\n' + message : ''
    ].filter(Boolean);
    const body = lines.join('\n');

    const useFallback = () => {
      console.warn('Quote form: direct send unavailable, opening email draft instead.');
      openEmailDraft(subject, body);
      noteEl.textContent = 'Your email app should open with your request ready to send — just press Send. If nothing opens, please call ' + QUOTE_PHONE + ' or email ' + QUOTE_EMAIL + '.';
      noteEl.classList.add('form-note-alert');
    };

    // Key not set yet -> behave exactly like the original email-draft form
    if (!WEB3FORMS_KEY || WEB3FORMS_KEY.indexOf('PASTE_') === 0) {
      useFallback();
      return;
    }

    submitBtn.disabled = true;
    const originalLabel = submitBtn.textContent;
    submitBtn.textContent = 'Sending…';

    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 12000);
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({
          access_key: WEB3FORMS_KEY,
          subject: subject,
          from_name: 'Refind Clean Website',
          replyto: email,
          name: name,
          email: email,
          phone: phone,
          'Property Type': propertyType,
          'Service Needed': service,
          'Preferred Date': date || 'No preference',
          message: message || '(none)',
          botcheck: document.getElementById('botcheck').checked
        }),
        signal: ctrl.signal
      });
      clearTimeout(timer);
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || 'send failed');

      quoteForm.hidden = true;
      successBox.hidden = false;
      successBox.innerHTML =
        '<h2>Thank you, ' + name.replace(/[<>&"]/g, '') + '!</h2>' +
        '<p>We received your request and will get back to you within 24 hours — usually sooner.</p>' +
        '<p>Need us right away? Call or text <a href="tel:5175184816">' + QUOTE_PHONE + '</a>.</p>' +
        '<a href="index.html" class="btn btn-primary">Back to Home</a>';
      successBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } catch (err) {
      useFallback();
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = originalLabel;
    }
  });
}


/* ========================================
   GALLERY LIGHTBOX — click a photo to view it full size
======================================== */
const galleryItems = Array.from(document.querySelectorAll('.gallery-item'));

if (galleryItems.length) {
  const lb = document.createElement('div');
  lb.className = 'lightbox';
  lb.setAttribute('role', 'dialog');
  lb.setAttribute('aria-modal', 'true');
  lb.innerHTML =
    '<button class="lightbox-close" aria-label="Close">&times;</button>' +
    '<button class="lightbox-prev" aria-label="Previous photo">&#8249;</button>' +
    '<img alt="">' +
    '<button class="lightbox-next" aria-label="Next photo">&#8250;</button>' +
    '<div class="lightbox-caption"></div>';
  document.body.appendChild(lb);

  const lbImg = lb.querySelector('img');
  const lbCap = lb.querySelector('.lightbox-caption');
  let current = 0;

  const show = (i) => {
    current = (i + galleryItems.length) % galleryItems.length;
    const img = galleryItems[current].querySelector('img');
    lbImg.src = img.src;
    lbImg.alt = img.alt;
    lbCap.textContent = img.alt;
  };

  const close = () => {
    lb.classList.remove('open');
    document.body.style.overflow = '';
  };

  galleryItems.forEach((item, i) => {
    item.addEventListener('click', () => {
      show(i);
      lb.classList.add('open');
      document.body.style.overflow = 'hidden';
    });
  });

  lb.querySelector('.lightbox-close').addEventListener('click', close);
  lb.querySelector('.lightbox-prev').addEventListener('click', (e) => { e.stopPropagation(); show(current - 1); });
  lb.querySelector('.lightbox-next').addEventListener('click', (e) => { e.stopPropagation(); show(current + 1); });
  lb.addEventListener('click', (e) => { if (e.target === lb) close(); });

  document.addEventListener('keydown', (e) => {
    if (!lb.classList.contains('open')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') show(current - 1);
    if (e.key === 'ArrowRight') show(current + 1);
  });
}
