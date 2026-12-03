\version "2.24.0"
% Simple two-hand arrangement written for PianoFlow (tools/arrangements.py, which also writes the MIDI).
% The MIDI left hand plays these chords: the root on the first beat, then a closed triad.

\header {
  title = "Jingle Bells"
  composer = "James Lord Pierpont"
  arranger = "Simple arrangement for PianoFlow"
  license = "Public Domain"
}

melody = {
  \key c \major
  \time 4/4
  \tempo 4 = 116
    g'4 e''4 d''4 c''4 |
    g'2. g'8 g'8 |
    g'4 e''4 d''4 c''4 |
    a'1 |
    a'4 f''4 e''4 d''4 |
    b'1 |
    g''4 g''4 f''4 d''4 |
    e''1 |
    g'4 e''4 d''4 c''4 |
    g'1 |
    g'4 e''4 d''4 c''4 |
    a'2. a'4 |
    a'4 f''4 e''4 d''4 |
    g''4 g''4 g''4 g''4 |
    a''4 g''4 f''4 d''4 |
    c''1 |
    e''4 e''4 e''2 |
    e''4 e''4 e''2 |
    e''4 g''4 c''4. d''8 |
    e''1 |
    f''4 f''4 f''4. f''8 |
    f''4 e''4 e''4 e''8 e''8 |
    e''4 d''4 d''4 e''4 |
    d''2 g''2 |
    e''4 e''4 e''2 |
    e''4 e''4 e''2 |
    e''4 g''4 c''4. d''8 |
    e''1 |
    f''4 f''4 f''4 f''4 |
    f''4 e''4 e''4 e''8 e''8 |
    g''4 g''4 f''4 d''4 |
    c''1 \bar "|."
}

harmony = \chordmode {
    c1 |
    c1 |
    c1 |
    f1 |
    f1 |
    g1 |
    g1:7 |
    c1 |
    c1 |
    c1 |
    c1 |
    f1 |
    f1 |
    c1 |
    g1:7 |
    c1 |
    c1 |
    c1 |
    c1 |
    c1 |
    f1 |
    c1 |
    g1:7 |
    g1:7 |
    c1 |
    c1 |
    c1 |
    c1 |
    f1 |
    c1 |
    g1:7 |
    c1
}

\score {
  <<
    \new ChordNames \harmony
    \new Staff \melody
  >>
  \layout { }
  \midi { }
}
