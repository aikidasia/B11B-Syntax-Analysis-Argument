import { DebateRound } from '../types';

export const DEBATE_ROUNDS: DebateRound[] = [
  {
    id: 'year-round-schooling',
    topic: 'Year-Round Schooling',
    playerPosition: 'Position: Keep traditional summer break with targeted bridge camps',
    counterclaim:
      'Long summer breaks cause students to lose up to 20% of their math and reading gains, widening achievement gaps before fall.',
    concessions: [
      {
        id: 'yrs-c-good',
        text: 'While critics rightly note that long summer breaks can widen learning gaps,',
        quality: 'correct',
        feedback: 'Fair concession! You acknowledged the real learning-loss concern respectfully.',
      },
      {
        id: 'yrs-c-straw',
        text: 'Opponents only push year-round calendars because they want to ruin kids’ summers,',
        quality: 'strawman',
        feedback: 'Strawman! Attacking motives instead of the argument weakens your credibility. (-4s)',
      },
      {
        id: 'yrs-c-off',
        text: 'Although school cafeterias serve fresh fruit during the month of July,',
        quality: 'offtopic',
        feedback: 'Off-topic! Your transition must directly address the opponent’s point on learning loss. (-4s)',
      },
    ],
    rebuttals: [
      {
        id: 'yrs-r-good',
        exhibitLabel: 'Exhibit A • 12-District Study',
        text: 'year-round schedules show no higher annual test scores, whereas free 4-week summer bridge camps recover 90% of skill loss at one-third the cost.',
        quality: 'correct',
        feedback: 'Targeted data! Directly compares outcomes and offers a proven, lower-cost solution.',
      },
      {
        id: 'yrs-r-anec',
        exhibitLabel: 'Exhibit B • Personal Story',
        text: 'my older cousin attended a traditional school and still earned straight A’s in eighth grade.',
        quality: 'anecdotal',
        feedback: 'Anecdotal! One personal story cannot outweigh district-wide learning-loss evidence. (-5s)',
      },
      {
        id: 'yrs-r-mis',
        exhibitLabel: 'Exhibit C • Bus Fuel Report',
        text: 'district buses burn 14% less diesel fuel when winter routes are combined across neighborhoods.',
        quality: 'mismatched',
        feedback: 'Mismatched evidence! Bus fuel data does not answer the concern about summer learning loss. (-5s)',
      },
    ],
    successExplanation:
      'You respectfully recognized summer learning loss, then countered it directly with multi-district outcome and cost data.',
  },
  {
    id: 'protected-bike-lanes',
    topic: 'Protected City Bike Lanes',
    playerPosition: 'Position: Build protected bike lanes along downtown avenues',
    counterclaim:
      'Removing a car lane for bicycles could slow downtown traffic and reduce curbside parking for local shop customers.',
    concessions: [
      {
        id: 'bike-c-good',
        text: 'Although it is true that reallocating a lane reduces some curbside parking spaces,',
        quality: 'correct',
        feedback: 'Strong nuance! You showed you understand local merchants’ parking concerns.',
      },
      {
        id: 'bike-c-straw',
        text: 'Anyone concerned about curbside parking clearly wants polluted, gridlocked streets,',
        quality: 'strawman',
        feedback: 'Dismissive strawman! Exaggerating the other side’s stance undermines respectful debate. (-4s)',
      },
      {
        id: 'bike-c-off',
        text: 'While bicycles have been ridden on paved roads for over a century,',
        quality: 'offtopic',
        feedback: 'Weak transition! Mentioning bike history ignores the opponent’s traffic and parking point. (-4s)',
      },
    ],
    rebuttals: [
      {
        id: 'bike-r-good',
        exhibitLabel: 'Exhibit A • 14-City Retail Audit',
        text: 'streets with protected bike lanes saw local retail sales rise 18% and cyclist injuries drop 49% without increasing average commute times.',
        quality: 'correct',
        feedback: 'Direct hit! Counters both shop revenue and traffic flow with multi-city data.',
      },
      {
        id: 'bike-r-anec',
        exhibitLabel: 'Exhibit B • Weekend Poll',
        text: 'three cyclists in our neighborhood say they really enjoy riding downtown on sunny afternoons.',
        quality: 'anecdotal',
        feedback: 'Too anecdotal! Three opinions do not address downtown traffic or shop sales. (-5s)',
      },
      {
        id: 'bike-r-mis',
        exhibitLabel: 'Exhibit C • Park Tree Census',
        text: 'the parks department planted 600 new shade trees in suburban neighborhoods over the past two years.',
        quality: 'mismatched',
        feedback: 'Mismatched exhibit! Suburban tree planting does not counter downtown parking concerns. (-5s)',
      },
    ],
    successExplanation:
      'By conceding the parking trade-off and citing the 14-city retail and commute audit, you neutralized the objection cleanly.',
  },
  {
    id: 'daily-homework-limits',
    topic: 'Daily Homework Limits',
    playerPosition: 'Position: Cap middle-school homework at 45 minutes per night',
    counterclaim:
      'Independent evening practice reinforces classroom lessons and builds the time-management habits students need for high school.',
    concessions: [
      {
        id: 'hw-c-good',
        text: 'While advocates make a fair point that independent practice builds study habits,',
        quality: 'correct',
        feedback: 'Well phrased! You credited the real value of independent practice.',
      },
      {
        id: 'hw-c-straw',
        text: 'Supporters of heavy homework just want students to lose all their free time,',
        quality: 'strawman',
        feedback: 'Strawman! Assume good-faith goals instead of stereotyping the opponent. (-4s)',
      },
      {
        id: 'hw-c-off',
        text: 'Even though student backpacks now come in many durable fabrics,',
        quality: 'offtopic',
        feedback: 'Off-topic! Stay focused on practice and time-management skills. (-4s)',
      },
    ],
    rebuttals: [
      {
        id: 'hw-r-good',
        exhibitLabel: 'Exhibit A • Sleep & Learning Study',
        text: 'research across grades 6–8 shows homework beyond 45–60 minutes adds zero test-score gain while cutting teen sleep by 42 minutes.',
        quality: 'correct',
        feedback: 'Precise evidence! Shows why a 45-minute cap preserves practice benefits without burnout.',
      },
      {
        id: 'hw-r-anec',
        exhibitLabel: 'Exhibit B • Lunchroom Chat',
        text: 'everyone at my lunch table agrees that long math packets are boring to finish.',
        quality: 'anecdotal',
        feedback: 'Weak evidence! Personal complaints cannot rebut a point about academic habits. (-5s)',
      },
      {
        id: 'hw-r-mis',
        exhibitLabel: 'Exhibit C • Library Catalog',
        text: 'our school library added 250 new graphic novels to its reading shelves this semester.',
        quality: 'mismatched',
        feedback: 'Mismatched data! Library books do not address evening practice or test outcomes. (-5s)',
      },
    ],
    successExplanation:
      'You affirmed the value of practice, then used grade-level research to prove a 45-minute cap is the sweet spot.',
  },
  {
    id: 'clean-energy-mandate',
    topic: 'Clean Energy Grid Mandate',
    playerPosition: 'Position: Transition city utilities to 70% renewable power in 10 years',
    counterclaim:
      'Upgrading power lines and building solar and wind farms require major upfront spending that could raise monthly utility bills.',
    concessions: [
      {
        id: 'eng-c-good',
        text: 'Admittedly, upgrading the power grid requires significant upfront investment,',
        quality: 'correct',
        feedback: 'Respectful concession! Facing the upfront cost head-on boosts your authority.',
      },
      {
        id: 'eng-c-straw',
        text: 'Critics of clean energy clearly do not care about protecting the planet’s air,',
        quality: 'strawman',
        feedback: 'Strawman! Cost concerns are real—never dismiss them as bad intentions. (-4s)',
      },
      {
        id: 'eng-c-off',
        text: 'While wind turbines are very tall white towers built on open hills,',
        quality: 'offtopic',
        feedback: 'Off-topic! Acknowledge the financial cost concern instead of describing turbines. (-4s)',
      },
    ],
    rebuttals: [
      {
        id: 'eng-r-good',
        exhibitLabel: 'Exhibit A • State Utility Forecast',
        text: 'because wind and solar carry zero fuel costs, participating towns cut household electric bills 12% by Year 4 and save $18M in health costs.',
        quality: 'correct',
        feedback: 'Compelling rebuttal! Directly answers bill worries with 4-year savings projections.',
      },
      {
        id: 'eng-r-anec',
        exhibitLabel: 'Exhibit B • Neighbor’s Quote',
        text: 'my uncle says the new solar panels look really sleek on top of his garage roof.',
        quality: 'anecdotal',
        feedback: 'Anecdotal! Appearance does not answer household utility bill concerns. (-5s)',
      },
      {
        id: 'eng-r-mis',
        exhibitLabel: 'Exhibit C • Recycling Report',
        text: 'curbside aluminum can recycling climbed 9% across the county last spring.',
        quality: 'mismatched',
        feedback: 'Mismatched data! Can recycling rates do not counter electricity cost arguments. (-5s)',
      },
    ],
    successExplanation:
      'Acknowledging upfront investment while showing lower long-term bills turned the opponent’s strongest economic point around.',
  },
  {
    id: 'public-transit-expansion',
    topic: 'Public Transit Expansion',
    playerPosition: 'Position: Fund frequent 10-minute electric bus rapid transit',
    counterclaim:
      'Running more buses during off-peak hours leaves some vehicles half-empty, costing taxpayers extra money per rider.',
    concessions: [
      {
        id: 'tr-c-good',
        text: 'It is reasonable to note that off-peak buses carry fewer passengers per trip,',
        quality: 'correct',
        feedback: 'Balanced concession! You accepted the off-peak ridership reality honestly.',
      },
      {
        id: 'tr-c-straw',
        text: 'Opponents of bus funding just want commuters trapped in endless traffic jams,',
        quality: 'strawman',
        feedback: 'Strawman! Address taxpayer efficiency rather than misrepresenting motives. (-4s)',
      },
      {
        id: 'tr-c-off',
        text: 'Although our city’s electric buses are painted silver and blue with wide windows,',
        quality: 'offtopic',
        feedback: 'Off-topic! Your concession must connect to off-peak cost and ridership. (-4s)',
      },
    ],
    rebuttals: [
      {
        id: 'tr-r-good',
        exhibitLabel: 'Exhibit A • Regional Transit Audit',
        text: 'reliable 10-minute bus service grew total ridership 34%, cut highway congestion 16%, and saved $4 in road repairs for every $1 invested.',
        quality: 'correct',
        feedback: 'Targeted ROI data! Shows how dependable frequency pays back taxpayers.',
      },
      {
        id: 'tr-r-anec',
        exhibitLabel: 'Exhibit B • Single Ride Note',
        text: 'I took the crosstown bus once last Tuesday afternoon and arrived right on time.',
        quality: 'anecdotal',
        feedback: 'Anecdotal! One punctual trip does not answer system-wide taxpayer cost. (-5s)',
      },
      {
        id: 'tr-r-mis',
        exhibitLabel: 'Exhibit C • Airport Cargo Log',
        text: 'regional cargo flights delivered 8% more holiday packages last December.',
        quality: 'mismatched',
        feedback: 'Mismatched evidence! Air freight has nothing to do with city bus efficiency. (-5s)',
      },
    ],
    successExplanation:
      'You conceded lower off-peak loads and countered with system-wide ridership growth and road-repair savings.',
  },
  {
    id: 'later-school-start-times',
    topic: 'Later School Start Times',
    playerPosition: 'Position: Shift middle and high school start times from 7:30 to 8:30 AM',
    counterclaim:
      'Starting an hour later could complicate parent work drop-offs and push after-school sports practices into dusk.',
    concessions: [
      {
        id: 'st-c-good',
        text: 'While families rightly raise concerns about morning drop-offs and sports schedules,',
        quality: 'correct',
        feedback: 'Respectful and specific! You validated real family logistics.',
      },
      {
        id: 'st-c-straw',
        text: 'Early-start supporters just want teenagers to feel exhausted every morning,',
        quality: 'strawman',
        feedback: 'Strawman! Don’t twist scheduling concerns into hostility toward students. (-4s)',
      },
      {
        id: 'st-c-off',
        text: 'Although digital alarm clocks have been sold in stores for decades,',
        quality: 'offtopic',
        feedback: 'Off-topic! Directly address drop-offs and after-school activities. (-4s)',
      },
    ],
    rebuttals: [
      {
        id: 'st-r-good',
        exhibitLabel: 'Exhibit A • 3-Year District Pilot',
        text: 'staggering bus tiers solved drop-off conflicts while an 8:30 AM start lifted attendance 11%, raised math scores, and cut tardiness in half.',
        quality: 'correct',
        feedback: 'Complete counter! Solves the logistics issue and proves strong academic gains.',
      },
      {
        id: 'st-r-anec',
        exhibitLabel: 'Exhibit B • Student Blog',
        text: 'I always feel much happier whenever I get to sleep in on Saturday mornings.',
        quality: 'anecdotal',
        feedback: 'Anecdotal! Weekend sleep habits do not resolve weekday logistics or prove gains. (-5s)',
      },
      {
        id: 'st-r-mis',
        exhibitLabel: 'Exhibit C • Gym Floor Memo',
        text: 'the district refinished two middle-school basketball courts during winter break.',
        quality: 'mismatched',
        feedback: 'Mismatched exhibit! Refinished gym floors do not address start-time scheduling. (-5s)',
      },
    ],
    successExplanation:
      'You respected family scheduling needs and presented a 3-year district pilot showing both bus solutions and student gains.',
  },
];
