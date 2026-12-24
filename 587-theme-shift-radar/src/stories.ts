import type { StoryCase } from './types';

export const STORY_CASES: StoryCase[] = [
  {
    id: 'solo-trophy',
    title: 'The Solo Trophy',
    protagonist: 'Maya Lin',
    role: 'Robotics Team Captain',
    initialBelief: '“Winning is everything.”',
    chapters: [
      {
        chapterNumber: 1,
        act: 1,
        actTitle: 'Belief Tested',
        title: 'The Qualifier',
        context: 'Before regionals, Maya locks herself in the lab to guarantee her robot takes first place.',
        radarDepth: 0.34,
        shiftLabel: 'Solo Control',
        excerpts: [
          {
            id: 'c1-q1',
            text: '“Second place is just a polite word for invisible,” Maya muttered, rewriting Leo’s drivetrain code herself at midnight so nothing could slow her down.',
            isTurningPoint: true,
            tag: 'Turning Point · Belief Established',
            feedback:
              'Pinned! This quote reveals Maya’s core belief: she equates winning with total solo control and distrusts her teammate.'
          },
          {
            id: 'c1-q2',
            text: 'The gymnasium smelled of solder and ozone as fourteen regional robotics teams wheeled their aluminum frames onto the tape-marked arena floor.',
            isTurningPoint: false,
            tag: 'Setting Detail',
            feedback:
              'That sets the scene vividly, but it doesn’t reveal Maya’s belief about winning. Look for a quote showing her mindset.'
          },
          {
            id: 'c1-q3',
            text: 'Maya clipped her laminated captain’s badge to her hoodie and checked the battery voltage meter twice before the opening buzzer.',
            isTurningPoint: false,
            tag: 'Routine Action',
            feedback:
              'That’s a surface plot action—not a belief statement. Look for where Maya reveals what she thinks victory requires.'
          }
        ]
      },
      {
        chapterNumber: 2,
        act: 1,
        actTitle: 'Belief Tested',
        title: 'The Sideline',
        context: 'During timed drills, a nervous teammate fumbles the intake mechanism and Maya makes a sharp call.',
        radarDepth: 0.46,
        shiftLabel: 'First Crack',
        excerpts: [
          {
            id: 'c2-q1',
            text: 'The scoreboard flickered from 42 to 48 when the autonomous arm dropped two foam cubes into the upper scoring bin.',
            isTurningPoint: false,
            tag: 'Scoreboard Detail',
            feedback:
              'That tracks match points rather than Maya’s internal arc. Look for a moment where her belief creates tension.'
          },
          {
            id: 'c2-q2',
            text: '“If you can’t run the intake under three seconds, sit out,” Maya snapped—yet the silence that followed felt heavier than any trophy.',
            isTurningPoint: true,
            tag: 'Turning Point · Belief Tested',
            feedback:
              'Pinned! Maya enforces her “win at all costs” rule, but the heavy silence signals the first crack in her certainty.'
          },
          {
            id: 'c2-q3',
            text: 'Coach Alvarez blew his whistle and reminded every pit crew to clear spare wrenches off the tables before afternoon inspection.',
            isTurningPoint: false,
            tag: 'Plot Detail',
            feedback:
              'That’s a routine coaching reminder. Look for the quote where Maya’s mindset clashes with how she treats her team.'
          }
        ]
      },
      {
        chapterNumber: 3,
        act: 2,
        actTitle: 'Belief Fractured',
        title: 'The Overheat',
        context: 'In the semifinals, Maya’s solo-wired speed shortcut pushes the robot past its thermal limit.',
        radarDepth: 0.58,
        shiftLabel: 'Costly Failure',
        excerpts: [
          {
            id: 'c3-q1',
            text: 'Sparks popped from the left wheel housing, and the referee raised a red penalty flag from the corner of the arena.',
            isTurningPoint: false,
            tag: 'Plot Event',
            feedback:
              'That describes the mechanical mishap itself, not Maya’s shifting perspective. Look for how she interprets the failure.'
          },
          {
            id: 'c3-q2',
            text: 'The crowd in the bleachers stood up for a better view as volunteers swept loose nylon gears off the foam tiles.',
            isTurningPoint: false,
            tag: 'Crowd Reaction',
            feedback:
              'That’s an external observation of the crowd. Look for Maya confronting the cost of working alone.'
          },
          {
            id: 'c3-q3',
            text: 'Staring at the scorched motor she had wired alone, Maya realized her shortcut hadn’t protected the win—it had cost them the whole match.',
            isTurningPoint: true,
            tag: 'Turning Point · Belief Fractured',
            feedback:
              'Pinned! Disqualification shatters Maya’s illusion that solo control guarantees victory.'
          }
        ]
      },
      {
        chapterNumber: 4,
        act: 2,
        actTitle: 'Belief Fractured',
        title: 'The Empty Pit',
        context: 'After the disqualification, the rest of the team packs up quietly while Maya sits alone at the workbench.',
        radarDepth: 0.70,
        shiftLabel: 'Hollow Medals',
        excerpts: [
          {
            id: 'c4-q1',
            text: '“I won three medals last year,” Maya whispered to the empty workbench, “and I don’t have a single person left to celebrate with.”',
            isTurningPoint: true,
            tag: 'Turning Point · Reckoning',
            feedback:
              'Pinned! Maya’s old belief fully fractures as she confronts the isolation left behind by chasing solo trophies.'
          },
          {
            id: 'c4-q2',
            text: 'She packed the hex wrenches into the blue toolbox and zipped the team banner into its canvas carrying tube.',
            isTurningPoint: false,
            tag: 'Physical Action',
            feedback:
              'That’s just packing up gear. Look for the emotional turning point where Maya questions what her medals are worth.'
          },
          {
            id: 'c4-q3',
            text: 'Rain tapped steadily against the high gymnasium windows while the custodial staff stacked folding chairs along the wall.',
            isTurningPoint: false,
            tag: 'Mood Detail',
            feedback:
              'That builds a quiet mood, not a shift in theme. Look for Maya naming what she sacrificed for victory.'
          }
        ]
      },
      {
        chapterNumber: 5,
        act: 3,
        actTitle: 'Belief Transformed',
        title: 'Shared Blueprint',
        context: 'Before the consolation bracket, Maya invites Leo back to the workbench and hands over the controller.',
        radarDepth: 0.82,
        shiftLabel: 'Shared Trust',
        excerpts: [
          {
            id: 'c5-q1',
            text: 'Leo spread the graph-paper schematics across the table and circled two aluminum brackets with a red marker.',
            isTurningPoint: false,
            tag: 'Teammate Action',
            feedback:
              'That shows Leo helping, but we are tracking Maya’s transformation. Look for Maya actively changing her approach.'
          },
          {
            id: 'c5-q2',
            text: 'Maya slid the controller across the table to Leo. “Your intake is steadier than mine—teach me how you balanced the torque.”',
            isTurningPoint: true,
            tag: 'Turning Point · New Mindset',
            feedback:
              'Pinned! Asking to learn from the teammate she once benched marks the start of Maya’s transformed belief.'
          },
          {
            id: 'c5-q3',
            text: 'The practice bot completed three clean laps around the orange cones without clipping a single boundary line.',
            isTurningPoint: false,
            tag: 'Practice Result',
            feedback:
              'That’s a test-run result, not a belief shift. Look for Maya demonstrating trust and humility.'
          }
        ]
      },
      {
        chapterNumber: 6,
        act: 3,
        actTitle: 'Belief Transformed',
        title: 'Beyond the Podium',
        context: 'In the final round, Leo executes a clutch maneuver and the team finishes just shy of first place.',
        radarDepth: 0.94,
        shiftLabel: 'True Victory',
        excerpts: [
          {
            id: 'c6-q1',
            text: 'The announcer read the final rankings over the loudspeaker while photographers lined up beside the velvet-draped stage.',
            isTurningPoint: false,
            tag: 'Event Staging',
            feedback:
              'That’s ceremony staging. Look for the closing insight that crystallizes Maya’s full three-act transformation.'
          },
          {
            id: 'c6-q2',
            text: 'Their robot finished with 94 points, beating their earlier regional qualifying record by eleven points.',
            isTurningPoint: false,
            tag: 'Score Update',
            feedback:
              'That only reports the score. Look for the quote that shows how Maya now defines a real win.'
          },
          {
            id: 'c6-q3',
            text: 'They took second place, yet as Maya cheered louder for Leo’s clutch save than she ever had for gold, she knew this was the first real win of her season.',
            isTurningPoint: true,
            tag: 'Turning Point · Theme Transformed',
            feedback:
              'Pinned! Maya completes her arc—redefining victory from solo trophies to shared growth and integrity.'
          }
        ]
      }
    ],
    themeCandidates: [
      {
        id: 't1-ch1',
        statement: 'Winning at all costs is the only way a dedicated leader can earn respect.',
        isCorrect: false,
        scopeLabel: 'Act I Only',
        feedback:
          'This only reflects Maya’s Chapter 1 mindset before her belief was fractured and transformed across Acts II and III.'
      },
      {
        id: 't1-cliche',
        statement: 'Having friends on a robotics team is always nice.',
        isCorrect: false,
        scopeLabel: 'Too Vague',
        feedback:
          'Too broad and surface-level. A nuanced theme captures the specific tension between solo trophies and shared growth.'
      },
      {
        id: 't1-act2',
        statement: 'Competition is harmful and always leads to failure and isolation.',
        isCorrect: false,
        scopeLabel: 'Act II Only',
        feedback:
          'This captures only Act II’s setback. By Act III, Maya still competes—she transforms what winning means.'
      },
      {
        id: 't1-nuanced',
        statement:
          'True victory is measured not by solo trophies, but by the integrity and shared growth forged with others.',
        isCorrect: true,
        scopeLabel: 'Full 3-Act Arc',
        feedback:
          'Mastered! This nuanced statement accounts for Maya’s fierce drive in Act I, her reckoning in Act II, and her redefined victory in Act III.'
      }
    ]
  },
  {
    id: 'quietest-mic',
    title: 'The Quietest Mic',
    protagonist: 'Devon Park',
    role: 'Varsity Debate Anchor',
    initialBelief: '“The loudest voice wins the room.”',
    chapters: [
      {
        chapterNumber: 1,
        act: 1,
        actTitle: 'Belief Tested',
        title: 'Opening Volume',
        context: 'Devon dominates the first invitational round by speaking faster and louder than every opponent.',
        radarDepth: 0.34,
        shiftLabel: 'Loudest Wins',
        excerpts: [
          {
            id: 'd1-q1',
            text: '“If you leave them room to breathe, you lose the floor,” Devon told his partner, tapping the lectern to drown out the rebuttal clock.',
            isTurningPoint: true,
            tag: 'Turning Point · Belief Established',
            feedback:
              'Pinned! Devon’s core belief is clear: he equates persuasion with volume and dominance over the room.'
          },
          {
            id: 'd1-q2',
            text: 'Three legal pads and a digital stopwatch sat neatly beside the microphone on the mahogany debate table.',
            isTurningPoint: false,
            tag: 'Setting Detail',
            feedback:
              'That describes props on the table. Look for a quote exposing Devon’s belief about how debates are won.'
          },
          {
            id: 'd1-q3',
            text: 'The timekeeper flipped the yellow two-minute warning card toward the front row of spectators.',
            isTurningPoint: false,
            tag: 'Procedural Detail',
            feedback:
              'That’s a routine timing cue. Look for Devon stating his philosophy of argument.'
          }
        ]
      },
      {
        chapterNumber: 2,
        act: 1,
        actTitle: 'Belief Tested',
        title: 'The Margin Note',
        context: 'Devon wins the round, but a judge’s ballot comment catches him off guard.',
        radarDepth: 0.46,
        shiftLabel: 'Missed Point',
        excerpts: [
          {
            id: 'd2-q1',
            text: 'Ballot envelopes were sorted into alphabetical trays outside the auditorium doors after lunch.',
            isTurningPoint: false,
            tag: 'Plot Detail',
            feedback:
              'That’s event logistics. Look for the moment that challenges Devon’s assumption about speaking loudly.'
          },
          {
            id: 'd2-q2',
            text: 'Devon frowned at the judge’s red-ink note: “Commanding delivery, yet you answered a point your opponent never made.”',
            isTurningPoint: true,
            tag: 'Turning Point · Belief Tested',
            feedback:
              'Pinned! The ballot note tests Devon’s belief by showing that talking over people made him miss their actual claim.'
          },
          {
            id: 'd2-q3',
            text: 'He straightened his navy tie in the hallway mirror before walking toward Room 204.',
            isTurningPoint: false,
            tag: 'Routine Action',
            feedback:
              'That’s an ordinary action. Look for evidence that Devon’s strategy is starting to show cracks.'
          }
        ]
      },
      {
        chapterNumber: 3,
        act: 2,
        actTitle: 'Belief Fractured',
        title: 'Crossfire Collapse',
        context: 'In the quarterfinals, Devon interrupts his own partner Priya during cross-examination.',
        radarDepth: 0.58,
        shiftLabel: 'Talked Over',
        excerpts: [
          {
            id: 'd3-q1',
            text: 'The opposing speaker adjusted her glasses and flipped to page four of her evidence binder.',
            isTurningPoint: false,
            tag: 'Opponent Action',
            feedback:
              'That’s a minor detail about the opponent. Look for how Devon’s habit fractures his own round.'
          },
          {
            id: 'd3-q2',
            text: 'When Devon cut across Priya’s evidence to shout a counter-stat, the judge’s pen froze—and Devon realized his own volume had just buried their strongest proof.',
            isTurningPoint: true,
            tag: 'Turning Point · Belief Fractured',
            feedback:
              'Pinned! Talking over his partner exposes how volume without listening actively undermines his own case.'
          },
          {
            id: 'd3-q3',
            text: 'Fluorescent lights hummed overhead as the buzzer signaled the end of crossfire.',
            isTurningPoint: false,
            tag: 'Setting Detail',
            feedback:
              'That describes the room atmosphere, not the thematic fracture. Look for Devon recognizing his mistake.'
          }
        ]
      },
      {
        chapterNumber: 4,
        act: 2,
        actTitle: 'Belief Fractured',
        title: 'Muted Notes',
        context: 'Watching the finals from the audience after being eliminated, Devon cannot speak—only listen.',
        radarDepth: 0.70,
        shiftLabel: 'Forced Silence',
        excerpts: [
          {
            id: 'd4-q1',
            text: 'Sitting in the back row with no mic to grab, Devon finally heard the tiny flaw everyone else had shouted past.',
            isTurningPoint: true,
            tag: 'Turning Point · Realization',
            feedback:
              'Pinned! Being forced into silence fractures his old belief and reveals the power of careful listening.'
          },
          {
            id: 'd4-q2',
            text: 'The finals auditorium was packed, with folding chairs added along both side aisles.',
            isTurningPoint: false,
            tag: 'Setting Detail',
            feedback:
              'That describes the seating, not Devon’s internal shift. Look for what changes when Devon stops talking.'
          },
          {
            id: 'd4-q3',
            text: 'Devon clicked his ballpoint pen twice and dated the top corner of a blank sheet.',
            isTurningPoint: false,
            tag: 'Routine Action',
            feedback:
              'That’s a minor habit. Look for the insight Devon gains from listening.'
          }
        ]
      },
      {
        chapterNumber: 5,
        act: 3,
        actTitle: 'Belief Transformed',
        title: 'The Quiet Pause',
        context: 'At the next tournament, Devon lets an opponent finish their entire speech while taking exact notes.',
        radarDepth: 0.82,
        shiftLabel: 'Active Listening',
        excerpts: [
          {
            id: 'd5-q1',
            text: 'The cafeteria served boxed sandwiches between the third and fourth preliminary rounds.',
            isTurningPoint: false,
            tag: 'Plot Detail',
            feedback:
              'That’s background schedule info. Look for Devon putting his new approach into action.'
          },
          {
            id: 'd5-q2',
            text: 'Instead of rushing the mic, Devon waited two full seconds after his opponent finished, underlining the single assumption that held their whole claim together.',
            isTurningPoint: true,
            tag: 'Turning Point · New Approach',
            feedback:
              'Pinned! Devon replaces interruption with deliberate patience and sharp listening.'
          },
          {
            id: 'd5-q3',
            text: 'Priya handed him a sharpened pencil before the rebuttal timer started.',
            isTurningPoint: false,
            tag: 'Minor Action',
            feedback:
              'That’s a small gesture from Priya. Look for Devon’s own changed behavior.'
          }
        ]
      },
      {
        chapterNumber: 6,
        act: 3,
        actTitle: 'Belief Transformed',
        title: 'One Calm Question',
        context: 'In the closing rebuttal, Devon speaks softly and asks one precise question that turns the entire room.',
        radarDepth: 0.94,
        shiftLabel: 'Precision Wins',
        excerpts: [
          {
            id: 'd6-q1',
            text: 'The tournament director announced that trophies would be distributed in the main lobby at five.',
            isTurningPoint: false,
            tag: 'Logistics Detail',
            feedback:
              'That’s a schedule announcement. Look for the closing moment showing Devon’s transformed theme.'
          },
          {
            id: 'd6-q2',
            text: 'Devon didn’t raise his voice once; his one quiet question—built from truly listening—held the entire room stiller than any shout ever had.',
            isTurningPoint: true,
            tag: 'Turning Point · Theme Transformed',
            feedback:
              'Pinned! Devon’s arc is complete: true persuasion comes from deep listening and precision, not sheer volume.'
          },
          {
            id: 'd6-q3',
            text: 'Both teams shook hands across the table before gathering their laptops and chargers.',
            isTurningPoint: false,
            tag: 'Closing Action',
            feedback:
              'That’s standard post-debate etiquette. Look for the insight crystallizing Devon’s full arc.'
          }
        ]
      }
    ],
    themeCandidates: [
      {
        id: 't2-ch1',
        statement: 'Speaking louder and faster than rivals is the surest way to dominate a debate.',
        isCorrect: false,
        scopeLabel: 'Act I Only',
        feedback:
          'That only reflects Devon’s Act I belief before it failed him in Act II and transformed in Act III.'
      },
      {
        id: 't2-cliche',
        statement: 'Being polite to people is a good habit to have.',
        isCorrect: false,
        scopeLabel: 'Too Vague',
        feedback:
          'Too general—capture how listening specifically sharpens persuasion and understanding across the arc.'
      },
      {
        id: 't2-act2',
        statement: 'Public speaking is pointless because interrupting others ruins every argument.',
        isCorrect: false,
        scopeLabel: 'Act II Only',
        feedback:
          'That only reflects Devon’s Act II defeat. In Act III, he still speaks persuasively—through listening first.'
      },
      {
        id: 't2-nuanced',
        statement:
          'Real persuasion comes not from overpowering a room with volume, but from listening closely enough to speak with precision.',
        isCorrect: true,
        scopeLabel: 'Full 3-Act Arc',
        feedback:
          'Mastered! This captures Devon’s initial reliance on volume, his Act II reckoning, and his Act III mastery of listening.'
      }
    ]
  }
];
