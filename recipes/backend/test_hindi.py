import urllib.request, json, time
time.sleep(1)

def ask(msg, lang='hi'):
    data = json.dumps({'message': msg, 'lang': lang}).encode()
    req = urllib.request.Request('http://127.0.0.1:5000/chat', data=data,
          headers={'Content-Type':'application/json'}, method='POST')
    r = urllib.request.urlopen(req, timeout=5)
    resp = json.loads(r.read().decode())
    print('Q: ' + msg)
    print('A: ' + resp['reply'][:200])
    print()

ask('मुझे गुलाब जामुन की रेसिपी चाहिए')
ask('भिंडी कैसे बनाते हैं?')
ask('मेथी पराठे की सामग्री बताओ')
ask('दही वड़ा बनाने में कितना समय लगता है?')
ask('अचार के लिए क्या टिप है?')
