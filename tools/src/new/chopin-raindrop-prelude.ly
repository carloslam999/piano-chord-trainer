\version "2.18.2"

                    %                 "PRELUDE Op28 No15"
                    %                 by Frederic Chopin
                    %
                    %    Please see "header.ly" for more information

%#(set-default-paper-size "letter")

\include "english.ly"
\header {
                                % LILYPOND HEADERS
    %head =  "0.08 (12 Aug 2004)" 

    %%    dedication = "Dedication"
    title = "Prelude"
    subtitle = "`Raindrop'"
    %%    subsubtitle = "Subsubtitle"

    composer = "Frederic Chopin (1810-1849)"
    opus = "Op.28, No.15"

                                % LILYPOND FOOTERS


                                % MUTOPIA HEADERS
    mutopiatitle = "Prelude: Op. 28, No. 15"
    mutopiacomposer = "ChopinFF"
    mutopiaopus = "Op. 28"
    mutopiainstrument = "Piano"
    date = "1838/39"
    source = "Edition Peters"
    style = "Romantic"
    enteredby = "Magnus Lewis-Smith"
    maintainer = "Magnus Lewis-Smith"
    maintainerEmail = "mlewissmith@users.sourceforge.net"
    maintainerWeb = "http://magware.sourceforge.net/"
    license = "Public Domain"
    lastupdated = "2015/01/15"  %Update to LilyPond v2.18.2 (Javier Ruiz-Alma)

 footer = "Mutopia-2015/01/16-471"
 copyright =  \markup { \override #'(baseline-skip . 0 ) \right-column { \sans \bold \with-url #"http://www.MutopiaProject.org" { \abs-fontsize #9  "Mutopia " \concat { \abs-fontsize #12 \with-color #white \char ##x01C0 \abs-fontsize #9 "Project " } } } \override #'(baseline-skip . 0 ) \center-column { \abs-fontsize #11.9 \with-color #grey \bold { \char ##x01C0 \char ##x01C0 } } \override #'(baseline-skip . 0 ) \column { \abs-fontsize #8 \sans \concat { " Typeset using " \with-url #"http://www.lilypond.org" "LilyPond" " by " \maintainer " " \char ##x2014 " " \footer } \concat { \concat { \abs-fontsize #8 \sans{ " Placed in the " \with-url #"http://creativecommons.org/licenses/publicdomain" "public domain" " by the typesetter " \char ##x2014 " free to distribute, modify, and perform" } } \abs-fontsize #13 \with-color #white \char ##x01C0 } } }
 tagline = ##f
}


\paper {
    top-margin = 8 \mm
    bottom-margin = 10 \mm
    top-markup-spacing.basic-distance = #6
    markup-system-spacing.basic-distance = #8 %distance from header/title to 1st system
    top-system-spacing.basic-distance = #10 %dist. from top margin to system (no titles)
    system-system-spacing.basic-distance = #20  %fixed distance between systems
}



%{
BUGLIST
*	http: 
*	category:  projects/lily
*	group:     sources/lily/chopin_prelude_op28_no15


FEATURE REQUEST
*	http: 
*	category:  projects/lily
*	group:     sources/lily/chopin_prelude_op28_no15

LINKS
*       http: 
*	http: 
*	http: 
*	http: 
*	http: 
%}


\include "defs.ly"

\include "sec1.ly"
\include "sec2.ly"
\include "sec3.ly"

playRH =  {
                                % section 1
    <<
        \sIrh
        \sIdyn
    >>
    \bar "||"
                                % section 2
    <<
        \sIIrh
        \sIIdyn
    >>
    \bar "||"
                                % section 3
    <<
        \sIIIrh
        \sIIIdyn
    >>
    \bar "|."
}


playLH =  {
                                % section 1
    <<
        \sIlh
        \sIsustain
    >>
    \bar "||"

                                % section 2
    <<
        \sIIlh
        \sIIsustain
    >>
    \bar "||"

                                % section 3
    <<
        \sIIIlh
        \sIIIsustain
    >>
    \bar "|."
}

playNull =  {
     \sInull
     \sIInull
     \sIIInull
}

scoreAll =  {
    \new PianoStaff {
                                % setup instrument
        \set PianoStaff.midiInstrument = "acoustic grand"

                                % PLAY!
        <<
            \context Staff = "rh" {
                                % setup dynamics
                \override Staff.TextScript.staff-padding = #3
                \override Staff.DynamicLineSpanner.staff-padding = #3  % (forced-distance - 6) / 2
                \accidentalStyle Score.modern-cautionary

                                % PLAY RH!
                <<
                    \playRH
                    \playNull
                >>
            }
            \context Staff = "lh" {
                                % setup pedals
                \set Staff.pedalSustainStyle = #'bracket
                \accidentalStyle Score.modern-cautionary

                                % setup dynamics
                \override Staff.TextScript.staff-padding = #3
                \override Staff.DynamicLineSpanner.staff-padding = #3  % (forced-distance - 6) / 2

                                % PLAY LH!
                <<
                    \playLH
                    \playNull
                >>
            }
        >>
    }
}

%%%
%%% MAIN PAPER / MIDI
%%%
\score
{
     { \scoreAll }
    \layout {
        \context {
            \PianoStaff
            \override StaffGrouper.staff-staff-spacing.minimum-distance = #12.2
        }

    }
    \midi {
        \tempo 4 = 80
        %% Remove the dynamics from the midi output
        \context {
            \Voice
            \remove "Dynamic_performer"
        }
    }
}