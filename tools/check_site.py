# Sanity-check built song files: python3 tools/check_site.py <built site folder> [id ...]
# Every chord must have its notes listed, chords must fill each bar exactly, and bars must be contiguous.
import json, sys, glob, os
site, ids = sys.argv[1], sys.argv[2:]
dec = json.JSONDecoder(); bad = 0
files = [f'{site}/songs/{i}.js' for i in ids] if ids else sorted(glob.glob(f'{site}/songs/*.js'))
for f in files:
    s = open(f, encoding='utf-8').read(); a, j = dec.raw_decode(s, s.index('{'))
    try: ch, _ = dec.raw_decode(s, s.index('{', s.index('chords:', j)))
    except ValueError: print('skip', os.path.basename(f)[:-3], '(hand-made chord format)'); continue
    D = a['data']; errs = []
    pos = D['bars'][0]['start']
    for b in D['bars']:
        if abs(b['start'] - pos) > 1e-3: errs.append(f"bar {b['n']} starts at {b['start']}, expected {pos}")
        pos = b['start'] + b['len']
        tot = 0
        for c in b['chords']:
            if c[0] != 'N.C.' and c[0].split('/')[0] not in ch: errs.append(f"bar {b['n']}: no notes for chord {c[0]}")
            if abs(c[2] - tot) > 1e-3: errs.append(f"bar {b['n']}: chord {c[0]} starts at {c[2]}, expected {tot}")
            tot = c[2] + c[3]
        if abs(tot - b['len']) > 1e-3: errs.append(f"bar {b['n']}: chords cover {tot} of {b['len']}")
    nn = len(D.get('rh', [])) + len(D.get('lh', []))
    if not nn: errs.append('no notes')
    if not a.get('data', {}).get('fact'): errs.append('no fun fact')
    print(('OK  ' if not errs else 'BAD ') + os.path.basename(f)[:-3], f"{len(D['bars'])} bars, {nn} notes, {len(ch)} chord shapes")
    for e in errs[:8]: print('    ', e)
    bad += bool(errs)
sys.exit(1 if bad else 0)
