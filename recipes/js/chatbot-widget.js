/**
 * chatbot-widget.js  –  Badimaa's Kitchen
 *
 * Injects a floating chatbot button (bottom-right corner) and a
 * slide-up mini chat panel into every page.
 *
 * Requires: speech.js  (loaded before this script)
 */
(function () {
  'use strict';

  var BACKEND = 'http://127.0.0.1:5000/chat';

  // ── CSS ─────────────────────────────────────────────────────────────────────
  var CSS = `
  #bk-fab{
    position:fixed;bottom:28px;right:28px;z-index:9999;
    width:60px;height:60px;border-radius:50%;cursor:pointer;
    background:#ffffff;
    border:3px solid #d68c45;
    box-shadow:0 6px 22px rgba(0,0,0,.3);
    display:flex;align-items:center;justify-content:center;
    font-size:30px;transition:transform .2s,box-shadow .2s,background .2s;
    animation:bk-pulse 2.8s infinite;
  }
  #bk-fab:hover{transform:scale(1.1);box-shadow:0 10px 30px rgba(0,0,0,.35);background:#fff8f0;}
  @keyframes bk-pulse{0%,100%{box-shadow:0 6px 22px rgba(0,0,0,.3);}
    50%{box-shadow:0 6px 28px rgba(214,140,69,.65);}}

  #bk-panel{
    position:fixed;bottom:102px;right:28px;z-index:9998;
    width:340px;max-height:500px;border-radius:22px;
    background:#fff8f0;
    box-shadow:0 20px 60px rgba(0,0,0,.22);
    display:flex;flex-direction:column;overflow:hidden;
    transform:scale(.85) translateY(30px);opacity:0;pointer-events:none;
    transition:transform .3s cubic-bezier(.34,1.56,.64,1),opacity .25s ease;
  }
  #bk-panel.open{transform:scale(1) translateY(0);opacity:1;pointer-events:all;}
  #bk-panel-hdr{
    background:linear-gradient(135deg,#d68c45,#7b4f2c);
    padding:14px 18px;display:flex;align-items:center;gap:10px;
    color:#fff;
  }
  #bk-panel-hdr span{font-size:22px;}
  #bk-panel-hdr h4{margin:0;font-size:15px;font-family:'Nunito',sans-serif;font-weight:600;}
  #bk-panel-hdr small{opacity:.8;font-size:11px;}
  #bk-close-btn{
    margin-left:auto;background:rgba(255,255,255,.2);border:none;
    color:#fff;width:28px;height:28px;border-radius:50%;cursor:pointer;
    font-size:16px;line-height:1;transition:.2s;
  }
  #bk-close-btn:hover{background:rgba(255,255,255,.4);}

  #bk-messages{
    flex:1;overflow-y:auto;padding:14px;
    display:flex;flex-direction:column;gap:10px;
    scrollbar-width:thin;scrollbar-color:#e7c8a0 transparent;
  }
  .bk-bubble{
    max-width:82%;padding:10px 14px;border-radius:18px;
    font-size:13.5px;line-height:1.5;font-family:'Nunito',sans-serif;
    word-break:break-word;animation:bk-fadein .25s ease;
  }
  @keyframes bk-fadein{from{opacity:0;transform:translateY(6px);}to{opacity:1;transform:none;}}
  .bk-bubble.user{
    align-self:flex-end;
    background:linear-gradient(135deg,#d68c45,#b8642a);color:#fff;
    border-bottom-right-radius:4px;
  }
  .bk-bubble.bot{
    align-self:flex-start;
    background:#fff;color:#4a3f35;
    border:1.5px solid #e7c8a0;border-bottom-left-radius:4px;
  }
  .bk-bubble.bot.typing{opacity:.6;}
  #bk-input-row{
    padding:10px 12px;border-top:1.5px solid #e7c8a0;
    display:flex;gap:8px;align-items:center;background:#fff8f0;
  }
  #bk-input{
    flex:1;border:1.5px solid #e7c8a0;border-radius:22px;
    padding:9px 14px;font-size:13px;font-family:'Nunito',sans-serif;
    background:#fff;outline:none;color:#4a3f35;
    transition:border-color .2s;
  }
  #bk-input:focus{border-color:#d68c45;}
  #bk-mic-btn,#bk-send-btn,#bk-stop-btn{
    width:38px;height:38px;border-radius:50%;border:none;cursor:pointer;
    display:flex;align-items:center;justify-content:center;font-size:17px;
    transition:.2s;flex-shrink:0;
  }
  #bk-mic-btn{background:#fff;border:1.5px solid #e7c8a0;color:#7b4f2c;}
  #bk-mic-btn:hover{background:#e7c8a0;}
  #bk-mic-btn.recording{background:#e74c3c;color:#fff;animation:bk-pulse .8s infinite;}
  #bk-send-btn{background:linear-gradient(135deg,#d68c45,#b8642a);color:#fff;}
  #bk-send-btn:hover{transform:scale(1.08);}
  #bk-stop-btn{
    background:#fff3e0;border:1.5px solid #e7c8a0;color:#b8642a;
    display:none;
  }
  #bk-stop-btn.visible{display:flex;}
  #bk-stop-btn:hover{background:#ffe0b2;}
  @media(max-width:380px){#bk-panel{width:calc(100vw - 20px);right:10px;}}
  `;

  // ── Inject CSS ───────────────────────────────────────────────────────────────
  function injectCSS() {
    var s = document.createElement('style');
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  // ── Build DOM ────────────────────────────────────────────────────────────────
  function buildWidget() {
    var fab = document.createElement('button');
    fab.id = 'bk-fab';
    fab.setAttribute('title', "Ask Badimaa's AI 🤖");
    fab.innerHTML = '🤖';

    var panel = document.createElement('div');
    panel.id = 'bk-panel';
    panel.innerHTML = `
      <div id="bk-panel-hdr">
        <span>👵</span>
        <div>
          <h4 data-i18n="chat_widget_title">Ask Badimaa's AI</h4>
          <small data-i18n="chat_widget_sub">Recipe assistant</small>
        </div>
        <button id="bk-close-btn" title="Close">✕</button>
      </div>
      <div id="bk-messages"></div>
      <div id="bk-input-row">
        <input id="bk-input" type="text" placeholder="Ask about a recipe…"
               data-i18n-ph="chat_placeholder" autocomplete="off"/>
        <button id="bk-stop-btn" title="Stop Speaking">⏹️</button>
        <button id="bk-mic-btn"  title="Voice Input">🎙️</button>
        <button id="bk-send-btn" title="Send">➤</button>
      </div>
    `;

    document.body.appendChild(fab);
    document.body.appendChild(panel);
    return { fab, panel };
  }

  // ── Chat logic ───────────────────────────────────────────────────────────────
  var msgEl, inputEl;

  function addBubble(role, text) {
    var b = document.createElement('div');
    b.className = 'bk-bubble ' + role;
    b.textContent = text;
    msgEl.appendChild(b);
    msgEl.scrollTop = msgEl.scrollHeight;
    return b;
  }

  function setStopVisible(visible) {
    var btn = document.getElementById('bk-stop-btn');
    if (btn) {
      visible ? btn.classList.add('visible') : btn.classList.remove('visible');
    }
  }

  function sendMessage() {
    var msg = inputEl.value.trim();
    if (!msg) return;
    inputEl.value = '';
    addBubble('user', msg);

    var typing = addBubble('bot typing', '…');
    var lang   = window.currentLanguage || 'en';

    fetch(BACKEND, {
      method : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body   : JSON.stringify({ message: msg, lang: lang })
    })
    .then(function (r) { return r.json(); })
    .then(function (data) {
      typing.remove();
      var reply = data.reply || '🙏 Sorry, something went wrong.';
      addBubble('bot', reply);
      setStopVisible(true);
      var utt = new SpeechSynthesisUtterance(reply);
      utt.lang = lang === 'hi' ? 'hi-IN' : 'en-US';
      utt.onend = function () { setStopVisible(false); };
      speakText(reply, lang);
    })
    .catch(function () {
      typing.remove();
      setStopVisible(false);
      var err = lang === 'hi'
        ? '⚠️ बैकएंड से जुड़ नहीं सका। क्या सर्वर चालू है?'
        : '⚠️ Could not reach the backend. Is the server running?';
      addBubble('bot', err);
    });
  }

  // ── Init ─────────────────────────────────────────────────────────────────────
  document.addEventListener('DOMContentLoaded', function () {
    injectCSS();
    var w = buildWidget();
    msgEl   = document.getElementById('bk-messages');
    inputEl = document.getElementById('bk-input');

    var lang = window.currentLanguage || 'en';
    var welcome = lang === 'hi'
      ? '🙏 नमस्ते! मैं बड़ीमाँ की AI हूँ। किसी भी रेसिपी के बारे में पूछें!'
      : '🙏 Namaste! I am Badimaa\'s AI. Ask me anything about recipes!';
    addBubble('bot', welcome);

    // Toggle panel
    w.fab.addEventListener('click', function () {
      document.getElementById('bk-panel').classList.toggle('open');
    });
    document.getElementById('bk-close-btn').addEventListener('click', function () {
      document.getElementById('bk-panel').classList.remove('open');
      stopSpeech();
    });

    // Send on button click
    document.getElementById('bk-send-btn').addEventListener('click', sendMessage);

    // Send on Enter key
    inputEl.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') sendMessage();
    });

    // Mic button
    document.getElementById('bk-mic-btn').addEventListener('click', function () {
      startVoiceInput(inputEl, function (text) {
        if (text) sendMessage();
      }, document.getElementById('bk-mic-btn'));
    });

    // Stop speech button
    document.getElementById('bk-stop-btn').addEventListener('click', function () {
      stopSpeech();
      setStopVisible(false);
    });

    // Refresh welcome message on language change
    document.addEventListener('bk_lang_change', function (e) {
      var newLang = e.detail.lang;
      msgEl.innerHTML = '';
      var msg = newLang === 'hi'
        ? '🙏 नमस्ते! मैं बड़ीमाँ की AI हूँ। किसी भी रेसिपी के बारे में पूछें!'
        : '🙏 Namaste! I am Badimaa\'s AI. Ask me anything about recipes!';
      addBubble('bot', msg);
    });
  });
})();
