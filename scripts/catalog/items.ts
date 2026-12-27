import type { WeaponId } from '../../src/shared/sim/chaos/weapons.ts';

/** The half of ITEM_CATALOG.md that a registry cannot know. `npm run catalog` puts the two together. */
export interface Built {
  status: 'Implemented' | `Partially implemented${string}`;
  primary: string;
  secondary: string;
  charges?: string;
  damage?: string;
  knockback?: string;
  world: string;
  items: string;
  counter?: string;
  animations: string;
  audio: string;
  now: string;
  left: string;
}

export const BUILT: Record<WeaponId, Built> = {
  wing: {
    status: 'Implemented',
    primary: 'A slap. In the air, or with a dash, a belly flop worth what it fell',
    secondary: 'None. E picks things up, and with something in your arms the click throws it',
    world: 'Slaps loose things about. Kicks ducks. Ends a dance. Picks up anything up to a mailbox in weight',
    items: 'Slapping something with googly eyes makes it change sides',
    animations: 'Slap, carry, throw, belly flop',
    audio: '`swing`, `hit` (`slap`), `flop`',
    now: 'Recorded feather swing and slap',
    left: 'Nothing',
  },
  pan: {
    status: 'Implemented',
    primary: 'A quick uppercut',
    secondary: 'Throws it. It ricochets off walls and people',
    knockback: 'Straight up, on purpose',
    world: 'Sends falling things back up, a piano included, and turns away what is thrown. In the air it aims itself at something on another floor. Metal: the Scrapyard magnet takes it',
    items: 'Bounces a duck, a thrown pan or a bottle away',
    animations: 'Uppercut from the knees, the throw, the spin',
    audio: '`swing`, `hit` (`clang`), `toss`',
    now: '**Recording** on the hit (`pan-hit`). Recorded swing',
    left: 'Nothing',
  },
  bat: {
    status: 'Implemented',
    primary: 'A slow swing that makes people into baseballs',
    secondary: 'Throws it',
    knockback: '**The owner says it is perfect. Do not change how far it sends people, by any route**',
    world: 'Sends anything that is in the air back the way it is facing, up or down a floor if somebody is there. Topples lamps, trees and toilets. Four hits bring the Scrapyard tower down',
    items: 'Hits ducks, bottles, pans and carts. A cart hit with one goes where the bat says, with whoever is in it',
    animations: 'Wind-up, swing, follow-through',
    audio: '`swing`, `hit` (`crack`), `toss`',
    now: '**Recording** on the hit (`bat`). Recorded swing',
    left: 'Nothing. Leave it alone',
  },
  duck: {
    status: 'Implemented',
    primary: 'Throws it. It goes off two seconds later',
    secondary: 'Sets it down. It walks to the nearest owl, who may be you',
    world: 'Takes the legs out from under scaffolding, and what stood on it comes down. Lights fires. Breaks ropes near it. Bursts hydrants and toilets',
    items: 'Can be kicked, batted, panned, sent back by an umbrella, or carried off by balloons while it ticks',
    animations: 'Throw, waddle, squeak, swell',
    audio: '`toss`, `boom`',
    now: '**Recording** as it is thrown or set down (`duck`). Recorded squeak and blast',
    left: 'Nothing',
  },
  button: {
    status: 'Implemented',
    primary: 'Q presses it. One of nine things happens (`oddities.ts`)',
    secondary: 'None',
    world: 'Depends which. Ducks from the sky, a fridge, no gravity, everybody trades places, taxis, hydrants, raccoons, magnetism, or nothing you would want',
    items: 'What it brings can be hit, tied, thrown, floated and given eyes like anything else',
    animations: 'The press, and whatever comes of it',
    audio: '`odd`',
    now: '**Recording** on the press (`button`)',
    left: 'Nothing. Keep the nine out of menus and patch notes',
  },
  plunger: {
    status: 'Implemented',
    primary: 'Two charges. Ties whatever it hits to whatever it likes best near that, by itself. Things that move come first',
    secondary: '**Hold** and let go: the Pressure Washer, one charge, stronger the longer. **Tap**: the grapple, one charge. It takes you up whatever you are pointing at, or brings something light to you. Jump lets go',
    damage: 'The washer does 8 to 32',
    world: 'Sticks to owls, things, vehicles, machines, moving floors, walls and the ground. The grapple finds the edge above you, roofs and decks included, and never goes through a floor. The water puts out fires, works levers, tips up and down floors, and carries current',
    items: 'Tie a cart to a taxi. Tie anything to anything with balloons on it. In a cart, the washer is an engine',
    counter: 'An umbrella stops all three.',
    animations: 'Two shots, the rope, the pump and the jet, hauling yourself up hand over hand',
    audio: '`tether`, `stuck`, `snap`, `jet`; `act` `hook`, `reel`, `arrive`',
    now: '**Recordings** on both plungers landing (`plunger-first`, `plunger-second`), and the first one again as the grapple bites. Hook, reel and arrival have recordings. Recorded pump, jet, rope strain and release',
    left: 'Swinging from the grapple like a pendulum was "explore" in his brief. It climbs and does not swing. Try it if people ask',
  },
  soda: {
    status: 'Implemented',
    primary: 'Lets go of it. A bottle rocket with no opinions about direction',
    secondary: 'Holds on to it. You go where it goes, and you can lean',
    world: 'Holding on takes you across gaps and up onto things. Loose, it hits whatever it hits',
    items: 'In a cart it is an engine. An umbrella sends it back',
    animations: 'Shaking, the spray, being dragged along behind it',
    audio: '`toss`; `act` `cling`',
    now: '**Recording** on both (`soda`)',
    left: 'Nothing',
  },
  mic: {
    status: 'Implemented',
    primary: 'One held note, in a cone. Everybody in front of you leaves',
    secondary: 'None',
    world: 'Breaks windows and glass walls, sets off car alarms, blows fire along, wakes the neighbours, pushes people off edges, brings the chandelier and the wrecking ball down, sets the claw off and starts a cave-in in a mine',
    items: 'Pushes ducks, bottles and carts away. From in a cart it is an engine',
    counter: 'An umbrella does not care for music.',
    animations: 'The breath in, the note',
    audio: '`blare`',
    now: '**Recording** (`mic`)',
    left: 'Nothing',
  },
  disco: {
    status: 'Implemented',
    primary: 'Throws it. Where it lands is a dance floor',
    secondary: 'None',
    charges: 'Dancing lasts 1.6 s, and then not again for 4',
    world: 'Works on slopes and on any floor, and only on the floor it is on. On a slope the dancers slide',
    items: 'Dancers can be tied, floated and run over',
    animations: 'Throw, ball, floor, everybody dancing their own way',
    audio: '`toss`; the floor is a zone, not an event',
    now: '**Recording** as it opens (`disco`), plus throw and party cues',
    left: 'Nothing',
  },
  balloons: {
    status: 'Implemented',
    primary: 'Ties them to whoever or whatever is in front of you. Up it goes, for 3 to 4 seconds',
    secondary: 'Ties them to you. If you are standing on something that can go up, to that instead',
    world: 'Lifts cars, dumpsters, trees, lamps and toilets, out of the ground if need be. What goes up is a floor you can stand on and steer. It comes down as whatever it is',
    items: 'A cart with balloons flies, with everybody in it. A rope hung from something floating takes people along',
    animations: 'Tying, dangling, popping',
    audio: '`fx` (`balloons`), `fx` (`pop`)',
    now: '**Recording** as they are tied (`balloons`), plus pop and flight wind',
    left: 'Nothing',
  },
  eyes: {
    status: 'Implemented',
    primary: 'Whatever is in front of you comes alive for 9 seconds and goes for somebody else',
    secondary: 'None',
    world: 'Works on nearly anything loose. **What it does depends on what it is**: a lamp gives shocks, a hydrant or a toilet sprays, a car honks, a cart scoops people up. It jumps when they are upstairs',
    items: 'A cart with eyes and somebody in it goes where the eyes want',
    animations: 'Eyes, waking up, hopping, biting',
    audio: '`fx` (`eyes`), `hit` (`bite`)',
    now: '**Recording** as they go on (`eyes`)',
    left: 'Nothing',
  },
  drink: {
    status: 'Implemented',
    primary: 'Q drinks it. Enormous for 7 seconds, and then not',
    secondary: 'None. E lifts things nobody should lift',
    damage: 'Walking into people. A car, thrown, is a car',
    world: 'Lifts and throws cars, up a floor or down one. Walks through lamps. Hits more than twice as hard against scaffolding and floors that can break',
    items: 'Too big to be scooped by a cart: it stops the cart',
    animations: 'Drinking, growing, stomping, lifting, shrinking',
    audio: '`grow`, `toss`',
    now: '**Recording** on the drink (`drink`), plus heavy steps and shrink',
    left: 'Nothing',
  },
  umbrella: {
    status: 'Implemented',
    primary: 'Shut: a poke with a long reach',
    secondary: '**Hold**: open. Nothing gets in from the front, and you walk slowly',
    charges: 'They are ribs. Blocking uses them up, faster for bigger things. A taxi turns it inside out at once',
    knockback: 'Only shut',
    world: 'Falling under it is slow, and you can steer. Fans, vents and explosions lift you. Stops water, songs, plungers and taxis, once. Metal: the magnet takes it',
    items: 'What is thrown at it goes back to whoever threw it, and it is yours then. In a cart it is the nearest thing to a brake. A bang in the face is a way up',
    counter: 'You cannot attack while it is open.',
    animations: 'Poke, opening, bracing, flinching as it is hit, drifting, turning inside out',
    audio: '`swing`, `hit`; `act` `open`, `shut`, `block`, `send`, `catch`, `broke`',
    now: 'Recorded spring, fabric, deflection and break cues on all six actions',
    left: 'Check levels in a crowded PC match',
  },
  trolley: {
    status: 'Implemented',
    primary: 'Gets in and goes. It has no brakes. Dash kicks off again, jump gets out',
    secondary: 'Sends it without you. The next person it meets is in it',
    charges: 'One cart. It stays about for 24 seconds and anybody may get in (E). It holds two',
    damage: 'More the faster it is going. Hitting a wall costs whoever is in it',
    knockback: 'You are not knocked anywhere. You are in it',
    world: 'Rolls downhill by itself. Goes off edges and over ramps. Bursts hydrants, toilets and stalls. A wall stops it and does not stop you',
    items: 'Balloons fly it. The mic, the washer, the soda and a duck push it. A plunger tows it. Eyes drive it. An umbrella slows it',
    counter: 'An umbrella, a bat or somebody enormous stops it.',
    animations: 'Pushing, sitting in it with your feet up, kicking off, being scooped, the crash',
    audio: '`act` `board`, `shove`, `scoop`, `kick`, `crash`, `bail`, `roll`',
    now: 'Recorded cart cues. Board and shove share a clip. Wheel pitch and crash volume follow speed',
    left: 'Check levels in a crowded PC match',
  },
};

export const AROUND: ReadonlyArray<readonly [string, string, string]> = [
  ['Anything loose, up to a mailbox in weight', 'E, then click', 'Thrown. Hurts as much as it weighs and as fast as it goes'],
  ['Anything up to a car', 'With an energy drink', 'The same, and then some'],
  ['**A shopping cart** (`basket`)', 'E gets in', 'The same cart as the item, left by somebody'],
  ['**A portable toilet** (`loo`)', 'Knock it over, tie it, float it, give it eyes', 'Stays where it is until something serious happens. Then water, a puddle, and now and then whoever was living in it'],
  ['Hydrants', 'Break them', 'Water up, and a puddle that carries current'],
  ['Lamps, toasters, vending machines', 'Break them by a puddle', 'Everybody in the puddle finds out'],
  ['Banana peels (from bins and food)', 'Walk on them', 'You do not stay up'],
  ['Barrels', 'Hit them, burn them', 'They go off'],
  ['Dumpsters', 'E', 'Rubbish, boots, raccoons'],
  ['Levers, cranes, claws, chandeliers, drawbridges, trains', 'E, or hit them, or sing at them', 'Each map has its own. TERRAIN.md'],
  ['Green crosses', 'Walk over them', 'Health, not a weapon. 100, or all of it from the big one'],
  ['Care packages', 'Break them open', 'Some of what is switched on'],
];

export const PROPERTIES: ReadonlyArray<readonly [string, string, string]> = [
  ['Mass, momentum', '`mass` in `THINGS`. Every push, rope and crash divides by it', 'Everywhere'],
  ['Weight in the air', 'Balloons, by mass: heavy things go up slower', 'Everywhere. **Water does not float things**: puddles and canals push, they do not hold up'],
  ['Magnetic', '`MAGNETIC` in `scrap.ts` for what people hold', 'Only the Scrapyard magnet. The Giant Magnet would need a mark on every thing'],
  ['Burns', '`burns` in `THINGS`', 'Everywhere'],
  ['Conducts', 'Water does, and broken things with a plug', 'Everywhere there is a puddle'],
  ['Breaks', '`hp`, `onBreak`, `holds` in `THINGS`; `glass` on walls', 'Everywhere'],
  ['Can be sent back', 'The umbrella, the bat and the pan, for anything in the air', 'Everything that is a thing. The washer and the mic are stopped, not sent back'],
  ['Can be tied', '`tether.ts`, by what it is and how fast it goes', 'Everything'],
  ['Can be ridden', '`seat` in `THINGS`', 'Carts. The Office Chair is one line of numbers more'],
  ['Rolls', '`wheels` in `THINGS`. Slopes and recoil do the rest', 'Carts. The same'],
  ['Can be lifted', 'By mass: 2.4 for anybody, more with a drink', 'Everything'],
  ['Can wake up', '`eyes`, with a habit by what it is', 'Everything loose'],
  ['Holds something up', '`leg` and `stands` in a map', 'Scaffolding and the Scrapyard tower. Not buildings'],
];

export const COMBINATIONS: ReadonlyArray<readonly [string, string, string]> = [
  ['Shopping Cart + Party Balloons', 'A flying cart you can steer, with a passenger', 'Works'],
  ['Office Chair + Fire Extinguisher', 'Recoil on wheels is a rule now, and the washer, the mic and the soda already use it', 'Waiting for both items'],
  ['Googly Eyes + Portable Toilet', 'It hunts people, spraying', 'Works'],
  ['Giant Magnet + vehicles', '', 'Waiting for the item'],
  ['Tornado + ducks', '', 'Waiting for the item'],
  ['Double Plunger + flying vehicles', 'Tie somebody to a car with balloons on it, or a cart. The helicopter and the airliner do not fly yet', 'Works, for what flies'],
  ['Return Label + a thrown car', 'The umbrella already sends things back by what they are and gives the credit, and the label would use the same', 'Waiting for the item'],
];

export interface Next {
  id: string;
  name: string;
  rarity: string;
  line: string;
  rows: ReadonlyArray<readonly [string, string]>;
}
export const NEXT: readonly Next[] = [
  {
    id: 'chair', name: 'Office Chair', rarity: 'Uncommon',
    line: 'Shove somebody in it and they are a vehicle.',
    rows: [
      ['Primary', 'Shove it. Whoever it meets sits down, spins, and keeps going'],
      ['Secondary', 'Sit in it yourself. Unlike the cart it turns any way it likes, and pushing off is one kick at a time'],
      ['Charges, damage, knockback, cooldown', 'To be measured. One seat, light, faster to stop than the cart'],
      ['With the world', 'Slopes, edges, ramps, floors that turn'],
      ['With other items', 'Anything that pushes: washer, mic, soda, and the Fire Extinguisher above all'],
      ['Counterplay', 'It is light. Anything stops it, and a slap spins it round'],
      ['Animations', 'Sitting, spinning, pushing off, falling off it backwards'],
      ['Audio events', '`act` `board`, `shove`, `scoop`, `kick`, `crash`, `bail` again, with `w` saying it is a chair'],
      ['Audio now', 'Recordings in audio/standby pending gameplay events'],
      ['Work left', 'Small. `wheels` and `seat` are there. A model, a pose, and how it spins'],
    ],
  },
  {
    id: 'goose', name: 'Emotional Support Goose', rarity: 'Epic',
    line: 'Defends you from a list of things that changes.',
    rows: [
      ['Primary', 'Puts it down. It follows you, and takes against one thing at a time: owls with hats, anything on wheels, whoever hit you last, anybody singing, sometimes you. A sign over it says what'],
      ['Secondary', 'Points it at somebody. It considers it'],
      ['Charges, damage, knockback, cooldown', 'One goose, about 14 seconds. Small bites, and a honk that pushes'],
      ['With the world', 'Flies short distances, so other floors are no help. Likes water'],
      ['With other items', 'Can be tied, floated, batted and put in a cart. A mic is a duet'],
      ['Counterplay', 'Do not be what is on its list. Or give it a slap: it reconsiders'],
      ['Animations', 'Waddle, neck out, wings up, honk, bite, sulk'],
      ['Audio events', 'New ones: arrives, honks, changes its mind, bites, leaves'],
      ['Audio now', 'Recordings in audio/standby pending gameplay events'],
      ['Work left', 'Medium. It walks like the raccoons and Biscuit do. A model with a neck, the list, and lines that make the list funny'],
    ],
  },
  {
    id: 'label', name: 'Return Label', rarity: 'Rare',
    line: 'The next thing that hits you goes back to its sender.',
    rows: [
      ['Primary', 'Stick it on yourself. The next thing that would hit you is delivered to whoever is behind it instead: a pan, a taxi, a punch'],
      ['Secondary', 'Stick it on somebody or something. Then what they do comes back to them'],
      ['Charges, damage, knockback, cooldown', 'Two labels, 8 seconds each. The damage is whatever was sent'],
      ['With the world', 'A crane, a train and a chandelier all have a sender, because blame is kept for everything'],
      ['With other items', 'Two labels facing each other: it goes back and forth until one runs out'],
      ['Counterplay', 'The label shows. Hit them with something small first'],
      ['Animations', 'Licking it, slapping it on, the stamp, the parcel leaving'],
      ['Audio events', 'New ones: stuck on, returned, expired'],
      ['Audio now', 'Recordings in audio/standby pending gameplay events'],
      ['Work left', 'Medium. Who sent what is known already (`causes`). What is new is sending back things that are not things, like a punch'],
    ],
  },
];

export interface Idea {
  id: string;
  name: string;
  rarity: string;
  what: string;
  here: string;
  work: 'Small' | 'Medium' | 'Large';
  funny: number;
  withs: string;
  verdict: string;
}
export const PROPOSED: readonly Idea[] = [
  { id: 'banana', name: 'Industrial Banana Peel', rarity: 'Common', what: 'One very large peel. Things on wheels go too', here: 'Peels are (`peel`), small ones, out of bins', work: 'Small', funny: 4, withs: 'Carts, chairs, edges', verdict: '**Yes.** Must be big enough to be seen from the camera' },
  { id: 'extinguisher', name: 'Fire Extinguisher', rarity: 'Common', what: 'Foam in a cone: puts fires out, hides you, and pushes you backwards', here: 'The washer does the fire and the push', work: 'Small', funny: 4, withs: 'Office Chair, cart, fire', verdict: '**Yes, with the chair.** It is all recoil. The washer is all aim' },
  { id: 'glove', name: 'Boxing Glove on a Spring', rarity: 'Common', what: 'Set it down facing a way. Whoever steps in front is punched that way', here: 'Nothing. Bounce pads are close', work: 'Small', funny: 4, withs: 'Edges, doorways, carts', verdict: '**Yes.** The first trap' },
  { id: 'trap', name: 'Bear Trap', rarity: 'Uncommon', what: 'Holds a foot. You can hop, with it on', here: 'The flytrap in The Understory does', work: 'Small', funny: 2, withs: 'Edges, taxis', verdict: 'Later. Being held is the least funny thing here. Hopping off with it on is the part worth keeping' },
  { id: 'soap', name: 'Bar of Soap', rarity: 'Uncommon', what: 'Makes ground slippery, or an owl, whom nothing can hold or tie', here: 'Peels, one step at a time', work: 'Small', funny: 3, withs: 'Slopes, plungers, carts', verdict: 'Yes, in one go with the peel' },
  { id: 'attract', name: 'Giant Magnet', rarity: 'Rare', what: 'Pulls metal to you. Turned round, sends it off', here: 'The Scrapyard has one, and only it', work: 'Medium', funny: 5, withs: 'Cars, carts, pans, dumpsters', verdict: '**Yes.** Best combination of all of these. Needs a mark on every metal thing, which the other half of it is' },
  { id: 'instant', name: 'Instant Wall', rarity: 'Rare', what: 'A wall comes up in front of you for some seconds, lifting whoever is on it', here: 'The walls of Quiet Hours move', work: 'Medium', funny: 3, withs: 'Carts, doorways', verdict: 'Later. Your own screen has to know about a new wall at once' },
  { id: 'boomerang', name: 'Boomerang', rarity: 'Rare', what: 'Goes out, comes back, and brings what it met', here: 'A thrown pan ricochets', work: 'Small', funny: 3, withs: 'Ducks, balloons', verdict: 'Yes, if it **brings things back**. Otherwise it is a pan' },
  { id: 'chicken', name: 'Chicken Cannon', rarity: 'Rare', what: 'Fires live chickens, who then live here', here: 'Raccoons, pigeons', work: 'Medium', funny: 5, withs: 'Eyes, carts, magnets', verdict: 'Yes, once the goose is done. At most a dozen chickens at once' },
  { id: 'tornado', name: 'Portable Tornado', rarity: 'Epic', what: 'Wanders off, taking things and people round and round', here: 'High Noon has draughts, and nothing that wanders', work: 'Medium', funny: 5, withs: 'Ducks, cars, umbrella', verdict: '**Yes.** Draughts already carry people and things. Short, so that nobody is only watching' },
  { id: 'camera', name: 'Paparazzi Camera', rarity: 'Epic', what: 'A flash that makes people pose', here: 'Dancing takes control away as well', work: 'Small', funny: 4, withs: 'Taxis, edges', verdict: 'Maybe. Make them **strike a pose and keep sliding**. The photo belongs in the highlights' },
  { id: 'swap', name: 'Body Swap Remote', rarity: 'Epic', what: 'You are where they were, and they are where you were', here: 'The button does it to everybody', work: 'Small', funny: 4, withs: 'Falling, carts, ducks', verdict: 'Yes. Swap places, not bodies: nobody finds themselves if the owls change' },
  { id: 'spare', name: 'Spare Tire', rarity: 'Epic', what: 'Wear it and bounce off everything, or roll it', here: 'Tires lie about already', work: 'Medium', funny: 3, withs: 'Slopes, bats', verdict: 'Later, and not as an Epic' },
  { id: 'hole', name: 'Portable Hole', rarity: 'Legendary', what: 'Put one down, and another. In one, out of the other', here: 'Manholes', work: 'Large', funny: 5, withs: 'Taxis, trains, carts', verdict: 'Later. Wonderful, and the hardest here: every floor, rope and prediction would have to agree' },
  { id: 'abduct', name: 'Alien Abduction', rarity: 'Legendary', what: 'A light from above takes whatever is in it, and gives it back somewhere else', here: 'Balloons lift, the magnet carries', work: 'Medium', funny: 5, withs: 'Cars, carts, eyes', verdict: 'Yes, later. **Not an original idea by itself**, so the saucer must be ours' },
  { id: 'refund', name: 'Refund Receipt', rarity: 'Legendary', what: 'Undoes the last few seconds, for you', here: 'The kill cam remembers them', work: 'Large', funny: 4, withs: 'Everything', verdict: 'Later, and only for yourself: where you were and what you had. Winding everybody back is a different game' },
  { id: 'mother', name: 'Call Your Mother', rarity: 'Legendary', what: 'She comes, and she is not happy with one of you', here: 'The neighbours throw things', work: 'Large', funny: 5, withs: 'Everything', verdict: 'Yes, once the goose has shown that somebody who follows people about works. She needs a model, a voice and lines' },
  { id: 'gamble', name: 'Gambling Addiction', rarity: 'Legendary', what: 'Bet what you hold on a wheel. Better, worse, or a car', here: 'The button, and All In’s machines', work: 'Medium', funny: 4, withs: 'All In', verdict: 'Maybe, **under another name**: it is an illness, and the joke works as well about one bad idea' },
];
