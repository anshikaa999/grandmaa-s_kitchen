with open(r'C:\Users\Admin\Desktop\grandmaa-s_kitchen\recipes\html_files\aachar.html', encoding='utf-8') as f:
    c = f.read()
checks = [
    ('speech.js script',  'speech.js' in c),
    ('chatbot-widget.js', 'chatbot-widget.js' in c),
    ('listen-btn',        'listen-btn' in c),
    ('AI Chat nav link',  'chatbot.html' in c),
]
for label, ok in checks:
    status = 'OK' if ok else 'MISSING'
    print(status + ' : ' + label)
