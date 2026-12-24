import type { CaseData } from './types';

export const CASES: CaseData[] = [
  {
    id: 'case_01_cafeteria',
    number: 1,
    title: 'The Cafeteria Petition',
    tierLabel: 'Appellate Tier I',
    claim: 'School lunches should include a daily plant-based entrée option.',
    exhibits: [
      {
        id: 'c1_ex_a',
        code: 'EX-A',
        source: 'Student Letter',
        text: 'Last Thanksgiving my grandmother teared up when I cooked her lentil soup, and I felt so proud sharing our family tradition with everyone at the table.',
        category: 'anecdote',
        correctNote: 'Spotted the emotional appeal! Touching personal stories lack broader factual backing.',
        wrongNote: 'This heartwarming family memory appeals to emotion rather than broad data — file under Weak Anecdote.'
      },
      {
        id: 'c1_ex_b',
        code: 'EX-B',
        source: 'District Nutrition Audit',
        text: 'A 2024 district pilot across 12 middle schools found that adding a daily plant-based entrée increased vegetable consumption by 31% and cut food waste by 18%.',
        category: 'strong',
        correctNote: 'Verified district-wide data directly supports the cafeteria claim.',
        wrongNote: 'Look closely: this is measured pilot data from 12 schools directly proving the claim — file under Strong Evidence.'
      },
      {
        id: 'c1_ex_c',
        code: 'EX-C',
        source: 'Transit Notice',
        text: 'The district’s afternoon bus routes were adjusted by ten minutes this semester to reduce traffic near Oak Street.',
        category: 'distractor',
        correctNote: 'Good eye — bus schedules have nothing to do with cafeteria entrées.',
        wrongNote: 'Bus route timing doesn’t relate to school lunch menus at all — file under Off-Topic Distractor.'
      },
      {
        id: 'c1_ex_d',
        code: 'EX-D',
        source: 'Hallway Interview',
        text: 'My best friend tried a veggie wrap once at a summer camp and said it tasted way better than the regular sandwiches there.',
        category: 'anecdote',
        correctNote: 'Correct — one friend’s single experience is an unverified anecdote.',
        wrongNote: 'A single friend’s casual opinion isn’t verified evidence — file under Weak Anecdote.'
      }
    ],
    reasoningOptions: [
      {
        id: 'c1_r1',
        label: 'Warrant A',
        text: 'Schools should definitely serve a plant-based entrée every single day because students deserve plant-based lunches.',
        isCorrect: false,
        feedback: 'Circular restatement: this repeats the claim without explaining how the evidence proves it.'
      },
      {
        id: 'c1_r2',
        label: 'Warrant B',
        text: 'Because the pilot proved plant-based entrées boost student nutrition while cutting costly food waste, offering one daily directly advances the school meal program’s core goals.',
        isCorrect: true,
        feedback: 'Sound judicial reasoning! You explained why the nutrition and waste data proves the claim.'
      },
      {
        id: 'c1_r3',
        label: 'Warrant C',
        text: 'Since 31% more vegetables were eaten, every student in the district will immediately become a vegetarian by next semester.',
        isCorrect: false,
        feedback: 'Unsupported leap: the evidence shows higher vegetable intake, not that everyone will become vegetarian.'
      }
    ]
  },
  {
    id: 'case_02_library',
    number: 2,
    title: 'The Overdue Ledger',
    tierLabel: 'Appellate Tier II',
    claim: 'Public libraries should eliminate late-return fines on borrowed books.',
    exhibits: [
      {
        id: 'c2_ex_a',
        code: 'EX-A',
        source: 'Community Column',
        text: 'I still remember clutching a crumpled dollar bill at age nine, fighting back tears because my dog-eared mystery novel was three days late.',
        category: 'anecdote',
        correctNote: 'Nicely caught — a poignant childhood memory is an emotional appeal, not empirical proof.',
        wrongNote: 'Moving as that childhood story is, one emotional memory cannot prove a citywide policy — file under Weak Anecdote.'
      },
      {
        id: 'c2_ex_b',
        code: 'EX-B',
        source: 'City Archive Fact',
        text: 'The main library’s limestone rotunda was renovated in 1998 and features twelve arched skylights.',
        category: 'distractor',
        correctNote: 'Irrelevant architectural trivia properly dismissed as a distractor.',
        wrongNote: 'Building architecture doesn’t address overdue fine policy — file under Off-Topic Distractor.'
      },
      {
        id: 'c2_ex_c',
        code: 'EX-C',
        source: 'Municipal Library Study',
        text: 'After Chicago and San Diego ended overdue fines, overdue book returns rose by 240% and active youth library cards grew by 15% within one year.',
        category: 'strong',
        correctNote: 'Concrete multi-city circulation statistics directly back the claim.',
        wrongNote: 'This cites measurable return and cardholder gains from real cities — file under Strong Evidence.'
      },
      {
        id: 'c2_ex_d',
        code: 'EX-D',
        source: 'Neighborhood Forum',
        text: 'My neighbor swears he reads faster whenever he doesn’t have to worry about due dates on his calendar.',
        category: 'anecdote',
        correctNote: 'Correct — one neighbor’s personal habit is a weak anecdote.',
        wrongNote: 'One person’s casual remark lacks verified data — file under Weak Anecdote.'
      }
    ],
    reasoningOptions: [
      {
        id: 'c2_r1',
        label: 'Warrant A',
        text: 'Chicago and San Diego saw a 240% increase in returns and a 15% rise in youth cards after ending fines.',
        isCorrect: false,
        feedback: 'Evidence restatement: this only repeats the statistics without explaining why they justify the claim.'
      },
      {
        id: 'c2_r2',
        label: 'Warrant B',
        text: 'Because libraries ended fines, cities no longer need to spend any tax dollars buying new books.',
        isCorrect: false,
        feedback: 'Logical overreach: higher book returns do not eliminate the need to fund new library collections.'
      },
      {
        id: 'c2_r3',
        label: 'Warrant C',
        text: 'Eliminating fines works because removing financial fear encourages patrons to return overdue books and keeps young readers engaged, fulfilling a public library’s mission of open access.',
        isCorrect: true,
        feedback: 'Crisp warrant! You connected the return-rate and youth-card data directly to why the policy succeeds.'
      }
    ]
  },
  {
    id: 'case_03_parks',
    number: 3,
    title: 'Shade Over Asphalt',
    tierLabel: 'Appellate Tier III',
    claim: 'Cities should convert underused downtown parking lots into shaded pocket parks.',
    exhibits: [
      {
        id: 'c3_ex_a',
        code: 'EX-A',
        source: 'Open-Mic Testimony',
        text: 'When my grandfather passed away, sitting beneath a quiet oak tree was the only place my family could breathe and remember his gentle laugh.',
        category: 'anecdote',
        correctNote: 'Sharp judgment — deeply heartfelt, yet an emotional appeal rather than civic evidence.',
        wrongNote: 'This moving tribute tugs at the heartstrings but offers no city-planning proof — file under Weak Anecdote.'
      },
      {
        id: 'c3_ex_b',
        code: 'EX-B',
        source: 'Urban Climate Report',
        text: 'Thermal satellite measurements show tree-shaded pocket parks cool surrounding city blocks by up to 7°F compared to adjacent blacktop parking lots.',
        category: 'strong',
        correctNote: 'Verified thermal measurements directly support converting asphalt to shade.',
        wrongNote: 'Satellite temperature data directly proves a measurable benefit — file under Strong Evidence.'
      },
      {
        id: 'c3_ex_c',
        code: 'EX-C',
        source: 'Highway Bulletin',
        text: 'Interstate toll bridges outside the county switched to electronic license-plate readers last autumn.',
        category: 'distractor',
        correctNote: 'Off-topic highway bulletin cleanly filtered out.',
        wrongNote: 'County highway tolls are unrelated to downtown parking lots — file under Off-Topic Distractor.'
      },
      {
        id: 'c3_ex_d',
        code: 'EX-D',
        source: 'Stormwater Engineering Log',
        text: 'Replacing a quarter-acre of impervious asphalt with native soil and trees absorbs roughly 18,000 gallons of rainwater per storm, reducing street flooding.',
        category: 'strong',
        correctNote: 'Solid engineering data providing a second strong pillar for the claim.',
        wrongNote: 'Quantified stormwater absorption data directly supports the claim — file under Strong Evidence.'
      },
      {
        id: 'c3_ex_e',
        code: 'EX-E',
        source: 'Shopper Comment',
        text: 'I walked past the Third Street lot on Tuesday and thought it looked pretty gloomy compared to the flower shop.',
        category: 'anecdote',
        correctNote: 'Personal impression correctly filed as Weak Anecdote.',
        wrongNote: 'A single passerby’s casual impression lacks factual backing — file under Weak Anecdote.'
      }
    ],
    reasoningOptions: [
      {
        id: 'c3_r1',
        label: 'Warrant A',
        text: 'Transforming idle asphalt into green canopy solves two urgent urban hazards at once—lowering dangerous summer heat and absorbing floodwaters—delivering far greater public value than empty pavement.',
        isCorrect: true,
        feedback: 'Exemplary warrant! It synthesizes both Strong Evidence exhibits to prove why cities benefit.'
      },
      {
        id: 'c3_r2',
        label: 'Warrant B',
        text: 'Pocket parks are much prettier than parking lots, and every city should build them right away.',
        isCorrect: false,
        feedback: 'Opinionated restatement: relies on personal taste instead of linking the cooling and flood data.'
      },
      {
        id: 'c3_r3',
        label: 'Warrant C',
        text: 'Because trees cool blocks by 7°F, downtown buildings will never need air conditioning or storm drains again.',
        isCorrect: false,
        feedback: 'Exaggerated leap: reducing heat and runoff helps, but does not eliminate all infrastructure needs.'
      }
    ]
  },
  {
    id: 'case_04_bell',
    number: 4,
    title: 'Later First Bell',
    tierLabel: 'Appellate Tier IV',
    claim: 'Middle schools should start classes no earlier than 8:30 a.m.',
    exhibits: [
      {
        id: 'c4_ex_a',
        code: 'EX-A',
        source: 'Parent Editorial',
        text: 'Every dark winter morning, watching my exhausted seventh-grader trudge to the cold curb in tears breaks my heart as a mother.',
        category: 'anecdote',
        correctNote: 'Well spotted — vivid emotional appeal, but a single household’s morning is anecdotal.',
        wrongNote: 'This emotional scene feels persuasive, yet it’s a personal story without broader data — file under Weak Anecdote.'
      },
      {
        id: 'c4_ex_b',
        code: 'EX-B',
        source: 'Pediatric Sleep Journal',
        text: 'Clinical sleep studies show adolescent circadian rhythms shift later during puberty, making it biologically difficult for most 11- to 14-year-olds to fall asleep before 10:30 p.m.',
        category: 'strong',
        correctNote: 'Peer-reviewed biological evidence directly supports a later start time.',
        wrongNote: 'Clinical sleep research directly explains why early start times harm middle schoolers — file under Strong Evidence.'
      },
      {
        id: 'c4_ex_c',
        code: 'EX-C',
        source: 'Dress Code Memo',
        text: 'Several neighboring schools recently updated their gym uniform colors from navy blue to forest green.',
        category: 'distractor',
        correctNote: 'Unrelated dress code memo dismissed cleanly.',
        wrongNote: 'Uniform colors have no bearing on morning bell schedules — file under Off-Topic Distractor.'
      },
      {
        id: 'c4_ex_d',
        code: 'EX-D',
        source: 'State Education Review',
        text: 'Districts that moved middle school start times from 7:45 a.m. to 8:35 a.m. recorded a 22% drop in tardiness and measurable gains in first-period math scores.',
        category: 'strong',
        correctNote: 'Tracked district attendance and achievement gains strongly back the claim.',
        wrongNote: 'Verified district-wide attendance and grade improvements belong in Strong Evidence.'
      },
      {
        id: 'c4_ex_e',
        code: 'EX-E',
        source: 'Locker-Room Quote',
        text: 'Our track coach told us that champions rise before dawn and that waking up early builds grit for life.',
        category: 'anecdote',
        correctNote: 'Correct — an inspirational pep talk is personal opinion, not empirical proof.',
        wrongNote: 'A coach’s motivational slogan is not factual evidence about adolescent sleep — file under Weak Anecdote.'
      }
    ],
    reasoningOptions: [
      {
        id: 'c4_r1',
        label: 'Warrant A',
        text: 'Middle schools should start at 8:30 a.m. because 7:45 a.m. is simply too early for kids to wake up.',
        isCorrect: false,
        feedback: 'Merely restates the claim without using the clinical sleep or district outcome evidence.'
      },
      {
        id: 'c4_r2',
        label: 'Warrant B',
        text: 'Aligning school schedules with adolescent sleep biology allows students to arrive rested, which directly explains the documented drop in tardiness and rise in academic performance.',
        isCorrect: true,
        feedback: 'Masterful reasoning bridge! It connects biological cause to academic effect.'
      },
      {
        id: 'c4_r3',
        label: 'Warrant C',
        text: 'If classes begin after 8:30 a.m., every student will automatically earn straight A’s without needing homework.',
        isCorrect: false,
        feedback: 'Unsupported exaggeration: better sleep improves readiness, not automatic straight A’s.'
      }
    ]
  },
  {
    id: 'case_05_bottles',
    number: 5,
    title: 'The Refill Mandate',
    tierLabel: 'Appellate Tier V — Final Bench',
    claim: 'Municipal parks should replace single-use plastic water bottles with free refill stations.',
    exhibits: [
      {
        id: 'c5_ex_a',
        code: 'EX-A',
        source: 'Student Poetry Contest',
        text: 'A lone sea turtle drifting through a shimmering cloud of discarded bottles gazed toward the sunlit shore, silently pleading for someone to care.',
        category: 'anecdote',
        correctNote: 'Astute call — powerful emotional imagery, yet poetic fiction is not factual evidence.',
        wrongNote: 'Touching poetic imagery appeals to sympathy rather than measurable park data — file under Weak Anecdote.'
      },
      {
        id: 'c5_ex_b',
        code: 'EX-B',
        source: 'Parks Sanitation Audit',
        text: 'A two-year municipal audit found that installing 24 filtered refill stations cut park plastic bottle litter by 64% and reduced trash-hauling trips by 19%.',
        category: 'strong',
        correctNote: 'Two-year sanitation metrics provide direct, verifiable proof.',
        wrongNote: 'Quantified litter and hauling reductions from an official audit are Strong Evidence.'
      },
      {
        id: 'c5_ex_c',
        code: 'EX-C',
        source: 'Outdoor Gear Guide',
        text: 'Modern hiking boots use vulcanized rubber outsoles to maintain grip on wet granite trails.',
        category: 'distractor',
        correctNote: 'Boot material trivia swiftly ruled Off-Topic Distractor.',
        wrongNote: 'Hiking boot soles have nothing to do with water refill stations — file under Off-Topic Distractor.'
      },
      {
        id: 'c5_ex_d',
        code: 'EX-D',
        source: 'City Budget Office',
        text: 'Although each refill station costs $3,200 to install, savings on waste pickup and landfill fees repay the full cost within 14 months.',
        category: 'strong',
        correctNote: 'Verified budget payback figures prove financial feasibility.',
        wrongNote: 'Official city cost-and-payback data directly supports the proposal — file under Strong Evidence.'
      },
      {
        id: 'c5_ex_e',
        code: 'EX-E',
        source: 'Trail Guestbook',
        text: 'My cousin forgot his canteen on a hike last July and said buying a cold plastic bottle at the kiosk felt like the best moment of his summer.',
        category: 'anecdote',
        correctNote: 'Single hiker’s story properly filed as Weak Anecdote.',
        wrongNote: 'One cousin’s hike is a personal anecdote, not citywide evidence — file under Weak Anecdote.'
      }
    ],
    reasoningOptions: [
      {
        id: 'c5_r1',
        label: 'Warrant A',
        text: 'Parks should install free refill stations because single-use plastic water bottles are bad and should be replaced.',
        isCorrect: false,
        feedback: 'Restates the claim in different words without explaining how the audit and budget data prove it.'
      },
      {
        id: 'c5_r2',
        label: 'Warrant B',
        text: 'Installing park water fountains will completely end ocean plastic pollution across the entire globe within a year.',
        isCorrect: false,
        feedback: 'Overreaches the evidence: municipal stations cut local park litter, not all global ocean plastic.'
      },
      {
        id: 'c5_r3',
        label: 'Warrant C',
        text: 'Because refill stations dramatically cut plastic litter while paying for themselves in just over a year through lower waste costs, replacing disposable bottles delivers both environmental and fiscal benefits.',
        isCorrect: true,
        feedback: 'Supreme appellate reasoning! You united environmental impact and fiscal payback to seal the verdict.'
      }
    ]
  }
];
