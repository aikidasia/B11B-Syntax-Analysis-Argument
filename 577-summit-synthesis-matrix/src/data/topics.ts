import type { DebateTopic } from '../types';

export const DEBATE_TOPICS: DebateTopic[] = [
  {
    id: 'food-systems',
    summitNumber: 'SUMMIT I',
    title: 'Future of the Food Supply',
    subtitle: 'Urban Vertical Farming vs. Rural Regenerative Farms',
    treatyName: 'Accord on Resilient Harvests',
    authorA: {
      id: 'authorA',
      name: 'Dr. Elena Vance',
      publication: 'Metro AgriTech Quarterly',
      headline: 'Towers of Harvest',
      stanceTag: 'Urban Vertical Farming',
      paragraphs: [
        'Conventional industrial monoculture strains our natural resources, and growing cities urgently need more dependable local food sources. Converting vacant city warehouses into stacked indoor farms lets communities harvest leafy greens year-round, completely shielded from droughts and hailstorms.',
        'Growing produce inside city limits also slashes delivery-truck miles. A 2024 review found indoor farms cut fresh-produce water use by 70%, yet require 4× more electricity per pound than open fields. With rooftop solar expanding fast, trading clean electricity to save scarce fresh water is a bargain.'
      ],
      highlightedStat: 'cut fresh-produce water use by 70%, yet require 4× more electricity per pound'
    },
    authorB: {
      id: 'authorB',
      name: 'Marcus Holloway',
      publication: 'Prairie Soil Review',
      headline: 'Roots Over LEDs',
      stanceTag: 'Rural Regenerative Farms',
      paragraphs: [
        'Conventional industrial farming undeniably strains natural resources, and every community deserves a more dependable food supply. Yet the answer lies in healing living earth—using cover crops and rotational grazing to rebuild topsoil carbon and shelter vital pollinators.',
        'Indoor towers cannot affordably raise staple grains like wheat or beans under artificial LEDs. That same 2024 review showed indoor farms cut fresh-produce water use by 70%, yet require 4× more electricity per pound. Replacing sunlight with power-hungry lamps simply trades water stress for a heavier energy footprint.'
      ],
      highlightedStat: 'cut fresh-produce water use by 70%, yet require 4× more electricity per pound'
    },
    tokens: [
      {
        id: 't1-1',
        text: 'Indoor towers shield crops from droughts and hailstorms.',
        correctZone: 'authorA',
        hint: 'Check who emphasizes climate-controlled indoor protection from severe weather.',
        evidenceTag: 'Climate Control'
      },
      {
        id: 't1-2',
        text: 'Conventional industrial farming strains natural resources.',
        correctZone: 'shared',
        hint: 'Re-read the opening sentence of both op-eds—both authors start from this same concern.',
        evidenceTag: 'Shared Premise'
      },
      {
        id: 't1-3',
        text: 'Cover crops rebuild living topsoil and support pollinators.',
        correctZone: 'authorB',
        hint: 'Look for the author focused on ecological soil health and pollinators.',
        evidenceTag: 'Soil Ecology'
      },
      {
        id: 't1-4',
        text: 'Repurposing city warehouses slashes delivery-truck emissions.',
        correctZone: 'authorA',
        hint: 'Which op-ed highlights growing food inside city limits to reduce shipping miles?',
        evidenceTag: 'Urban Logistics'
      },
      {
        id: 't1-5',
        text: 'Communities need more dependable, resilient food sources.',
        correctZone: 'shared',
        hint: 'Both authors agree on this goal, even though they propose different methods.',
        evidenceTag: 'Shared Goal'
      },
      {
        id: 't1-6',
        text: 'Staple grains like wheat are impractical to grow under LEDs.',
        correctZone: 'authorB',
        hint: 'Look at who points out the crop-variety limits of artificial lighting.',
        evidenceTag: 'Crop Limits'
      }
    ],
    statisticChallenge: {
      statQuote:
        '“A 2024 review found indoor farms cut fresh-produce water use by 70%, yet require 4× more electricity per pound than open fields.”',
      question:
        'Why do Dr. Vance and Marcus Holloway draw opposite conclusions from this exact same statistic?',
      options: [
        {
          id: 'opt-a',
          label: 'A',
          text: 'Vance prioritizes saving scarce water and expects solar power to offset electricity, while Holloway sees the high energy demand as a worse climate trade-off than restoring soil.',
          isCorrect: true,
          feedback: 'Exact synthesis! Both accept the numbers, but weigh water savings vs. energy cost differently.'
        },
        {
          id: 'opt-b',
          label: 'B',
          text: 'Holloway claims the 70% water-savings figure was fabricated, whereas Vance trusts the 2024 review.',
          isCorrect: false,
          feedback: 'Neither author disputes the accuracy of the study—they accept the same numbers.'
        },
        {
          id: 'opt-c',
          label: 'C',
          text: 'Vance argues open fields never use electricity, while Holloway argues cities do not need fresh vegetables.',
          isCorrect: false,
          feedback: 'Check both passages carefully—neither author makes that extreme claim.'
        },
        {
          id: 'opt-d',
          label: 'D',
          text: 'Both authors misunderstand whether the statistic measures water usage or delivery-truck fuel.',
          isCorrect: false,
          feedback: 'Both authors quote the water and electricity figures accurately; their values differ.'
        }
      ],
      synthesisTakeaway:
        'Treaty Clause: Combine urban vertical farms for water-scarce leafy greens with rural regenerative farms for staple grains and healthy soil.'
    }
  },
  {
    id: 'school-calendar',
    summitNumber: 'SUMMIT II',
    title: 'Rethinking the School Calendar',
    subtitle: '4-Day School Week vs. Extended Learning Year',
    treatyName: 'Charter on Balanced Learning Time',
    authorA: {
      id: 'authorA',
      name: 'Supt. Priya Nair',
      publication: 'District Innovation Brief',
      headline: 'Four Focused Days',
      stanceTag: '4-Day School Week',
      paragraphs: [
        'Teacher burnout threatens classroom quality nationwide, and any schedule reform must respect family routines. Shifting to four focused instructional days gives educators dedicated Friday planning time, helps retain experienced staff, and trims district bus and heating costs.',
        'Critics worry about lost classroom hours, yet across 120 districts surveyed, switching calendars changed average test scores by less than 2%, while teacher applications rose 18%. Steady scores paired with a hiring surge prove students thrive when teachers are rested and supported.'
      ],
      highlightedStat: 'changed average test scores by less than 2%, while teacher applications rose 18%'
    },
    authorB: {
      id: 'authorB',
      name: 'Prof. David Okafor',
      publication: 'National Education Forum',
      headline: 'Time Builds Mastery',
      stanceTag: 'Extended Balanced Year',
      paragraphs: [
        'We all know teacher burnout harms classroom quality and that calendar shifts deeply affect family routines. However, closing schools every Friday creates painful childcare costs and meal gaps for working households, whereas shorter summer breaks curb seasonal learning loss.',
        'Supporters cite that across 120 districts surveyed, switching calendars changed average test scores by less than 2%, while teacher applications rose 18%. To me, flat test scores mean the schedule fails to lift struggling readers—and higher applications cannot replace five dependable days of student support.'
      ],
      highlightedStat: 'changed average test scores by less than 2%, while teacher applications rose 18%'
    },
    tokens: [
      {
        id: 't2-1',
        text: 'A four-day schedule lowers district bus and heating costs.',
        correctZone: 'authorA',
        hint: 'Which author points to operational savings on buses and utilities?',
        evidenceTag: 'Budget Savings'
      },
      {
        id: 't2-2',
        text: 'Teacher burnout is a serious threat to classroom quality.',
        correctZone: 'shared',
        hint: 'Look at the first sentence of both articles—both acknowledge this issue.',
        evidenceTag: 'Shared Concern'
      },
      {
        id: 't2-3',
        text: 'Closing on Fridays creates childcare and school-meal gaps.',
        correctZone: 'authorB',
        hint: 'Check who warns about working families needing five-day childcare and meals.',
        evidenceTag: 'Family Impact'
      },
      {
        id: 't2-4',
        text: 'Dedicated Friday planning time helps retain experienced staff.',
        correctZone: 'authorA',
        hint: 'Which op-ed argues Friday prep hours keep teachers from leaving?',
        evidenceTag: 'Staff Retention'
      },
      {
        id: 't2-5',
        text: 'Calendar reforms must carefully account for family routines.',
        correctZone: 'shared',
        hint: 'Both authors explicitly state that family schedules matter.',
        evidenceTag: 'Shared Priority'
      },
      {
        id: 't2-6',
        text: 'Shorter summer breaks help prevent seasonal learning loss.',
        correctZone: 'authorB',
        hint: 'Look for the author advocating a balanced year with shorter summers.',
        evidenceTag: 'Retention of Skills'
      }
    ],
    statisticChallenge: {
      statQuote:
        '“Across 120 districts surveyed, switching calendars changed average test scores by less than 2%, while teacher applications rose 18%.”',
      question:
        'Why do Supt. Nair and Prof. Okafor interpret this exact same survey result in opposite ways?',
      options: [
        {
          id: 'opt-a',
          label: 'A',
          text: 'Nair believes test scores rose by 18%, while Okafor believes applications fell by 2%.',
          isCorrect: false,
          feedback: 'Re-read the quote—both authors cite the exact same numbers accurately.'
        },
        {
          id: 'opt-b',
          label: 'B',
          text: 'Nair treats steady scores plus an 18% hiring boost as proof of a healthy system, whereas Okafor argues flat scores show no academic gain and ignore Friday family needs.',
          isCorrect: true,
          feedback: 'Spot on! Nair values stability and recruitment; Okafor demands measurable academic growth and five-day support.'
        },
        {
          id: 'opt-c',
          label: 'C',
          text: 'Okafor argues teacher recruitment never matters to schools, while Nair argues families prefer longer summers.',
          isCorrect: false,
          feedback: 'Okafor still agrees burnout matters, and Nair does not argue for longer summers.'
        },
        {
          id: 'opt-d',
          label: 'D',
          text: 'The two authors are looking at completely different surveys from different countries.',
          isCorrect: false,
          feedback: 'Both authors explicitly reference the same 120-district survey.'
        }
      ],
      synthesisTakeaway:
        'Treaty Clause: Fund protected teacher planning time and optional Friday enrichment/meal hubs so staff stay supported without stranding working families.'
    }
  },
  {
    id: 'urban-mobility',
    summitNumber: 'SUMMIT III',
    title: 'Designing Tomorrow’s Streets',
    subtitle: 'Autonomous Transit Shuttles vs. Protected Bike Networks',
    treatyName: 'Compact on Safe Civic Mobility',
    authorA: {
      id: 'authorA',
      name: 'Camille Sato',
      publication: 'Civic Mobility Ledger',
      headline: 'Smart Shuttles for All',
      stanceTag: 'Autonomous Transit',
      paragraphs: [
        'Heavy solo-car congestion damages urban air quality, and our streets clearly need a safety redesign. Investing in electric autonomous micro-shuttles delivers on-demand routes that serve older residents, riders with disabilities, and commuters facing freezing rain.',
        'A metro pilot found 62% of urban car trips are under three miles, yet 74% of residents felt unsafe near fast traffic. Those numbers make the case for enclosed, sensor-guided shuttles that replace short car rides comfortably without exposing travelers to speeding lanes.'
      ],
      highlightedStat: '62% of urban car trips are under three miles, yet 74% of residents felt unsafe near fast traffic'
    },
    authorB: {
      id: 'authorB',
      name: 'Tomas Lindqvist',
      publication: 'Active Streets Journal',
      headline: 'Curbs Before Code',
      stanceTag: 'Protected Bike Networks',
      paragraphs: [
        'Solo-car congestion harms urban air quality, and everyone agrees city streets must be redesigned for safety. Building concrete-curbed bike networks costs far less to maintain than high-tech fleets, avoids battery bottlenecks, and boosts daily public health.',
        'That metro pilot revealed 62% of urban car trips are under three miles, yet 74% of residents felt unsafe near fast traffic. Three miles is an easy twelve-minute ride—people simply need sturdy physical curbs separating cyclists from cars, not expensive autonomous software.'
      ],
      highlightedStat: '62% of urban car trips are under three miles, yet 74% of residents felt unsafe near fast traffic'
    },
    tokens: [
      {
        id: 't3-1',
        text: 'Enclosed electric shuttles serve older riders and icy-weather commuters.',
        correctZone: 'authorA',
        hint: 'Check which author emphasizes all-weather accessibility and older commuters.',
        evidenceTag: 'Accessibility'
      },
      {
        id: 't3-2',
        text: 'Heavy solo-car congestion damages urban air quality.',
        correctZone: 'shared',
        hint: 'Both authors open their columns by naming this exact urban problem.',
        evidenceTag: 'Shared Problem'
      },
      {
        id: 't3-3',
        text: 'Concrete-curbed bike lanes cost far less to maintain than fleets.',
        correctZone: 'authorB',
        hint: 'Which op-ed highlights low-maintenance physical street infrastructure?',
        evidenceTag: 'Cost Efficiency'
      },
      {
        id: 't3-4',
        text: 'On-demand autonomous pods adapt routes to neighborhood demand.',
        correctZone: 'authorA',
        hint: 'Look for who argues flexible automated routing serves neighborhoods.',
        evidenceTag: 'Adaptive Transit'
      },
      {
        id: 't3-5',
        text: 'Current city streets feel unsafe and require a redesign.',
        correctZone: 'shared',
        hint: 'Both Sato and Lindqvist agree street safety must be transformed.',
        evidenceTag: 'Shared Mandate'
      },
      {
        id: 't3-6',
        text: 'Active cycling boosts daily public health without battery bottlenecks.',
        correctZone: 'authorB',
        hint: 'Check who pairs public fitness benefits with avoiding tech supply limits.',
        evidenceTag: 'Public Health'
      }
    ],
    statisticChallenge: {
      statQuote:
        '“A metro pilot found 62% of urban car trips are under three miles, yet 74% of residents felt unsafe near fast traffic.”',
      question:
        'Why do Sato and Lindqvist use this exact same mobility data to endorse different street investments?',
      options: [
        {
          id: 'opt-a',
          label: 'A',
          text: 'Sato reads traffic fear as a reason to place riders inside weatherproof autonomous vehicles, while Lindqvist reads short 3-mile trips as ideal for cycling once physical curbs block traffic danger.',
          isCorrect: true,
          feedback: 'Masterful synthesis! One solves safety via enclosed vehicles, the other via physical street separation.'
        },
        {
          id: 'opt-b',
          label: 'B',
          text: 'Lindqvist believes 62% of residents already own bikes, whereas Sato believes nobody travels under three miles.',
          isCorrect: false,
          feedback: 'Re-read the pilot finding—it measures the share of car trips under three miles.'
        },
        {
          id: 'opt-c',
          label: 'C',
          text: 'Sato wants to keep solo cars on every street, while Lindqvist wants to ban all electric transit.',
          isCorrect: false,
          feedback: 'Both authors want to reduce solo-car congestion and improve safety.'
        },
        {
          id: 'opt-d',
          label: 'D',
          text: 'The authors disagree on whether three miles is shorter than five miles.',
          isCorrect: false,
          feedback: 'Their disagreement is about the best solution for safety and accessibility, not distance math.'
        }
      ],
      synthesisTakeaway:
        'Treaty Clause: Build concrete-protected bike lanes along major corridors while deploying accessible electric shuttles for all-weather and mobility-assisted trips.'
    }
  }
];
