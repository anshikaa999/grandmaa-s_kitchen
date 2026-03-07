/**
 * feedback-mail.js  –  Badimaa's Kitchen
 *
 * Captures the feedback form, sends it via EmailJS, and
 * shows a success / error message to the user.
 *
 * ─────────────────────────────────────────────────────────
 *  CONFIGURATION  —  Replace these three values with yours
 *  from https://dashboard.emailjs.com/
 * ─────────────────────────────────────────────────────────
 */
var EMAILJS_PUBLIC_KEY  = 'YOUR_PUBLIC_KEY';   // e.g. "user_xxxxxxxxxxx"
var EMAILJS_SERVICE_ID  = 'YOUR_SERVICE_ID';   // e.g. "service_xxxxxxx"
var EMAILJS_TEMPLATE_ID = 'YOUR_TEMPLATE_ID';  // e.g. "template_xxxxxxx"

// ── Initialise EmailJS ────────────────────────────────────────────────────────
(function () {
  emailjs.init(EMAILJS_PUBLIC_KEY);
})();


// ── Star rating interactive logic ─────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', function () {
  var stars      = document.querySelectorAll('.star-btn');
  var ratingInput = document.getElementById('rating-input');

  stars.forEach(function (star) {
    // Hover — highlight stars up to hovered one
    star.addEventListener('mouseover', function () {
      var val = parseInt(this.dataset.value);
      stars.forEach(function (s) {
        s.classList.toggle('hovered', parseInt(s.dataset.value) <= val);
      });
    });

    // Mouse leave — remove hover state
    star.addEventListener('mouseleave', function () {
      stars.forEach(function (s) { s.classList.remove('hovered'); });
    });

    // Click — select rating
    star.addEventListener('click', function () {
      var val = parseInt(this.dataset.value);
      ratingInput.value = val;
      stars.forEach(function (s) {
        s.classList.toggle('selected', parseInt(s.dataset.value) <= val);
      });
    });
  });


  // ── Form submission ───────────────────────────────────────────────────────────
  var form       = document.getElementById('feedbackForm');
  var submitBtn  = document.getElementById('feedback-submit-btn');
  var successBox = document.getElementById('feedback-success');

  form.addEventListener('submit', function (e) {
    e.preventDefault();   // prevent page reload

    // ── Validation ──────────────────────────────────────────────────────────────
    var name    = form.querySelector('[name="user_name"]').value.trim();
    var email   = form.querySelector('[name="user_email"]').value.trim();
    var message = form.querySelector('[name="message"]').value.trim();
    var rating  = ratingInput.value;
    var lang    = window.currentLanguage || 'en';

    if (!name || !email || !message) {
      alert(lang === 'hi'
        ? '⚠️ कृपया सभी फ़ील्ड भरें।'
        : '⚠️ Please fill in all required fields.');
      return;
    }

    if (!rating) {
      alert(lang === 'hi'
        ? '⚠️ कृपया एक रेटिंग चुनें।'
        : '⚠️ Please choose a star rating.');
      return;
    }

    var emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      alert(lang === 'hi'
        ? '⚠️ कृपया एक वैध ईमेल दर्ज करें।'
        : '⚠️ Please enter a valid email address.');
      return;
    }

    // ── Send via EmailJS ────────────────────────────────────────────────────────
    submitBtn.disabled    = true;
    submitBtn.textContent = lang === 'hi' ? 'भेज रहे हैं…' : 'Sending…';

    emailjs.sendForm(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, form)
      .then(function () {
        // Success
        successBox.style.display = 'flex';
        form.reset();
        ratingInput.value = '';
        stars.forEach(function (s) { s.classList.remove('selected', 'hovered'); });

        // Auto-hide success message after 5s
        setTimeout(function () {
          successBox.style.display = 'none';
        }, 5000);
      })
      .catch(function (err) {
        console.error('EmailJS error:', err);
        alert(lang === 'hi'
          ? '❌ कुछ गलत हो गया। कृपया दोबारा कोशिश करें।'
          : '❌ Something went wrong. Please try again.');
      })
      .finally(function () {
        submitBtn.disabled    = false;
        submitBtn.textContent = lang === 'hi' ? 'जमा करें' : 'Submit';
      });
  });
});
