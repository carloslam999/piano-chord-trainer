\version "2.24.0"
% Simple two-hand arrangement written for PianoFlow (tools/arrangements.py, which also writes the MIDI).
% The MIDI left hand plays these chords: the root on the first beat, then a closed triad.

\header {
  title = "Brahms' Lullaby"
  composer = "Johannes Brahms"
  arranger = "Simple arrangement for PianoFlow"
  license = "Public Domain"
}

melody = {
  \key c \major
  \time 3/4
  \partial 4
  \tempo 4 = 72
    e'8 e'8 |
    g'4. e'8 e'4 |
    g'4 r4 e'8 g'8 |
    c''4 b'4. a'8 |
    a'4 g'4 d'8 e'8 |
    f'4 d'4 d'8 e'8 |
    f'4 r4 d'8 f'8 |
    b'8 a'8 g'4 b'4 |
    c''4 r4 c'8 c'8 |
    c''2 a'8 f'8 |
    g'2 e'8 c'8 |
    f'4 g'4 a'4 |
    g'2 c'8 c'8 |
    c''2 a'8 f'8 |
    g'2 e'8 c'8 |
    f'4 e'4 d'4 |
    c'2. \bar "|."
}

harmony = \chordmode {
    s4 |
    c2. |
    c2. |
    g2.:7 |
    g2.:7 |
    g2.:7 |
    g2.:7 |
    g2.:7 |
    c2. |
    f2. |
    c2. |
    g2.:7 |
    c2. |
    f2. |
    c2. |
    g2.:7 |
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
