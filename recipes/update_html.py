"""
update_html.py
--------------
1. Adds speech.js + chatbot-widget.js <script> tags to ALL html files in html_files/
2. Adds a  Listen to Recipe  button to recipe detail pages (inside .recipe-info,
   after the <h1> element)
3. Adds a chatbot link to every navbar (before </ul>)
"""

import os, re

HTML_DIR       = os.path.join(os.path.dirname(__file__), 'html_files')
SPEECH_TAG     = '<script src="../js/speech.js"></script>'
WIDGET_TAG     = '<script src="../js/chatbot-widget.js"></script>'

# Recipe detail pages = pages that have a <section class="recipe-detail">
DETAIL_PAGES   = {'aachar.html', 'bharwabhindi.html', 'dahivada.html', 'methiparatha.html'}

LISTEN_BTN = (
    '\n      <button class="listen-btn" '
    'onclick="speakRecipe(document.querySelector(\'.recipe-info\').innerText, window.currentLanguage)" '
    'title="Listen to Recipe">'
    '🔊 <span data-i18n="listen_recipe">Listen to Recipe</span></button>'
)

CHATBOT_NAV_LINK = '<li><a href="chatbot.html" data-i18n="nav_chatbot">🤖 AI Chat</a></li>'

files = [f for f in os.listdir(HTML_DIR) if f.endswith('.html')]
changed = []

for fname in files:
    path    = os.path.join(HTML_DIR, fname)
    with open(path, encoding='utf-8') as fh:
        content = fh.read()

    original = content

    # 1. Inject script tags before </body> (only once each)
    if SPEECH_TAG not in content:
        content = content.replace(
            '<script src="../js/translations.js"></script>',
            SPEECH_TAG + '\n  <script src="../js/translations.js"></script>'
        )

    if WIDGET_TAG not in content:
        content = content.replace('</body>', f'  {WIDGET_TAG}\n</body>')

    # 2. Add listen button to recipe detail pages
    if fname in DETAIL_PAGES and 'listen-btn' not in content:
        # Insert after the first <h1 ...> closing tag inside .recipe-info
        content = re.sub(
            r'(<div class="recipe-info">.*?<h1[^>]*>[^<]*</h1>)',
            r'\1' + LISTEN_BTN,
            content,
            count=1,
            flags=re.DOTALL
        )

    # 3. Add AI Chat nav link (skip chatbot.html itself)
    if fname != 'chatbot.html' and CHATBOT_NAV_LINK not in content:
        # Insert before the lang-toggle-btn list item
        content = content.replace(
            '<li><button id="lang-toggle-btn">',
            CHATBOT_NAV_LINK + '\n      <li><button id="lang-toggle-btn">'
        )

    if content != original:
        with open(path, 'w', encoding='utf-8') as fh:
            fh.write(content)
        changed.append(fname)

print(f"Updated {len(changed)} files: {', '.join(changed)}")
print("Done!")
