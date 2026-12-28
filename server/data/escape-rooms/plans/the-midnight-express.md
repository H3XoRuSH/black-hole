# The Midnight Express

## 1. Room Identity

- **id** `the-midnight-express`
- **name** The Midnight Express
- **difficulty** `medium` · 9 puzzles · 4 requested locations · 25–35 minutes
- **description** You wake on an empty night train with a ticket dated tomorrow. Piece together four passengers’ last movements before the train reaches a station that doesn't exist.

**Intro**

You wake with your cheek against the glass. The countryside rushes past. Four coats sway on their hooks, and every seat is empty.

The calendar says 16 October 1986. Your ticket says the 17th. There's a crescent of paper under your thumbnail.

“Next stop, Stillwater.” You trace the line on the map all the way to the coast. There’s no such station. The voice clears its throat just as you do.

## 2. Locations & Scrambled 2D Layouts

Each cell lists a root node with `parentId: null`. Dashes leave breathing room around the targets. Frame each car face-on in 16:9 with ink outlines and muted gouache. Keep lettering on inspected props. All forward doors remain open for return travel once unlocked.

### Passenger Car · `passenger`

Bottle green moquette, nicotine yellow lamps, cold blue windows. The window reflects a small brass punch moving up and down where your hand should be. Four hanging coats and a collapsed umbrella ride the sway.

| Height | Left | Center | Right |
|---|---|---|---|
| Upper | seat-plan | — | calendar |
| Mid | — | vestibule → Dining | booking-case |
| Lower | ticket-press | — | seat-slips |

Follow the slips up to the plan, across to the case, down left to the press and back to the center door.

### Dining Car · `dining`

Oxblood leather, ivory linen and amber pools of light. Four hot cups stand on the cloth. A spoon in a fifth saucer points toward the rear of the train.

| Height | Left | Center | Right |
|---|---|---|---|
| Upper | timetable | — | — |
| Mid | pantry-door → Baggage | — | service-clock |
| Lower | — | till | waybill |

Compare the low waybill with the high timetable, set the right clock, then drop to the till and turn left.

### Baggage Car · `baggage`

Tar black canvas, faded ochre tags, one swinging white work light. The four cases have fresh rain on their lids. A birdcage under a sheet and a pair of muddy boots fill the shadows.

| Height | Left | Center | Right |
|---|---|---|---|
| Upper | — | speaker | signal-card |
| Mid | sorting-rack | — | cab-door → Locomotive |
| Lower | — | dispatch-box | tag-roll |

Trace tags left to the rack, listen overhead, then bend to the dispatch box before crossing to the cab.

### Locomotive · `locomotive`

Coal grey iron, blood orange firebox, a bone white strip of light beyond the windscreen. A conductor’s cap lies inside out. The glass holds the imprint of a forehead on the outside.

| Height | Left | Center | Right |
|---|---|---|---|
| Upper | inquiry | — | route-plate |
| Mid | brake → escape | — | — |
| Lower | — | event-recorder | — |

Read both high plates, crouch to the recorder and reach left for the emergency brake. The nonexistent platform has no exit hotspot.

## 3. Progression & Dependency Graph

Solid arrows show progression. Dotted arrows supply evidence. Bracketed item names below are the exact single-use inventory labels. Each puzzle opens its evidence and item children together.

```mermaid
flowchart TD
  subgraph Passenger
    slips[seat-slips + seat-plan] -.-> P1[1 booking-case]
    P1 --> tickets[punch-strip]
    tickets -.-> P2[2 ticket-press]
    P2 --> key1[Corridor key] --> V[vestibule]
  end
  subgraph Dining
    V --> P3[3 service-clock]
    tables[timetable + waybill] -.-> P3
    P3 --> checks[tea-checks]
    checks -.-> P4[4 till]
    P4 --> key2[Pantry key] --> D[pantry-door]
    P4 --> carbon[carbon-copy]
  end
  P1 -. revisit seating .-> P4
  subgraph Baggage
    D --> P5[5 sorting-rack]
    tags[tag-roll] -.-> P5
    P5 --> fuse[Porcelain fuse] --> S[speaker]
    S --> P6[6 call-panel]
    card[signal-card] -.-> P6
    P6 --> order[stop-order]
    order -.-> P7[7 dispatch-box]
    P7 --> key3[Cab key] --> C[cab-door]
    P7 --> trace[wheel-trace]
  end
  carbon -. compare records .-> P5
  tags -.-> P7
  subgraph Locomotive
    C --> P8[8 event-recorder]
    plates[inquiry + route-plate] -.-> P8
    P8 --> report[signed-order]
    P8 --> handle[Brake handle] --> latch[brake]
    latch --> P9[9 correction / isMeta true]
    report -.-> P9
  end
  trace -.-> P8
  order -.-> P9
  carbon -.-> P9
```

Doors and the speaker and brake are item locks. Evidence gates rely on deduction. All nine solves count toward escape. The brake handle keeps the confession ahead of the last submission. The deepest local path is speaker → call-panel → stop-order.

## 4. Complete Puzzle Spec Table

Hints progress from observation to method to a partial result. All dials use digits except the explicitly marked letter dial. Preserve the leading zero on the clock.

| # · nodeId | locationId | Mechanic and prompt | Clue nodes | Widget | Answer | Hint 1 | Hint 2 | Hint 3 |
|---|---|---|---|---|---|---|---|---|
| 1 · booking-case | passenger | Set seat numbers under Ada, Bram, Cleo, Dov | seat-plan, seat-slips | dial 4 | 2413 | Look for the two windows. | Put Cleo at the rear window and Ada beside her. | The front window belongs to Bram. Dov takes the aisle. |
| 2 · ticket-press | passenger | Set the inspection wheels in seat order | punch-strip, seat-plan | dial 4 | 6831 | Match the clipped corners. | Read the numeral beneath each hole. | Seats 1 and 2 expose 6 and 8. |
| 3 · service-clock | dining | Set first tea service in HHMM | timetable, waybill | dial 4 | 0014 | Match the train seal. | Follow the swallow row past midnight. | Use the departure at Mere, after the 00:11 arrival. |
| 4 · till | dining | Enter seats charged in order of service | tea-checks, booking-case, seat-slips | keypad 4 | 3142 | The signed checks survived. | Order the signatures by time, then find their seats. | Dov was first, Cleo second. Start with 31. |
| 5 · sorting-rack | baggage | Set disputed bag numbers in ascending seat order | carbon-copy, tag-roll | dial 2 | 79 | Compare actual destinations against reported exits. | Ignore rows where the two agree. | Seat 2 has bag 7. Check seat 4 next. |
| 6 · call-panel | baggage | Copy the three station calls in broadcast order | speaker, signal-card | keypad 3 + synced playback | 312 | Listen for the bell before each phrase. | Read the lit shape during each pause. | Triangle comes first, then circle. |
| 7 · dispatch-box | baggage | Route the four bags by station, then seat | stop-order, tag-roll | keypad 4 | 4792 | Follow the recovered call sheet. | Use original tags. For ties use the lower seat first. | Mere gets 4. At Ash, 7 precedes 9. |
| 8 · event-recorder | locomotive | Select the branch actually taken | wheel-trace, route-plate, inquiry | letters dial 4 | SPUR | The ink report was altered. | Follow the punched switch positions from the engine end. | Left, right, right reaches the condemned branch. |
| 9 · correction | locomotive | Cancel the false discharge by entering the conductor’s count, then the true count, at each stop | signed-order, carbon-copy, stop-order | keypad 6 | 100030 | Pair the two records one stop at a time. | Use reported exits first and verified exits second. | Mere has one reported and zero verified. Ash has zero in both columns. |

## 5. Clue Props & Custom Components

| Node · parent if nested | propStyle | Inspected contents |
|---|---|---|
| calendar | calendar | 16 October 1986. Your ticket for 17 October has a crescent cut from its edge. A complete network map ends at Port. |
| seat-plan | chart | Rear bench 1 window, 2 aisle. Front bench 4 window, 3 aisle. Arrow points to engine. |
| seat-slips | notebook | Cleo took the rear window. Ada sat beside Cleo. Bram had a window. Dov kept his parcel in the aisle. |
| punch-strip · booking-case | paper | Four translucent stubs in shuffled order, each with a clipped upper left corner. Matching press bed reads 6 1 8 3 from left. Holes in seats 1/2/3/4 occupy columns 1/3/4/2. Show the aligned bed through each cutout. |
| timetable | chart | Columns Vale departure, Mere arrival, Mere departure, Ash, Port. Swallow 23:52 / 00:11 / 00:14 / 00:32 / 00:48. Heron 23:45 / 00:04 / 00:08 / 00:25 / 00:40. |
| waybill | paper | Swallow seal. “Serve tea as we pull out of Mere.” |
| tea-checks · service-clock | paper | Ada 00:21, Cleo 00:17, Dov 00:14, Bram 00:19. Each signed in person. |
| carbon-copy · till | journal | Conductor’s discharge ledger by seat. 1 Mere, 2 Port, 3 Port, 4 Port. Four lines marked empty. Cleo’s cup is still warm. |
| tag-roll | chart | Seat / bag / booked destination. 4 / 9 / Ash, 1 / 4 / Mere, 3 / 2 / Port, 2 / 7 / Ash. |
| signal-card | plaque | Circle 1 Mere, square 2 Port, triangle 3 Ash. “Repeat calls as heard. Dispatch will restore running order.” |
| speaker | — | Fit fuse. A loop of your voice says “All change … all clear … all gone.” One bell and illuminated symbol per phrase, triangle, circle, square. |
| stop-order · call-panel | paper | Recovered running order Mere → Ash → Port. Dispatch label says to sort by booked stop then ascending seat. |
| wheel-trace · dispatch-box | chart | Engine arrow, then three punched forks L R R. Last punch precedes Ash. |
| route-plate | blueprint | Branches L R L MAIN, L R R SPUR, L L R YARD, R R L DOCK. A red closure bar crosses SPUR. No Stillwater. |
| inquiry | paper | 16 October 1966. Midnight Express missing after Mere. Conductor reported MAIN. Use the wheel punches to recover the original order. |
| signed-order · event-recorder | journal | See confession and verified counts below. |

New reusable **announcement playback** control in the clue view. Replay a short original spoken recording with one mechanical bell per phrase. Drive three distinct embossed shapes and synchronized phrase captions from the same playback clock. Muted mode runs the same timeline with a high-contrast outline. Keep the mapping on the signal card. No pitch recognition, speed requirement or automatic submission. Use the existing keypad for the response. Render the punched stubs as static accessible paper artwork with equivalent hole positions in text. No new prop style required.

Item children, given as node ID → inventory label → consuming root, are `corridor-key` → Corridor key → vestibule, `pantry-key` → Pantry key → pantry-door, `fuse` → Porcelain fuse → speaker, `cab-key` → Cab key → cab-door and `handle` → Brake handle → brake. Their parents are puzzles 2, 4, 5, 7 and 8 respectively. The call-panel sits inside speaker and correction inside brake. Other puzzles are roots.

## 6. Solvability Proof (Walkthrough)

1. Read the seat slips and diagram. Cleo occupies 1, Ada 2, Bram the only spare window 4, Dov 3. Set the name wheels to **2413**. The case opens on four stubs.
2. Align clipped corners. Columns 1, 3, 4, 2 expose **6831**. Take the Corridor key and unlock the vestibule.
3. Match the swallow seal. The first departure from Mere is **0014**. Set the clock to release the signed tea checks.
4. Revisit the seating if needed. Dov, Cleo, Bram, Ada become **3142**. Open the till. The conductor claims Cleo got off at Mere, yet she signed three minutes after departure. Take the Pantry key and read the carbon before entering Baggage.
5. Compare the carbon with the baggage roll. Only seats 2 and 4 changed destinations on paper. Their bags give **79**. The rack releases the Porcelain fuse. A booked destination alone cannot prove anyone got off.
6. Fit the fuse. The speaker flashes triangle, circle, square. Copy **312** to release the running order. The conductor whispers the last phrase in the voice you hear inside your head.
7. In running order Mere, Ash, Port, the tags give 4, then 7 and 9, then 2. Enter **4792**. Take the Cab key and inspect the wheel trace. Unlock the cab.
8. L R R uniquely identifies **SPUR**. The recorder spits out a signed order and the Brake handle. The writing matches your ticket. Read the order before fitting the handle.

   > 16 October 1966. I marked the car empty so they'd clear me through. I gave the driver the order to take the closed spur. I thought we could make up eleven minutes.
   >
   > The voice on the wire is yours. You remember punching all four tickets. You were the conductor.
   >
   > Independent door counter, verified exits — Mere 0. Ash and Port never reached. Record zero for each. Four still aboard.

9. Fit the handle. The register requests paired counts in running order. The false ledger gives Mere 1, Ash 0, Port 3. The counter gives 0 throughout. Enter **100030**. All nine puzzles are complete. The brake catches. Four voices ask for their tickets back. In your palm the date rolls forward another day.

Every item is available before its lock and spent once. Only one need be carried at a time. All evidence remains inspectable after use. Return travel never requires a second key. No timed failure or irreversible choice can strand a player.
