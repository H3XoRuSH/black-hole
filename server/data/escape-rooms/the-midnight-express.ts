import type { EscapeRoomData, EscapeRoomNode } from '../../../src/types/shared.js';

const id = 'the-midnight-express';
const nodes: EscapeRoomNode[] = [];

function add(locationId: string, nodeId: string, label: string, narrative: string, details: Partial<EscapeRoomNode>, parentId: string | null = null) {
  nodes.push({ id: nodeId, locationId, label, narrative, shortNarrative: narrative, type: 'dialogue', parentId, children: [], ...details });
}

function puzzle(location: string, nodeId: string, label: string, prompt: string, answer: string,
  mechanism: 'keypad' | 'digits' | 'letters', hints: [string, string, string], parent?: string,
  extra: Pick<EscapeRoomNode, 'announcement' | 'punchCard' | 'isMeta' | 'epilogue'> = {},
  keypadStyle: 'tablet' | 'industrial' = 'tablet') {
  add(location, nodeId, label, prompt, {
    type: 'puzzle', answer, question: prompt, hints, ...extra,
    widget: mechanism === 'keypad'
      ? { type: 'keypad', maxLength: answer.length, style: keypadStyle, displayLabel: label }
      : { type: 'dial', mode: mechanism, length: answer.length, style: 'brass' },
  }, parent);
}

function item(location: string, parent: string, nodeId: string, label: string, description: string) {
  add(location, nodeId, label, description, { type: 'item', rewardItem: label }, parent);
}

function lock(location: string, nodeId: string, label: string, lockedByItem: string, lockedNarrative: string, narrative: string) {
  add(location, nodeId, label, narrative, { type: 'locked', lockedByItem, lockedNarrative });
}

const room: EscapeRoomData = {
  id,
  name: 'The Midnight Express',
  difficulty: 'medium',
  description: 'You wake on an empty night train with a ticket dated tomorrow. Reconstruct four passengers’ last movements before the train reaches a station that doesn’t exist.',
  intro: 'You wake with your cheek against cold glass. The countryside rushes past. Coats sway on their hooks. Every seat is empty.\n\nThe calendar says 16 October 1986. Your ticket says the 17th. There’s a crescent of paper under your thumbnail.\n\n“Next stop, Stillwater.” You trace the line on the map all the way to the coast. There’s no such station. The voice clears its throat just as you do.',
  locations: [
    {
      id: 'passenger', name: 'Passenger Car', sceneImage: id + '/passenger',
      description: 'In the window your reflection works a ticket punch — your hands are empty.',
      hotspots: [
        { nodeId: 'seat-plan', x: 14, y: 15, w: 18, h: 23 },
        { nodeId: 'calendar', x: 67, y: 16, w: 14, h: 22 },
        { nodeId: 'vestibule', x: 43, y: 10, w: 21, h: 82, leadsToLocationId: 'dining', leadsToLabel: 'Enter Dining Car →' },
        { nodeId: 'booking-case', x: 69, y: 52, w: 17, h: 20 },
        { nodeId: 'ticket-press', x: 1, y: 50, w: 26, h: 41 },
        { nodeId: 'seat-slips', x: 73, y: 81, w: 27, h: 17 },
      ],
    },
    {
      id: 'dining', name: 'Dining Car', sceneImage: id + '/dining',
      description: 'Steam rises from four cups, each bearing the same pale lip print.',
      hotspots: [
        { nodeId: 'timetable', x: 2, y: 8, w: 17, h: 18 },
        { nodeId: 'pantry-door', x: 2, y: 28, w: 16, h: 61, leadsToLocationId: 'baggage', leadsToLabel: 'Enter Baggage Car →' },
        { nodeId: 'service-clock', x: 83, y: 8, w: 16, h: 36 },
        { nodeId: 'till', x: 37, y: 49, w: 27, h: 43 },
        { nodeId: 'waybill', x: 65, y: 82, w: 18, h: 15 },
      ],
    },
    {
      id: 'baggage', name: 'Baggage Car', sceneImage: id + '/baggage',
      description: 'Rain ticks on the cases while the same platform lamp passes outside again and again.',
      hotspots: [
        { nodeId: 'speaker', x: 40, y: 0, w: 20, h: 31 },
        { nodeId: 'signal-card', x: 69, y: 9, w: 20, h: 17 },
        { nodeId: 'sorting-rack', x: 7, y: 27, w: 26, h: 34 },
        { nodeId: 'cab-door', x: 79, y: 28, w: 19, h: 45, leadsToLocationId: 'locomotive', leadsToLabel: 'Enter Locomotive →' },
        { nodeId: 'dispatch-box', x: 36, y: 63, w: 25, h: 33 },
        { nodeId: 'tag-roll', x: 71, y: 74, w: 28, h: 26 },
      ],
    },
    {
      id: 'locomotive', name: 'Locomotive', sceneImage: id + '/locomotive',
      description: 'The fire is freshly stoked, and a forehead has left a print on the outside of the glass.',
      hotspots: [
        { nodeId: 'inquiry', x: 2, y: 1, w: 26, h: 36 },
        { nodeId: 'route-plate', x: 67, y: 1, w: 32, h: 34 },
        { nodeId: 'brake', x: 8, y: 38, w: 15, h: 32 },
        { nodeId: 'event-recorder', x: 30, y: 54, w: 40, h: 38 },
      ],
    },
  ],
  nodes,
};

add('passenger', 'seat-plan', 'Seating plan', 'FRONT · facing the engine\n4 window   |   3 aisle\n1 window   |   2 aisle\nREAR', { propStyle: 'blueprint' });
add('passenger', 'calendar', 'Calendar & ticket', 'TODAY   16 OCT 1986\nVALID   17 OCT 1986\nThe crescent under your nail fits the hole in the ticket.', { propStyle: 'paper' });
add('passenger', 'seat-slips', 'Reservation slips', 'Cleo took the rear window. Ada sat beside her on the same bench.\nBram asked for the other window. Dov left his parcel in the aisle.', { propStyle: 'paper' });
puzzle('passenger', 'booking-case', 'Booking case', 'Set one seat number per passenger.\nADA   ·   BRAM   ·   CLEO   ·   DOV', '2413', 'digits', [
  'Match the reservation slips to the framed seating plan.',
  'Cleo takes the rear window (1), Ada sits beside her (2), Bram takes the front window (4), and Dov takes the remaining aisle (3).',
  'Set the dials in case order (Ada, Bram, Cleo, Dov) to 2413.',
]);
add('passenger', 'punch-strip', 'Punched stubs', 'Four stubs with clipped upper-left corners. Each hole lines up with one column on the ticket press bed.', {
  propStyle: 'paper',
  punchCard: { bed: '6183', rows: [[3, 4], [1, 1], [4, 2], [2, 3]] },
}, 'booking-case');
puzzle('passenger', 'ticket-press', 'Ticket press', 'The brass press bed holds four engraved digits beneath a clipped corner guide. Set the digit each seat’s stub exposes, seat 1 through 4.', '6831', 'digits', [
  'Inspect the punched stubs inside the booking case and match their punched columns to the press bed below.',
  'Overlay each stub onto the bed (6 1 8 3): Seat 1 = col 1, Seat 2 = col 3, Seat 3 = col 4, Seat 4 = col 2.',
  'Set the dials in seat order (1 through 4) to 6831.',
], undefined, { punchCard: { bed: '6183' } });
item('passenger', 'ticket-press', 'corridor-key', 'Corridor key', 'A brass key drops into the tray with a handful of paper moons.');
lock('passenger', 'vestibule', 'Vestibule', 'Corridor key', 'A corridor key turns this bolt. Something rattles inside the ticket press.', 'The door slides back. You smell tea.');
add('dining', 'enter-dining', 'Enter Dining Car', room.locations[1].description, {}, 'vestibule');

add('dining', 'timetable', 'Night timetable', 'STATION        | KESTREL | HERON\nWestbury out   | 23:52   | 23:45\nRedbrook in    | 00:11   | 00:04\nRedbrook out   | 00:14   | 00:08\nThornhill      | 00:32   | 00:25\nGreymouth      | 00:48   | 00:40', { propStyle: 'paper' });
add('dining', 'waybill', 'Sealed waybill', 'KESTREL SERVICE\nServe tea as we pull out of Redbrook. Collect each signature in person.', { propStyle: 'paper' });
puzzle('dining', 'service-clock', 'Service clock', 'Set the start of tea service in 24-hour time (HHMM).', '0014', 'digits', [
  'Check the sealed waybill to see which service and station begin tea service.',
  'Follow the KESTREL column on the Night timetable down to the Redbrook out (departure) row.',
  'Set the 24-hour clock dials (HHMM) to 0014.',
]);
add('dining', 'tea-checks', 'Signed tea checks', 'Ada   00:21   |   Cleo  00:17\nDov   00:14   |   Bram  00:19\nCleo’s signature is still wet.', { propStyle: 'paper' }, 'service-clock');
puzzle('dining', 'till', 'Brass till', 'Charge the seats in service order, earliest signature first.', '3142', 'keypad', [
  'Open the signed tea checks inside the service clock and sort them from earliest time to latest.',
  'Service order is Dov (00:14), Cleo (00:17), Bram (00:19), Ada (00:21). Replace each name with their seat from the Passenger Car.',
  'Enter 3142 on the keypad (Dov 3, Cleo 1, Bram 4, Ada 2).',
]);
add('dining', 'carbon-copy', 'Discharge ledger', 'CONDUCTOR’S COPY · Discharge Ledger\nSEAT | LOGGED EXIT\n  1  | Redbrook\n  2  | Greymouth\n  3  | Greymouth\n  4  | Greymouth\nMarked CAR EMPTY — yet Seat 1 signed for tea after Redbrook.', { propStyle: 'paper' }, 'till');
item('dining', 'till', 'pantry-key', 'Pantry key', 'A tarnished key hangs under the cash drawer.');
lock('dining', 'pantry-door', 'Pantry door', 'Pantry key', 'The lock bears the same crest as the till.', 'A wet draught blows out the table lamps.');
add('baggage', 'enter-baggage', 'Enter Baggage Car', room.locations[2].description, {}, 'pantry-door');

add('baggage', 'tag-roll', 'Original luggage tags', 'SEAT | BAG | BOOKED STATION\n  1  |  4  | Redbrook\n  2  |  7  | Thornhill\n  3  |  2  | Greymouth\n  4  |  9  | Thornhill', { propStyle: 'paper' });
puzzle('baggage', 'sorting-rack', 'Sorting rack', 'Two seats have a different BOOKED STATION on their luggage tags than their LOGGED EXIT in the Dining Car discharge ledger.\nDial those two BAG numbers (lowest seat first).', '79', 'digits', [
  'Compare the Original luggage tags here with the Discharge ledger inside the Dining Car brass till.',
  'Seats 1 (Redbrook) and 3 (Greymouth) match. Seats 2 (bag 7) and 4 (bag 9) were booked to Thornhill but logged as Greymouth.',
  'Set the dials in ascending seat order (Seat 2, then Seat 4) to 79.',
]);
item('baggage', 'sorting-rack', 'fuse', 'Porcelain fuse', 'A white cylinder marked PA. The ends are warm.');
add('baggage', 'signal-card', 'Signal card', '○  Circle    |  1  |  Redbrook\n□  Square    |  2  |  Greymouth\n△  Triangle  |  3  |  Thornhill\nRepeat calls as heard. Dispatch will restore running order.', { propStyle: 'plaque' });
lock('baggage', 'speaker', 'Loudspeaker', 'Porcelain fuse', 'The PA fuse holder is empty. Spares live in the sorting rack.', 'A relay clicks. Your throat tightens before the first word.');
puzzle('baggage', 'call-panel', 'Call panel', 'Replay the broadcast. Enter the three signal numbers in the order the lamps light.', '312', 'keypad', [
  'Play the broadcast and watch which three shapes light up in sequence.',
  'Match the lit shapes (Triangle, Circle, Square) to the numbers on the signal card above the cab door.',
  'Enter 312 on the keypad (Triangle 3, Circle 1, Square 2).',
], 'speaker', { announcement: [
  { shape: 'triangle', phrase: 'All change.' },
  { shape: 'circle', phrase: 'All clear.' },
  { shape: 'square', phrase: 'All gone.' },
] }, 'industrial');
add('baggage', 'stop-order', 'Dispatch instructions', 'RUNNING ORDER\nRedbrook → Thornhill → Greymouth\nSort by booked station. At the same station, lower seat first.', { propStyle: 'paper' }, 'call-panel');
puzzle('baggage', 'dispatch-box', 'Dispatch box', 'Enter all four bag numbers in dispatch order. Recover instructions at the call panel.', '4792', 'keypad', [
  'Use the restored running order inside the loudspeaker to sort the four original luggage tags.',
  'Sort by booked station (Redbrook → Thornhill → Greymouth), putting the lower seat first for ties at Thornhill (Seat 2 before Seat 4).',
  'Enter 4792 on the keypad (Redbrook: 4; Thornhill: 7, 9; Greymouth: 2).',
]);
add('baggage', 'wheel-trace', 'Axle tape', 'AXLE TAPE · after Redbrook\nSwitch A  |  •\nSwitch B  |  • •\nSwitch C  |  • •\nEnds in a black oil smear before Thornhill.', { propStyle: 'paper' }, 'dispatch-box');
item('baggage', 'dispatch-box', 'cab-key', 'Cab key', 'Your fingers know which way to turn it.');
lock('baggage', 'cab-door', 'Cab door', 'Cab key', 'A red dispatch seal covers the keyhole.', 'A voice behind you whispers “Eleven minutes.”');
add('locomotive', 'enter-cab', 'Enter Locomotive', room.locations[3].description, {}, 'cab-door');

add('locomotive', 'inquiry', 'Inquiry notice', '16 OCT 1966 · MISSING\nKestrel vanished after Redbrook. Conductor reported MAIN.\nTape standard:  • = Left (L)  |  • • = Right (R)\nVerify the conductor’s report against the axle tape.', { propStyle: 'paper' });
add('locomotive', 'route-plate', 'Junction plate', 'Switches A · B · C (from Redbrook)\nL | R | L  |  MAIN\nL | R | R  |  SPUR\nL | L | R  |  YARD\nR | R | L  |  DOCK', { propStyle: 'plaque' });
puzzle('locomotive', 'event-recorder', 'Event recorder', 'Which branch did the wheels actually take? Set the four letters to release the signed order.', 'SPUR', 'letters', [
  'Check the axle tape inside the baggage dispatch box and decode its punch marks using the inquiry notice.',
  'One punch = L and two punches = R, so Switches A, B, C read L, R, R. Match L | R | R on the junction plate.',
  'Set the four letter dials to SPUR.',
]);
add('locomotive', 'signed-order', 'Signed order', '16 OCT 1966 · “I marked the car empty so they’d clear us through. I ordered the driver onto the closed spur. I thought we could make up eleven minutes.”\n\nYour signature. Your voice. You were the conductor.\n\nDOOR COUNTER · Redbrook 0 exits. Thornhill and Greymouth never reached. Enter zero for each. Four still aboard.', { propStyle: 'paper' }, 'event-recorder');
item('locomotive', 'event-recorder', 'handle', 'Brake handle', 'The release handle is wrapped in your signed order.');
lock('locomotive', 'brake', 'Emergency brake', 'Brake handle', 'The chain needs its release handle. Check the recorder.', 'The chain drops. Four sets of footsteps stop behind you.');
puzzle('locomotive', 'correction', 'Correct the register', 'Stillwater is just beyond the glass. In running order (Redbrook, Thornhill, Greymouth), enter each station’s pair of exit counts — ledger first, door counter second. See the signed order.', '100030', 'keypad', [
  'Compare the discharge ledger (Dining till) with the door counter on your signed order, following running order (Redbrook, Thornhill, Greymouth).',
  'Count exits per station in the ledger (Redbrook 1, Thornhill 0, Greymouth 3) and pair each station with its door counter (0, 0, 0) — ledger first, counter second.',
  'Enter 100030 on the keypad (Redbrook 10, Thornhill 00, Greymouth 30).',
], 'brake', {
  isMeta: true,
  epilogue: 'The brake catches. The white platform slides past and dissolves into rain.\n\nFour voices behind you ask for their tickets back.\n\nIn your palm, the ink dries on a new date.\n18 October 1986.',
}, 'industrial');

for (const node of nodes) {
  if (node.parentId) nodes.find((parent) => parent.id === node.parentId)!.children!.push(node.id);
}

export default room;
