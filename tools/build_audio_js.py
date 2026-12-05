# Собирает js/audio.js: карта «слово → файл» и список авторов записей
import io, os, sys, json
sys.stdout.reconfigure(encoding='utf-8')
site = sys.argv[1]
files = {}
# предложения первыми: отдельные слова ниже перекрывают их (живые записи важнее)
sp = os.path.join(site, 'audio', 'sentences', 'index.json')
if os.path.exists(sp): files.update(json.load(io.open(sp, encoding='utf8')))
# порядок важен: слова перекрывают слоги с тем же написанием
for folder in ('syllables', 'letters', 'tts-words', 'words'):
    d = os.path.join(site, 'audio', folder)
    if not os.path.isdir(d): continue
    for f in sorted(os.listdir(d)):
        if f.endswith('.mp3'): files[f[:-4]] = f'audio/{folder}/{f}'
credits = json.load(io.open(os.path.join(site, 'audio', 'credits.json'), encoding='utf8'))
credits = [c for c in credits if files.get(c['w']) == c['file']]
out = ('// Создано автоматически. Озвучка: Wikimedia Commons (слова) и Silero (буквы, слоги)\n'
       'const AUDIO_FILES = ' + json.dumps(files, ensure_ascii=False, indent=0) + ';\n'
       'const AUDIO_CREDITS = ' + json.dumps(credits, ensure_ascii=False, indent=0) + ';\n')
io.open(os.path.join(site, 'js', 'audio.js'), 'w', encoding='utf8').write(out)
print(len(files), 'files,', len(credits), 'credited')
