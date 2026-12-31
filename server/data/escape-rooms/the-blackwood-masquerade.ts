import type { EscapeRoomData } from '../../../src/types/shared.js';

const data: EscapeRoomData = {
  id: 'the-blackwood-masquerade',
  name: 'The Blackwood Masquerade',
  description: 'A locked-room murder mystery inside the gothic manor of the late Lord Blackwood. Cross-reference evidence across the estate to uncover the mastermind.',
  difficulty: 'extreme',
  intro: 'The grandfather clock in the study chimes thirteen times... then stops.\n\nLord Blackwood lies dead in his leather study chair, his eyes wide with terror and the faint, bitter scent of almonds hanging in the cold air. Poison.\n\nSuddenly, a heavy iron seal slides over the entrance. Lord Blackwood\'s clockwork house-lock has sealed the manor, trapping you inside with a killer\'s trail.\n\nTwo passages lie before you: the heavy oak door leading to the damp, misty Glass Conservatory, and a hidden servant\'s hatch descending into the shadows of the Wine Cellar.\n\nThe truth is scattered across these halls—but someone has gone to great lengths to falsify the clues and lead you astray. You must cross-reference the evidence, decipher the hidden codes, and backtrack through the manor to reveal the mastermind... before the poison claims its next victim.',
  locations: [
    {
      id: 'study',
      name: 'Lord Blackwood\'s Study',
      description: 'The fire is out. A whiff of bitter almonds hangs over Blackwood’s chair.',
      sceneImage: 'the-blackwood-masquerade/study',
      hotspots: [
        { nodeId: 'study-blueprint', x: 3, y: 1, w: 14, h: 27 },
        { nodeId: 'study-scrapbook', x: 1, y: 29, w: 19, h: 20 },
        { nodeId: 'study-staff-roster', x: 4, y: 51, w: 14, h: 22 },
        { nodeId: 'study-door', x: 21, y: 3, w: 18, h: 70, leadsToLocationId: 'conservatory', leadsToLabel: 'Enter Conservatory →' },
        { nodeId: 'study-hatch', x: 1, y: 77, w: 31, h: 20, leadsToLocationId: 'wine-cellar', leadsToLabel: 'Enter Wine Cellar →' },
        { nodeId: 'study-safe', x: 42, y: 6, w: 15, h: 25 },
        { nodeId: 'study-corpse', label: 'Blackwood’s Chair', x: 40, y: 33, w: 20, h: 47 },
        { nodeId: 'study-fireplace', x: 61, y: 29, w: 25, h: 41 },
        { nodeId: 'study-clock-case', x: 86, y: 2, w: 14, h: 69 },
        { nodeId: 'study-will', x: 72, y: 72, w: 19, h: 14 }
      ]
    },
    {
      id: 'conservatory',
      name: 'The Glass Conservatory',
      description: 'Moonlight filters through the roses. Water drips from a stone pitcher, stops, then starts again.',
      sceneImage: 'the-blackwood-masquerade/conservatory',
      hotspots: [
        { nodeId: 'cons-plants', x: 3, y: 5, w: 27, h: 65 },
        { nodeId: 'cons-planter', x: 3, y: 71, w: 35, h: 27 },
        { nodeId: 'cons-statue', x: 34, y: 10, w: 31, h: 58 },
        { nodeId: 'cons-scytale-helper', x: 44, y: 70, w: 33, h: 24 },
        { nodeId: 'cons-sundial', x: 77, y: 31, w: 17, h: 49 }
      ]
    },
    {
      id: 'wine-cellar',
      name: 'The Wine Cellar & Vault',
      description: 'A single glass of red wine waits at the foot of the ladder. Across the cellar, a gilt mask watches over the vault.',
      sceneImage: 'the-blackwood-masquerade/wine-cellar',
      hotspots: [
        { nodeId: 'cellar-lockers', x: 2, y: 25, w: 25, h: 39 },
        { nodeId: 'cellar-monogrammed-tray', x: 1, y: 65, w: 27, h: 23 },
        { nodeId: 'cellar-vault-door', x: 29, y: 12, w: 21, h: 55 },
        { nodeId: 'study-hatch-note', x: 51, y: 41, w: 15, h: 37 },
        { nodeId: 'cellar-racks', x: 74, y: 11, w: 25, h: 35 },
        { nodeId: 'cellar-barrel', x: 69, y: 47, w: 31, h: 50 }
      ]
    }
  ],
  nodes: [
    // Lord Blackwood's Study Nodes
    {
      id: 'study-scrapbook',
      propStyle: 'tome',
      shortNarrative: 'Draw a 5 × 5 square. Write the keyword across it, skipping repeats. Fill the remaining spaces alphabetically, sharing one cell for I and J.\nRead row first, then column. With BALLOON, the first two rows are BALON and CDEFG, so E is 23.',
      locationId: 'study',
      parentId: null,
      type: 'dialogue',
      label: 'Faded Scrapbook',
      narrative: 'A page from an old notebook lies open on Lord Blackwood\'s shelf. It explains a grid-coordinate code system:\n\n"To encode a message, construct a five-by-five letter grid. Start by writing your chosen keyword, skipping any duplicate letters. Since the alphabet has 26 letters and the grid has only 25 cells, combine the letters I and J into a single cell. Then, fill the rest of the grid with the remaining letters of the alphabet in order.\n\nFor example, if the keyword is BALLOON, the unique letters are B, A, L, O, N. The grid begins:\n\n|   1 2 3 4 5\n| 1 B A L O N\n| 2 C D E F G\n| 3 H I K M P  (with J combined in the I cell)\n| 4 Q R S T U\n| 5 V W X Y Z\n\nThe letter E is row 2, column 3, written as 23."',
      children: []
    },
    {
      id: 'study-blueprint',
      propStyle: 'blueprint',
      shortNarrative: 'Trace only the lines touching each letter. Add a dot for the right-hand copy.\n|  A|B|C       J|K|L\n|  -+-+-       -+-+-\n|  D|E|F       M|N|O\n|  -+-+-       -+-+-\n|  G|H|I       P|Q|R\n|\n|  \\ S /       \\ W /\n| T  ×  U     X  ×  Y\n|  / V \\       / Z \\',
      locationId: 'study',
      parentId: null,
      type: 'dialogue',
      label: 'Draftsman\'s Sketch',
      narrative: 'An architect\'s drawing of the clock tower has a small doodle in the corner showing how the diagonal cross quadrants map to the alphabet:\n\n|   A|B|C      J|K|L (with dots)\n|   -+-+-      -+-+-\n|   D|E|F      M|N|O\n|   -+-+-      -+-+-\n|   G|H|I      P|Q|R\n| \n|     \\ S /          \\ W /   (with dot)\n|      \\ /            \\./  \n|    T  o  U        X .o. Y\n|     /   \\          / . \\\n|    /  V  \\        /  Z  \\\n\nEach letter\'s shape is defined by its surrounding lines. For example, A is represented by the corner shape of its grid cell, and J is the same shape with a dot inside.',
      children: []
    },
    {
      id: 'study-corpse',
      shortNarrative: 'Blackwood’s lips are blue. Bitter almonds on his breath suggest cyanide. His fist grips a torn wine label bearing the cellar crest.',
      locationId: 'study',
      parentId: null,
      type: 'dialogue',
      label: 'Lord Blackwood\'s Body',
      narrative: 'Lord Blackwood\'s body is slumped in the leather chair. His skin carries the telltale bluish tinge of cyanide poisoning, and the faint, bitter scent of almonds rises from his lips. A torn drink label is crumpled in his stiff fingers — it bears a crest you recognise from the wine cellar\'s racks. Whatever killed him came from the estate\'s own stores.',
      children: []
    },
    {
      id: 'study-fireplace',
      shortNarrative: 'A charred diary pokes through the cold ash.',
      locationId: 'study',
      parentId: null,
      type: 'dialogue',
      label: 'Grand Fireplace',
      narrative: 'A massive brick fireplace dominates the east wall. The logs have burned to cold gray ash, but a charred notebook lies buried in the soot.',
      children: ['study-diary']
    },
    {
      id: 'study-diary',
      propStyle: 'paper',
      shortNarrative: '“I hid the iron poker in the fireplace. The clock casing holds both passage keys.”\nKeyword  M U R D E R\nCipher   23 15 34 34 21 13',
      widget: { type: 'dial', mode: 'letters', length: 6, style: 'brass' },
      locationId: 'study',
      parentId: 'study-fireplace',
      type: 'puzzle',
      label: 'Charred Diary',
      narrative: 'A burnt journal is wedged in the grate. The outer edges are scorched, but a clean grid of numbers is etched at the bottom of the page.',
      question: 'The charred diary entry reads:\n\n"I hid the iron poker in the fireplace. The clock casing holds both passage keys."\n\nBelow it, a grid of coordinates is etched:\n\n| 23 15 34 34 21 13\n\nAt the top of the page, a keyword is faintly visible: M U R D E R.',
      answer: 'cellar',
      hints: [
        'Check the faded scrapbook on the study shelf.',
        'Start the square with MURDE, then fill unused letters in order with I and J together. Read each pair as row then column.',
        '23 15 34 34 21 13 gives C E L L A R. Set the wheels to CELLAR.'
      ],
      children: ['study-poker-node']
    },
    {
      id: 'study-poker-node',
      shortNarrative: 'A brick springs loose. You take the iron poker.',
      locationId: 'study',
      parentId: 'study-diary',
      type: 'item',
      label: 'Iron Poker',
      narrative: 'You reach into the secret brick compartment behind the grate — a hidden spring-latch releases — and pull out a heavy iron poker.',
      rewardItem: 'study-poker',
      children: []
    },
    {
      id: 'study-clock-case',
      shortNarrative: 'The poker splits the seam. A brass catch beneath the dial waits for a word.',
      locationId: 'study',
      parentId: null,
      type: 'locked',
      label: 'Grandfather Clock',
      lockedByItem: 'study-poker',
      lockedNarrative: 'The grandfather clock\'s wooden casing is jammed shut, possibly containing something inside. The seam is narrow — you need a heavy metal tool to pry it open.',
      narrative: 'The poker pries the casing open. Two keys hang behind the pendulum, held by a brass catch.',
      children: ['study-clock-puzzle']
    },
    {
      id: 'study-clock-puzzle',
      propStyle: 'blueprint',
      widget: { type: 'dial', mode: 'letters', length: 7, style: 'brass' },
      locationId: 'study',
      parentId: 'study-clock-case',
      type: 'puzzle',
      label: 'Clock Face',
      narrative: 'Seven marks circle the brass catch.\n| ──┐   │  │    │    ┌──  \\·/  \\ /\n|   │   │  │·   │·   │·    V    V\n|   │ ──┘  └──  └──  └──\n“Where does the traitor swing?”',
      question: 'Match the seven marks to the Draftsman’s Sketch. Where does the traitor swing?',
      answer: 'gallows',
      hints: [
        'Look for a sketch of the clock tower in the study.',
        'Trace the walls around each letter. G has a ceiling and a right wall. A dot selects the second grid or cross.',
        'The marks read G A L L O W S. Set the seven wheels to GALLOWS.'
      ],
      children: ['study-cons-key-node', 'study-cellar-key-node']
    },
    {
      id: 'study-cons-key-node',
      locationId: 'study',
      parentId: 'study-clock-puzzle',
      type: 'item',
      label: 'Conservatory Key',
      narrative: 'You take a brass key labeled "Glass Conservatory" from the clock mechanism.',
      rewardItem: 'study-conservatory-key',
      children: []
    },
    {
      id: 'study-cellar-key-node',
      locationId: 'study',
      parentId: 'study-clock-puzzle',
      type: 'item',
      label: 'Cellar Key',
      narrative: 'You take a heavy iron key labeled "Wine Cellar" from the clock mechanism.',
      rewardItem: 'study-cellar-key',
      children: []
    },
    {
      id: 'study-door',
      shortNarrative: 'The key turns. Mist curls around the oak door.',
      locationId: 'study',
      parentId: null,
      type: 'locked',
      label: 'Large Oak Door',
      lockedByItem: 'study-conservatory-key',
      lockedNarrative: 'The heavy oak door leading to the Glass Conservatory is locked. It requires the Conservatory Key.',
      narrative: 'You insert the Conservatory Key and turn it. The heavy lock clicks open, revealing a path to the conservatory.',
      children: ['study-to-conservatory']
    },
    {
      id: 'study-to-conservatory',
      locationId: 'conservatory',
      parentId: 'study-door',
      type: 'dialogue',
      label: 'Enter the Conservatory',
      narrative: 'You step through the oak door into the misty Glass Conservatory. Plant tables and glass panels surround you.',
      children: []
    },
    {
      id: 'study-hatch',
      shortNarrative: 'The iron lid lifts to reveal a ladder into the cellar.',
      locationId: 'study',
      parentId: null,
      type: 'locked',
      label: 'Servant\'s Hatch',
      lockedByItem: 'study-cellar-key',
      lockedNarrative: 'An iron hatch in the floor leading down to the Wine Cellar is locked tight. It requires the Cellar Key.',
      narrative: 'You unlock the hatch using the Cellar Key and lift the heavy iron lid. A wooden ladder leads down into the dark basement.',
      children: ['study-to-cellar']
    },
    {
      id: 'study-to-cellar',
      locationId: 'wine-cellar',
      parentId: 'study-hatch',
      type: 'dialogue',
      label: 'Descent to Wine Cellar',
      narrative: 'You climb down the ladder into the cold, damp air of the Wine Cellar. Dusty bottles line the iron racks.',
      children: ['study-hatch-note']
    },
    {
      id: 'study-hatch-note',
      propStyle: 'plaque',
      shortNarrative: '“A mirror matches A to Z, B to Y, and C to X. Read from both ends to find the center.”',
      locationId: 'wine-cellar',
      parentId: 'study-to-cellar',
      type: 'dialogue',
      label: 'Scratched Hatch Slab',
      narrative: 'A stone block near the ladder is scratched with a simple mirror-writing guide:\n\n"A mirror matches A to Z, B to Y, and C to X. Read from both ends to find the center."',
      children: []
    },
    {
      id: 'study-staff-roster',
      propStyle: 'scroll',
      shortNarrative: 'Dr. Marcus Thorne — Doctor\nHenri Delacroix — Chef\nEdmund Barrow — Butler & Head of Staff\nMiss Clara Vane — Lady’s Maid\nMr. Alan Redwick — Family Lawyer',
      locationId: 'study',
      parentId: null,
      type: 'dialogue',
      label: 'Staff Roster',
      narrative: 'A yellowed staff roster is tacked to the wall beside the servant\'s hatch. Five names are listed in meticulous copperplate:\n\n  Dr. Marcus Thorne — Doctor\n  Chef Henri Delacroix\n  Edmund Barrow — Butler & Head of Staff\n  Miss Clara Vane — Lady\'s Maid\n  Mr. Alan Redwick — Family Lawyer\n\nThe ink has faded with age, but every name is still legible.',
      children: []
    },
    {
      id: 'study-safe',
      shortNarrative: 'Behind the steel door, a ledger covers a false panel.',
      locationId: 'study',
      parentId: null,
      type: 'locked',
      label: 'Wall Safe',
      lockedByItem: 'study-safe-key',
      lockedNarrative: 'A heavy metal Wall Safe is set into the oak paneling. It is locked and requires the safe key.',
      narrative: 'You unlock the wall safe. The heavy door swings open, revealing a collection of private papers and a secret compartment.',
      children: ['study-safe-puzzle']
    },
    {
      id: 'study-safe-puzzle',
      propStyle: 'paper',
      widget: { type: 'keypad', maxLength: 4, style: 'steel', displayLabel: 'RECEIPT NO.' },
      locationId: 'study',
      parentId: 'study-safe',
      type: 'puzzle',
      label: 'Safe Ledger',
      narrative: '“One charge bears the wrong locker for its initials. Enter that receipt number.”\n| No.   Locker  Signed\n| 1728    I      M.T.\n| 1451    J      E.B.\n| 1892    G      A.R.\n| 1530    K      C.V.\n| 1604    J      H.D.',
      question: 'Compare the roster and locker assignments. Enter the four-digit number of the forged charge.',
      answer: '1451',
      hints: [
        'The study roster gives names. The cellar lockers give jobs.',
        'Match the initials to the staff, then check each job against its locker. Two people charged the same locker. Only its owner belongs there.',
        'J belongs to Henri Delacroix, the Chef. E.B. belongs at H. Enter the false receipt number 1451.'
      ],
      children: ['study-safe-compartment']
    },
    {
      id: 'study-safe-compartment',
      propStyle: 'tome',
      shortNarrative: 'The false charge paid for a vial of poison. A trowel marks the Flora Journal.\n“Each plant appears once per row and column. Rose at top left.”',
      locationId: 'study',
      parentId: 'study-safe-puzzle',
      type: 'dialogue',
      label: 'Flora Journal',
      narrative: 'A bill for poison is pinned to the forged receipt. A brass trowel marks a page in the Flora Journal. “Each plant appears once in every row and column of the four-by-four display. A rose anchors the top left.”',
      children: ['study-trowel-node']
    },
    {
      id: 'study-trowel-node',
      locationId: 'study',
      parentId: 'study-safe-compartment',
      type: 'item',
      label: 'Garden Trowel',
      narrative: 'You take the brass trowel from the safe compartment.',
      rewardItem: 'cons-trowel',
      children: []
    },
    {
      id: 'study-will',
      propStyle: 'scroll',
      shortNarrative: '“I leave my entire estate to my dearest relative. I have written their name in our family’s mirror script.”\nB V E I Z S\nThe brass clasp bears a tiny hand mirror.',
      widget: { type: 'dial', mode: 'letters', length: 6, style: 'brass' },
      locationId: 'study',
      parentId: null,
      type: 'puzzle',
      label: 'Will and Testament',
      narrative: 'A parchment document sits on the desk. A brass letter padlock secures the document — its clasp is engraved with a hand mirror, as though Blackwood guarded the heir\'s name twice over.',
      question: 'The document reads:\n\n"To my dearest relative, I leave my entire estate. I have written their name in the mirror script of our family:\n\nB V E I Z S\n\nMay they govern my legacy well."',
      answer: 'harvey',
      hints: [
        'Look for the family script at the cellar ladder and a private note in the winery ledger.',
        'Pair opposite letters of the alphabet, then follow the ledger note and read the result backwards.',
        'BVEIZS gives YEVRAH. Reverse it and set the clasp to HARVEY.'
      ],
      children: ['study-will-cabinet']
    },
    {
      id: 'study-will-cabinet',
      propStyle: 'paper',
      shortNarrative: 'Under the will lie a key, a family crest and a torn diary page.\n“I know they are trying to kill me. They have been slipping POISON into my evening wine…”',
      locationId: 'study',
      parentId: 'study-will',
      type: 'dialogue',
      label: 'Will Compartment',
      narrative: 'The padlock clicks open. Beneath the will, you find a small drawer containing a key and the Blackwood family crest. A loose diary page reads: "I know they are trying to kill me. They have been slipping POISON into my evening wine..."',
      children: ['study-cabinet-key-node', 'study-master-seal-node']
    },
    {
      id: 'study-cabinet-key-node',
      locationId: 'study',
      parentId: 'study-will-cabinet',
      type: 'item',
      label: 'Cabinet Key',
      narrative: 'You take the key labeled "Plant Cabinet Key".',
      rewardItem: 'study-cabinet-key',
      children: []
    },
    {
      id: 'study-master-seal-node',
      locationId: 'study',
      parentId: 'study-will-cabinet',
      type: 'item',
      label: 'Blackwood Family Crest',
      narrative: 'You take the heavy brass Blackwood family crest.',
      rewardItem: 'study-master-seal',
      children: []
    },

    // Glass Conservatory Nodes
    {
      id: 'cons-scytale-helper',
      propStyle: 'plaque',
      shortNarrative: 'A carving shows leather wound around a staff. “With N letters per turn, every Nth letter lines up. Read along the staff.”',
      locationId: 'conservatory',
      parentId: null,
      type: 'dialogue',
      label: 'Fallen Pillar',
      narrative: 'A mossy stone pillar has fallen near the path. A carving shows a strip of leather wrapped around a wooden staff. The text reads:\n\n"A staff of size N winds the leather, making letters align vertically every N steps. Read along the length of the staff to reveal the words."',
      children: []
    },
    {
      id: 'cons-plants',
      shortNarrative: 'Mist spills out around a coil of leather and a brass cylinder.',
      locationId: 'conservatory',
      parentId: null,
      type: 'locked',
      label: 'Exotic Cabinet',
      lockedByItem: 'study-cabinet-key',
      lockedNarrative: 'An exotic plant cabinet is locked behind a glass door. The keyway is leaf-shaped.',
      narrative: 'You unlock the display cabinet. Damp mist spills out, revealing a rolled strip of leather and a brass cylinder.',
      children: ['cons-scytale']
    },
    {
      id: 'cons-scytale',
      propStyle: 'paper',
      widget: { type: 'dial', mode: 'letters', length: 4, style: 'brass' },
      locationId: 'conservatory',
      parentId: 'cons-plants',
      type: 'puzzle',
      label: 'Leather Strip',
      narrative: 'Four letters fit around the cylinder. Crosses mark spare leather.\n| D N S X I T O X\n| G H I X I E L X\nSet the rings to the last word of the instruction.',
      question: 'Wind four letters per turn. What is the last word, ignoring X padding?',
      answer: 'soil',
      hints: [
        'The fallen pillar shows how to wind the strip.',
        'Write four letters per row. Read down each column from the left, ignoring the column of Xs.',
        'DIGI / NTHE / SOIL reads “Dig in the soil.” Set the rings to SOIL.'
      ],
      children: ['cons-locker-key-node']
    },
    {
      id: 'cons-locker-key-node',
      locationId: 'conservatory',
      parentId: 'cons-scytale',
      type: 'item',
      label: 'Locker Key',
      narrative: 'A compartment under the cylinder clicks open as the brass gears align. Inside is a key labeled "Locker Key".',
      rewardItem: 'cellar-locker-key',
      children: []
    },
    {
      id: 'cons-statue',
      locationId: 'conservatory',
      parentId: null,
      type: 'dialogue',
      label: 'Maiden Statue',
      narrative: 'A stone statue of a maiden holds a weeping vase over a circular pool of water.',
      children: ['cons-fountain']
    },
    {
      id: 'cons-fountain',
      propStyle: 'plaque',
      shortNarrative: '“Set the basin gauge.”\nWatch the pulses or listen to the drips. Each group gives one digit.',
      widget: { type: 'keypad', maxLength: 3, style: 'steel', displayLabel: 'BASIN SETTING' },
      locationId: 'conservatory',
      parentId: 'cons-statue',
      type: 'puzzle',
      label: 'Dripping Basin',
      narrative: 'Watch the light or listen to the drops. Each group sets one digit on the basin gauge.',
      question: 'Set the three digits in playback order.',
      answer: '324',
      hints: [
        'Notice where the pitcher pauses.',
        'Count each flash or drip once. Start a new count after each long pause and keep the groups in order.',
        'The groups contain three, two and four drops. Enter 324.'
      ],
      sound: {
        type: 'rhythm',
        notes: [
          { pitch: 'C4', dur: 200, rest: false },
          { pitch: 'C4', dur: 200, rest: false },
          { pitch: 'C4', dur: 200, rest: false },
          { pitch: 'C4', dur: 600, rest: true },
          { pitch: 'C4', dur: 200, rest: false },
          { pitch: 'C4', dur: 200, rest: false },
          { pitch: 'C4', dur: 600, rest: true },
          { pitch: 'C4', dur: 200, rest: false },
          { pitch: 'C4', dur: 200, rest: false },
          { pitch: 'C4', dur: 200, rest: false },
          { pitch: 'C4', dur: 200, rest: false },
          { pitch: 'C4', dur: 1000, rest: true }
        ]
      },
      children: ['cons-fountain-plaque-node']
    },
    {
      id: 'cons-fountain-plaque-node',
      propStyle: 'plaque',
      shortNarrative: 'Basin setting — 324\n“Use this order at the cellar barrel.”',
      locationId: 'conservatory',
      parentId: 'cons-fountain',
      type: 'dialogue',
      label: 'Stone Plaque',
      narrative: 'A stone plaque rises from the basin. “Basin setting — 324. Use this order at the cellar barrel.”',
      children: []
    },
    {
      id: 'cons-sundial',
      locationId: 'conservatory',
      parentId: null,
      type: 'dialogue',
      label: 'Stone Sundial',
      narrative: 'Moonlight catches a grid cut into the sundial beside the right-hand path.',
      children: ['cons-sundial-puzzle']
    },
    {
      id: 'cons-sundial-puzzle',
      propStyle: 'plaque',
      widget: { type: 'dial', mode: 'letters', length: 1, style: 'brass' },
      locationId: 'conservatory',
      parentId: 'cons-sundial',
      type: 'puzzle',
      label: 'Pedestal Grid',
      narrative: 'Numbers give shaded runs in each row and column. Leave at least one blank between runs.\n|       5 1 1 1 5\n| 1,1   . . . . .\n| 1,1   . . . . .\n|   5   . . . . .\n| 1,1   . . . . .\n| 1,1   . . . . .\nTurn the wheel to the shaded letter.',
      question: 'Which letter do the shaded runs form?',
      answer: 'h',
      hints: [
        'Start with lines that leave no room for blanks.',
        'A five fills its whole line. Check whether those strokes already satisfy each pair of ones.',
        'Two outer columns and a middle bar form H. Set the wheel to H.'
      ],
      children: ['cons-sundial-clue']
    },
    {
      id: 'cons-sundial-clue',
      propStyle: 'paper',
      shortNarrative: 'The shadow falls on H. A card underneath reads, “The Butler keeps to the shadows. His locker is the one the sundial points to.”',
      locationId: 'conservatory',
      parentId: 'cons-sundial-puzzle',
      type: 'dialogue',
      label: 'Sundial Clue',
      narrative: 'The shadow aligns, revealing a symbol: "The shadow points to the letter H." A card tucked under the sundial reads: "The Butler keeps to the shadows — his locker is the one the sundial points to."',
      children: []
    },
    {
      id: 'cons-planter',
      locationId: 'conservatory',
      parentId: null,
      type: 'locked',
      label: 'Soil Planter',
      lockedByItem: 'cons-trowel',
      lockedNarrative: 'A raised soil planter is overgrown with thick weeds. A gardening tool is required to dig through it.',
      narrative: 'You dig through the soil with the brass trowel, uncovering a locked brass box.',
      children: ['cons-soilbox']
    },
    {
      id: 'cons-soilbox',
      propStyle: 'plaque',
      shortNarrative: 'Fill the beds with rose (R), orchid (O), lily (L) and tulip (T). Read the plants at A, B, C and D in that order.\n| R | A |   | T |\n| B | T |   | O |\n| O | R | C |   |\n|   | L | O | D |',
      widget: { type: 'dial', mode: 'letters', length: 4, style: 'brass' },
      locationId: 'conservatory',
      parentId: 'cons-planter',
      type: 'puzzle',
      label: 'Plant Layout',
      narrative: 'The brass box has a plant grid containing Rose (R), Orchid (O), Lily (L), and Tulip (T). Fill the gaps, then read the four unknown values in order (A, B, C, D) for the code.',
      question: 'The plant layout grid shows:\n\n+---+---+---+---\n| R | A |   | T |\n+---+---+---+---\n| B | T |   | O |\n+---+---+---+---\n| O | R | C |   |\n+---+---+---+---\n|   | L | O | D |\n+---+---+---+---',
      answer: 'oltr',
      hints: [
        'Check the Flora Journal behind the safe ledger.',
        'Column two lacks only the orchid. Cross off plants already present in each row and column, including the unmarked beds.',
        'A is orchid, B lily, C tulip and D rose. Set the wheels to OLTR.'
      ],
      children: ['cons-cellar-tap-node']
    },
    {
      id: 'cons-cellar-tap-node',
      locationId: 'conservatory',
      parentId: 'cons-soilbox',
      type: 'item',
      label: 'Brass Tap',
      narrative: 'The brass box swings open as its concealed spring releases, containing a heavy brass barrel tap.',
      rewardItem: 'cellar-tap',
      children: []
    },

    // Wine Cellar & Vault Nodes
    {
      id: 'cellar-monogrammed-tray',
      locationId: 'wine-cellar',
      parentId: null,
      type: 'dialogue',
      label: 'Monogrammed Tray',
      narrative: 'E.B. is engraved on the silver tray. Under the lone glass, tonight’s invitation bears a pencilled order.\n“Blackwood’s wine. Private service by the tray’s owner alone.”',
      children: []
    },
    {
      id: 'cellar-racks',
      locationId: 'wine-cellar',
      parentId: null,
      type: 'dialogue',
      label: 'Dusty Wine Racks',
      narrative: 'Neat iron racks line the walls, filled with dusty, cobwebbed wine bottles.',
      children: ['cellar-ledger']
    },
    {
      id: 'cellar-ledger',
      propStyle: 'paper',
      widget: { type: 'dial', mode: 'letters', length: 4, style: 'brass' },
      locationId: 'wine-cellar',
      parentId: 'cellar-racks',
      type: 'puzzle',
      label: 'Winery Ledger',
      narrative: 'Lay the grille over the page. Read X windows across each row from the top. Turn only the grille clockwise a quarter turn. Read all four positions once.\n| Page     Grille\n| C T L K  X . . .\n| B U E H  . . . X\n| R E R A  . X . .\n| Y C T S  . X . .\nSet the clasp to the last word.',
      question: 'Read the four positions of the rotating grille. Which object should you inspect?',
      answer: 'tray',
      hints: [
        'Each X exposes one letter on the same spot of the page.',
        'The first pass gives CHEC. The upper left window moves to the upper right. Join all four passes before dividing the words.',
        'CHEC / KBUT / LERS / TRAY reads “Check butler’s tray.” Set the clasp to TRAY.'
      ],
      children: ['cellar-ledger-note']
    },
    {
      id: 'cellar-ledger-note',
      propStyle: 'scroll',
      shortNarrative: '“Our mirror script is too easily guessed. On my will I wrote the heir’s name backwards before enciphering it. Reverse what the cipher reveals.”',
      locationId: 'wine-cellar',
      parentId: 'cellar-ledger',
      type: 'dialogue',
      label: 'Ledger Note',
      narrative: 'A private letter from Lord Blackwood is slipped inside the ledger: "Our family\'s Atbash mirror script is too easily guessed. On my will, I wrote the heir\'s name backwards before enciphering it — reverse what the cipher reveals."',
      children: []
    },
    {
      id: 'cellar-lockers',
      locationId: 'wine-cellar',
      parentId: null,
      type: 'locked',
      label: 'Suspect Lockers',
      lockedByItem: 'cellar-locker-key',
      lockedNarrative: 'A row of suspect lockers is locked by a heavy brass chain. It requires the locker key.',
      narrative: 'You unlock the chain, allowing you to examine the individual lockers.',
      children: ['cellar-lockers-puzzle']
    },
    {
      id: 'cellar-lockers-puzzle',
      propStyle: 'paper',
      widget: { type: 'dial', mode: 'letters', length: 5, style: 'steel' },
      locationId: 'wine-cellar',
      parentId: 'cellar-lockers',
      type: 'puzzle',
      label: 'Locker Code',
      narrative: 'The Chef has J. The Doctor stands immediately left of the Chef. The Maid stands somewhere right of the Lawyer.\nThe Butler keeps to the sundial’s shadow.\nSet G H I J K to the initials of the jobs in order.',
      question: 'Enter the five job initials in order from locker G to K.',
      answer: 'lbdcm',
      hints: [
        'Look under the conservatory sundial to place the Butler.',
        'Fix the Chef and Doctor together. Place the Butler at the shadow letter, then assign the two remaining jobs from left to right.',
        'Lawyer, Butler, Doctor, Chef, Maid. Set the five wheels to LBDCM.'
      ],
      children: ['cellar-safe-key-node']
    },
    {
      id: 'cellar-safe-key-node',
      locationId: 'wine-cellar',
      parentId: 'cellar-lockers-puzzle',
      type: 'item',
      label: 'Safe Key',
      narrative: 'Locker K swings open, revealing Lord Blackwood\'s safe key.',
      rewardItem: 'study-safe-key',
      children: []
    },
    {
      id: 'cellar-barrel',
      locationId: 'wine-cellar',
      parentId: null,
      type: 'locked',
      label: 'Heavy Oak Barrel',
      lockedByItem: 'cellar-tap',
      lockedNarrative: 'A massive wine barrel has a tap hole, but the tap is missing.',
      narrative: 'The brass tap fits a dry socket. Turning it uncovers a row of numbered pins beneath the rim.',
      children: ['cellar-barrel-puzzle']
    },
    {
      id: 'cellar-barrel-puzzle',
      propStyle: 'paper',
      widget: { type: 'keypad', maxLength: 3, style: 'steel', displayLabel: 'PIN STAMPS' },
      locationId: 'wine-cellar',
      parentId: 'cellar-barrel',
      type: 'puzzle',
      label: 'Barrel Pins',
      narrative: '“The fountain sets the order. Read the stamps on those pins.”\n| Pin     1 2 3 4\n| Stamp   8 1 7 6\nA spring holds the tap in place.',
      question: 'Use the basin code as pin numbers in order. Enter the three stamped digits.',
      answer: '716',
      hints: [
        'Look at the plaque that rose beneath the maiden’s pitcher.',
        'Use each digit of the basin setting to select a pin. Copy the stamp below it, keeping the same order.',
        'Pins 3, 2 and 4 carry stamps 7, 1 and 6. Enter 716.'
      ],
      children: ['cellar-vault-key-node']
    },
    {
      id: 'cellar-vault-key-node',
      locationId: 'wine-cellar',
      parentId: 'cellar-barrel-puzzle',
      type: 'item',
      label: 'Vault Key',
      narrative: 'The tap springs free. A dry compartment holds an iron key and a torn note.\n“I put the poison in his wine. He was about to uncover my false charges.”',
      rewardItem: 'cellar-vault-key',
      children: []
    },
    {
      id: 'cellar-vault-door',
      locationId: 'wine-cellar',
      parentId: null,
      type: 'locked',
      label: 'Secret Vault Door',
      lockedByItem: 'cellar-vault-key',
      lockedNarrative: 'The vault door is made of solid steel and requires the vault key.',
      narrative: 'You unlock the steel vault door, revealing a small, reinforced inner chamber.',
      children: ['cellar-inner-sanctum']
    },
    {
      id: 'cellar-inner-sanctum',
      locationId: 'wine-cellar',
      parentId: 'cellar-vault-door',
      type: 'locked',
      label: 'Sealed Writing Desk',
      lockedByItem: 'study-master-seal',
      lockedNarrative: 'A recess in the writing desk matches the crest on Blackwood’s will.',
      narrative: 'The crest presses into the desk. A witness statement slides out beside the release lever.',
      children: ['cellar-console']
    },
    {
      id: 'cellar-console',
      propStyle: 'plaque',
      widget: { type: 'dial', mode: 'letters', length: 6, style: 'brass' },
      epilogue: 'The lever drops. Upstairs, the grandfather clock strikes once and the iron seal lifts.\n\nBlackwood had found the forged charge for poison. His butler, Edmund Barrow, served him one last glass of wine to keep him silent.\n\nYou carry the receipt, the confession and the silver tray out into the night. Scotland Yard will want all three.',
      locationId: 'wine-cellar',
      parentId: 'cellar-inner-sanctum',
      type: 'puzzle',
      label: 'The Accusation',
      isMeta: true,
      narrative: '“I saw the keeper of locker H slip the poison into Blackwood’s glass. The silver tray bore the keeper’s initials.”\nCheck the tray against the study roster. Set the lever to the poisoner’s surname.',
      question: 'Which surname matches both the tray and locker H?',
      answer: 'barrow',
      hints: [
        'Compare the witness statement with the cellar tray and the staff roster.',
        'Locker H belongs to the Butler. Match the initials E.B. on the tray to his full name. Use only his family name.',
        'The Butler is Edmund Barrow. Set the six wheels to BARROW.'
      ],
      children: []
    }
  ]
};

export default data;
