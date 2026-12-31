import type { EscapeRoomData } from '../../../src/types/shared.js';

const data: EscapeRoomData = {
  id: 'abandoned-lab',
  name: 'The Abandoned Lab',
  description: 'A research facility sealed in emergency lockdown. The scientist who locked it from the inside left a trail — follow it to the exit.',
  difficulty: 'easy',
  intro: 'The overhead lights died three hours ago. You\'ve been reading Dr. Harrison\'s field journal by the flicker of a dying flashlight, piecing together what happened here. The pages are frantic: containment failures, research that crossed lines, a lockdown initiated from the inside. His last entry reads:\n\n"If someone finds this, I\'ve sealed the lab to protect what\'s outside — and what\'s inside. I\'ve left my work scattered like breadcrumbs. Follow them. Find the exit I couldn\'t reach."\n\nThe flashlight sputters out. Somewhere, a backup generator kicks in — the lab is still alive. And you are still inside.',
  locations: [
    {
      id: 'foyer',
      name: 'The Foyer',
      description: 'A cold reception area lit by a red baseboard emergency strip. A wall calendar hangs above the reception desk, beside staff lockers and a keypad-sealed steel door.',
      sceneImage: 'abandoned-lab/foyer',
      hotspots: [
        { nodeId: 'foyer-calendar', label: 'Wall Calendar', x: 10, y: 24, w: 17, h: 27 },
        { nodeId: 'foyer-desk', label: 'Reception Desk', x: 5, y: 55, w: 32, h: 35 },
        { nodeId: 'foyer-lockers', label: 'Staff Lockers', x: 44, y: 22, w: 26, h: 63 },
        { nodeId: 'foyer-door', label: 'Reinforced Door', x: 71, y: 19, w: 24, h: 64, leadsToLocationId: 'lab', leadsToLabel: 'Enter Lab →' }
      ]
    },
    {
      id: 'lab',
      name: 'The Laboratory',
      description: 'Stained green tiles glow beneath warm overhead lamps. An element chart hangs above a cluttered centrifuge workbench, beside a caged research alcove and a heavy steel vault door.',
      sceneImage: 'abandoned-lab/lab',
      hotspots: [
        { nodeId: 'lab-reference-chart', label: 'Element Chart', x: 9, y: 25, w: 20, h: 29 },
        { nodeId: 'lab-workbench', label: 'Centrifuge Bench', x: 2, y: 55, w: 29, h: 39 },
        { nodeId: 'lab-research-station', label: 'Research Alcove', x: 33, y: 17, w: 32, h: 72 },
        { nodeId: 'lab-vault-door', label: 'Vault Door', x: 69, y: 24, w: 26, h: 65, leadsToLocationId: 'vault', leadsToLabel: 'Enter Vault →' }
      ]
    },
    {
      id: 'vault',
      name: 'The Vault',
      description: 'Cold white fluorescent light hums over a cot beside a frosted containment door, a central server terminal with twin racks, and a recessed steel hatch on the right wall.',
      sceneImage: 'abandoned-lab/vault',
      hotspots: [
        { nodeId: 'vault-harrison-trace', label: 'Cot & Inner Door', x: 6, y: 18, w: 37, h: 74 },
        { nodeId: 'vault-terminal', label: 'Server Terminal & Racks', x: 53, y: 26, w: 32, h: 64 },
        { nodeId: 'vault-exit', label: 'Failsafe Hatch', x: 86, y: 33, w: 14, h: 36 }
      ]
    }
  ],
  nodes: [
    // ===== FOYER =====
    {
      id: 'foyer-calendar',
      locationId: 'foyer',
      parentId: null,
      type: 'dialogue',
      label: 'Wall Calendar',
      narrative: 'A faded 1953 wall calendar hangs above the reception desk. One date is circled heavily in red ink: May 18, 1953 (5/18/53). Below the circle, someone has written "Dr. Harrison — Birthday."',
      shortNarrative: 'Circled in red ink:\n5/18/53 (May 18, 1953)\nNote: "Dr. Harrison — Birthday."',
      children: []
    },
    {
      id: 'foyer-desk',
      locationId: 'foyer',
      parentId: null,
      type: 'dialogue',
      label: 'Reception Desk',
      narrative: 'Scattered papers, a stone-cold coffee mug, and an open staff roster sit across the reception desk. Beneath the blotter is a keypad-locked drawer whose 1, 3, 5, and 8 keys are worn smooth.',
      shortNarrative: 'Scattered papers, a cold mug, an open staff roster, and a keypad-locked drawer. Keys 1, 3, 5, and 8 are worn smooth.',
      children: ['foyer-drawer', 'foyer-notebook']
    },
    {
      id: 'foyer-notebook',
      locationId: 'foyer',
      parentId: 'foyer-desk',
      type: 'dialogue',
      label: 'Staff Roster',
      propStyle: 'notebook',
      narrative: 'An open clearance log lists the lab staff alongside their security clearance stars:\nAlice — ★★★\nBob — ★\nCarol — ★★★★\nDave — ★★\nEve — ★★★★★\n\nHighest clearance = Dr. Harrison\'s lead lab assistant.',
      shortNarrative: 'Alice — ★★★\nBob — ★\nCarol — ★★★★\nDave — ★★\nEve — ★★★★★\n\nHighest clearance = lead lab assistant.',
      children: []
    },
    {
      id: 'foyer-drawer',
      locationId: 'foyer',
      parentId: 'foyer-desk',
      type: 'puzzle',
      label: 'Locked Drawer',
      narrative: 'A yellowed sticky note taped to the desk blotter reads: "Security policy: never key a date forwards. My birthday, backwards, all five digits. — H." The drawer\'s keypad awaits five digits.',
      shortNarrative: 'Sticky note on desk blotter:\n"Never key a date forwards. My birthday, backwards, all five digits. — H."',
      question: 'Enter the five-digit drawer code:',
      answer: '35815',
      widget: {
        type: 'keypad',
        maxLength: 5,
        wornKeys: ['1', '3', '5', '8'],
        style: 'industrial',
        displayLabel: 'DESK DRAWER LOCK'
      },
      hints: [
        'Check the Wall Calendar hanging above the reception desk for Dr. Harrison\'s circled birthday.',
        'Take the circled date 5/18/53 as five digits (51853) and reverse their order — the worn keys 1, 3, 5, and 8 confirm the digits used.',
        'The code is 35815 — enter 3-5-8-1-5.'
      ],
      children: ['foyer-badge']
    },
    {
      id: 'foyer-badge',
      locationId: 'foyer',
      parentId: 'foyer-drawer',
      type: 'item',
      label: 'Employee Badge',
      narrative: 'Inside the drawer you find an employee badge labeled "Eve Chen — Lead Lab Assistant." The badge has a magnetic stripe.',
      rewardItem: 'employee-badge'
    },
    {
      id: 'foyer-lockers',
      locationId: 'foyer',
      parentId: null,
      type: 'locked',
      label: 'Staff Lockers',
      narrative: 'You swipe the badge and Eve\'s locker clicks open. Inside hang a lab coat, safety goggles, and a small brass lockbox with a 2-digit dial.',
      lockedNarrative: 'A row of employee lockers stands against the wall beside a red-lit badge reader. "EMPLOYEE BADGE REQUIRED" blinks above the scanner.',
      lockedByItem: 'employee-badge',
      children: ['foyer-locker-combo']
    },
    {
      id: 'foyer-locker-combo',
      locationId: 'foyer',
      parentId: 'foyer-lockers',
      type: 'puzzle',
      label: 'Lockbox Dial',
      narrative: 'Inside the locker sits a small brass lockbox with a 2-digit dial. A laminated lab tag taped to the lid reads: "Standard staff lockbox PIN: letters in the lead assistant\'s first name, then their clearance stars from the desk roster."',
      shortNarrative: 'Lockbox tag:\n"PIN = letters in the lead assistant\'s first name, then their clearance stars (see Staff Roster)."',
      question: 'Enter the 2-digit lockbox PIN:',
      answer: '35',
      widget: {
        type: 'dial',
        mode: 'digits',
        length: 2,
        style: 'brass'
      },
      hints: [
        'Inspect the Staff Roster on the reception desk to find the lead lab assistant with the highest clearance.',
        'Look up Eve (highest clearance) on the roster: the first digit is the letter count of her first name, and the second is her star count.',
        'The combination is 35 — dial 3-5.'
      ],
      children: ['foyer-torn-paper']
    },
    {
      id: 'foyer-torn-paper',
      locationId: 'foyer',
      parentId: 'foyer-locker-combo',
      type: 'dialogue',
      label: 'Override Memo',
      propStyle: 'paper',
      narrative: 'The brass lockbox clicks open. Inside is a torn security override matrix in Harrison\'s hurried hand:\n\nEAST DOOR — OVERRIDE MATRIX (3 DIGITS)\n1st digit (Phase):  I = 1  |  II = 3  |  III = 7\n2nd digit (Wing):   A = 2  |  B = 4   |  C = 9\n3rd digit (Seal):   add 1 to displayed seal #\n\n"Check the door\'s lockdown readout. — H."',
      shortNarrative: 'EAST DOOR OVERRIDE MATRIX\n1st (Phase):  I = 1  |  II = 3  |  III = 7\n2nd (Wing):   A = 2  |  B = 4   |  C = 9\n3rd (Seal):   displayed seal # + 1',
      children: []
    },
    {
      id: 'foyer-door',
      locationId: 'foyer',
      parentId: null,
      type: 'puzzle',
      label: 'Reinforced Door',
      narrative: 'A riveted steel door blocks the east corridor. Its digital keypad display blinks with a lockdown status:\n\n"LOCKDOWN ACTIVE — PHASE II — WING B — SEAL 4"\n\nA 3-digit override code is required to release the deadbolts.',
      shortNarrative: 'Keypad status display:\n"LOCKDOWN: PHASE II — WING B — SEAL 4"\nEnter the 3-digit override code.',
      question: 'Enter the 3-digit override code for the door:',
      answer: '345',
      widget: {
        type: 'keypad',
        maxLength: 3,
        style: 'industrial',
        displayLabel: 'EAST DOOR KEYPAD'
      },
      hints: [
        'Note the door\'s Phase, Wing, and Seal readout, then search the staff lockers for Harrison\'s override matrix.',
        'Convert Phase II and Wing B using the torn Override Matrix from the lockbox, then add 1 to Seal 4.',
        'The code is 345 — enter 3-4-5.'
      ],
      children: ['foyer-to-lab']
    },
    {
      id: 'foyer-to-lab',
      locationId: 'lab',
      parentId: 'foyer-door',
      type: 'dialogue',
      label: 'Enter the Lab',
      narrative: 'The reinforced door grinds open. The air beyond is denser — antiseptic, ozone, and something electric that hasn\'t dissipated. Warm overhead bulbs cast a muted glow across stained green tiles. Whatever went wrong began in here.',
      children: []
    },

    // ===== LAB =====
    {
      id: 'lab-reference-chart',
      locationId: 'lab',
      parentId: null,
      type: 'dialogue',
      label: 'Element Chart',
      propStyle: 'chart',
      narrative: 'A periodic reference chart hangs above the centrifuge bench. Five containment reagents are circled in red ink with their atomic numbers:\nHydrogen (H) = 1\nOxygen (O) = 8\nCarbon (C) = 6\nPotassium (K) = 19\nIron (Fe) = 26',
      shortNarrative: 'Five containment reagents are circled in red ink on the wall chart above the bench.',
      children: []
    },
    {
      id: 'lab-workbench',
      locationId: 'lab',
      parentId: null,
      type: 'dialogue',
      label: 'Centrifuge Bench',
      narrative: 'Glassware, stained flasks, and an idle centrifuge crowd the workbench. Beside them sits a dusty diagnostic tablet flickering with a calibration prompt.',
      shortNarrative: 'Glassware, flasks, an idle centrifuge, and a diagnostic tablet waiting for calibration.',
      children: ['lab-chemical-puzzle']
    },
    {
      id: 'lab-chemical-puzzle',
      locationId: 'lab',
      parentId: 'lab-workbench',
      type: 'puzzle',
      label: 'Centrifuge Calibration',
      narrative: 'The diagnostic tablet reads:\n"DAILY CENTRIFUGE CALIBRATION — Dr. E. Harrison\nContainment reagent load: 1 part each of H, O, C, K, Fe.\nEnter the sum of their atomic numbers to log calibration and release the bench drawer."',
      shortNarrative: 'CENTRIFUGE CALIBRATION:\nReagent load: H + O + C + K + Fe\nEnter the sum of their atomic numbers.',
      question: 'Enter the sum of the atomic numbers:',
      answer: '60',
      widget: {
        type: 'keypad',
        maxLength: 2,
        style: 'tablet',
        displayLabel: 'CENTRIFUGE TABLET'
      },
      hints: [
        'Inspect the Element Chart mounted on the wall above the centrifuge bench.',
        'Add the atomic numbers of the five circled reagents: H, O, C, K, and Fe.',
        'The sum is 60 — enter 6-0.'
      ],
      children: ['lab-access-key']
    },
    {
      id: 'lab-access-key',
      locationId: 'lab',
      parentId: 'lab-chemical-puzzle',
      type: 'item',
      label: 'Security Badge',
      narrative: 'The tablet beeps and a drawer beneath the bench slides open. Inside lies a security badge labeled "RESEARCH CLEARANCE."',
      rewardItem: 'lab-access-key'
    },
    {
      id: 'lab-research-station',
      locationId: 'lab',
      parentId: null,
      type: 'locked',
      label: 'Research Alcove',
      narrative: 'You swipe the badge and the chain-link gate retracts. Inside the alcove sit a brass microscope, a wall-mounted CRT monitor, and a tall metal filing cabinet.',
      lockedNarrative: 'A chain-link security gate blocks the rear research alcove. A scanner on the left frame blinks: "RESEARCH CLEARANCE REQUIRED."',
      lockedByItem: 'lab-access-key',
      children: ['lab-microscope', 'lab-number-puzzle']
    },
    {
      id: 'lab-microscope',
      locationId: 'lab',
      parentId: 'lab-research-station',
      type: 'dialogue',
      label: 'Microscope Station',
      propStyle: 'microscope',
      narrative: 'A brass microscope sits on the alcove counter with Slide #04B clipped beneath the lens. Through the eyepiece, three blue-stained biological units — each with a distinct dark nucleus and outer membrane — are actively dividing across the glass.',
      shortNarrative: 'Slide #04B under the lens: three blue-stained biological units — each with a dark nucleus and outer membrane — actively dividing.',
      children: []
    },
    {
      id: 'lab-number-puzzle',
      locationId: 'lab',
      parentId: 'lab-research-station',
      type: 'puzzle',
      label: 'Culture Growth Monitor',
      narrative: 'A wall-mounted CRT monitor tracks Slide #04B\'s mitotic growth:\n\n"SLIDE #04B — HOURLY SAMPLE COUNT (DOUBLING RATE)\n0h: 3  |  1h: 6  |  2h: 12  |  3h: 24  |  4h: 48  |  5h: 96  |  6h: ???\nEnter the 6-hour count to release the filing cabinet latch."',
      shortNarrative: 'SLIDE #04B GROWTH LOG:\n0h: 3 | 1h: 6 | 2h: 12 | 3h: 24 | 4h: 48 | 5h: 96 | 6h: ???\nEnter the 6-hour count to unlatch the filing cabinet.',
      question: 'Enter the 3-digit count at hour 6:',
      answer: '192',
      widget: {
        type: 'keypad',
        maxLength: 3,
        style: 'terminal',
        displayLabel: 'GROWTH MONITOR'
      },
      hints: [
        'Compare each hour\'s sample count on the CRT monitor to the hour immediately before it.',
        'The culture doubles every hour (×2). Double the 5-hour count of 96 to calculate hour 6.',
        'The 6-hour count is 192 — enter 1-9-2.'
      ],
      children: ['lab-riddle']
    },
    {
      id: 'lab-riddle',
      locationId: 'lab',
      parentId: 'lab-number-puzzle',
      type: 'puzzle',
      label: 'Filing Cabinet Dial',
      narrative: 'A magnetic latch clacks inside the filing cabinet beside you, sliding out a recessed four-letter steel dial. Stamped into the plate above the rings:\n\n"SPECIMEN ARCHIVE — SLIDE #04B SUBJECT (4 LETTERS)"\n\nOnly the microscope station reveals what Harrison was culturing on Slide #04B.',
      shortNarrative: 'Cabinet latch released — recessed 4-letter steel dial:\n"SPECIMEN ARCHIVE — SLIDE #04B SUBJECT"\nCheck the alcove microscope slide.',
      question: 'Enter the four-letter subject on Slide #04B:',
      answer: 'cell',
      widget: {
        type: 'dial',
        mode: 'letters',
        length: 4,
        style: 'steel'
      },
      hints: [
        'Inspect the Microscope Station inside the research alcove to examine Slide #04B.',
        'The slide shows blue-stained biological units with nuclei and membranes dividing — name the basic 4-letter unit of life.',
        'The subject is CELL — dial C-E-L-L.'
      ],
      children: ['lab-vault-card']
    },
    {
      id: 'lab-vault-card',
      locationId: 'lab',
      parentId: 'lab-riddle',
      type: 'item',
      label: 'Vault Access Card',
      narrative: 'Behind the steel dial, a hidden compartment pops open. Inside rests a heavy keycard stamped "VAULT ACCESS — LEVEL 5."',
      rewardItem: 'vault-keycard'
    },
    {
      id: 'lab-vault-door',
      locationId: 'lab',
      parentId: null,
      type: 'locked',
      label: 'Vault Door',
      narrative: 'You swipe the keycard. Heavy bolts retract and the steel vault door swings open.',
      lockedNarrative: 'At the end of the lab, a wheeled steel vault door bars the way beside a card panel. "VAULT — MAXIMUM CLEARANCE" is stamped above.',
      lockedByItem: 'vault-keycard',
      children: ['lab-to-vault']
    },
    {
      id: 'lab-to-vault',
      locationId: 'vault',
      parentId: 'lab-vault-door',
      type: 'dialogue',
      label: 'Enter the Vault',
      narrative: 'The vault door grinds open on heavy hinges. The air beyond is cold — colder than the lab, colder than the foyer. Stark white fluorescent lighting burns steadily overhead; this chamber never lost power.',
      children: []
    },

    // ===== VAULT =====
    {
      id: 'vault-harrison-trace',
      locationId: 'vault',
      parentId: null,
      type: 'dialogue',
      label: 'Harrison\'s Final Log',
      propStyle: 'journal',
      narrative: 'Near the sealed inner door, a folding cot sits beside a knocked-over water bottle and an open field journal dated three hours ago:\n\n"Containment held on the second breach. I don\'t know how long the seals hold for a third. I can\'t reach the exit — whatever is inside the inner chamber responds to movement near the door.\n\nIf you\'re reading this: it\'s still in there. As long as the green status bar holds above the door, the seals are intact. Go. Don\'t look at the viewport.\n\n— H."\n\nBehind the frosted glass of the inner door, a faint silhouette shifts.',
      shortNarrative: '"Containment held on the second breach. Whatever is inside responds to movement near the door.\n\nIt\'s still in there. Go. Don\'t look at the viewport. — H."\n\nBehind the frosted glass, a silhouette shifts.',
      children: []
    },
    {
      id: 'vault-terminal',
      locationId: 'vault',
      parentId: null,
      type: 'dialogue',
      label: 'Server Terminal',
      narrative: 'Twin server racks hum behind the central console. The terminal displays an active containment feed: "CONTAINMENT: HOLDING — INNER DOOR IMPACT INTERVAL LOG." A diagnostic prompt waits below the recorded timestamps.',
      shortNarrative: 'Terminal feed: "CONTAINMENT: HOLDING — IMPACT INTERVAL LOG ACTIVE." Twin server racks hum behind the console.',
      children: ['vault-fibonacci']
    },
    {
      id: 'vault-fibonacci',
      locationId: 'vault',
      parentId: 'vault-terminal',
      type: 'puzzle',
      label: 'Breach Interval Log',
      narrative: 'The containment terminal logs the minutes between impacts against the sealed inner door:\n\n#1: 1m  |  #2: 1m  |  #3: 2m  |  #4: 3m  |  #5: 5m  |  #6: 8m  |  #7: 13m  |  #8: 21m  |  #9: ??\n\nPrompt: "Confirm predicted interval #9 (minutes) to power the right-wall Failsafe Hatch."',
      shortNarrative: 'IMPACT INTERVALS (MIN):\n1 — 1 — 2 — 3 — 5 — 8 — 13 — 21 — ??\nPredict interval #9 to power the right-wall Failsafe Hatch.',
      question: 'Enter the predicted next interval in minutes:',
      answer: '34',
      widget: {
        type: 'keypad',
        maxLength: 2,
        style: 'terminal',
        displayLabel: 'BREACH INTERVAL'
      },
      hints: [
        'Compare each logged impact interval to the two intervals recorded immediately before it.',
        'Each interval equals the sum of the two before it — add intervals #7 (13) and #8 (21).',
        'The next interval is 34 — enter 3-4.'
      ],
      children: ['vault-exit']
    },
    {
      id: 'vault-exit',
      locationId: 'vault',
      parentId: 'vault-fibonacci',
      type: 'puzzle',
      label: 'Failsafe Hatch',
      narrative: 'The right-wall steel hatch clicks powered and slides back to reveal a recessed keypad. A pre-recorded message plays in Harrison\'s quiet, deliberate voice:\n\n"Failsafe Protocol Seven. This exit opens only for someone who walked every step of my trail — not a colleague guessing a code, and not whatever is inside trying to imitate one.\n\nDigit one: the third digit of the foyer drawer code.\nDigit two: the first digit of the lab calibration sum.\nDigit three: the letter count of the Slide #04B archive subject.\nDigit four: the last digit of the predicted breach interval.\n\nGo."',
      shortNarrative: 'FAILSAFE PROTOCOL 7:\n1st digit: 3rd digit of the foyer drawer code\n2nd digit: 1st digit of the lab calibration sum\n3rd digit: letter count of Slide #04B\'s subject\n4th digit: last digit of the breach interval',
      question: 'Enter the 4-digit exit code:',
      answer: '8644',
      widget: {
        type: 'keypad',
        maxLength: 4,
        style: 'steel',
        displayLabel: 'FAILSAFE PROTOCOL 7'
      },
      hints: [
        'Failsafe Protocol 7 pulls one digit from each earlier stage — use the room arrows to revisit the Foyer or Lab if you need to check a solved lock.',
        'Use the Foyer drawer code (35815 → 3rd digit), Lab calibration sum (60 → 1st digit), Slide #04B subject (CELL → letter count), and Vault breach interval (34 → last digit).',
        'The exit code is 8644 — enter 8-6-4-4.'
      ],
      isMeta: true,
      epilogue: 'The hatch opens onto a concrete stairwell. At the top, you shoulder a rusted door into the wet grass. The bolts slide home behind you.\n\nA green light comes on beside the door. CONTAINMENT HOLDING.\n\nYou sit there with Harrison’s journal on your knees until the shaking stops. Then the intercom crackles.\n\n“Please,” a voice says. “I’m still inside.”\n\nIt takes you a moment to recognize your own voice.\n\nYou leave the bolts alone.',
      children: []
    }
  ]
};

export default data;
