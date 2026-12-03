\version "2.24.0"
% Simple two-hand arrangement written for PianoFlow (tools/arrangements.py, which also writes the MIDI).
% The MIDI left hand plays these chords: the root on the first beat, then a closed triad.

\header {
  title = "Happy Birthday to You"
  composer = "Patty and Mildred Hill"
  arranger = "Simple arrangement for PianoFlow"
  license = "Public Domain"
}

melody = {
  \key c \major
  \time 3/4
  \partial 4
  \tempo 4 = 100
    g'8. g'16 |
    a'4 g'4 c''4 |
    b'2 g'8. g'16 |
    a'4 g'4 d''4 |
    c''2 g'8. g'16 |
    g''4 e''4 c''4 |
    b'4 a'4 f''8. f''16 |
    e''4 c''4 d''4 |
    c''2. \bar "|."
}

harmony = \chordmode {
    s4 |
    c2. |
    g2.:7 |
    g2.:7 |
    c2. |
    c2. |
    f2. |
    c2 g4:7 |
    c2.
}

\score {
  <<
    \new ChordNames \harmony
    \new Staff \melody
  >>
  \layout { }
  \midi { }
}
