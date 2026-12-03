\version "2.24.0"
% Simple two-hand arrangement written for PianoFlow (tools/arrangements.py, which also writes the MIDI).
% The MIDI left hand plays these chords: the root on the first beat, then a closed triad.

\header {
  title = "Mary Had a Little Lamb"
  composer = "Lowell Mason"
  arranger = "Simple arrangement for PianoFlow"
  license = "Public Domain"
}

melody = {
  \key c \major
  \time 4/4
  \tempo 4 = 100
    e'4 d'4 c'4 d'4 |
    e'4 e'4 e'2 |
    d'4 d'4 d'2 |
    e'4 g'4 g'2 |
    e'4 d'4 c'4 d'4 |
    e'4 e'4 e'4 e'4 |
    d'4 d'4 e'4 d'4 |
    c'1 \bar "|."
}

harmony = \chordmode {
    c1 |
    c1 |
    g1 |
    c1 |
    c1 |
    c1 |
    g1 |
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
