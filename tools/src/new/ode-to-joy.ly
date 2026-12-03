\version "2.24.0"
% Simple two-hand arrangement written for PianoFlow (tools/arrangements.py, which also writes the MIDI).
% The MIDI left hand plays these chords: the root on the first beat, then a closed triad.

\header {
  title = "Ode to Joy"
  composer = "Ludwig van Beethoven"
  arranger = "Simple arrangement for PianoFlow"
  license = "Public Domain"
}

melody = {
  \key c \major
  \time 4/4
  \tempo 4 = 108
    e''4 e''4 f''4 g''4 |
    g''4 f''4 e''4 d''4 |
    c''4 c''4 d''4 e''4 |
    e''4. d''8 d''2 |
    e''4 e''4 f''4 g''4 |
    g''4 f''4 e''4 d''4 |
    c''4 c''4 d''4 e''4 |
    d''4. c''8 c''2 |
    d''4 d''4 e''4 c''4 |
    d''4 e''8 f''8 e''4 c''4 |
    d''4 e''8 f''8 e''4 d''4 |
    c''4 d''4 g'2 |
    e''4 e''4 f''4 g''4 |
    g''4 f''4 e''4 d''4 |
    c''4 c''4 d''4 e''4 |
    d''4. c''8 c''2 \bar "|."
}

harmony = \chordmode {
    c1 |
    g1 |
    c1 |
    c2 g2 |
    c1 |
    g1 |
    c1 |
    g2 c2 |
    g2 c2 |
    g2 c2 |
    g2 c2 |
    c2 g2 |
    c1 |
    g1 |
    c1 |
    g2 c2
}

\score {
  <<
    \new ChordNames \harmony
    \new Staff \melody
  >>
  \layout { }
  \midi { }
}
