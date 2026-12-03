\version "2.24.0"
% Simple two-hand arrangement written for PianoFlow (tools/arrangements.py, which also writes the MIDI).
% The MIDI left hand plays these chords: the root on the first beat, then a closed triad.

\header {
  title = "Twinkle, Twinkle, Little Star"
  composer = "Traditional"
  arranger = "Simple arrangement for PianoFlow"
  license = "Public Domain"
}

melody = {
  \key c \major
  \time 4/4
  \tempo 4 = 100
    c'4 c'4 g'4 g'4 |
    a'4 a'4 g'2 |
    f'4 f'4 e'4 e'4 |
    d'4 d'4 c'2 |
    g'4 g'4 f'4 f'4 |
    e'4 e'4 d'2 |
    g'4 g'4 f'4 f'4 |
    e'4 e'4 d'2 |
    c'4 c'4 g'4 g'4 |
    a'4 a'4 g'2 |
    f'4 f'4 e'4 e'4 |
    d'4 d'4 c'2 \bar "|."
}

harmony = \chordmode {
    c1 |
    f2 c2 |
    f2 c2 |
    g2 c2 |
    c2 f2 |
    c2 g2 |
    c2 f2 |
    c2 g2 |
    c1 |
    f2 c2 |
    f2 c2 |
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
