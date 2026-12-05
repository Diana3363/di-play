import urllib.error, json, urllib.request, urllib.parse, re, io, sys, os, time, html
sys.stdout.reconfigure(encoding='utf-8')
site = sys.argv[1]
out = os.path.join(site, 'audio', 'words'); os.makedirs(out, exist_ok=True)
src = io.open(os.path.join(site, 'js', 'data.js'), encoding='utf8').read()
words = sorted(set(re.findall(r"w: '([а-яё]+)'", src)))
UA = {'User-Agent': 'diplay-audio/1.0 (educational site)'}
def get(url):
    for k in range(12):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read()
        except urllib.error.HTTPError as e:
            if e.code != 429: raise
            ra = e.headers.get('Retry-After'); time.sleep(int(ra) if ra and ra.isdigit() else 20 * (k + 1))
    raise RuntimeError('rate limited: ' + url)
credits = []
for i in range(0, len(words), 40):
    chunk = words[i:i+40]
    q = urllib.parse.urlencode({'action': 'query', 'format': 'json', 'prop': 'imageinfo|videoinfo',
        'iiprop': 'url|extmetadata', 'viprop': 'derivatives', 'titles': '|'.join('File:Ru-' + w + '.ogg' for w in chunk)})
    d = json.loads(get('https://commons.wikimedia.org/w/api.php?' + q))
    for p in d['query']['pages'].values():
        if 'missing' in p: continue
        w = p['title'][8:-4]
        ii = p['imageinfo'][0]; md = ii.get('extmetadata', {})
        ext = '.mp3'
        dst = os.path.join(out, w + ext)
        if not os.path.exists(dst):
            tmp = os.path.join(out, w + '.ogg')
            open(tmp, 'wb').write(get(ii['url']))
            import subprocess
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-af', 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,loudnorm=I=-16', '-ac', '1', '-ar', '44100', '-b:a', '64k', dst], check=True)
            os.remove(tmp)
            time.sleep(6)
        strip = lambda s: re.sub(r'<[^>]+>', '', html.unescape(s or '')).strip()
        credits.append({'w': w, 'file': 'audio/words/' + w + ext, 'author': strip(md.get('Artist', {}).get('value')),
                        'license': strip(md.get('LicenseShortName', {}).get('value')), 'page': ii['descriptionurl']})
credits.sort(key=lambda c: c['w'])
io.open(os.path.join(site, 'audio', 'credits.json'), 'w', encoding='utf8').write(json.dumps(credits, ensure_ascii=False, indent=1))
print(len(credits), 'files;', sum(c['file'].endswith('.mp3') for c in credits), 'mp3')
from collections import Counter
print(Counter(c['license'] for c in credits)); print(Counter(c['author'] for c in credits).most_common(8))
