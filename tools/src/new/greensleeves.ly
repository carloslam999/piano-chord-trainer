\version "2.24.0"
% Simple two-hand arrangement written for PianoFlow (tools/arrangements.py, which also writes the MIDI).
% The MIDI left hand plays these chords: the root on the first beat, then a closed triad.

\header {
  title = "Greensleeves"
  composer = "Traditional"
  arranger = "Simple arrangement for PianoFlow"
  license = "Public Domain"
}

melody = {
  \key a \minor
  \time 6/8
  \partial 8
  \tempo 4 = 120
    a'8 |
    c''4 d''8 e''8. f''16 e''8 |
    d''4 b'8 g'8. a'16 b'8 |
    c''4 a'8 a'8. gis'16 a'8 |
    b'4 gis'8 e'4 a'8 |
    c''4 d''8 e''8. f''16 e''8 |
    d''4 b'8 g'8. a'16 b'8 |
    c''8. b'16 a'8 gis'8. fis'16 gis'8 |
    a'2. |
    g''4. g''8. fis''16 e''8 |
    d''4 b'8 g'8. a'16 b'8 |
    c''4 a'8 a'8. gis'16 a'8 |
    b'4 gis'8 e'4. |
    g''4. g''8. fis''16 e''8 |
    d''4 b'8 g'8. a'16 b'8 |
    c''8. b'16 a'8 gis'8. fis'16 gis'8 |
    a'2. \bar "|."
}

harmony = \chordmode {
    s8 |
    a2.:m |
    g2. |
    a2.:m |
    e2. |
    a2.:m |
    g2. |
    a4.:m e4. |
    a2.:m |
    c2. |
    g2. |
    a2.:m |
    e2. |
    c2. |
    g2. |
    a4.:m e4. |
    a2.:m
}

\score {
  <<
    \new ChordNames \harmony
    \new Staff \melody
  >>
  \layout { }
  \midi { }
}
