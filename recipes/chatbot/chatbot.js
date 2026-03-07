/**
 * chatbot.js  –  Badimaa's Kitchen | Dedicated Chatbot Page Logic
 *
 * Handles: UI rendering, AI API calls, quick chips, language sync.
 * Requires: speech.js  (loaded before this script in chatbot.html)
 */

var BACKEND = 'http://127.0.0.1:5000/chat';

var messagesEl = document.getElementById('chat-messages');
var inputEl    = document.getElementById('chat-input');

// Quick suggestion chips shown below messages
var CHIPS_EN = [
  '🌿 Methi Paratha ingredients',
  '⏱️ How long for Dahi Vada?',
  '💡 Tip for Bharwa Bhindi',
  '📋 All recipes',
  '🥒 How to make Aachar?',
  '🍬 Gulab Jamun steps',
];
var CHIPS_HI = [
  '🌿 मेथी पराठा सामग्री',
  '⏱️ दही वड़ा में कितना समय?',
  '💡 भिंडी के लिए टिप',
  '📋 सभी रेसिपी',
  '🥒 अचार कैसे बनाएं?',
  '🍬 गुलाब जामुन विधि',
];

// ── Helpers ──────────────────────────────────────────────────────────────────

/** Append a message bubble to the chat area */
function appendMessage(role, text) {
  var div = document.createElement('div');
  div.className = 'message ' + role;

  var ava = document.createElement('div');
  ava.className = 'msg-avatar';
  ava.textContent = role === 'user' ? '🧑' : '👵';

  var bubble = document.createElement('div');
  bubble.className = 'msg-bubble';
  bubble.textContent = text;

  if (role === 'bot') {
    // Add "speak" button on bot messages
    var speakBtn = document.createElement('button');
    speakBtn.className = 'speak-msg-btn';
    speakBtn.title = 'Listen to this reply';
    speakBtn.textContent = '🔊';
    speakBtn.addEventListener('click', function () {
      speakText(text, window.currentLanguage);
    });
    bubble.appendChild(speakBtn);
  }

  div.appendChild(ava);
  div.appendChild(bubble);
  messagesEl.appendChild(div);
  messagesEl.scrollTop = messagesEl.scrollHeight;
  return div;
}

/** Show animated typing indicator */
function showTyping() {
  var div = document.createElement('div');
  div.className = 'message bot';
  div.id = 'typing-indicator';

  var ava = document.createElement('div');
  ava.className = 'msg-avatar';
  ava.textContent = '👵';

  var bubble = document.createElement('div');
  bubble.className = 'msg-bubble typing-dots';
  bubble.innerHTML = '<span></span><span></span><span></span>';

  div.appendChild(ava);
  div.appendChild(bubble);
  messagesEl.appendChild(div);
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

function hideTyping() {
  var t = document.getElementById('typing-indicator');
  if (t) t.remove();
}

/** Render quick-chip buttons */
function renderChips() {
  var chipsEl = document.getElementById('chat-chips');
  if (!chipsEl) return;
  var lang  = window.currentLanguage || 'en';
  var chips = lang === 'hi' ? CHIPS_HI : CHIPS_EN;
  chipsEl.innerHTML = '';
  chips.forEach(function (chip) {
    var btn = document.createElement('button');
    btn.className = 'chip';
    btn.textContent = chip;
    btn.addEventListener('click', function () {
      inputEl.value = chip;
      sendMessage();
    });
    chipsEl.appendChild(btn);
  });
}

// ── Send message ──────────────────────────────────────────────────────────────

function sendMessage() {
  var msg = inputEl.value.trim();
  if (!msg) return;
  inputEl.value = '';

  appendMessage('user', msg);
  showTyping();

  var lang = window.currentLanguage || 'en';

  fetch(BACKEND, {
    method : 'POST',
    headers: { 'Content-Type': 'application/json' },
    body   : JSON.stringify({ message: msg, lang: lang }),
  })
  .then(function (r) { return r.json(); })
  .then(function (data) {
    hideTyping();
    var reply = data.reply || (lang === 'hi'
      ? '🙏 माफ़ करें, कुछ गलत हो गया।'
      : '🙏 Sorry, something went wrong.');
    appendMessage('bot', reply);
    speakText(reply, lang);
  })
  .catch(function () {
    hideTyping();
    var err = lang === 'hi'
      ? '⚠️ बैकएंड से जुड़ नहीं सका। क्या सर्वर चालू है?\n\nकमांड: python backend\\app.py'
      : '⚠️ Could not reach the backend. Is the server running?\n\nRun: python backend/app.py';
    appendMessage('bot', err);
  });
}

// ── Initialise ────────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', function () {
  var lang = window.currentLanguage || 'en';

  // Welcome message
  var welcome = lang === 'hi'
    ? '🙏 नमस्ते! मैं बड़ीमाँ की AI हूँ। मेथी पराठा, भरवाँ भिंडी, दही वड़ा जैसी रेसिपी के बारे में पूछें!'
    : '🙏 Namaste! I\'m Badimaa\'s AI assistant. Ask me about Methi Paratha, Bharwa Bhindi, Dahi Vada, Aachar and more!';
  appendMessage('bot', welcome);

  renderChips();

  // Send on button click
  document.getElementById('send-btn').addEventListener('click', sendMessage);

  // Send on Enter
  inputEl.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') sendMessage();
  });

  // Mic
  document.getElementById('mic-btn').addEventListener('click', function () {
    startVoiceInput(inputEl, function (text) {
      if (text) sendMessage();
    }, document.getElementById('mic-btn'));
  });

  // Stop speech
  document.getElementById('stop-btn').addEventListener('click', function () {
    stopSpeech();
  });

  // List all recipes button in header
  var listBtn = document.getElementById('list-btn');
  if (listBtn) {
    listBtn.addEventListener('click', function () {
      inputEl.value = 'all recipes';
      sendMessage();
    });
  }

  // Language sync
  document.addEventListener('bk_lang_change', function (e) {
    window.currentLanguage = e.detail.lang;
    renderChips();
    inputEl.placeholder = e.detail.lang === 'hi'
      ? 'रेसिपी के बारे में पूछें…'
      : 'Ask anything about recipes…';
  });
});
