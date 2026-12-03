"""Simple two-hand piano arrangements of traditional and children's songs, written for this site.

There is no Mutopia score for these songs, so this file is their permanent source. For each song it writes
    tools/src/new/<id>.mid   two-hand MIDI (format 1: a meta track, then "Right hand" and "Left hand")
    tools/src/new/<id>.ly    a small LilyPond score (melody + chord names) with the header and \\partial
                             that tools/import_midi.py reads
Then import each song as usual:
    python3 tools/import_midi.py tools/src/new/<id>.mid tools/src/new/<id>.ly tools/src/imported/<id>.json --show

usage: python3 tools/arrangements.py [id ...]      (no ids = all songs)

How a song is written down
--------------------------
key       tonic and mode, e.g. ('C', 'major'), ('A', 'minor')
time      (beats, beat note), e.g. (4, 4), (3, 4), (6, 8)
pickup    LilyPond length of the upbeat ('4', '8', '2.'), or None
tempo     quarter notes per minute for the MIDI file
melody    right hand, one bar between each pair of '|'. Tokens are NOTE:DURATION, e.g. 'G4:4.' (dotted
          quarter G above middle C), 'F#5:16', 'Bb4:2', 'r:4' (rest). Octaves are scientific (C4 = middle C).
          Durations are LilyPond-style: 1 2 4 8 16, with '.' for dotted. A token without ':DURATION' reuses
          the previous duration. A trailing '~' ties a note into the next one. The pickup (if any) is the
          first bar; the last bar is written full.
chords    left hand, one bar between each pair of '|' (no entry for the pickup, where the left hand rests).
          A bar holds one or more chord symbols: C, Am, G7, F, Bb, D7, E. 'G7:1' gives a chord a number
          of beats; chords without a number share the rest of the bar equally. A beat is a quarter note,
          or a dotted quarter in 6/8.

The left hand is the same easy pattern everywhere: the root low on the first beat of each chord, then a
closed triad (around C3) on the remaining beats. In 4/4 a full-bar chord is a half-note root and a
half-note triad. A one-beat chord is root and triad together. Seventh chords leave out the fifth
(G7 = G, B, F), the usual beginner shape.
"""
import os, re, struct, sys

SONGS = [
    dict(id='twinkle-twinkle', title='Twinkle, Twinkle, Little Star', composer='Traditional',
         key=('C', 'major'), time=(4, 4), pickup=None, tempo=100,
         melody='''C4:4 C4 G4 G4 | A4 A4 G4:2 | F4:4 F4 E4 E4 | D4 D4 C4:2 |
                   G4:4 G4 F4 F4 | E4 E4 D4:2 | G4:4 G4 F4 F4 | E4 E4 D4:2 |
                   C4:4 C4 G4 G4 | A4 A4 G4:2 | F4:4 F4 E4 E4 | D4 D4 C4:2''',
         chords='''C | F C | F C | G C | C F | C G | C F | C G |
                   C | F C | F C | G C'''),

    dict(id='mary-had-a-little-lamb', title='Mary Had a Little Lamb', composer='Lowell Mason',
         key=('C', 'major'), time=(4, 4), pickup=None, tempo=100,
         melody='''E4:4 D4 C4 D4 | E4 E4 E4:2 | D4:4 D4 D4:2 | E4:4 G4 G4:2 |
                   E4:4 D4 C4 D4 | E4 E4 E4 E4 | D4 D4 E4 D4 | C4:1''',
         chords='C | C | G | C | C | C | G | C'),

    # "Hap-py" is a dotted eighth and a sixteenth: a one-beat pickup.
    dict(id='happy-birthday', title='Happy Birthday to You', composer='Patty and Mildred Hill',
         key=('C', 'major'), time=(3, 4), pickup='4', tempo=100,
         melody='''G4:8. G4:16 | A4:4 G4 C5 | B4:2 G4:8. G4:16 | A4:4 G4 D5 | C5:2 G4:8. G4:16 |
                   G5:4 E5 C5 | B4 A4 F5:8. F5:16 | E5:4 C5 D5 | C5:2.''',
         chords='C | G7 | G7 | C | C | F | C:2 G7:1 | C'),

    # The theme from the finale of the Ninth Symphony, in C (Beethoven: D major), with the plain
    # (unsyncopated) entry of the last phrase that most people sing.
    dict(id='ode-to-joy', title='Ode to Joy', composer='Ludwig van Beethoven',
         key=('C', 'major'), time=(4, 4), pickup=None, tempo=108,
         melody='''E5:4 E5 F5 G5 | G5 F5 E5 D5 | C5 C5 D5 E5 | E5:4. D5:8 D5:2 |
                   E5:4 E5 F5 G5 | G5 F5 E5 D5 | C5 C5 D5 E5 | D5:4. C5:8 C5:2 |
                   D5:4 D5 E5 C5 | D5:4 E5:8 F5 E5:4 C5 | D5:4 E5:8 F5 E5:4 D5 | C5:4 D5 G4:2 |
                   E5:4 E5 F5 G5 | G5 F5 E5 D5 | C5 C5 D5 E5 | D5:4. C5:8 C5:2''',
         chords='''C | G | C | C G | C | G | C | G C |
                   G C | G C | G C | C G | C | G | C | G C'''),

    # Op. 49 No. 4, in C (Brahms: E-flat major).
    dict(id='brahms-lullaby', title="Brahms' Lullaby", composer='Johannes Brahms',
         key=('C', 'major'), time=(3, 4), pickup='4', tempo=72,
         melody='''E4:8 E4 | G4:4. E4:8 E4:4 | G4:4 r:4 E4:8 G4 | C5:4 B4:4. A4:8 | A4:4 G4 D4:8 E4 |
                   F4:4 D4 D4:8 E4 | F4:4 r:4 D4:8 F4 | B4:8 A4 G4:4 B4 | C5:4 r:4 C4:8 C4 |
                   C5:2 A4:8 F4 | G4:2 E4:8 C4 | F4:4 G4 A4 | G4:2 C4:8 C4 |
                   C5:2 A4:8 F4 | G4:2 E4:8 C4 | F4:4 E4 D4 | C4:2.''',
         chords='''C | C | G7 | G7 | G7 | G7 | G7 | C |
                   F | C | G7 | C | F | C | G7 | C'''),

    dict(id='frere-jacques', title='Frère Jacques', composer='Traditional',
         key=('C', 'major'), time=(4, 4), pickup=None, tempo=100,
         melody='''C5:4 D5 E5 C5 | C5 D5 E5 C5 | E5 F5 G5:2 | E5:4 F5 G5:2 |
                   G5:8 A5 G5 F5 E5:4 C5 | G5:8 A5 G5 F5 E5:4 C5 | C5 G4 C5:2 | C5:4 G4 C5:2''',
         chords='C | C | C | C | C | C | C | C'),

    # Verse ("Dashing through the snow") then chorus ("Jingle bells"), in C.
    dict(id='jingle-bells', title='Jingle Bells', composer='James Lord Pierpont',
         key=('C', 'major'), time=(4, 4), pickup=None, tempo=116,
         melody='''G4:4 E5 D5 C5 | G4:2. G4:8 G4 | G4:4 E5 D5 C5 | A4:1 |
                   A4:4 F5 E5 D5 | B4:1 | G5:4 G5 F5 D5 | E5:1 |
                   G4:4 E5 D5 C5 | G4:1 | G4:4 E5 D5 C5 | A4:2. A4:4 |
                   A4:4 F5 E5 D5 | G5 G5 G5 G5 | A5 G5 F5 D5 | C5:1 |
                   E5:4 E5 E5:2 | E5:4 E5 E5:2 | E5:4 G5 C5:4. D5:8 | E5:1 |
                   F5:4 F5 F5:4. F5:8 | F5:4 E5 E5 E5:8 E5 | E5:4 D5 D5 E5 | D5:2 G5:2 |
                   E5:4 E5 E5:2 | E5:4 E5 E5:2 | E5:4 G5 C5:4. D5:8 | E5:1 |
                   F5:4 F5 F5 F5 | F5 E5 E5 E5:8 E5 | G5:4 G5 F5 D5 | C5:1''',
         chords='''C | C | C | F | F | G | G7 | C |
                   C | C | C | F | F | C | G7 | C |
                   C | C | C | C | F | C | G7 | G7 |
                   C | C | C | C | F | C | G7 | C'''),

    # Gruber's 6/8 written in 3/4 (each 6/8 bar = two 3/4 bars), in C (Gruber: D major).
    dict(id='silent-night', title='Silent Night', composer='Franz Xaver Gruber',
         key=('C', 'major'), time=(3, 4), pickup=None, tempo=76,
         melody='''G4:4. A4:8 G4:4 | E4:2. | G4:4. A4:8 G4:4 | E4:2. | D5:2 D5:4 | B4:2. | C5:2 C5:4 | G4:2. |
                   A4:2 A4:4 | C5:4. B4:8 A4:4 | G4:4. A4:8 G4:4 | E4:2. |
                   A4:2 A4:4 | C5:4. B4:8 A4:4 | G4:4. A4:8 G4:4 | E4:2. |
                   D5:2 D5:4 | F5:4. D5:8 B4:4 | C5:2. | E5:2. | C5:4 G4 E4 | G4:4. F4:8 D4:4 | C4:2.~ | C4:2.''',
         chords='''C | C | C | C | G7 | G7 | C | C | F | F | C | C | F | F | C | C |
                   G7 | G7 | C | C | C | G7 | C | C'''),

    # The tune "New Britain", as in most hymnals (Excell, 1900).
    dict(id='amazing-grace', title='Amazing Grace', composer='Traditional',
         key=('G', 'major'), time=(3, 4), pickup='4', tempo=80,
         melody='''D4:4 | G4:2 B4:8 G4 | B4:2 A4:4 | G4:2 E4:4 | D4:2 D4:4 | G4:2 B4:8 G4 | B4:2 A4:4 | D5:2 B4:4 |
                   D5:4. B4:8 D5 B4 | G4:2 D4:4 | E4:4. G4:8 G4 E4 | D4:2 D4:4 | G4:2 B4:8 G4 | B4:2 A4:4 | G4:2.''',
         chords='G | G | C | G | G | G | D | G | G | C | G | G | D7 | G'),

    # Verse ("Alas, my love") then chorus ("Greensleeves was all my joy").
    dict(id='greensleeves', title='Greensleeves', composer='Traditional',
         key=('A', 'minor'), time=(6, 8), pickup='8', tempo=120,
         melody='''A4:8 |
                   C5:4 D5:8 E5:8. F5:16 E5:8 | D5:4 B4:8 G4:8. A4:16 B4:8 | C5:4 A4:8 A4:8. G#4:16 A4:8 | B4:4 G#4:8 E4:4 A4:8 |
                   C5:4 D5:8 E5:8. F5:16 E5:8 | D5:4 B4:8 G4:8. A4:16 B4:8 | C5:8. B4:16 A4:8 G#4:8. F#4:16 G#4:8 | A4:2. |
                   G5:4. G5:8. F#5:16 E5:8 | D5:4 B4:8 G4:8. A4:16 B4:8 | C5:4 A4:8 A4:8. G#4:16 A4:8 | B4:4 G#4:8 E4:4. |
                   G5:4. G5:8. F#5:16 E5:8 | D5:4 B4:8 G4:8. A4:16 B4:8 | C5:8. B4:16 A4:8 G#4:8. F#4:16 G#4:8 | A4:2.''',
         chords='''Am | G | Am | E | Am | G | Am E | Am |
                   C | G | Am | E | C | G | Am E | Am'''),

    # Verse ("Should auld acquaintance") then chorus ("For auld lang syne").
    dict(id='auld-lang-syne', title='Auld Lang Syne', composer='Traditional',
         key=('F', 'major'), time=(4, 4), pickup='4', tempo=84,
         melody='''C4:4 | F4:4. F4:8 F4:4 A4 | G4:4. F4:8 G4:4 A4 | F4:4. F4:8 A4:4 C5 | D5:2. D5:4 |
                   C5:4. A4:8 A4:4 F4 | G4:4. F4:8 G4:4 A4 | F4:4. D4:8 D4:4 C4 | F4:2. D5:4 |
                   C5:4. A4:8 A4:4 F4 | G4:4. F4:8 G4:4 D5 | C5:4. A4:8 A4:4 C5 | D5:2. D5:4 |
                   C5:4. A4:8 A4:4 F4 | G4:4. F4:8 G4:4 A4 | F4:4. D4:8 D4:4 C4 | F4:1''',
         chords='''F | C | F | Bb | F | C | Bb C7 | F |
                   F | C | F | Bb | F | C | Bb C7 | F'''),

    dict(id='when-the-saints', title='When the Saints Go Marching In', composer='Traditional',
         key=('C', 'major'), time=(4, 4), pickup='2.', tempo=120,
         melody='''C4:4 E4 F4 | G4:1 | r:4 C4 E4 F4 | G4:1 | r:4 C4 E4 F4 | G4:2 E4 | C4:2 E4 | D4:1 |
                   r:4 E4 E4 D4 | C4:2. C4:4 | E4:2 G4:4 G4 | G4:4 F4:2. | r:2 E4:4 F4 | G4:2 E4 | C4:2 D4 | C4:1''',
         chords='''C | C | C | C | C | C | G7 | G7 |
                   C | C | F | F C | C | C G7 | C'''),
]

TPQ = 480                       # MIDI ticks per quarter note
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'src', 'new')

# ---------------------------------------------------------------- pitches and durations
PC = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
ACC = {'': 0, '#': 1, 'b': -1}

def midi_of(name):
    """'F#4' -> 66 (C4 = 60)."""
    m = re.fullmatch(r'([A-G])([#b]?)(-?\d)', name)
    assert m, f'bad note {name}'
    return 12 * (int(m.group(3)) + 1) + PC[m.group(1)] + ACC[m.group(2)]

def ticks_of(dur):
    """LilyPond duration ('4', '8.', '2.', '16') -> ticks."""
    m = re.fullmatch(r'(1|2|4|8|16)(\.?)', dur)
    assert m, f'bad duration {dur}'
    t = TPQ * 4 // int(m.group(1))
    return t * 3 // 2 if m.group(2) else t

def bar_ticks(time):
    num, den = time
    return num * TPQ * 4 // den

def beat_ticks(time):
    num, den = time
    return TPQ * 3 // 2 if den == 8 and num % 3 == 0 else TPQ * 4 // den

def parse_melody(song):
    """-> list of bars, each a list of (midi pitch or None for a rest, ticks, tied-to-next)."""
    bars, dur = [], '4'
    for text in song['melody'].split('|'):
        bar = []
        for tok in text.split():
            tie = tok.endswith('~'); tok = tok.rstrip('~')
            name, _, d = tok.partition(':')
            dur = d or dur
            bar.append((None if name == 'r' else midi_of(name), ticks_of(dur), tie))
        bars.append(bar)
    # every bar must be full; the pickup bar must match the pickup length
    full = bar_ticks(song['time'])
    for i, bar in enumerate(bars):
        want = ticks_of(song['pickup']) if (i == 0 and song['pickup']) else full
        got = sum(t for _, t, _ in bar)
        assert got == want, f"{song['id']}: melody bar {i} lasts {got} ticks, expected {want}"
    return bars

# ---------------------------------------------------------------- chords
QUALITY = {'': (0, 4, 7), 'm': (0, 3, 7), '7': (0, 4, 10), 'm7': (0, 3, 10)}   # 7ths without the fifth

def chord_pcs(sym):
    m = re.fullmatch(r'([A-G])([#b]?)(m7|m|7|)', sym)
    assert m, f'bad chord {sym}'
    root = PC[m.group(1)] + ACC[m.group(2)]
    return root % 12, [(root + iv) % 12 for iv in QUALITY[m.group(3)]]

def voicing(pcs, lo=47, hi=55, centre=52):
    """Closed position of these pitch classes with the lowest note in [lo, hi], nearest the centre."""
    best = None
    for bottom in range(lo, hi + 1):
        if bottom % 12 not in pcs: continue
        notes = [bottom]
        for pc in pcs:
            if pc == bottom % 12: continue
            notes.append(bottom + (pc - bottom) % 12)
        notes.sort()
        if notes[-1] - notes[0] > 11: continue
        score = abs(sum(notes) / len(notes) - centre)
        if best is None or score < best[0]: best = (score, notes)
    return best[1]

def bass_of(root):
    """The root in the octave below the triads: C2 .. B2."""
    return 36 + root

def parse_chords(song):
    """-> list of bars, each a list of (symbol, beats)."""
    beats_per_bar = bar_ticks(song['time']) // beat_ticks(song['time'])
    bars = []
    for text in song['chords'].split('|'):
        items = [t.partition(':') for t in text.split()]
        fixed = sum(int(n) for _, _, n in items if n)
        free = [s for s, _, n in items if not n]
        share = (beats_per_bar - fixed) / len(free) if free else 0
        assert share == int(share), f"{song['id']}: chords '{text.strip()}' do not divide the bar"
        bar = [(s, int(n) if n else int(share)) for s, _, n in items]
        assert sum(b for _, b in bar) == beats_per_bar, f"{song['id']}: chords '{text.strip()}' do not fill the bar"
        bars.append(bar)
    return bars

def left_hand(song, chord_bars, start):
    """Notes (on, off, pitch) for the left hand, starting at tick `start` (after the pickup)."""
    beat, bar_len = beat_ticks(song['time']), bar_ticks(song['time'])
    out, gap = [], 10
    for i, bar in enumerate(chord_bars):
        t = start + i * bar_len
        for sym, n in bar:
            root, pcs = chord_pcs(sym)
            bass, triad = bass_of(root), voicing(pcs)
            if n == 1:                                   # one beat: root and triad together
                plan = [([bass] + triad, beat)]
            elif song['time'] == (4, 4) and n == 4:      # whole bar of 4/4: half-note root, half-note triad
                plan = [([bass], 2 * beat), (triad, 2 * beat)]
            else:                                        # root, then the triad on each other beat
                plan = [([bass], beat)] + [(triad, beat)] * (n - 1)
            for ps, d in plan:
                out += [(t, t + d - gap, p) for p in ps]
                t += d
    return out

def right_hand(mel_bars):
    out, t, held = [], 0, None
    for bar in mel_bars:
        for p, d, tie in bar:
            if held is not None:                         # continuing a tied note
                held = (held[0], t + d, p); t += d
                if not tie: out.append((held[0], held[1] - 10, p)); held = None
                continue
            if p is not None and tie: held = (t, t + d, p)
            elif p is not None: out.append((t, t + d - 10, p))
            t += d
    return out

# ---------------------------------------------------------------- MIDI file
KEY_SF = {('C', 'major'): 0, ('G', 'major'): 1, ('D', 'major'): 2, ('F', 'major'): -1, ('Bb', 'major'): -2,
          ('A', 'minor'): 0, ('E', 'minor'): 1, ('D', 'minor'): -1}

def vlq(v):
    out = [v & 0x7F]; v >>= 7
    while v: out.append((v & 0x7F) | 0x80); v >>= 7
    return bytes(reversed(out))

def track(evs):
    evs.sort(key=lambda e: (e[0], e[1][0] & 0xF0 != 0x80)); out, last = b'', 0   # note-offs before note-ons
    for t, msg in evs: out += vlq(t - last) + msg; last = t
    out += vlq(0) + b'\xff\x2f\x00'
    return b'MTrk' + struct.pack('>I', len(out)) + out

def name_ev(name):
    b = name.encode('utf-8')
    return (0, b'\xff\x03' + vlq(len(b)) + b)

def notes_track(ns, ch, name, vel):
    ev = [name_ev(name)]
    for a, b, p in ns: ev += [(a, bytes([0x90 | ch, p, vel])), (b, bytes([0x80 | ch, p, 0]))]
    return track(ev)

def write_midi(song, path, rh, lh):
    num, den = song['time']
    sf = KEY_SF[song['key']]
    mi = 1 if song['key'][1] == 'minor' else 0
    usq = 60_000_000 // song['tempo']
    meta = track([name_ev(song['title']),
                  (0, b'\xff\x58\x04' + bytes([num, den.bit_length() - 1, 24, 8])),      # time signature
                  (0, b'\xff\x59\x02' + struct.pack('bB', sf, mi)),                      # key signature
                  (0, b'\xff\x51\x03' + usq.to_bytes(3, 'big'))])                        # tempo
    with open(path, 'wb') as f:
        f.write(b'MThd' + struct.pack('>IHHH', 6, 1, 3, TPQ) + meta
                + notes_track(rh, 0, 'Right hand', 84) + notes_track(lh, 1, 'Left hand', 64))

# ---------------------------------------------------------------- LilyPond file
def ly_pitch(p_name):
    m = re.fullmatch(r'([A-G])([#b]?)(-?\d)', p_name)
    octave = int(m.group(3)) - 3
    return m.group(1).lower() + {'': '', '#': 'is', 'b': 'es'}[m.group(2)] + ("'" * octave if octave > 0 else ',' * -octave)

def ly_melody(song):
    out, dur = [], '4'
    for text in song['melody'].split('|'):
        toks = []
        for tok in text.split():
            tie = tok.endswith('~'); tok = tok.rstrip('~')
            name, _, d = tok.partition(':')
            dur = d or dur
            toks.append(('r' if name == 'r' else ly_pitch(name)) + dur + ('~' if tie else ''))
        out.append(' '.join(toks))
    return ' |\n    '.join(out) + ' \\bar "|."'

def ly_dur(ticks):
    for d in ('1', '2.', '2', '4.', '4', '8.', '8', '16'):
        if ticks_of(d) == ticks: return d
    raise ValueError(ticks)

def ly_chords(song, chord_bars):
    beat = beat_ticks(song['time'])
    out = [f"s{song['pickup']}"] if song['pickup'] else []
    for bar in chord_bars:
        items = []
        for sym, n in bar:
            m = re.fullmatch(r'([A-G])([#b]?)(m7|m|7|)', sym)
            root = m.group(1).lower() + {'': '', '#': 'is', 'b': 'es'}[m.group(2)]
            items.append(root + ly_dur(n * beat) + (':' + m.group(3) if m.group(3) else ''))
        out.append(' '.join(items))
    return ' |\n    '.join(out)

def write_ly(song, path, chord_bars):
    tonic, mode = song['key']
    tonic_ly = tonic[0].lower() + {'': '', '#': 'is', 'b': 'es'}[tonic[1:]]
    num, den = song['time']
    partial = f"  \\partial {song['pickup']}\n" if song['pickup'] else ''
    text = f'''\\version "2.24.0"
% Simple two-hand arrangement written for PianoFlow (tools/arrangements.py, which also writes the MIDI).
% The MIDI left hand plays these chords: the root on the first beat, then a closed triad.

\\header {{
  title = "{song['title']}"
  composer = "{song['composer']}"
  arranger = "Simple arrangement for PianoFlow"
  license = "Public Domain"
}}

melody = {{
  \\key {tonic_ly} \\{mode}
  \\time {num}/{den}
{partial}  \\tempo 4 = {song['tempo']}
    {ly_melody(song)}
}}

harmony = \\chordmode {{
    {ly_chords(song, chord_bars)}
}}

\\score {{
  <<
    \\new ChordNames \\harmony
    \\new Staff \\melody
  >>
  \\layout {{ }}
  \\midi {{ }}
}}
'''
    with open(path, 'w', encoding='utf-8') as f: f.write(text)

# ---------------------------------------------------------------- main
def build(song):
    mel = parse_melody(song)
    chords = parse_chords(song)
    n_full = len(mel) - (1 if song['pickup'] else 0)
    assert len(chords) == n_full, f"{song['id']}: {n_full} melody bars but {len(chords)} chord bars"
    start = ticks_of(song['pickup']) if song['pickup'] else 0
    rh, lh = right_hand(mel), left_hand(song, chords, start)
    os.makedirs(OUT, exist_ok=True)
    write_midi(song, os.path.join(OUT, song['id'] + '.mid'), rh, lh)
    write_ly(song, os.path.join(OUT, song['id'] + '.ly'), chords)
    print(f"{song['id']}: {n_full} bars, {len(rh)} melody notes, {len(lh)} left-hand notes, "
          f"melody {min(p for *_, p in rh)}-{max(p for *_, p in rh)}, left hand {min(p for *_, p in lh)}-{max(p for *_, p in lh)}")

if __name__ == '__main__':
    want = set(sys.argv[1:])
    for s in SONGS:
        if not want or s['id'] in want: build(s)
