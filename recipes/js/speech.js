/**
 * speech.js  –  Badimaa's Kitchen | Reusable Speech Module
 *
 * Exposes globals:
 *   speakText(text, lang)
 *   stopSpeech()
 *   speakRecipe(text, lang)
 *   startVoiceInput(inputEl, onFinal, micBtn)
 *
 * window.currentLanguage is kept in sync by lang.js
 */

// ── Bootstrap global language var ────────────────────────────────────────────
if (typeof window.currentLanguage === 'undefined') {
  window.currentLanguage = localStorage.getItem('bk_lang') || 'en';
}

// Listen for language-change events dispatched by lang.js
document.addEventListener('bk_lang_change', function (e) {
  window.currentLanguage = e.detail.lang;
});

// ── Internal state ────────────────────────────────────────────────────────────
var _activeRecognition = null;

// Chrome loads voices asynchronously
if (window.speechSynthesis && window.speechSynthesis.onvoiceschanged !== undefined) {
  window.speechSynthesis.onvoiceschanged = function () { /* voices ready */ };
}

// ── Helper: pick best voice for language ─────────────────────────────────────
function _getBestVoice(lang) {
  var voices  = window.speechSynthesis.getVoices();
  var primary = lang === 'hi' ? 'hi-IN' : 'en-US';
  var fallback = lang === 'hi' ? 'hi'  : 'en';
  return (
    voices.find(function (v) { return v.lang === primary; })  ||
    voices.find(function (v) { return v.lang.startsWith(fallback); }) ||
    (voices.length ? voices[0] : null)
  );
}

// ── speakText ─────────────────────────────────────────────────────────────────
/**
 * Speak text aloud using the browser SpeechSynthesis API.
 * @param {string} text
 * @param {string} [lang]  'en' | 'hi'  – defaults to window.currentLanguage
 */
function speakText(text, lang) {
  stopSpeech();
  if (!text || !window.speechSynthesis) return;

  var useLang   = lang || window.currentLanguage || 'en';
  var utterance = new SpeechSynthesisUtterance(text);
  utterance.lang   = useLang === 'hi' ? 'hi-IN' : 'en-US';
  utterance.rate   = 0.92;
  utterance.pitch  = 1.05;
  utterance.volume = 1;

  // Voices may not be ready yet; apply after a short delay if needed
  var v = _getBestVoice(useLang);
  if (v) { utterance.voice = v; }

  window.speechSynthesis.speak(utterance);
}

// ── stopSpeech ────────────────────────────────────────────────────────────────
/**
 * Cancel any currently playing or queued speech.
 */
function stopSpeech() {
  if (window.speechSynthesis &&
      (window.speechSynthesis.speaking || window.speechSynthesis.pending)) {
    window.speechSynthesis.cancel();
  }
}

// ── speakRecipe ───────────────────────────────────────────────────────────────
/**
 * Read a full recipe aloud.
 * Strips emoji / special chars so they don't confuse the TTS engine.
 * @param {string} text
 * @param {string} [language]  'en' | 'hi'
 */
function speakRecipe(text, language) {
  // Remove emoji and non-essential punctuation
  var clean = text
    .replace(/[\u{1F300}-\u{1FFFF}]/gu, '')
    .replace(/[*#_~`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  speakText(clean, language || window.currentLanguage);
}

// ── startVoiceInput ───────────────────────────────────────────────────────────
/**
 * Start speech recognition and populate an input field with the transcript.
 * @param {HTMLInputElement} inputEl   Target input element
 * @param {Function}         [onFinal] Called with the final transcript string
 * @param {HTMLElement}      [micBtn]  Button that gets a .recording class while listening
 */
function startVoiceInput(inputEl, onFinal, micBtn) {
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    alert('Voice input is not supported in this browser.\nPlease use Google Chrome.');
    return;
  }

  // Stop any previous session
  if (_activeRecognition) {
    try { _activeRecognition.stop(); } catch (e) {}
    _activeRecognition = null;
  }

  var lang = window.currentLanguage || 'en';
  var rec  = new SR();
  rec.lang            = lang === 'hi' ? 'hi-IN' : 'en-IN';
  rec.interimResults  = true;
  rec.maxAlternatives = 1;
  rec.continuous      = false;
  _activeRecognition  = rec;

  function _setMic(active) {
    if (!micBtn) return;
    active ? micBtn.classList.add('recording')
           : micBtn.classList.remove('recording');
    micBtn.setAttribute('title', active ? 'Listening…' : 'Voice Input');
  }

  _setMic(true);
  inputEl.placeholder = lang === 'hi' ? 'सुन रहे हैं…' : 'Listening…';

  rec.onresult = function (e) {
    var transcript = Array.from(e.results)
      .map(function (r) { return r[0].transcript; })
      .join('');
    inputEl.value = transcript;

    if (e.results[e.results.length - 1].isFinal) {
      _setMic(false);
      inputEl.placeholder = '';
      if (typeof onFinal === 'function') onFinal(transcript);
    }
  };

  rec.onerror = function (e) {
    console.warn('[speech.js] error:', e.error);
    _setMic(false);
    inputEl.placeholder = '';
    if (e.error === 'not-allowed') {
      alert('Microphone access denied. Please allow microphone permissions.');
    }
  };

  rec.onend = function () {
    _setMic(false);
    inputEl.placeholder = '';
    _activeRecognition = null;
  };

  rec.start();
}
