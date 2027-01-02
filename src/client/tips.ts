import type { MapId } from '../shared/sim/chaos/maps.ts';

/**
 * Something to try here. Nobody reads a list of rules, but everybody has ten
 * seconds to spare while they wait to be let back in. One at a time, in order,
 * so the one that matters most comes first.
 */
export const TIPS: Record<MapId, readonly string[]> = {
  corner: ['Hit the lever and a taxi comes now', 'The awnings are bouncier than they look', 'Both phone boxes are the same phone box', 'Hit the arcade machine. The claw is on your side, briefly', 'Stand on a grating when the train goes under'],
  strip: ['Ride the big wheel up and jump off the top', 'Hit the slot machine. It might be ducks', 'Explosions loosen the golden duck', 'Take the footbridge. Taxis cannot do stairs', 'The car on the roof car park goes off like any other car'],
  yard: ['The tall stack by the gate comes down a minute in. It says on the ground where', 'Throw the dog anything and he is your dog', 'Stand under the compactor holding a weapon. It hurts, and you get a better one', 'Pull the lever and the magnet takes anybody holding metal', 'Do not sit in the red car. Or do', 'Honk the bus and see who wakes up', 'If the magnet has you, let go of whatever you are holding'],
  district: ['Hit a speaker and the whole dance floor goes up', 'Hit the ticket machine and your car is brought round, by air', 'There is a lever for the disco ball', 'The grilles in the ground are all one subway', 'The dance floor turns faster if you ask it to'],
  penthouse: ['A toaster in the pool is everybody\'s problem', 'There is a lever for the waves, and no far side to the pool', 'The glass bridge does not like being hit', 'Hold jump on the high board', 'The helicopter starts itself. Do not be near it', 'The wardrobe goes somewhere'],
  canal: ['Open the lock when somebody is standing in it', 'The pipe at the end of the weir comes out behind everybody', 'There is a cellar under the pub, and a lever for it', 'The carousel has a faster lever. Everybody comes off', 'The bridge goes up for the barge, with you on it'],
  mine: ['Ride a cart. Do not stand in front of one', 'Green air and a lamp do not mix', 'Hit the gold. Mostly it pays', 'Loud noises bring the ceiling down', 'The plunger sets off everything somebody forgot about'],
  forest: ['Hold jump on a mushroom to go higher', 'The temple does not like being touched', 'Jump at a vine to swing on it', 'Do not feed the plants. Or feed them somebody', 'Bless you'],
  manor: ['Watch the clock over the stairs. At the second midnight the walls leave', 'Hit one bookcase and count how many fall', 'Pull the bell when somebody is under the chandelier', 'Some of the portraits are doors', 'The armor is empty. That does not stop it', 'At midnight the furniture gets ideas', 'Somebody has to play the piano'],
  lantern: ['Stand on a coral mushroom and hold jump through the landing to bounce', 'Blue mushrooms hold still. Step off the ridge onto one to reload', 'The power weapon is inside the cave. Three openings lead back to the creek', 'Find the full heal at the foot of the west stairs', 'Both bridges lead to the Lookout. The west stairs come up behind it'],
  deadletter: ['Pull the lever on the crane walk when somebody is in the Well', 'The belts go the other way for whoever hits the lever. So do the parcels', 'The lift in hand sorting comes up behind the windows', 'Up the lockers and through the hole is quicker than the stairs', 'There is something to eat under the west belt', 'The good one is in the lowest place in the building'],
  site: ['The walls of the show home are paper. Run at one', 'All three toilets are the same toilet', 'The digger goes round whether you are there or not', 'The wrecking ball remembers who hit it last', 'Wet cement is slow, and it is funnier if you push', 'The mixer has a second setting'],
  airport: ['Pull the red handle in the cabin and everybody leaves by the slide', 'The slide ends in front of the engine', 'Random screening is not random. There is a button', 'Ride the baggage carousel', 'The radar dish does not look where it is going'],
  desert: ['The cannon takes passengers', 'There is a lever for the bull', 'The train does not stop', 'The sand opens its mouth sometimes', 'When the wind gets up, so does the tumbleweed', 'Somebody buried something, and something else'],
  casino: ['There is a lever for the roulette wheel. Pull it when it is busy', 'Roll the dice at somebody', 'In the pinball machine you are the ball', 'The magic cabinet is one of three', 'The vault opens from inside if you hit the right wall', 'Volunteers are sawn in half twice nightly'],
};
const next = new Map<MapId, number>();
/** The next thing worth knowing about this place. */
export function tip(map: MapId): string {
  const all = TIPS[map];
  const i = next.get(map) ?? 0;
  next.set(map, i + 1);
  return all[i % all.length]!;
}
