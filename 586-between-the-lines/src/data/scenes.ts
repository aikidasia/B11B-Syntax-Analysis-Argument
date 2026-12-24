import type { ActorId, ActorProfile, SceneData } from '../types';

export const ACTORS: Record<ActorId, ActorProfile> = {
  clara: {
    id: 'clara',
    name: 'Clara Vance',
    role: 'Lead Actress & Playwright',
    sheetPath: 'assets/sprites/clara_sheet_4x1.png',
    accentColor: '#d98a6c',
  },
  julian: {
    id: 'julian',
    name: 'Julian Brooks',
    role: 'Ambitious Understudy',
    sheetPath: 'assets/sprites/julian_sheet_4x1.png',
    accentColor: '#7ea8be',
  },
  eleanor: {
    id: 'eleanor',
    name: 'Eleanor Vance',
    role: 'Estate Matriarch',
    sheetPath: 'assets/sprites/eleanor_sheet_4x1.png',
    accentColor: '#7eb896',
  },
  arthur: {
    id: 'arthur',
    name: 'Arthur Mercer',
    role: 'Estranged Brother & Producer',
    sheetPath: 'assets/sprites/arthur_sheet_4x1.png',
    accentColor: '#d4a85c',
  },
};

export const SCENES: SceneData[] = [
  {
    id: 'act_1',
    actLabel: 'ACT I',
    title: 'The Understudy’s Cue',
    setting: 'Backstage Wings · Twenty Minutes to Curtain',
    premise:
      'Clara’s voice cracked during dress rehearsal. She just caught her understudy, Julian, quietly running her entrance blocking with the stage manager.',
    leftActor: 'clara',
    rightActor: 'julian',
    spotlightTint: '#f2b866',
    beats: [
      {
        id: 'a1_b1',
        beatNumber: 1,
        speaker: 'clara',
        listener: 'julian',
        priorContext: 'Clara steps out of the shadows holding her marked-up script as Julian freezes on her stage mark.',
        spokenLine: '“Oh, I’m *thrilled* you took the liberty of rehearsing my entrance.”',
        clueHint: 'Notice the sharp italics on “thrilled” right after catching him on her mark—politeness masking territory defense.',
        motives: [
          {
            id: 'a1_b1_m1',
            text: 'She is genuinely relieved Julian offered to help lighten her workload.',
            isCorrect: false,
          },
          {
            id: 'a1_b1_m2',
            text: 'She feels threatened and furious that he is trying to claim her role.',
            isCorrect: true,
          },
          {
            id: 'a1_b1_m3',
            text: 'She forgot the blocking herself and hopes he will teach it to her.',
            isCorrect: false,
          },
        ],
        stageDirections: [
          {
            id: 'a1_b1_d1',
            text: '[forced smile, taps script sharply against palm]',
            isCorrect: true,
          },
          {
            id: 'a1_b1_d2',
            text: '[beams warmly, steps forward for a grateful hug]',
            isCorrect: false,
          },
          {
            id: 'a1_b1_d3',
            text: '[shrugs casually, wanders off toward the prop table]',
            isCorrect: false,
          },
        ],
        directorInsight:
          'Sarcastic praise paired with a tight, controlled smile reveals Clara’s territorial warning without losing her composure.',
        actorDelivery: '“Ah—ice beneath the velvet! Watch how that smile cuts.”',
        confusedReaction: '“Wait—should I play that sincerely? It feels flat with that cue…”',
        runThroughWords: ['Freeze', 'Smile', 'Strike'],
      },
      {
        id: 'a1_b2',
        beatNumber: 2,
        speaker: 'julian',
        listener: 'clara',
        priorContext: 'Julian lowers the prompt book, keeping his tone smooth while glancing toward the stage manager’s desk.',
        spokenLine: '“I only practiced your lines... in case your voice needed *rest*.”',
        clueHint: 'The trailing pause before “in case” and emphasis on “rest” subtly remind her of her vocal slip.',
        motives: [
          {
            id: 'a1_b2_m1',
            text: 'He is masking his ambition behind fake concern to unsettle her confidence.',
            isCorrect: true,
          },
          {
            id: 'a1_b2_m2',
            text: 'He is terrified of going on stage and begs her not to step down.',
            isCorrect: false,
          },
          {
            id: 'a1_b2_m3',
            text: 'He honestly did not realize Clara was still cast in the lead role.',
            isCorrect: false,
          },
        ],
        stageDirections: [
          {
            id: 'a1_b2_d1',
            text: '[drops script in panic, stammers an apology]',
            isCorrect: false,
          },
          {
            id: 'a1_b2_d2',
            text: '[smooth half-smile, pauses deliberately before “rest”]',
            isCorrect: true,
          },
          {
            id: 'a1_b2_d3',
            text: '[shouts angrily across the empty wings]',
            isCorrect: false,
          },
        ],
        directorInsight:
          'A calculated pause turns “concern” into a barbed reminder—classic indirect characterization of quiet ambition.',
        actorDelivery: '“Yes! Soft concern on the surface, steel underneath.”',
        confusedReaction: '“Hmm, that rhythm makes me sound guilty instead of calculating…”',
        runThroughWords: ['Wait', 'Soften', 'Edge'],
      },
      {
        id: 'a1_b3',
        beatNumber: 3,
        speaker: 'clara',
        listener: 'julian',
        priorContext: 'Julian gestures toward a bouquet of white lilies left at the edge of her dressing mirror.',
        spokenLine: '“No, really—keep the flowers. You clearly *earned* them.”',
        clueHint: 'Refusing the gift while stressing “earned” exposes her suspicion that he orchestrated the moment.',
        motives: [
          {
            id: 'a1_b3_m1',
            text: 'She is allergic to lilies and politely asks him to dispose of them.',
            isCorrect: false,
          },
          {
            id: 'a1_b3_m2',
            text: 'She is proudly congratulating him on a promotion she supports.',
            isCorrect: false,
          },
          {
            id: 'a1_b3_m3',
            text: 'She refuses to accept hollow flattery from someone hoping she fails.',
            isCorrect: true,
          },
        ],
        stageDirections: [
          {
            id: 'a1_b3_d1',
            text: '[avoids eye contact, pushes bouquet back with one finger]',
            isCorrect: true,
          },
          {
            id: 'a1_b3_d2',
            text: '[inhales the flowers deeply with a joyful sigh]',
            isCorrect: false,
          },
          {
            id: 'a1_b3_d3',
            text: '[laughs loudly and tosses petals into the air]',
            isCorrect: false,
          },
        ],
        directorInsight:
          'Physical distance—pushing the gift away with a single finger—lets the audience feel her rejection before the words land.',
        actorDelivery: '“That little push says everything she refuses to shout.”',
        confusedReaction: '“I’m losing Clara’s poise here—let me check her true intent.”',
        runThroughWords: ['Glance', 'Push', 'Hold'],
      },
      {
        id: 'a1_b4',
        beatNumber: 4,
        speaker: 'julian',
        listener: 'clara',
        priorContext: 'The five-minute warning bell chimes overhead. Neither actor moves from the taped center mark.',
        spokenLine: '“Well—someone has to make sure the curtain goes up *tonight*.”',
        clueHint: 'The dash signals him dropping the polite facade; he is staking his claim under pressure.',
        motives: [
          {
            id: 'a1_b4_m1',
            text: 'He is worried the stagehands forgot how to operate the curtain rope.',
            isCorrect: false,
          },
          {
            id: 'a1_b4_m2',
            text: 'He drops the polite act to challenge her directly for the spotlight.',
            isCorrect: true,
          },
          {
            id: 'a1_b4_m3',
            text: 'He wants to cancel opening night so everyone can go home early.',
            isCorrect: false,
          },
        ],
        stageDirections: [
          {
            id: 'a1_b4_d1',
            text: '[bows deeply and retreats behind the velvet curtain]',
            isCorrect: false,
          },
          {
            id: 'a1_b4_d2',
            text: '[steps into her spotlight, holds her gaze without blinking]',
            isCorrect: true,
          },
          {
            id: 'a1_b4_d3',
            text: '[checks his wristwatch nervously and hurries out]',
            isCorrect: false,
          },
        ],
        directorInsight:
          'Stepping directly into her light turns spoken justification into an unmistakable power grab.',
        actorDelivery: '“Electric! You can hear the whole stage hold its breath.”',
        confusedReaction: '“If I step away there, the tension evaporates completely…”',
        runThroughWords: ['Chime', 'Step', 'Lock'],
      },
    ],
  },
  {
    id: 'act_2',
    actLabel: 'ACT II',
    title: 'The Silver Heirloom',
    setting: 'Candlelit Dining Room · Eve of Estate Probate',
    premise:
      'After three years without a letter, Arthur arrived unannounced at Eleanor’s dinner table—just twelve hours before the family estate deed is settled.',
    leftActor: 'eleanor',
    rightActor: 'arthur',
    spotlightTint: '#d8b47c',
    beats: [
      {
        id: 'a2_b1',
        beatNumber: 1,
        speaker: 'eleanor',
        listener: 'arthur',
        priorContext: 'Eleanor sets down the silver ladle with immaculate precision; Arthur’s chair has been empty for three winters.',
        spokenLine: '“Three years away, and you choose *tonight* to miss my roast.”',
        clueHint: 'She talks about dinner, yet her timing cue (“tonight”) points straight to tomorrow’s estate hearing.',
        motives: [
          {
            id: 'a2_b1_m1',
            text: 'She is hurt by his silence and suspects he returned only for the estate.',
            isCorrect: true,
          },
          {
            id: 'a2_b1_m2',
            text: 'She is genuinely proud that he remembered her favorite recipe.',
            isCorrect: false,
          },
          {
            id: 'a2_b1_m3',
            text: 'She is annoyed because she only cooked enough food for one person.',
            isCorrect: false,
          },
        ],
        stageDirections: [
          {
            id: 'a2_b1_d1',
            text: '[sets ladle down with a crisp clink, keeps eyes on her plate]',
            isCorrect: true,
          },
          {
            id: 'a2_b1_d2',
            text: '[claps joyfully and pours him a generous glass]',
            isCorrect: false,
          },
          {
            id: 'a2_b1_d3',
            text: '[yawns loudly and stretches back in her chair]',
            isCorrect: false,
          },
        ],
        directorInsight:
          'Controlled table manners and a single sharp clink convey years of wounded pride far louder than yelling.',
        actorDelivery: '“Oh, that quiet clink of silver—chills!”',
        confusedReaction: '“Wait, Eleanor wouldn’t react so lightly after three years…”',
        runThroughWords: ['Pour', 'Clink', 'Still'],
      },
      {
        id: 'a2_b2',
        beatNumber: 2,
        speaker: 'arthur',
        listener: 'eleanor',
        priorContext: 'Arthur folds and unfolds his linen napkin beside an untouched glass of water.',
        spokenLine: '“I didn’t come for the house, Eleanor. I just... *drove past* the gate.”',
        clueHint: 'The hesitant ellipsis before “drove past” reveals a rehearsed excuse colliding with real guilt.',
        motives: [
          {
            id: 'a2_b2_m1',
            text: 'His car genuinely broke down outside the driveway by pure coincidence.',
            isCorrect: false,
          },
          {
            id: 'a2_b2_m2',
            text: 'He feels guilty for staying away and is hiding both shame and desperation.',
            isCorrect: true,
          },
          {
            id: 'a2_b2_m3',
            text: 'He wants to brag about how successful his life has been away from home.',
            isCorrect: false,
          },
        ],
        stageDirections: [
          {
            id: 'a2_b2_d1',
            text: '[folds napkin nervously, glances away on the pause]',
            isCorrect: true,
          },
          {
            id: 'a2_b2_d2',
            text: '[slams fist on the table and demands the keys]',
            isCorrect: false,
          },
          {
            id: 'a2_b2_d3',
            text: '[winks playfully and leans back whistling]',
            isCorrect: false,
          },
        ],
        directorInsight:
          'Restless hands and an averted gaze on the ellipsis let the audience see the crack in his casual story.',
        actorDelivery: '“Got it—he wants to sound casual, yet his hands betray him.”',
        confusedReaction: '“That cue feels too bold—Arthur’s trying to dodge the truth.”',
        runThroughWords: ['Fold', 'Pause', 'Glance'],
      },
      {
        id: 'a2_b3',
        beatNumber: 3,
        speaker: 'eleanor',
        listener: 'arthur',
        priorContext: 'A grandfather clock ticks in the silence. Eleanor touches the antique brooch at her collar.',
        spokenLine: '“Funny how the gate only opens when the *lawyers* call.”',
        clueHint: '“Funny” is ironic understatement—she is quietly confronting his pattern of convenience.',
        motives: [
          {
            id: 'a2_b3_m1',
            text: 'She is making a lighthearted joke about the rusty iron hinges.',
            isCorrect: false,
          },
          {
            id: 'a2_b3_m2',
            text: 'She is calling out his opportunism while guarding her deeper loneliness.',
            isCorrect: true,
          },
          {
            id: 'a2_b3_m3',
            text: 'She forgot the lawyers’ phone number and wants Arthur to remind her.',
            isCorrect: false,
          },
        ],
        stageDirections: [
          {
            id: 'a2_b3_d1',
            text: '[chuckles warmly and pats his shoulder]',
            isCorrect: false,
          },
          {
            id: 'a2_b3_d2',
            text: '[long pause before speaking, voice quiet and razor-steady]',
            isCorrect: true,
          },
          {
            id: 'a2_b3_d3',
            text: '[stands up abruptly and runs out of the dining room]',
            isCorrect: false,
          },
        ],
        directorInsight:
          'Letting the silence stretch before delivering a quiet, steady line gives Eleanor devastating emotional authority.',
        actorDelivery: '“Yes—silence does half the work before I even speak.”',
        confusedReaction: '“Hmm, that delivery undercuts the weight of her grief…”',
        runThroughWords: ['Tick', 'Breathe', 'Cut'],
      },
      {
        id: 'a2_b4',
        beatNumber: 4,
        speaker: 'arthur',
        listener: 'eleanor',
        priorContext: 'Arthur pushes his chair back half an inch, staring at his reflection in the polished silver.',
        spokenLine: '“Keep the silver, then. It’s the only thing here that *never forgives*.”',
        clueHint: 'He projects his accusation onto the silver, indirectly admitting he feels she will never forgive him.',
        motives: [
          {
            id: 'a2_b4_m1',
            text: 'He believes the silverware is cursed and refuses to touch it.',
            isCorrect: false,
          },
          {
            id: 'a2_b4_m2',
            text: 'He is tired of polishing heirlooms and prefers modern plates.',
            isCorrect: false,
          },
          {
            id: 'a2_b4_m3',
            text: 'He is really pleading to know if she can ever forgive him, not the silver.',
            isCorrect: true,
          },
        ],
        stageDirections: [
          {
            id: 'a2_b4_d1',
            text: '[voice drops to a raw whisper, meets her eyes at last]',
            isCorrect: true,
          },
          {
            id: 'a2_b4_d2',
            text: '[smirks smugly and pockets a silver spoon]',
            isCorrect: false,
          },
          {
            id: 'a2_b4_d3',
            text: '[shouts cheerfully as if offering a toast]',
            isCorrect: false,
          },
        ],
        directorInsight:
          'Dropping the volume and finally meeting her gaze shifts the scene from armor to raw vulnerability.',
        actorDelivery: '“There it is—the armor finally falls away.”',
        confusedReaction: '“Wait, if I play that smugly, we lose the heart of the scene.”',
        runThroughWords: ['Lower', 'Look', 'Reveal'],
      },
    ],
  },
  {
    id: 'act_3',
    actLabel: 'ACT III',
    title: 'The Final Draft',
    setting: 'Late-Night Studio · Night Before Press Preview',
    premise:
      'Playwright Clara and producer Arthur—once creative partners—clash over the play’s ending, which mirrors the night Arthur abandoned their first theater company.',
    leftActor: 'clara',
    rightActor: 'arthur',
    spotlightTint: '#e39b6d',
    beats: [
      {
        id: 'a3_b1',
        beatNumber: 1,
        speaker: 'arthur',
        listener: 'clara',
        priorContext: 'Arthur slides two red-inked manuscript pages back across the worktable beneath a single desk lamp.',
        spokenLine: '“It’s a *brave* ending, Clara. Truly. Critics might just find it... abrupt.”',
        clueHint: 'Praising a draft as “brave” before blaming hypothetical “critics” is classic diplomatic deflection.',
        motives: [
          {
            id: 'a3_b1_m1',
            text: 'He genuinely adores the ending and wants to print extra copies.',
            isCorrect: false,
          },
          {
            id: 'a3_b1_m2',
            text: 'He hates how closely the ending exposes his own past betrayal, so he blames critics.',
            isCorrect: true,
          },
          {
            id: 'a3_b1_m3',
            text: 'He hasn’t actually read the last two pages yet.',
            isCorrect: false,
          },
        ],
        stageDirections: [
          {
            id: 'a3_b1_d1',
            text: '[slides pages away gently, clears throat before “abrupt”]',
            isCorrect: true,
          },
          {
            id: 'a3_b1_d2',
            text: '[throws the script in the air celebrating]',
            isCorrect: false,
          },
          {
            id: 'a3_b1_d3',
            text: '[tears the manuscript in half without speaking]',
            isCorrect: false,
          },
        ],
        directorInsight:
          'A polite throat-clear and sliding the pages away show Arthur trying to stay “professional” while dodging personal truth.',
        actorDelivery: '“Spot on—hiding personal panic behind producer notes.”',
        confusedReaction: '“That feels too blunt—Arthur’s trying to sound diplomatic here.”',
        runThroughWords: ['Slide', 'Clear', 'Dodge'],
      },
      {
        id: 'a3_b2',
        beatNumber: 2,
        speaker: 'clara',
        listener: 'arthur',
        priorContext: 'Clara does not touch the red-marked pages. She caps her fountain pen slowly.',
        spokenLine: '“You mean *you* don’t want the audience remembering who walked out.”',
        clueHint: 'Putting sharp weight on “you” strips away his shield of “the critics” and names the real wound.',
        motives: [
          {
            id: 'a3_b2_m1',
            text: 'She is asking Arthur to remind her which character exits in Act Three.',
            isCorrect: false,
          },
          {
            id: 'a3_b2_m2',
            text: 'She sees straight through his critique and confronts him for abandoning them.',
            isCorrect: true,
          },
          {
            id: 'a3_b2_m3',
            text: 'She worries the audience might leave the theater during intermission.',
            isCorrect: false,
          },
        ],
        stageDirections: [
          {
            id: 'a3_b2_d1',
            text: '[giggles nervously and scribbles out the scene]',
            isCorrect: false,
          },
          {
            id: 'a3_b2_d2',
            text: '[caps pen with a crisp click, leans forward into the lamp light]',
            isCorrect: true,
          },
          {
            id: 'a3_b2_d3',
            text: '[turns her back and stares out the window silently]',
            isCorrect: false,
          },
        ],
        directorInsight:
          'Leaning forward into the light physically reverses control of the room, punctuating her direct hit.',
        actorDelivery: '“Crisp click of the pen—and straight into the light. Love it.”',
        confusedReaction: '“Wait, turning away weakens her confrontation right when she lands it.”',
        runThroughWords: ['Cap', 'Lean', 'Name'],
      },
      {
        id: 'a3_b3',
        beatNumber: 3,
        speaker: 'arthur',
        listener: 'clara',
        priorContext: 'Arthur’s jaw tightens. He straightens the neat stack of cue sheets twice.',
        spokenLine: '“I cut those two pages to protect the *pacing*—nothing else.”',
        clueHint: 'Adding “—nothing else” unprompted is a classic defensive tell that it is about everything else.',
        motives: [
          {
            id: 'a3_b3_m1',
            text: 'He is insisting on a technical excuse to avoid admitting his guilt.',
            isCorrect: true,
          },
          {
            id: 'a3_b3_m2',
            text: 'He is strictly concerned that the play runs two minutes too long.',
            isCorrect: false,
          },
          {
            id: 'a3_b3_m3',
            text: 'He accidentally misplaced the pages and is too embarrassed to say so.',
            isCorrect: false,
          },
        ],
        stageDirections: [
          {
            id: 'a3_b3_d1',
            text: '[taps stack of pages stiffly, speaks a beat too fast]',
            isCorrect: true,
          },
          {
            id: 'a3_b3_d2',
            text: '[nods serenely with a relaxed open smile]',
            isCorrect: false,
          },
          {
            id: 'a3_b3_d3',
            text: '[falls asleep leaning against the desk]',
            isCorrect: false,
          },
        ],
        directorInsight:
          'Rushing the denial a fraction too fast betrays defensiveness—the exact opposite of calm professionalism.',
        actorDelivery: '“Yes! That tiny rush gives the whole lie away.”',
        confusedReaction: '“If I sound completely relaxed, the audience won’t catch the cover-up.”',
        runThroughWords: ['Tap', 'Rush', 'Guard'],
      },
      {
        id: 'a3_b4',
        beatNumber: 4,
        speaker: 'clara',
        listener: 'arthur',
        priorContext: 'Clara picks up the two red-inked pages and places them squarely back on top of the final script.',
        spokenLine: '“Then leave them in. Let’s see which of us *blinks* first.”',
        clueHint: 'Placing the pages back on top turns the script itself into a dare of honesty and resolve.',
        motives: [
          {
            id: 'a3_b4_m1',
            text: 'She is challenging him to a playful staring contest to relieve stress.',
            isCorrect: false,
          },
          {
            id: 'a3_b4_m2',
            text: 'She refuses to soften the truth and dares him to face what he did.',
            isCorrect: true,
          },
          {
            id: 'a3_b4_m3',
            text: 'She agrees to let him rewrite the entire play however he pleases.',
            isCorrect: false,
          },
        ],
        stageDirections: [
          {
            id: 'a3_b4_d1',
            text: '[places pages firmly on top, holds steady calm gaze]',
            isCorrect: true,
          },
          {
            id: 'a3_b4_d2',
            text: '[crumples the pages and drops them in the wastebasket]',
            isCorrect: false,
          },
          {
            id: 'a3_b4_d3',
            text: '[apologizes softly and backs toward the door]',
            isCorrect: false,
          },
        ],
        directorInsight:
          'Calm stillness and placing the truth back on top of the script delivers a triumphant final curtain beat.',
        actorDelivery: '“Magnificent—quiet steel right to the blackout!”',
        confusedReaction: '“No, Clara wouldn’t back down on the final line of the play…”',
        runThroughWords: ['Place', 'Steady', 'Curtain'],
      },
    ],
  },
];
