import type { EscapeRoomData } from '../../../src/types/shared.js';

const data: EscapeRoomData = {
  id: 'magician-alibi',
  name: 'The Magician\'s Alibi',
  description: 'Condemned for a magistrate\'s murder you did not commit, you have one night in Blackthorn Prison. A vanished illusionist has hidden a chain of puzzles that can expose the real culprit and open a path to freedom.',
  difficulty: 'hard',
  intro: 'The execution bell is due at dawn. In Blackthorn Prison, your cell has been sealed since Magistrate Vale was killed — to everyone but a man who once vanished from a locked stage — though the bloodied knife was found in another man\'s hand and your protest was buried beneath the verdict. Tonight, a deck of cards slides under the door. The ace of spades has been cut open. Inside is a note in violet ink:\n\nI performed at Vale\'s theater the night he died. You were framed. The real evidence is locked beneath the prison, and the warden has buried the one thing that clears you. Follow my marks. Do not trust any sentence that looks too clean.\n- Silas Vane\n\nA key turns somewhere beyond the wall. The corridor lights go dark. If Silas is still helping you, he has chosen riddles instead of ropes.',
  locations: [
    {
      id: 'cell-17',
      name: 'Cell Seventeen',
      description: 'Violet light cuts through the bars. Fresh mortar dust freckles the straw.',
      sceneImage: 'magician-alibi/cell-17',
      hotspots: [
        { nodeId: 'cell-iron-bars', label: 'Cell Gate', x: 5, y: 6, w: 37, h: 75, leadsToLocationId: 'evidence-office', leadsToLabel: 'Enter Evidence Office →', requiresSolvedPuzzleId: 'cell-copper-ladder' },
        { nodeId: 'cell-loose-mortar', label: 'Loose Block', x: 43, y: 49, w: 14, h: 17 },
        { nodeId: 'cell-wall-recess', label: 'Gate Control', x: 62, y: 43, w: 16, h: 15 },
        { nodeId: 'cell-cot', label: 'Straw Cot', x: 48, y: 67, w: 49, h: 20 }
      ]
    },
    {
      id: 'evidence-office',
      name: 'The Evidence Office',
      description: 'A gas lamp burns over an open ledger. Ink still pools beneath the table.',
      sceneImage: 'magician-alibi/evidence-office',
      hotspots: [
        { nodeId: 'office-evidence-cabinet', label: 'Evidence Cabinet', x: 2, y: 6, w: 30, h: 79 },
        { nodeId: 'office-spring-panel', label: 'Spring Panel', x: 34, y: 14, w: 16.5, h: 67, leadsToLocationId: 'clockwork-workshop', leadsToLabel: 'Enter Workshop →' },
        { nodeId: 'office-exam-table', label: 'Examination Table', x: 52, y: 45, w: 46, h: 19 },
        { nodeId: 'office-locked-drawer', label: 'Locked Drawer', x: 53.5, y: 66, w: 22.5, h: 17.5 }
      ]
    },
    {
      id: 'clockwork-workshop',
      name: 'The Clockwork Workshop',
      description: 'A porcelain face tilts toward the moon. Something ticks inside the hollow chest.',
      sceneImage: 'magician-alibi/clockwork-workshop',
      hotspots: [
        { nodeId: 'workshop-chapel-door', label: 'Chapel Service Door', x: 6, y: 15, w: 16, h: 67, leadsToLocationId: 'chapel', leadsToLabel: 'Enter Chapel →' },
        { nodeId: 'workshop-wire-automaton', label: 'Wire Automaton', x: 35.5, y: 12, w: 29, h: 44 },
        { nodeId: 'workshop-brass-drawers', label: 'Brass Drawers', x: 29, y: 58, w: 39, h: 15 },
        { nodeId: 'workshop-workbench', label: 'Workbench', x: 69, y: 23, w: 30, h: 33 },
        { nodeId: 'workshop-card-trick-lock', label: 'Card Lock', x: 69, y: 65, w: 20, h: 23 }
      ]
    },
    {
      id: 'chapel',
      name: 'The Prison Chapel',
      description: 'Ash gathers at the foot of the confessional. A violet spade hangs over the altar.',
      sceneImage: 'magician-alibi/chapel',
      hotspots: [
        { nodeId: 'chapel-confessional', label: 'Confessional', x: 6, y: 12, w: 22.5, h: 60 },
        { nodeId: 'chapel-stained-glass', label: 'Stained Glass', x: 37, y: 0, w: 25, h: 41 },
        { nodeId: 'chapel-organ-bench', label: 'Organ Bench', x: 69, y: 40, w: 30, h: 41 },
        { nodeId: 'chapel-trapdoor', label: 'Trapdoor', x: 8.5, y: 75, w: 38, h: 21, leadsToLocationId: 'understage', leadsToLabel: 'Enter Understage →' }
      ]
    },
    {
      id: 'understage',
      name: 'The Understage',
      description: 'The prison swallowed Blackthorn Playhouse whole. The empty seats still face the stage.',
      sceneImage: 'magician-alibi/understage',
      hotspots: [
        { nodeId: 'understage-velvet-curtains', label: 'Velvet Curtains', x: 0, y: 0, w: 19, h: 82 },
        { nodeId: 'understage-iron-door', label: 'Black Iron Door', x: 38, y: 5, w: 21, h: 61 },
        { nodeId: 'understage-morse-reference', label: 'Telegraph Codebook', x: 64.5, y: 11.5, w: 27, h: 29 },
        { nodeId: 'understage-telegraph-key', label: 'Telegraph Key', x: 68, y: 46, w: 29, h: 20 },
        { nodeId: 'understage-floor-tile-square', label: 'Stage Trap Pit', x: 19.5, y: 68.5, w: 28.5, h: 22 }
      ]
    }
  ],
  nodes: [
    // ===== CELL SEVENTEEN =====
    {
      id: 'cell-cot',
      locationId: 'cell-17',
      parentId: null,
      type: 'dialogue',
      label: 'Straw Cot',
      narrative: 'You kneel beside the straw cot. The mortar between two stones near the floor is crumbling — one block shifts under your fingers. Behind it, a thin strip of paper is wedged into a hollow. Nearby, a recessed panel in the wall has a narrow slot; something is meant to slide into it.',
      shortNarrative: 'Mortar crumbles onto the straw. One stone shifts under your thumb. Beside it, a narrow slot cuts across the wall.',
      children: ['cell-loose-mortar', 'cell-wall-recess']
    },
    {
      id: 'cell-loose-mortar',
      locationId: 'cell-17',
      parentId: 'cell-cot',
      type: 'dialogue',
      label: 'Loose Mortar Block',
      narrative: 'The block pulls free. A narrow strip of paper slides out, but it carries no sentence. Four clipped impressions are stamped across it like pieces of a stage magician\'s private shorthand. A brass latch on the cell wall beside it has no visible keyhole.',
      shortNarrative: 'Behind the stone lies a strip of paper with four stamped lines. The brass latch has no keyhole.',
      children: ['cell-wall-latch']
    },
    {
      id: 'cell-wall-latch',
      locationId: 'cell-17',
      parentId: 'cell-loose-mortar',
      type: 'puzzle',
      label: 'Brass Wall Latch',
      narrative: 'The impressions sit beneath one another and the latch has six letter slots. You press your ear to the brass — it\'s hollow, waiting for a word.',
      shortNarrative: 'THE ROMAN SIGN FOR FIVE\nAN INDEFINITE ARTICLE\nTHE LONELY SELF\nTHE SOUND THAT STOPS A STAGE WHISPER\n\nJoin the fragments. Whisper the six letters into the latch.',
      propStyle: 'paper',
      widget: { type: 'dial', mode: 'letters', length: 6, style: 'brass' },
      question: 'The strip is stamped:\n\nTHE ROMAN SIGN FOR FIVE\nAN INDEFINITE ARTICLE\nTHE LONELY SELF\nTHE SOUND THAT STOPS A STAGE WHISPER\n\nThe impressions sit beneath one another. The latch has six letter slots. What word is hidden in the fragments?',
      answer: 'vanish',
      hints: [
        'Each stamp stands for a short piece of the word. Start with the Roman numeral.',
        'Five gives V. Try both English indefinite articles and use the six slots to decide which fits. Finish with the word for yourself and a hush.',
        'Join the fragments in order: V + AN + I + SH = VANISH.'
      ],
      children: ['cell-silas-card', 'cell-cipher-method']
    },
    {
      id: 'cell-silas-card',
      locationId: 'cell-17',
      parentId: 'cell-wall-latch',
      type: 'item',
      label: 'Silas\'s Playing Card',
      narrative: 'A playing card slips out. Six cuts in the paper glow violet when you hold it to the light. The repeating name beneath them matches the signature.\n\nE Q C R G J\nS I L A S S\n\n— Silas Vane',
      shortNarrative: 'Violet ink shines through six cuts in the card. Beneath them, a name repeats.\n\nE Q C R G J\nS I L A S S\n\n— Silas Vane',
      propStyle: 'paper',
      rewardItem: 'silas-card'
    },
    {
      id: 'cell-cipher-method',
      locationId: 'cell-17',
      parentId: 'cell-wall-latch',
      type: 'dialogue',
      label: 'Silas\'s Cipher Method',
      narrative: 'Silas\'s performances always used the Vigenère cipher — a rotating shift where each letter of a keyword tells you how many steps to move backward through the alphabet. Write the keyword beneath the ciphertext, repeating it to match the length. With A=0, B=1, C=2 through Z=25, subtract each keyword letter\'s value from the ciphertext letter above it. SILAS means S=18, I=8, L=11, A=0, S=18. The card in your hand has both the scrambled message and the performer\'s name around the edge — one is the lock, the other is the key.',
      shortNarrative: 'Repeat SILAS beneath the six letters. Count backward through the alphabet by the value of each letter below, wrapping past A to Z.\n\nA = 0, B = 1 … Z = 25\nS = 18, I = 8, L = 11, A = 0, S = 18',
      propStyle: 'tome',
      children: []
    },
    {
      id: 'cell-iron-bars',
      locationId: 'cell-17',
      parentId: null,
      type: 'dialogue',
      label: 'Cell Gate',
      narrative: 'The iron bars overlook a dark corridor. Tiny card-suit marks are carved into the stone beside them — hearts, diamonds, clubs, spades — Silas\'s signature, left wherever he passed. A cut in one bar catches the light at a strange angle.',
      shortNarrative: 'The gate is bolted. Across the corridor, a brass sign reads “Evidence Office.” Violet light slips through a cut in one bar.',
      children: ['cell-cipher-puzzle']
    },
    {
      id: 'cell-cipher-puzzle',
      locationId: 'cell-17',
      parentId: 'cell-iron-bars',
      type: 'puzzle',
      label: 'Cipher Puzzle',
      narrative: 'The wall latch yielded a playing card bearing a six-letter string and the performer\'s name. Hold it to the violet light and recall the cipher method Silas left beside it — the magician\'s name turns each letter backward by a different amount.',
      shortNarrative: '“A name turns every letter.”\n\nHold the marked card to the violet light. Look behind the brass latch for the card and Silas’s instructions.',
      propStyle: 'paper',
      widget: { type: 'dial', mode: 'letters', length: 6, style: 'steel' },
      question: 'What word does the marked card reveal when you turn each letter back by the name beneath it?',
      answer: 'mirror',
      hints: [
        'Look behind the brass latch near the cot for a playing card and a note about shifting letters.',
        'Repeat SILAS under the message. Counting from A = 0, move the first letter E back 18 places for S. That gives M. Continue across the card.',
        'E minus S = M, Q minus I = I, C minus L = R, R minus A = R, G minus S = O, J minus S = R. The word is MIRROR.'
      ],
      children: ['cell-cut-in-bars']
    },
    {
      id: 'cell-cut-in-bars',
      locationId: 'cell-17',
      parentId: 'cell-cipher-puzzle',
      type: 'dialogue',
      label: 'Cut in the Bars',
      narrative: 'The solved word catches the violet light. The card\'s polished back acts like a mirror, reflecting a narrow gap in the iron bars. Wedged inside is a copper strip engraved with five rungs. The strip\'s width matches the slot in the recessed wall panel beside the cot — it was clearly cut to fit there.',
      shortNarrative: 'The card’s polished back catches a glint of copper inside the cut. The strip looks just wide enough for the slot by the cot.',
      children: ['cell-copper-strip']
    },
    {
      id: 'cell-copper-strip',
      locationId: 'cell-17',
      parentId: 'cell-cut-in-bars',
      type: 'item',
      label: 'Copper Strip',
      narrative: 'You work the copper strip free. Five rungs are engraved along it: CAGE at the top, then a gouged gap where the second rung should be, followed by CAST, LAST, and LOST. A legal seal hangs beside the missing rung.',
      shortNarrative: 'Five rungs run down the strip. Someone gouged out the second and stamped the court seal beside it.\nCAGE → ____ → CAST → LAST → LOST',
      propStyle: 'plaque',
      rewardItem: 'copper-strip'
    },
    {
      id: 'cell-wall-recess',
      locationId: 'cell-17',
      parentId: 'cell-cot',
      type: 'locked',
      label: 'Gate Control',
      narrative: 'The strip slides into the slot above the cot. Four brass wheels spring out beneath the missing rung. As you turn one, the bolt on the cell gate twitches.',
      shortNarrative: 'The strip slides home. You turn a brass wheel and hear the bolt rattle on the cell gate.',
      lockedNarrative: 'A slot above the cot has copper scratches along its lip. A thin strip would fit.',
      lockedByItem: 'copper-strip',
      children: ['cell-copper-ladder']
    },
    {
      id: 'cell-copper-ladder',
      locationId: 'cell-17',
      parentId: 'cell-wall-recess',
      type: 'puzzle',
      label: 'Word Ladder',
      narrative: 'You study the engraving up close. The word ladder is incomplete — one rung has been chiseled away. A legal seal bearing the court\'s insignia hangs beside the gap, and a small brass keypad waits beneath it for the correct four letters.',
      shortNarrative: 'CAGE → ____ → CAST → LAST → LOST\n\nChange one letter per rung. The missing word names the matter a court hears.',
      propStyle: 'plaque',
      widget: { type: 'dial', mode: 'letters', length: 4, style: 'brass' },
      question: 'The ladder is marked:\n\nCAGE\n[____]\nCAST\nLAST\nLOST\n\nThe legal seal says: The missing rung must differ from both neighbors by exactly one letter, and it must name the matter the court hears. What four-letter word belongs in the gap?',
      answer: 'case',
      hints: [
        'The copper strip\'s five rungs form a word ladder — each rung changes one letter from the one above. Compare CAGE and CAST to see how the missing rung bridges them.',
        'The missing word shares three letters with CAGE and three with CAST, but the differing letter is not the same in both pairs. CAGE changes G, then changes E to reach CAST.',
        'CAGE changes G to S to make CASE, then CASE changes E to T to make CAST. The full ladder is CAGE → CASE → CAST → LAST → LOST. The missing rung is CASE.'
      ],
      children: ['cell-rotating-passage']
    },
    {
      id: 'cell-rotating-passage',
      locationId: 'cell-17',
      parentId: 'cell-copper-ladder',
      type: 'dialogue',
      label: 'The Gate Unlocks',
      narrative: 'The first bell masks the clatter of the bolt sliding back. Through the bars you see lamplight spilling from the evidence office across the corridor.',
      shortNarrative: 'The first bell tolls. The bolt slides back. You can push the cell gate open now.',
      children: []
    },

    // ===== EVIDENCE OFFICE =====
    {
      id: 'office-exam-table',
      locationId: 'evidence-office',
      parentId: null,
      type: 'dialogue',
      label: 'Examination Table',
      narrative: 'A long table sits beneath a burning gas lamp. Dust lies thick on every surface except a leather-bound evidence ledger, which has been recently handled. Its pages list the office\'s tagged exhibits, each one marked with a strange symbol.',
      shortNarrative: 'Dust covers the table except for a clean arc where someone opened the ledger.',
      children: ['office-evidence-ledger']
    },
    {
      id: 'office-evidence-ledger',
      locationId: 'evidence-office',
      parentId: 'office-exam-table',
      type: 'dialogue',
      label: 'Evidence Ledger',
      narrative: 'The evidence ledger is out of order:\n\n* — torn testimony\n= — court docket\n# — judicial seal\n? — exhibit ledger\n& — smudged fingerprint\n+ — inmate\'s key\n% — unsigned confession\n\nSilas has written in violet beneath the list: \'The marks keep nothing of their wards except the beginning.\'',
      shortNarrative: '* — torn testimony\n= — court docket\n# — judicial seal\n? — exhibit ledger\n& — smudged fingerprint\n+ — inmate’s key\n% — unsigned confession\n\n“The marks keep nothing of their wards except the beginning.”',
      propStyle: 'tome',
      children: []
    },
    {
      id: 'office-evidence-cabinet',
      locationId: 'evidence-office',
      parentId: null,
      type: 'puzzle',
      label: 'Evidence Cabinet',
      narrative: 'The evidence cabinet stands against the far wall, its door sealed with a word lock. Seven strange symbols are etched in a row above the dial — the same marks that label the entries in the evidence ledger. The dial waits for a seven-letter response.',
      shortNarrative: 'Seven marks from the evidence ledger sit above a seven-letter lock.',
      question: 'The cabinet shows:\n\n# % & * + = ?\n\nSilas has written beneath: \'The marks keep nothing of their wards except the beginning.\'\n\nWhat word should the cabinet accept?',
      answer: 'justice',
      hints: [
        'The examination table holds an evidence ledger that lists what each marked symbol represents. Cross-reference the cabinet\'s symbols with the ledger — Silas\'s note beneath the list tells you what to take from each entry.',
        'Match each symbol to the ledger and take the first letter of its entry. The cabinet starts with #, so judicial seal supplies J. Follow the marks on the lock.',
        'Read in cabinet order: # % & * + = ? gives J-U-S-T-I-C-E. Enter JUSTICE.'
      ],
      children: ['office-docket-key']
    },
    {
      id: 'office-docket-key',
      locationId: 'evidence-office',
      parentId: 'office-evidence-cabinet',
      type: 'item',
      label: 'Court Docket Key',
      narrative: 'The cabinet swings open. Among the tagged exhibits, a brass key stamped \'COURT DOCKET — DRAWER ACCESS\' rests on a velvet-lined tray. The examination table has a locked drawer this should fit.',
      shortNarrative: 'A brass key rests on velvet. The tag reads “COURT DOCKET — DRAWER ACCESS.”',
      rewardItem: 'court-docket-key'
    },
    {
      id: 'office-locked-drawer',
      locationId: 'evidence-office',
      parentId: null,
      type: 'locked',
      label: 'Locked Drawer',
      narrative: 'The key turns and the drawer slides open. A torn stub hangs from the red thread binding the trial dossier. On the next page, someone made the same mistake three times.',
      shortNarrative: 'The drawer slides open. One page has been torn from the red stitching. On the next, the same mistake appears three times.',
      lockedNarrative: 'The drawer bears a court seal. The evidence cabinet may hold the key.',
      lockedByItem: 'court-docket-key',
      children: ['office-case-file']
    },
    {
      id: 'office-case-file',
      locationId: 'evidence-office',
      parentId: 'office-locked-drawer',
      type: 'dialogue',
      label: 'Red-Thread Dossier',
      narrative: 'A torn stub clings to the red thread. The next page shows three lines, each with an identical misspelling. The altered word appears in different positions, as if someone tried to erase a bystander without tearing the page:\n\nEYE WINTESS\nSTAR WINTESS\nWINTESS STAND\n\nSilas has written beneath: \'The court erased a role by swapping two letters. The same pair, every time. The phrases remember who should stand here.\'',
      shortNarrative: 'EYE WINTESS\nSTAR WINTESS\nWINTESS STAND\n\n“The court erased a role by swapping two letters. The same pair, every time.”',
      propStyle: 'scroll',
      children: ['office-swapped-testimony']
    },
    {
      id: 'office-swapped-testimony',
      locationId: 'evidence-office',
      parentId: 'office-case-file',
      type: 'puzzle',
      label: 'Swapped Testimony',
      narrative: 'The misspelled word appears in three positions, yet the letters are always the same — two of them simply reversed. Behind the page, a seven-dial mechanism is primed to release something when the missing role is restored.',
      shortNarrative: 'Seven wheels press through the page. Two letters traded places in the same word three times.',
      question: 'EYE WINTESS\nSTAR WINTESS\nWINTESS STAND\n\nWhich courtroom role belongs in all three phrases?',
      answer: 'witness',
      hints: [
        'The trial dossier contains three lines, each with the same misspelling. EYE WINTESS, STAR WINTESS, WINTESS STAND — compare them side by side to see what person all three phrases need.',
        'WINTESS uses the right set of letters, but two are reversed. EYE needs a person, STAR needs a person, and STAND needs a person. Swap the pair that\'s out of order.',
        'Swap the N and T in WINTESS to get WITNESS: EYE WITNESS, STAR WITNESS, and WITNESS STAND.'
      ],
      children: ['office-spring-key']
    },
    {
      id: 'office-spring-key',
      locationId: 'evidence-office',
      parentId: 'office-swapped-testimony',
      type: 'item',
      label: 'Spring-Loaded Key',
      narrative: 'The page yields and a hidden compartment releases a tension-coiled key. You slide it out — it\'s shaped to fit the spring-loaded panel on the opposite wall.',
      shortNarrative: 'A coiled key springs out of the binding. Its tip matches the wall panel.',
      rewardItem: 'spring-key'
    },
    {
      id: 'office-spring-panel',
      locationId: 'evidence-office',
      parentId: null,
      type: 'locked',
      label: 'Spring Panel',
      narrative: 'The spring-loaded key fits perfectly. The panel retracts with a hiss, and cold workshop air rushes through the gap. Beyond it: the glint of brass gears and wire frames.',
      shortNarrative: 'The spring unwinds with a hiss. Beyond the panel, brass gears gleam in the dark.',
      lockedNarrative: 'A coil guards the panel. Look for a matching key in the dossier drawer.',
      lockedByItem: 'spring-key',
      children: ['office-to-workshop']
    },
    {
      id: 'office-to-workshop',
      locationId: 'clockwork-workshop',
      parentId: 'office-spring-panel',
      type: 'dialogue',
      label: 'Enter the Workshop',
      narrative: 'A second bell tolls from the cell block above as you step through the panel into a disused workshop. Gears, wire automata, and stage props clutter every surface. In the center stands a life-sized automaton, frozen mid-gesture. Four brass drawers are set into the wall beside it, and a faint mechanical hum vibrates through the floor.',
      shortNarrative: 'The second bell tolls overhead. A wire figure stands frozen mid-gesture. The floor hums beneath your feet.',
      children: []
    },

    // ===== CLOCKWORK WORKSHOP =====
    {
      id: 'workshop-brass-drawers',
      locationId: 'clockwork-workshop',
      parentId: null,
      type: 'puzzle',
      label: 'Brass Drawer Array',
      narrative: 'Four brass drawers have enamel labels. A small keyhole sits beside the gear slot in the automaton’s chest.',
      shortNarrative: 'Which drawer holds the key? Use each label and item once.\n\nIvory, azure, green, amber\nKey, lens, deck, wire\n\nWire sits last. Deck comes before green.\nKey sits right of deck, never in azure.\nAzure sits immediately left of the lens.\nAmber never touches azure.\nGreen holds neither lens nor wire.',
      propStyle: 'paper',
      widget: { type: 'dial', mode: 'letters', length: 5, style: 'brass' },
      question: 'Which drawer holds the key? Each label (ivory, azure, green, amber) and item (key, lens, deck, wire) occurs once.\n\nWire is far right. Deck is left of green. Key is right of deck and outside azure. Azure is immediately left of the lens. Amber and azure are never adjacent. Green holds neither lens nor wire.',
      answer: 'green',
      hints: [
        'Sketch four drawers. Put the wire at the far right and mark every place the lens could still go.',
        'Azure and the lens must occupy positions 1–2 or 2–3. Try 2–3 first. With wire fourth and the deck before the key, which item would land in azure?',
        'Left to right, the drawers hold azure deck, ivory lens, green key and amber wire. Enter GREEN.'
      ],
      children: ['workshop-drawer-gear']
    },
    {
      id: 'workshop-drawer-gear',
      locationId: 'clockwork-workshop',
      parentId: 'workshop-brass-drawers',
      type: 'item',
      label: 'Brass Drawer Gear',
      narrative: 'The green drawer opens. Its key turns a tiny catch beside the automaton’s empty gear slot. A toothed brass gear drops into your palm.',
      shortNarrative: 'The green drawer holds a key. You turn it in the catch beside the automaton’s chest slot. A brass gear drops into your palm.',
      rewardItem: 'drawer-gear'
    },
    {
      id: 'workshop-wire-automaton',
      locationId: 'clockwork-workshop',
      parentId: null,
      type: 'locked',
      label: 'Wire Automaton',
      narrative: 'The gear clicks into the automaton\'s chest. Copper teeth begin to turn, and a strip of paper feeds through the automaton\'s jaw — an old inspection log, calm in tone and wrong in places. Silas\'s warning returns: do not trust any sentence that looks too clean. The type bars seem to have struck some letters twice.',
      shortNarrative: 'The gear turns. An inspection log feeds out between the wire jaws. The type bars stutter.',
      lockedNarrative: 'A gear is missing from the figure’s chest. Try the brass drawers.',
      lockedByItem: 'drawer-gear',
      children: ['workshop-inspection-log']
    },
    {
      id: 'workshop-inspection-log',
      locationId: 'clockwork-workshop',
      parentId: 'workshop-wire-automaton',
      type: 'dialogue',
      label: 'Inspection Log',
      narrative: 'The guaard took his post.\nThe gate cllosed at dusk.\nA lens lay insiide a case.\nI stood befobre the judge.\nFootsteps shook the stiair.\n\nIn violet ink at the foot of the log, Silas has written “Find the intruders.”',
      propStyle: 'paper',
      children: ['workshop-stuttering-typewriter']
    },
    {
      id: 'workshop-stuttering-typewriter',
      locationId: 'clockwork-workshop',
      parentId: 'workshop-inspection-log',
      type: 'puzzle',
      label: 'Stuttering Typewriter',
      narrative: 'The automaton\'s jaw clacks as the log scrolls past. Each counterfeit word hides an extra keystroke — a letter that snuck in where it doesn\'t belong. A panel on the automaton\'s chest trembles, ready to spring open.',
      shortNarrative: 'The guaard took his post.\nThe gate cllosed at dusk.\nA lens lay insiide a case.\nI stood befobre the judge.\nFootsteps shook the stiair.\n\nRead one extra keystroke per line, in order.',
      propStyle: 'paper',
      widget: { type: 'dial', mode: 'letters', length: 5, style: 'steel' },
      question: 'The guaard took his post.\nThe gate cllosed at dusk.\nA lens lay insiide a case.\nI stood befobre the judge.\nFootsteps shook the stiair.\n\nWhich word do the five extra keystrokes spell?',
      answer: 'alibi',
      hints: [
        'Look for a single typing error on each line of the inspection log.',
        'Correct guaard to guard and keep the extra A. Do the same down the page. Some stray letters landed away from their twins.',
        'The extra letters in order spell A-L-I-B-I. The word is ALIBI.'
      ],
      children: ['workshop-threaded-strip']
    },
    {
      id: 'workshop-threaded-strip',
      locationId: 'clockwork-workshop',
      parentId: 'workshop-stuttering-typewriter',
      type: 'item',
      label: 'Threaded Paper Strip',
      narrative: 'The automaton\'s chest panel springs open. Inside is a paper strip creased into three long channels, as if it was threaded through a stage prop. Seven letters — LNRTAEN — are printed across it. An arrow descends beside the channels and then climbs back. A hidden flame catches a draft and ignites sconces beyond a crack in the wall — the service door to the chapel.',
      shortNarrative: 'LNRTAEN\n\nThree creases run along the strip. An arrow dips and climbs between them, like the slots on the chapel door.',
      propStyle: 'paper',
      rewardItem: 'threaded-strip'
    },
    {
      id: 'workshop-chapel-door',
      locationId: 'clockwork-workshop',
      parentId: null,
      type: 'locked',
      label: 'Chapel Service Door',
      narrative: 'You thread the paper strip through the three slots — top, middle, and bottom. The channel mechanism aligns, and the door\'s latch releases with a soft click. Now you must read what the channels reveal.',
      shortNarrative: 'The paper catches in the three slots. A latch clicks.',
      lockedNarrative: 'Three slots on the chapel door look just wide enough for a strip of paper. Check the automaton.',
      lockedByItem: 'threaded-strip',
      children: ['workshop-channel-zigzag']
    },
    {
      id: 'workshop-channel-zigzag',
      locationId: 'clockwork-workshop',
      parentId: 'workshop-chapel-door',
      type: 'puzzle',
      label: 'Channel Zigzag',
      narrative: 'The paper strip is threaded: top slot, middle slot, bottom slot. An arrow traces a zigzag path across the three channels, dipping and climbing. The door waits for the word the channels spell.',
      shortNarrative: 'The arrow dips from the top channel to the bottom, then climbs again.',
      question: 'The surviving letters are:\n\nLNRTAEN\n\nThe strip has three creased channels with an arrow tracing a path that drops down one channel at a time and climbs back. Place each letter along the arrow\'s path, then read the channels in order from top to bottom.\n\nSilas has scrawled beneath: \'The light reveals what the arrow hides.\'',
      answer: 'lantern',
      hints: [
        'The threaded paper strip has three channels and seven letters. The arrow traces a zigzag: it visits the top, middle, bottom, middle, top, middle, bottom in a repeating pattern. Place the letters along the arrow\'s path.',
        'Using the arrow path: the 1st and 5th letters go in channel 1, the 2nd, 4th, and 6th in channel 2, and the 3rd and 7th in channel 3. Read each channel from top to bottom.',
        'The channels contain LA, NTE, and RN. Reading them in order gives LANTERN.'
      ],
      children: ['workshop-sconce-passage']
    },
    {
      id: 'workshop-sconce-passage',
      locationId: 'chapel',
      parentId: 'workshop-channel-zigzag',
      type: 'dialogue',
      label: 'Sconce Passage',
      narrative: 'The door swings open and wall sconces flare to life in sequence, illuminating a narrow stone passage. A third bell tolls through the stone — fainter now, swallowed by the foundations. The air grows heavy with ash and incense as you step toward the prison chapel.',
      shortNarrative: 'Sconces flare one by one. The third bell sounds through the stone. You breathe in ash and incense.',
      children: []
    },
    {
      id: 'workshop-workbench',
      locationId: 'clockwork-workshop',
      parentId: null,
      type: 'dialogue',
      label: 'Scattered Workbench',
      narrative: 'A long workbench is strewn with confiscated stage props — trick mirrors, collapsible canes, silk flowers. A wooden crate at the far end contains heavier mechanical pieces, including brass pipe fittings stamped with the prison chapel\'s seal.',
      shortNarrative: 'Silk flowers spill over trick mirrors and folding canes. A crate at the end holds brass fittings from the chapel.',
      children: ['workshop-props-crate']
    },
    {
      id: 'workshop-props-crate',
      locationId: 'clockwork-workshop',
      parentId: 'workshop-workbench',
      type: 'dialogue',
      label: 'Props Crate',
      narrative: 'Among the gears and clockwork birds, a brass organ stop catches your eye. A tag wired to it reads \'CHAPEL ORGAN — REGISTER IV — CONFISCATED BY ORDER OF THE WARDEN.\' It looks like it was pried from the chapel organ long ago.',
      shortNarrative: 'A tag hangs from a brass stop among the clockwork birds.\n“CHAPEL ORGAN — REGISTER IV — CONFISCATED BY ORDER OF THE WARDEN.”',
      propStyle: 'paper',
      children: ['workshop-organ-stop']
    },
    {
      id: 'workshop-organ-stop',
      locationId: 'clockwork-workshop',
      parentId: 'workshop-props-crate',
      type: 'item',
      label: 'Brass Organ Stop',
      narrative: 'You pocket the brass organ stop. The chapel\'s organ has been silent since the warden stripped it — this might restore something that was meant to stay hidden.',
      shortNarrative: 'You pocket the brass stop. The warden went to some trouble to silence that organ.',
      rewardItem: 'organ-stop'
    },
    {
      id: 'workshop-card-trick-lock',
      locationId: 'clockwork-workshop',
      parentId: null,
      type: 'locked',
      label: 'Magician\'s Card Lock',
      narrative: 'The playing card slides into the recess. The panel opens to reveal Silas\'s handwritten cipher notes — a table of letter shifts and the magician\'s private shorthand for the Vigenère method. It confirms the technique you used on the cipher in the cell.',
      shortNarrative: 'The card fits. Behind the panel, Silas has drawn a spiral of letters around four card suits.',
      lockedNarrative: 'A violet spade marks the brass panel. “Only the marked card opens the performer’s notes.”',
      lockedByItem: 'silas-card',
      children: ['workshop-cipher-notes']
    },
    {
      id: 'workshop-cipher-notes',
      locationId: 'clockwork-workshop',
      parentId: 'workshop-card-trick-lock',
      type: 'dialogue',
      label: 'Silas\'s Cipher Notes',
      narrative: 'Silas\'s notes show a Vigenère table with the alphabet spiraling around the card suits. His annotations are playful: \'The key is always a name. The name is always the one who signs the trick. The trick is always the same — turn every letter backward by the one beneath it.\' One marginal note reads: \'Every answer I leave you has a position. The number the floor gives you is the position the cabinet\'s word needs.\' The cipher you solved in the cell was his signature move.',
      shortNarrative: '“The key is always the name that signs the trick. Turn each letter backward by the one beneath it.”\n\nIn the margin, a fresh note.\n“The number the floor gives you is the position the cabinet’s word needs.”',
      propStyle: 'tome',
      children: []
    },

    // ===== PRISON CHAPEL =====
    {
      id: 'chapel-organ-bench',
      locationId: 'chapel',
      parentId: null,
      type: 'locked',
      label: 'Organ Bench',
      narrative: 'The brass organ stop slides home. Pipes hum faintly as the organ bench\'s concealed compartment springs open. Inside rests a priest\'s torn card, five rotating letter shutters, and a small wooden mallet bearing the magistrate\'s seal.',
      shortNarrative: 'The pipes hum as the stop slides home. The bench opens on a torn card and five shutters. A wooden mallet lies trapped beneath them.',
      lockedNarrative: 'Register IV is missing its brass stop. The warden sent confiscated parts to the workshop.',
      lockedByItem: 'organ-stop',
      children: ['chapel-priest-card']
    },
    {
      id: 'chapel-priest-card',
      locationId: 'chapel',
      parentId: 'chapel-organ-bench',
      type: 'dialogue',
      label: 'Priest\'s Torn Card',
      narrative: 'The card shows five rotating letter shutters spelling:\n\nG R A V E\n\nThe second shutter is marked with a red false-witness seal. A brass letter tile marked L lies outside the shutters, and a violet arrow points to the open end. A note reads: \'Remove the false witness. Let the brass tile enter. Keep the surviving testimony in order.\'',
      shortNarrative: 'G R A V E\n\nA red seal marks the second shutter. A violet arrow points from a loose brass L to the right end.\n“Remove the false witness. Let the brass tile enter. Keep the surviving testimony in order.”',
      propStyle: 'paper',
      children: ['chapel-letter-shutters']
    },
    {
      id: 'chapel-letter-shutters',
      locationId: 'chapel',
      parentId: 'chapel-priest-card',
      type: 'puzzle',
      label: 'Letter Shutters',
      narrative: 'Five shutters stand in a row. One bears the red seal of a false witness — its testimony must be struck. A loose brass tile marked L waits to enter where the arrow points. The compartment beneath the shutters holds a wooden mallet, but it won\'t release until the shutters spell the mallet\'s name.',
      shortNarrative: 'G R A V E\n\nA red seal marks R. A loose brass L rests beside an arrow pointing to the right end.',
      propStyle: 'plaque',
      widget: { type: 'dial', mode: 'letters', length: 5, style: 'brass' },
      question: 'The card shows five shutters spelling:\n\nG R A V E\n\nThe second shutter is marked with a red false-witness seal. A brass letter tile marked L lies outside the shutters, and a violet arrow points to the open end. A note reads: \'Remove the false witness. Let the brass tile enter. Keep the surviving testimony in order.\' What five-letter word opens the organ compartment?',
      answer: 'gavel',
      hints: [
        'Read the priest’s torn card again. Which mark identifies the false witness?',
        'Remove only the sealed shutter. Close the gap without shuffling the others, then follow the arrow with the loose tile.',
        'GRAVE minus R is GAVE. Add L at the open end to make GAVEL, the word for the sealed mallet.'
      ],
      children: ['chapel-magistrate-mallet']
    },
    {
      id: 'chapel-magistrate-mallet',
      locationId: 'chapel',
      parentId: 'chapel-letter-shutters',
      type: 'item',
      label: 'Magistrate\'s Mallet',
      narrative: 'The shutters click into place and the compartment releases. You lift out a small wooden mallet bearing the magistrate\'s personal seal — the same seal that condemned you. The trapdoor in the chapel floor has an outline that matches this exactly.',
      shortNarrative: 'The mallet bears the seal that condemned you. Its shape matches the hollow in the floor hatch.',
      rewardItem: 'magistrate-mallet'
    },
    {
      id: 'chapel-trapdoor',
      locationId: 'chapel',
      parentId: null,
      type: 'locked',
      label: 'Trapdoor',
      narrative: 'The magistrate\'s mallet fits the outline perfectly. The trapdoor groans open, and a cold draft rises from below — the smell of dust, ozone, and old velvet. Steps spiral down into darkness.',
      shortNarrative: 'The mallet sinks into the hollow. The hatch lifts. A draft carries the smell of old velvet up the spiral stairs.',
      lockedNarrative: 'A hollow in the hatch takes the shape of a judge’s mallet. Try the organ bench.',
      lockedByItem: 'magistrate-mallet',
      children: ['chapel-to-understage']
    },
    {
      id: 'chapel-to-understage',
      locationId: 'understage',
      parentId: 'chapel-trapdoor',
      type: 'dialogue',
      label: 'Enter the Understage',
      narrative: 'A fourth bell — its toll swallowed by stone before it reaches the street — follows you down the spiral stairs into the old Blackthorn Playhouse beneath the chapel. A low stage faces empty velvet seats. The air is thick with dust and ozone. A bolted trapdoor is set into the stage floor, its surface marked with a grid. An antique telegraph key is wired to the far wall, and a black iron exit door looms at the back of the stage.',
      shortNarrative: 'The fourth bell fades as you descend into Blackthorn Playhouse. A wire runs from a telegraph key to the stage floor.',
      children: []
    },
    {
      id: 'chapel-stained-glass',
      locationId: 'chapel',
      parentId: null,
      type: 'dialogue',
      label: 'Stained Glass Window',
      narrative: 'Cracked stained glass filters violet light across the ash-covered pews. Among the religious motifs, small card suits — hearts, diamonds, clubs, spades — are worked into the glass, barely visible in the colored panes. Silas left his signature even here — a flourish, not a cipher.',
      shortNarrative: 'The spade in the glass matches the ace that slipped under your cell door. Silas signed his work here too.',
      children: []
    },
    {
      id: 'chapel-confessional',
      locationId: 'chapel',
      parentId: null,
      type: 'dialogue',
      label: 'Confessional Booth',
      narrative: 'The confessional booth is empty, its wooden screen warped by age and ash. A faint smell of violet smoke lingers inside the penitent\'s side, as if someone sat here not long ago — listening, waiting, leaving no confession behind.',
      shortNarrative: 'The booth is empty. A trace of violet smoke still hangs behind the screen.',
      children: []
    },

    // ===== UNDERSTAGE =====
    {
      id: 'understage-morse-reference',
      locationId: 'understage',
      parentId: null,
      type: 'dialogue',
      label: 'Telegraph Codebook',
      narrative: 'A faded telegraph operator\'s codebook is pinned to the wall beside the key. Each letter of the alphabet is assigned a pattern of short taps (dots) and long taps (dashes):\n\nA .-    B -...  C -.-.  D -..   E .\nF ..-.  G --.   H ....  I ..    J .---\nK -.-   L .-..  M --    N -.    O ---\nP .--.  Q --.-  R .-.   S ...   T -\nU ..-   V ...-  W .--   X -..-  Y -.--  Z --..\n\nSilas has underlined the word MORSE in violet ink, but the codebook gives no hint about which message the key has tapped out.',
      shortNarrative: 'MORSE • short tap (.) / long tap (-)\n\nA .-    B -...  C -.-.\nD -..   E .     F ..-.\nG --.   H ....  I ..\nJ .---  K -.-   L .-..\nM --    N -.    O ---\nP .--.  Q --.-  R .-.\nS ...   T -     U ..-\nV ...-  W .--   X -..-\nY -.--  Z --..',
      propStyle: 'paper',
      children: []
    },
    {
      id: 'understage-telegraph-key',
      locationId: 'understage',
      parentId: null,
      type: 'puzzle',
      label: 'Telegraph Key',
      narrative: 'The antique telegraph key is wired directly to the stage floor. Its paper tape survives, though one cluster is water-damaged and barely legible. Each cluster of taps is separated by a deliberate pause. The word it spells should be clear to anyone standing before a locked door.',
      shortNarrative: '. / ... / -.-. / .- / [~~] / .\n\nEach slash marks a pause. Water washed out one group of taps. The codebook hangs nearby.\n“The dead telegraph still knows the way.”',
      propStyle: 'paper',
      widget: { type: 'dial', mode: 'letters', length: 6, style: 'steel' },
      question: 'The key has left this rhythm, with each slash marking a pause:\n\n./.../-.-./.-/[~~]/.\n\nSilas wrote beside it: Short breath. Long breath. The dead telegraph still knows the way. One cluster is water-stained — but the word it spells is not hard to guess from where you\'re standing.\n\nWhat word is tapped out?',
      answer: 'escape',
      hints: [
        'The codebook by the key translates each group between slashes. Leave a gap for the water stain.',
        'The surviving taps give ESCA_E. What are you trying to do before dawn?',
        'The missing P would read .--. on the tape. Enter ESCAPE.'
      ],
      children: ['understage-stage-controls']
    },
    {
      id: 'understage-stage-controls',
      locationId: 'understage',
      parentId: 'understage-telegraph-key',
      type: 'dialogue',
      label: 'Stage Controls',
      narrative: 'The telegraph releases the stage bolts. The cover slides back, exposing a second grid with three missing tiles and a keypad.',
      shortNarrative: 'The bolts slide back. Under the cover lies a second grid. A wire runs from its star to the exit.',
      children: ['understage-floor-tile-square']
    },
    {
      id: 'understage-floor-tile-square',
      locationId: 'understage',
      parentId: 'understage-stage-controls',
      type: 'puzzle',
      label: 'Floor Tile Square',
      narrative: 'The tile square gleams in the pit. Two rows are intact, two are damaged, and a star marks the tile wired to the exit mechanism. Every row, column, and long diagonal must balance to the same total. A keypad beside the pit waits for the starred tile\'s number.',
      shortNarrative: '16 |  3 |  2 | 13\n ★ | 10 |  □ |  8\n 9 |  6 |  7 | 12\n 4 | 15 |  □ |  1\n\nEvery row, column and long diagonal adds to the same total. Enter the number at ★.',
      propStyle: 'plaque',
      widget: { type: 'keypad', maxLength: 1, style: 'steel', displayLabel: 'STAR TILE' },
      question: 'The floor bears:\n\n16  3  2 13\n ★ 10  □  8\n 9  6  7 12\n 4 15  □  1\n\nThe star marks the tile to enter. Every row, column, and long diagonal must have the same total. What number belongs at ★?',
      answer: '5',
      hints: [
        'Find a row with every tile intact. Its total is the target for every column too.',
        'Look straight down the first column. Subtract its three visible numbers from the total of the top row.',
        'The first column must total 34. Subtract 16, 9 and 4. Enter 5.'
      ],
      children: ['understage-exit-token']
    },
    {
      id: 'understage-exit-token',
      locationId: 'understage',
      parentId: 'understage-floor-tile-square',
      type: 'item',
      label: 'Exit Token',
      narrative: 'The correct number sinks the tile square into the floor. A circular brass token rises from the mechanism — stamped with a five-letter slot pattern. The black iron door at the back of the stage has a matching receiver.',
      shortNarrative: 'The tiles sink. A brass token rises in their place. Five slots match the lock on the iron door.',
      rewardItem: 'exit-token'
    },
    {
      id: 'understage-iron-door',
      locationId: 'understage',
      parentId: null,
      type: 'locked',
      label: 'Black Iron Door',
      narrative: 'The exit token clicks into the receiver. The five letter slots above the door\'s handle flare violet, and Silas\'s final card materializes in the lock — its paper warm as if someone has just held it.',
      shortNarrative: 'The token clicks into place. A warm playing card slips out beneath five violet lights.',
      lockedNarrative: 'A round token fits beneath the five letters. A wire leads back to the stage floor.',
      lockedByItem: 'exit-token',
      children: ['understage-final-card']
    },
    {
      id: 'understage-final-card',
      locationId: 'understage',
      parentId: 'understage-iron-door',
      type: 'puzzle',
      label: 'Silas\'s Final Card',
      narrative: 'The final card shimmers into view inside the lock. Five cryptic lines are written in violet ink, each pointing backward — to locks you\'ve already turned and words you\'ve already spoken. The five letter slots glow, waiting.',
      shortNarrative: 'The reflection leads.\nThe word you first whispered lends its second breath.\nThe judge’s hammer speaks first.\nThe square’s number points into the cabinet’s word.\nThe escape leaves its third mark.\n\n— Silas Vane',
      propStyle: 'paper',
      widget: { type: 'dial', mode: 'letters', length: 5, style: 'steel' },
      question: 'Silas\'s final card reads:\n\nThe reflection leads.\nThe word you first whispered lends its second breath.\nThe judge\'s hammer speaks first.\nThe square\'s number points into the cabinet\'s word.\nThe escape leaves its third mark.\n\nThe iron lock has five letter slots. What word belongs in them?',
      answer: 'magic',
      hints: [
        'Each line borrows a letter from a word you solved. Start at the iron bars, then recall the word you whispered into the brass latch.',
        'The reflection leads, so take M from the start of MIRROR. Follow the position in each line. For the cabinet, count from one using the starred tile as your position.',
        'Take MIRROR (1), VANISH (2), GAVEL (1), JUSTICE (5) and ESCAPE (3). Enter MAGIC.'
      ],
      isMeta: true,
      epilogue: 'The iron door swings open on the first stroke of dawn. A sheet of paper flutters against your boot. Its torn edge still holds a loop of red thread.\n\n“From the stage I saw the warden drive a knife into Magistrate Vale in the wings. At that instant the prisoner was in the front row, both hands raised to catch my falling cards. I wrested the knife from the warden myself.”\n\n— Silas Vane, sworn witness\n\nIn the warden’s hand, across the court seal, someone has written “Strike this witness from the record.”\n\nA violet line curls along the margin. “One last trick. Make me reappear in court. — Silas”\n\nYou fold the page around the ace of spades and step into the street. The bell is still ringing when you reach the courthouse.',
      children: []
    },
    {
      id: 'understage-velvet-curtains',
      locationId: 'understage',
      parentId: null,
      type: 'dialogue',
      label: 'Velvet Curtains',
      narrative: 'Heavy velvet curtains frame the stage, moth-eaten and stiff with age. Among the props stacked in the wings, a polished mirror panel catches a stray reflection — something the magician left to remind you where this began. The word you solved in the cell stares back from the glass.',
      shortNarrative: 'A trick mirror glints behind the moth-eaten velvet. In the glass you see the word you found at the bars.',
      children: []
    }
  ]
};

export default data;
