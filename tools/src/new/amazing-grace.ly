\version "2.24.0"
% Simple two-hand arrangement written for PianoFlow (tools/arrangements.py, which also writes the MIDI).
% The MIDI left hand plays these chords: the root on the first beat, then a closed triad.

\header {
  title = "Amazing Grace"
  composer = "Traditional"
  arranger = "Simple arrangement for PianoFlow"
  license = "Public Domain"
}

melody = {
  \key g \major
  \time 3/4
  \partial 4
  \tempo 4 = 80
    d'4 |
    g'2 b'8 g'8 |
    b'2 a'4 |
    g'2 e'4 |
    d'2 d'4 |
    g'2 b'8 g'8 |
    b'2 a'4 |
    d''2 b'4 |
    d''4. b'8 d''8 b'8 |
    g'2 d'4 |
    e'4. g'8 g'8 e'8 |
    d'2 d'4 |
    g'2 b'8 g'8 |
    b'2 a'4 |
    g'2. \bar "|."
}

harmony = \chordmode {
    s4 |
    g2. |
    g2. |
    c2. |
    g2. |
    g2. |
    g2. |
    d2. |
    g2. |
    g2. |
    c2. |
    g2. |
    g2. |
    d2.:7 |
    g2.
}

\score {
  <<
    \new ChordNames \harmony
    \new Staff \melody
  >>
  \layout { }
  \midi { }
}
