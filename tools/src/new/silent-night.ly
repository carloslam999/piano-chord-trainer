\version "2.24.0"
% Simple two-hand arrangement written for PianoFlow (tools/arrangements.py, which also writes the MIDI).
% The MIDI left hand plays these chords: the root on the first beat, then a closed triad.

\header {
  title = "Silent Night"
  composer = "Franz Xaver Gruber"
  arranger = "Simple arrangement for PianoFlow"
  license = "Public Domain"
}

melody = {
  \key c \major
  \time 3/4
  \tempo 4 = 76
    g'4. a'8 g'4 |
    e'2. |
    g'4. a'8 g'4 |
    e'2. |
    d''2 d''4 |
    b'2. |
    c''2 c''4 |
    g'2. |
    a'2 a'4 |
    c''4. b'8 a'4 |
    g'4. a'8 g'4 |
    e'2. |
    a'2 a'4 |
    c''4. b'8 a'4 |
    g'4. a'8 g'4 |
    e'2. |
    d''2 d''4 |
    f''4. d''8 b'4 |
    c''2. |
    e''2. |
    c''4 g'4 e'4 |
    g'4. f'8 d'4 |
    c'2.~ |
    c'2. \bar "|."
}

harmony = \chordmode {
    c2. |
    c2. |
    c2. |
    c2. |
    g2.:7 |
    g2.:7 |
    c2. |
    c2. |
    f2. |
    f2. |
    c2. |
    c2. |
    f2. |
    f2. |
    c2. |
    c2. |
    g2.:7 |
    g2.:7 |
    c2. |
    c2. |
    c2. |
    g2.:7 |
    c2. |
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
