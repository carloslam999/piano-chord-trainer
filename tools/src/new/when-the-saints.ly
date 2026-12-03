\version "2.24.0"
% Simple two-hand arrangement written for PianoFlow (tools/arrangements.py, which also writes the MIDI).
% The MIDI left hand plays these chords: the root on the first beat, then a closed triad.

\header {
  title = "When the Saints Go Marching In"
  composer = "Traditional"
  arranger = "Simple arrangement for PianoFlow"
  license = "Public Domain"
}

melody = {
  \key c \major
  \time 4/4
  \partial 2.
  \tempo 4 = 120
    c'4 e'4 f'4 |
    g'1 |
    r4 c'4 e'4 f'4 |
    g'1 |
    r4 c'4 e'4 f'4 |
    g'2 e'2 |
    c'2 e'2 |
    d'1 |
    r4 e'4 e'4 d'4 |
    c'2. c'4 |
    e'2 g'4 g'4 |
    g'4 f'2. |
    r2 e'4 f'4 |
    g'2 e'2 |
    c'2 d'2 |
    c'1 \bar "|."
}

harmony = \chordmode {
    s2. |
    c1 |
    c1 |
    c1 |
    c1 |
    c1 |
    c1 |
    g1:7 |
    g1:7 |
    c1 |
    c1 |
    f1 |
    f2 c2 |
    c1 |
    c2 g2:7 |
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
