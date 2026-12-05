# Собирает авторов для скачанных записей слов (audio/words) через API Wikimedia Commons
import io, os, sys, json, re, html, urllib.request, urllib.parse
sys.stdout.reconfigure(encoding='utf-8')
site = sys.argv[1]
d = os.path.join(site, 'audio', 'words')
words = sorted(f[:-4] for f in os.listdir(d) if f.endswith('.mp3'))
strip = lambda s: re.sub(r'<[^>]+>', '', html.unescape(s or '')).strip()
credits = []
for i in range(0, len(words), 40):
    q = urllib.parse.urlencode({'action': 'query', 'format': 'json', 'prop': 'imageinfo', 'iiprop': 'url|extmetadata',
                                'titles': '|'.join('File:Ru-' + w + '.ogg' for w in words[i:i+40])})
    req = urllib.request.Request('https://commons.wikimedia.org/w/api.php?' + q, headers={'User-Agent': 'diplay-audio/1.0 (educational site)'})
    data = json.load(urllib.request.urlopen(req, timeout=60))
    for p in data['query']['pages'].values():
        if 'missing' in p: continue
        ii = p['imageinfo'][0]; md = ii.get('extmetadata', {})
        w = p['title'][8:-4]
        credits.append({'w': w, 'file': f'audio/words/{w}.mp3', 'author': (strip(md.get('Artist', {}).get('value')) or strip(md.get('Attribution', {}).get('value')) or strip(md.get('Credit', {}).get('value')))[:80],
                        'license': strip(md.get('LicenseShortName', {}).get('value')), 'page': ii['descriptionurl']})
credits.sort(key=lambda c: c['w'])
io.open(os.path.join(site, 'audio', 'credits.json'), 'w', encoding='utf8').write(json.dumps(credits, ensure_ascii=False, indent=1))
print(len(credits), 'credits')
for c in credits: print(c['w'], '|', c['author'], '|', c['license'])
