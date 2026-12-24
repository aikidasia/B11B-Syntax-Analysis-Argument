import { LevelDef, LiteralEvalResult, PhraseTile } from './types';

function idxOf(tiles: PhraseTile[], id: string): number {
  return tiles.findIndex((t) => t.id === id);
}

export const LEVELS: LevelDef[] = [
  // 1. DANGLING MODIFIER — The Walking Raincloud
  {
    id: 1,
    title: 'SCENE 1: THE WALKING RAINCLOUD',
    kind: 'dangling',
    backdrop: 'stage_street',
    directive: 'Who is "walking to school"? Supply the true subject clause from the tray!',
    initialTiles: [
      { id: 'mod', text: 'Walking to school,', isModifier: true, locked: true },
      { id: 'subj', text: 'the rain soaked Maya\'s shoes', isSubjectSlot: true },
    ],
    supplyOptions: [
      {
        id: 'rain',
        text: 'the rain soaked Maya\'s shoes',
        isCorrect: false,
        sceneVariant: 'lvl1_absurd_rain',
        literalCaption: 'LITERAL ENGINE: A grumpy raincloud walks to school in sneakers!',
        diagnosis: '"Walking to school" is right next to "the rain," so the engine thinks the raincloud is walking!',
      },
      {
        id: 'maya',
        text: 'Maya got her shoes soaked by the rain',
        isCorrect: true,
        sceneVariant: 'lvl1_fixed',
        literalCaption: 'LITERAL ENGINE: Maya walks to school while rain falls from above!',
        diagnosis: 'Nailed it! Putting Maya right after "Walking to school," fixes the dangling modifier.',
      },
      {
        id: 'shoes',
        text: 'Maya\'s shoes were soaked by the rain',
        isCorrect: false,
        sceneVariant: 'lvl1_absurd_shoes',
        literalCaption: 'LITERAL ENGINE: Empty blue sneakers march to school all by themselves!',
        diagnosis: 'Watch out! "Maya\'s shoes" is right after "Walking to school," so the shoes are walking solo!',
      },
    ],
    hintText: 'Ask yourself: WHO was walking to school? Pick the clause that starts with that person!',
    fixedExplanation: 'Maya is now the subject immediately following "Walking to school,"!',
    evaluate(_tiles, selectedSupplyId): LiteralEvalResult {
      const choice = this.supplyOptions!.find((o) => o.id === selectedSupplyId) ?? this.supplyOptions![0];
      return {
        isFixed: choice.isCorrect,
        sceneVariant: choice.sceneVariant,
        literalCaption: choice.literalCaption,
        diagnosis: choice.diagnosis,
        highlightTileId: 'subj',
      };
    },
    getSolution: () => ({ tileOrder: ['mod', 'subj'], supplyId: 'maya' }),
  },

  // 2. MISPLACED MODIFIER — Cheesy Situation
  {
    id: 2,
    title: 'SCENE 2: CHEESY SITUATION',
    kind: 'misplaced',
    backdrop: 'stage_kitchen',
    directive: 'Drag or tap to move the modifier right next to what is actually covered in cheese!',
    initialTiles: [
      { id: 'leo', text: 'Leo' },
      { id: 'dog', text: 'fed his dog' },
      { id: 'mod', text: 'covered in melted cheese', isModifier: true },
      { id: 'pizza', text: 'a slice of pizza' },
    ],
    hintText: 'Is the dog covered in melted cheese, or is the pizza? Move the yellow phrase right after "a slice of pizza"!',
    fixedExplanation: 'Moving "covered in melted cheese" next to "a slice of pizza" saves the dog from a cheese bath!',
    evaluate(tiles): LiteralEvalResult {
      const modIdx = idxOf(tiles, 'mod');
      const pizzaIdx = idxOf(tiles, 'pizza');
      const dogIdx = idxOf(tiles, 'dog');
      const leoIdx = idxOf(tiles, 'leo');

      if (leoIdx === 0 && dogIdx === 1 && pizzaIdx === 2 && modIdx === 3) {
        return {
          isFixed: true,
          sceneVariant: 'lvl2_fixed',
          literalCaption: 'LITERAL ENGINE: Leo serves his happy dog a gooey cheesy pizza slice!',
          diagnosis: 'Deliciously clear! The cheese is finally on the pizza, not the pup.',
          highlightTileId: 'mod',
        };
      }
      if (modIdx === leoIdx + 1 || modIdx === 0) {
        return {
          isFixed: false,
          sceneVariant: 'lvl2_absurd_leo',
          literalCaption: 'LITERAL ENGINE: Leo himself is completely drenched in melted cheese!',
          diagnosis: 'Now "covered in melted cheese" sits next to Leo—so Leo gets the cheese shower!',
          highlightTileId: 'mod',
        };
      }
      if (modIdx === dogIdx + 1) {
        return {
          isFixed: false,
          sceneVariant: 'lvl2_absurd_dog',
          literalCaption: 'LITERAL ENGINE: The poor dog is draped in dripping melted cheese!',
          diagnosis: '"covered in melted cheese" is sitting right after "his dog" instead of "a slice of pizza"!',
          highlightTileId: 'mod',
        };
      }
      return {
        isFixed: false,
        sceneVariant: 'lvl2_absurd_dog',
        literalCaption: 'LITERAL ENGINE: Scrambled take! Keep "Leo fed his dog a slice of pizza" in order.',
        diagnosis: 'Keep the main sentence "Leo fed his dog a slice of pizza" in order, with the modifier at the end.',
        highlightTileId: 'mod',
      };
    },
    getSolution: () => ({ tileOrder: ['leo', 'dog', 'pizza', 'mod'], supplyId: null }),
  },

  // 3. DANGLING MODIFIER — The Charred Chef
  {
    id: 3,
    title: 'SCENE 3: THE CHARRED CHEF',
    kind: 'dangling',
    backdrop: 'stage_kitchen',
    directive: 'What was "burnt to a crisp"? Supply the true subject clause from the tray!',
    initialTiles: [
      { id: 'mod', text: 'Burnt to a crisp,', isModifier: true, locked: true },
      { id: 'subj', text: 'the chef tossed the toast in the trash', isSubjectSlot: true },
    ],
    supplyOptions: [
      {
        id: 'chef',
        text: 'the chef tossed the toast in the trash',
        isCorrect: false,
        sceneVariant: 'lvl3_absurd_chef',
        literalCaption: 'LITERAL ENGINE: A smoking, charred chef holds a spotless piece of toast!',
        diagnosis: '"Burnt to a crisp" modifies "the chef" right next to it—poor chef!',
      },
      {
        id: 'trash',
        text: 'the trash can swallowed the toast',
        isCorrect: false,
        sceneVariant: 'lvl3_absurd_trash',
        literalCaption: 'LITERAL ENGINE: A charred, smoking trash can gulps down fresh toast!',
        diagnosis: 'Putting "the trash can" right after "Burnt to a crisp," makes the trash can burnt!',
      },
      {
        id: 'toast',
        text: 'the toast was tossed in the trash by the chef',
        isCorrect: true,
        sceneVariant: 'lvl3_fixed',
        literalCaption: 'LITERAL ENGINE: The clean chef tosses the burnt smoking toast into the bin!',
        diagnosis: 'Spot on! "the toast" now immediately follows "Burnt to a crisp,".',
      },
    ],
    hintText: 'Only ONE thing in this kitchen was burnt to a crisp. Choose the clause that begins with that noun!',
    fixedExplanation: 'Starting the main clause with "the toast" connects "Burnt to a crisp," to the right subject!',
    evaluate(_tiles, selectedSupplyId): LiteralEvalResult {
      const choice = this.supplyOptions!.find((o) => o.id === selectedSupplyId) ?? this.supplyOptions![0];
      return {
        isFixed: choice.isCorrect,
        sceneVariant: choice.sceneVariant,
        literalCaption: choice.literalCaption,
        diagnosis: choice.diagnosis,
        highlightTileId: 'subj',
      };
    },
    getSolution: () => ({ tileOrder: ['mod', 'subj'], supplyId: 'toast' }),
  },

  // 4. MISPLACED MODIFIER — Flying Skyscrapers
  {
    id: 4,
    title: 'SCENE 4: FLYING SKYSCRAPERS',
    kind: 'misplaced',
    backdrop: 'stage_city',
    directive: 'Drag or tap to place the wing modifier next to the creature that actually has wings!',
    initialTiles: [
      { id: 'pigeon', text: 'A pigeon' },
      { id: 'flew', text: 'flew past' },
      { id: 'tower', text: 'the tall skyscraper' },
      { id: 'mod', text: 'with speckled gray wings', isModifier: true },
    ],
    hintText: 'Skyscrapers don\'t have feathers! Move "with speckled gray wings" right next to "A pigeon".',
    fixedExplanation: 'Placing "with speckled gray wings" right next to "A pigeon" keeps the skyscraper firmly on the ground!',
    evaluate(tiles): LiteralEvalResult {
      const pIdx = idxOf(tiles, 'pigeon');
      const fIdx = idxOf(tiles, 'flew');
      const tIdx = idxOf(tiles, 'tower');
      const mIdx = idxOf(tiles, 'mod');

      const validOrderA = pIdx === 0 && mIdx === 1 && fIdx === 2 && tIdx === 3;
      const validOrderB = mIdx === 0 && pIdx === 1 && fIdx === 2 && tIdx === 3;
      if (validOrderA || validOrderB) {
        return {
          isFixed: true,
          sceneVariant: 'lvl4_fixed',
          literalCaption: 'LITERAL ENGINE: A speckled-wing pigeon glides smoothly past the skyscraper!',
          diagnosis: 'Clear skies! The wings belong to the pigeon again.',
          highlightTileId: 'mod',
        };
      }
      if (mIdx === tIdx + 1) {
        return {
          isFixed: false,
          sceneVariant: 'lvl4_absurd_building',
          literalCaption: 'LITERAL ENGINE: The tall skyscraper sprouts giant flapping pigeon wings!',
          diagnosis: '"with speckled gray wings" sits right after "the tall skyscraper"—so the building took flight!',
          highlightTileId: 'mod',
        };
      }
      return {
        isFixed: false,
        sceneVariant: 'lvl4_absurd_building',
        literalCaption: 'LITERAL ENGINE: Scrambled script! Put the wing phrase right next to "A pigeon".',
        diagnosis: 'Try "A pigeon with speckled gray wings flew past the tall skyscraper."',
        highlightTileId: 'mod',
      };
    },
    getSolution: () => ({ tileOrder: ['pigeon', 'mod', 'flew', 'tower'], supplyId: null }),
  },

  // 5. MISPLACED MODIFIER — The Collar Mix-Up
  {
    id: 5,
    title: 'SCENE 5: THE COLLAR MIX-UP',
    kind: 'misplaced',
    backdrop: 'stage_street',
    directive: 'Who is wearing a tiny red collar? Move the modifier to the right spot!',
    initialTiles: [
      { id: 'mod', text: 'wearing a tiny red collar', isModifier: true },
      { id: 'maya', text: 'Maya' },
      { id: 'searched', text: 'searched the street for' },
      { id: 'cat', text: 'her lost cat' },
    ],
    hintText: 'Right now "wearing a tiny red collar" sits next to Maya! Move it right after "her lost cat".',
    fixedExplanation: 'Putting "wearing a tiny red collar" after "her lost cat" puts the collar back on the tabby!',
    evaluate(tiles): LiteralEvalResult {
      const mIdx = idxOf(tiles, 'mod');
      const mayaIdx = idxOf(tiles, 'maya');
      const sIdx = idxOf(tiles, 'searched');
      const catIdx = idxOf(tiles, 'cat');

      if (mayaIdx === 0 && sIdx === 1 && catIdx === 2 && mIdx === 3) {
        return {
          isFixed: true,
          sceneVariant: 'lvl5_fixed',
          literalCaption: 'LITERAL ENGINE: Maya spots her lost tabby cat wearing a cute red collar!',
          diagnosis: 'Purr-fect! Now the cat is wearing the tiny red collar, not Maya.',
          highlightTileId: 'mod',
        };
      }
      if (mIdx === 0 || mIdx === mayaIdx + 1) {
        return {
          isFixed: false,
          sceneVariant: 'lvl5_absurd_maya',
          literalCaption: 'LITERAL ENGINE: Maya is wearing a giant jingling red cat collar!',
          diagnosis: '"wearing a tiny red collar" is next to Maya, so the studio put the collar on her!',
          highlightTileId: 'mod',
        };
      }
      return {
        isFixed: false,
        sceneVariant: 'lvl5_absurd_maya',
        literalCaption: 'LITERAL ENGINE: Mixed-up tiles! Keep "Maya searched the street for her lost cat" in order.',
        diagnosis: 'Place "wearing a tiny red collar" at the very end, right after "her lost cat".',
        highlightTileId: 'mod',
      };
    },
    getSolution: () => ({ tileOrder: ['maya', 'searched', 'cat', 'mod'], supplyId: null }),
  },

  // 6. DANGLING MODIFIER — Speeding Backpack
  {
    id: 6,
    title: 'SCENE 6: SPEEDING BACKPACK',
    kind: 'dangling',
    backdrop: 'stage_street',
    directive: 'Who is "rushing to catch the bus"? Supply the true subject clause from the tray!',
    initialTiles: [
      { id: 'mod', text: 'Rushing to catch the bus,', isModifier: true, locked: true },
      { id: 'subj', text: 'the backpack spilled notebooks onto the sidewalk', isSubjectSlot: true },
    ],
    supplyOptions: [
      {
        id: 'backpack',
        text: 'the backpack spilled notebooks onto the sidewalk',
        isCorrect: false,
        sceneVariant: 'lvl6_absurd_backpack',
        literalCaption: 'LITERAL ENGINE: A purple backpack sprints down the sidewalk on tiny legs!',
        diagnosis: 'Because "the backpack" follows "Rushing to catch the bus," the backpack is doing the sprinting!',
      },
      {
        id: 'sidewalk',
        text: 'the sidewalk tripped Maya\'s sneakers',
        isCorrect: false,
        sceneVariant: 'lvl6_absurd_sidewalk',
        literalCaption: 'LITERAL ENGINE: A concrete sidewalk slab grows legs and runs for the bus!',
        diagnosis: 'Uh-oh! Now "the sidewalk" is rushing to catch the bus!',
      },
      {
        id: 'maya',
        text: 'Maya spilled notebooks from her backpack',
        isCorrect: true,
        sceneVariant: 'lvl6_fixed',
        literalCaption: 'LITERAL ENGINE: Maya dashes for the bus while a notebook flutters out!',
        diagnosis: 'Awesome! Maya is the subject right after "Rushing to catch the bus,".',
      },
    ],
    hintText: 'Backpacks and sidewalks can\'t ride the bus! Pick the clause that starts with the person rushing.',
    fixedExplanation: 'Putting Maya right after "Rushing to catch the bus," fixes the dangling modifier!',
    evaluate(_tiles, selectedSupplyId): LiteralEvalResult {
      const choice = this.supplyOptions!.find((o) => o.id === selectedSupplyId) ?? this.supplyOptions![0];
      return {
        isFixed: choice.isCorrect,
        sceneVariant: choice.sceneVariant,
        literalCaption: choice.literalCaption,
        diagnosis: choice.diagnosis,
        highlightTileId: 'subj',
      };
    },
    getSolution: () => ({ tileOrder: ['mod', 'subj'], supplyId: 'maya' }),
  },

  // 7. MISPLACED MODIFIER — The Chef's Hat Switch (Grand Finale!)
  {
    id: 7,
    title: 'SCENE 7: THE CHEF\'S HAT SWITCH',
    kind: 'misplaced',
    backdrop: 'stage_kitchen',
    directive: 'Grand Finale! Put "wearing a tall white hat" next to the person who should wear it!',
    initialTiles: [
      { id: 'chef', text: 'The chef' },
      { id: 'served', text: 'served a giant pizza' },
      { id: 'tourist', text: 'to the hungry tourist' },
      { id: 'mod', text: 'wearing a tall white hat', isModifier: true },
    ],
    hintText: 'Right now the tourist is wearing the chef\'s hat! Move the yellow modifier right after "The chef".',
    fixedExplanation: 'Moving "wearing a tall white hat" next to "The chef" restores order to the diner!',
    evaluate(tiles): LiteralEvalResult {
      const cIdx = idxOf(tiles, 'chef');
      const sIdx = idxOf(tiles, 'served');
      const tIdx = idxOf(tiles, 'tourist');
      const mIdx = idxOf(tiles, 'mod');

      const validA = cIdx === 0 && mIdx === 1 && sIdx === 2 && tIdx === 3;
      const validB = mIdx === 0 && cIdx === 1 && sIdx === 2 && tIdx === 3;
      if (validA || validB) {
        return {
          isFixed: true,
          sceneVariant: 'lvl7_fixed',
          literalCaption: 'LITERAL ENGINE: The chef in his tall white hat serves hot pizza to the tourist!',
          diagnosis: 'Standing ovation! Every modifier in the studio is crystal clear!',
          highlightTileId: 'mod',
        };
      }
      if (mIdx === sIdx + 1) {
        return {
          isFixed: false,
          sceneVariant: 'lvl7_absurd_pizza',
          literalCaption: 'LITERAL ENGINE: The pepperoni pizza slice is wearing a giant chef hat!',
          diagnosis: 'Haha! Placing the modifier right after "a giant pizza" puts the chef hat on the pizza!',
          highlightTileId: 'mod',
        };
      }
      return {
        isFixed: false,
        sceneVariant: 'lvl7_absurd_tourist',
        literalCaption: 'LITERAL ENGINE: The tourist wears a towering chef hat over their sun hat!',
        diagnosis: '"wearing a tall white hat" sits next to "the hungry tourist"—move it next to "The chef"!',
        highlightTileId: 'mod',
      };
    },
    getSolution: () => ({ tileOrder: ['chef', 'mod', 'served', 'tourist'], supplyId: null }),
  },
];
