\version "2.24.0"
% Simple two-hand arrangement written for PianoFlow (tools/arrangements.py, which also writes the MIDI).
% The MIDI left hand plays these chords: the root on the first beat, then a closed triad.

\header {
  title = "Frère Jacques"
  composer = "Traditional"
  arranger = "Simple arrangement for PianoFlow"
  license = "Public Domain"
}

melody = {
  \key c \major
  \time 4/4
  \tempo 4 = 100
    c''4 d''4 e''4 c''4 |
    c''4 d''4 e''4 c''4 |
    e''4 f''4 g''2 |
    e''4 f''4 g''2 |
    g''8 a''8 g''8 f''8 e''4 c''4 |
    g''8 a''8 g''8 f''8 e''4 c''4 |
    c''4 g'4 c''2 |
    c''4 g'4 c''2 \bar "|."
}

harmony = \chordmode {
    c1 |
    c1 |
    c1 |
    c1 |
    c1 |
    c1 |
    c1 |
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
