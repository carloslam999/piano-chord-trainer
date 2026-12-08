# exec'd by build_site.py after index_page.py: the Learn (beta) page.
# Page code lives in tools/learn/ (learn.js, learn.css, course.json); this file only assembles learn.html
# and gives the page the song data it needs (each piece's chords, and the full bars + melody for song moments).
import re as _re

LEARN_DIR = f'{SP}/learn'
COURSE = json.load(open(f'{LEARN_DIR}/course.json'))

def simple_chord(sym):
    """Reduce a lead-sheet symbol to the triad a beginner learns: G7/B -> G, Am7 -> Am, Bdim -> B°."""
    s = sym.split('/')[0]
    m = _re.match(r'^([A-G][♯♭]?)(.*)$', s)
    if not m: return s
    r, q = m.groups()
    if q.startswith('m') and not q.startswith('maj'): return r + 'm'
    if '°' in q or 'dim' in q or 'ø' in q: return r + '°'
    if '+' in q or 'aug' in q: return r + '+'
    return r

song_steps = {st['song'] for u in COURSE['units'] for l in u['lessons'] for st in l['steps'] if st['t'] == 'song'}
lite = []
for s in SONGS:
    D_ = s['data']
    bars_ = D_['bars'] if isinstance(D_.get('bars'), list) else []
    if not bars_ or 'chords' not in bars_[0]: continue
    e = dict(id=s['id'], file=s['file'], title=s['title'], level=s['lib'].get('difficulty', 2),
             chords=sorted({simple_chord(c[0]) for b in bars_ for c in b['chords']}))
    if s['id'] in song_steps:
        e.update(bars=[[b['n'], b['start'], b['len'], [[c[0], c[2], c[3]] for c in b['chords']]] for b in bars_],
                 rh=[[n[0], n[1], n[2]] for n in D_['rh']], beats=D_.get('beats', 4), bl=D_.get('bl', 2),
                 tempo=s['lib'].get('startTempo') or D_.get('lib', {}).get('startTempo') or 120)
    lite.append(e)
missing = song_steps - {e['id'] for e in lite if 'bars' in e}
assert not missing, f'course uses songs that are not built: {missing}'

learn_css = ':root {\n  ' + LIGHT + '\n  --font-display: "Bricolage Grotesque", "Avenir Next", system-ui, sans-serif;\n  --font-ui: "Instrument Sans", system-ui, -apple-system, "Segoe UI", sans-serif;\n  color-scheme: light;\n}\n' \
    ':root[data-theme="dark"] {\n  ' + DARK + '\n  color-scheme: dark;\n}\n' + open(f'{LEARN_DIR}/learn.css').read()
open(f'{OUT}/site/assets/learn.css', 'w').write(learn_css)
open(f'{OUT}/site/assets/learn.js', 'w').write(open(f'{LEARN_DIR}/learn.js').read())

LEARN_DATA = json.dumps(dict(course=COURSE, songs=lite, feedback=ISSUES, feedbackText=FB_TELL), ensure_ascii=False, separators=(',', ':'))
learn_html = page_head('Learn Piano Chords, Step by Step (beta) | PianoFlow',
                       'Short, playful lessons: learn C, G and F, then play real songs with them. No sign-up, works with a mouse, touch, your computer keys or a MIDI keyboard.',
                       'learn.html') + \
    '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400..800&display=swap">\n' + \
    '<link rel="stylesheet" href="assets/learn.css">\n</head>\n<body>\n' + \
    "<script>try{if(localStorage.getItem('pct-theme')==='dark')document.documentElement.dataset.theme='dark'}catch(e){}</script>\n" + \
    open(f'{LEARN_DIR}/learn.html').read() + \
    f'\n<script>window.LEARN = {LEARN_DATA};</script>\n<script>\n{IOS_UNLOCK}</script>\n<script src="assets/learn.js"></script>\n</body>\n</html>\n'
open(f'{OUT}/site/learn.html', 'w').write(learn_html)
