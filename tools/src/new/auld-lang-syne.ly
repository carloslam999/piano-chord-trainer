\version "2.24.0"
% Simple two-hand arrangement written for PianoFlow (tools/arrangements.py, which also writes the MIDI).
% The MIDI left hand plays these chords: the root on the first beat, then a closed triad.

\header {
  title = "Auld Lang Syne"
  composer = "Traditional"
  arranger = "Simple arrangement for PianoFlow"
  license = "Public Domain"
}

melody = {
  \key f \major
  \time 4/4
  \partial 4
  \tempo 4 = 84
    c'4 |
    f'4. f'8 f'4 a'4 |
    g'4. f'8 g'4 a'4 |
    f'4. f'8 a'4 c''4 |
    d''2. d''4 |
    c''4. a'8 a'4 f'4 |
    g'4. f'8 g'4 a'4 |
    f'4. d'8 d'4 c'4 |
    f'2. d''4 |
    c''4. a'8 a'4 f'4 |
    g'4. f'8 g'4 d''4 |
    c''4. a'8 a'4 c''4 |
    d''2. d''4 |
    c''4. a'8 a'4 f'4 |
    g'4. f'8 g'4 a'4 |
    f'4. d'8 d'4 c'4 |
    f'1 \bar "|."
}

harmony = \chordmode {
    s4 |
    f1 |
    c1 |
    f1 |
    bes1 |
    f1 |
    c1 |
    bes2 c2:7 |
    f1 |
    f1 |
    c1 |
    f1 |
    bes1 |
    f1 |
    c1 |
    bes2 c2:7 |
    f1
}

\score {
  <<
    \new ChordNames \harmony
    \new Staff \melody
  >>
  \layout { }
  \midi { }
}
