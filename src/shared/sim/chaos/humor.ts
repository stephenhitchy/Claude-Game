import type { Rng } from '../rng.ts';

/**
 * The announcer. Lines are written by hand and chosen by what really
 * happened. {v} is the victim, {k} the killer, {w} the thing that did it.
 *
 * Levels stack: Unfiltered also uses Clean lines, After Dark uses all three.
 * A line's level is the lowest setting that may show it.
 */
export const HUMOR_IDS = ['clean', 'unfiltered', 'dark'] as const;
export type HumorId = (typeof HUMOR_IDS)[number];
export const HUMOR: Record<HumorId, { name: string; blurb: string }> = {
  clean: { name: 'Clean', blurb: 'Sarcastic, but safe near parents.' },
  unfiltered: { name: 'Unfiltered', blurb: 'Swears a little. Judges a lot.' },
  dark: { name: 'After Dark', blurb: 'Innuendo and poor taste.' },
};
export const humorRank = (h: HumorId): number => HUMOR_IDS.indexOf(h);

/** Situations, most specific first: the first one with a fresh line wins. */
export const TAGS = [
  'loop', 'multi', 'chainLong', 'biscuit', 'outsourced', 'leashed', 'dangled', 'towed', 'walked', 'jet', 'selfDuck', 'selfButton', 'selfPan', 'selfCrash', 'self', 'revenge', 'betrayedByPhysics', 'quick', 'repeat', 'streak', 'longshot', 'overkill',
  'leader', 'broke', 'act', 'door', 'fridge', 'taxi', 'van', 'statue', 'sign', 'can', 'tire', 'raccoon', 'peel', 'hydrant', 'shock', 'fire', 'edge', 'pavement', 'wall', 'duck', 'pan', 'bat', 'wing',
  'neighbour', 'piano', 'crate', 'lid', 'hole', 'flop', 'soda', 'mic', 'dance', 'floated', 'plunger', 'claw', 'ball', 'bass', 'weir', 'pool', 'splash', 'barge', 'cart', 'pit', 'flytrap', 'chandelier', 'ghost', 'rock', 'barrel', 'boulder', 'discoball', 'tumbleweed', 'dice', 'spinner', 'press', 'dog', 'magnet', 'shredder', 'armor', 'gas', 'shelf', 'slammed', 'egg', 'laser', 'pigeon', 'slipper', 'umbrella', 'trolley', 'loo', 'chair', 'label', 'goose', 'gavel', 'pointer', 'bun', 'birder', 'news', 'lastcall', 'bow', 'magnum', 'vacuum', 'stapler', 'glove', 'hive', 'alive', 'thing', 'nobody', 'any',
] as const;
export type Tag = (typeof TAGS)[number];
type Line = string | [HumorId, string];

export const LINES: Record<Tag, readonly Line[]> = {
  loop: ['{v} finished what {v} started.', 'Technically, that was your fault, {v}.', 'Instant karma. Free delivery.', '{v} got a taste of their own medicine, in public.', ['unfiltered', '{v} started this shit and {v} ended it.']],
  multi: ['That was a group activity.', '{k} hosted a clearance event.', 'Everyone involved has regrets.', ['unfiltered', '{k} just did that to several people at once. Damn.'], ['dark', 'A group finish, courtesy of {k}.']],
  chainLong: ['One thing led to several others.', 'Nobody could have predicted that.', 'That escalated considerably.', 'Physics has entered the chat.', 'Investigators are calling {v} a loose end.', ['unfiltered', 'How the hell did that kill {v}?']],
  selfDuck: ['{v} blew up. Nobody was surprised.', '{v} hugged the duck.', 'Task failed successfully, {v}.', 'The duck was never on your side, {v}.', ['unfiltered', '{v} fucked around with a duck and found out.'], ['dark', '{v} went off early. It happens.']],
  selfButton: ['{v} pressed the button. The button pressed back.', 'It was labelled, {v}.', ['dark', '{v} pushed the wrong button. Common complaint, apparently.']],
  selfPan: ['{v} was defeated by geometry.', 'The pan came home, {v}.', '{v} caught it. With {v}.', ['unfiltered', '{v} got their own ass with a frying pan.']],
  selfCrash: ['{v} did not need any help.', 'An inside job.'],
  self: ['An inside job.', '{v} is their own worst enemy.', 'Have you considered a different hobby, {v}?', ['dark', '{v} finished alone. Again.']],
  revenge: ['{k} remembered.', 'This is getting personal.', '{k} has returned {v}\'s favor.', ['unfiltered', '{k} held that grudge for a whole fucking minute.']],
  betrayedByPhysics: ['{v} was fine until {w}.', 'Completely unnecessary.', 'Nobody touched {v}. That is the sad part.'],
  quick: ['{v} lasted an impressive few seconds.', 'Welcome back, {v}. Goodbye, {v}.', '{v} barely got their hat on.', ['dark', 'That was quick, {v}. Do not worry about it.']],
  repeat: ['{k} would like a word with {v}. Again.', '{v} should consider a restraining order.', '{k} has a favorite.', ['unfiltered', '{k}, leave {v} the hell alone.'], ['dark', '{k} and {v} should just get a room.']],
  streak: ['Somebody stop {k}.', '{k} is having a lovely evening.', '{k} has become a local issue.', ['unfiltered', '{k} is on one. Holy shit.']],
  longshot: ['{k} did that on purpose. Probably.', 'From over there? Really?', '{k} filed that one by post.'],
  overkill: ['An absolutely unnecessary amount of force.', '{v} got absolutely folded.', 'Completely unnecessary, {k}.', ['unfiltered', '{k} hit {v} like {v} owed money. Jesus.']],
  leader: ['{v} was winning. Was.', 'The loot is free again.', 'Heavy is the head, {v}.'],
  broke: ['{k} robbed {v}, who had nothing.', '{v} died poor.', ['unfiltered', '{v} had no loot. {k} is just an asshole.']],
  act: ['An act of God. Not covered.', 'The street chose {v}.', 'Nobody ordered that.'],
  fridge: ['{v} discovered that refrigerators have gravity.', 'Kitchen appliances: 1. {v}: 0.', '{v} has been put on ice.', ['dark', '{v} went down under something heavy and cold. No judgement.']],
  van: ['{v} was run over by money.', 'The van had right of way, {v}.', '{v} tried to stop it by standing there.', ['unfiltered', '{v} just got their ass repossessed.']],
  statue: ['Get lucky, {v}.', '{v} always said that duck was watching.', 'Four metres of duck. One {v}.', 'The house always wins, {v}.', ['unfiltered', '{v} got absolutely ducked.']],
  taxi: ['{v} successfully hailed a taxi.', '{v} did not look both ways.', 'The meter is still running, {v}.', ['unfiltered', '{v} got their ass handed to them by public transport.'], ['dark', '{v} took all of it. The whole taxi.']],
  sign: ['{v} should have seen the sign.', 'Signs point to no, {v}.', 'It was a sign. It is now on {v}.'],
  can: ['{v} was killed by refreshments.', 'Exact change only, {v}.', 'Shaken, not surviving.'],
  tire: ['{v} is tired.', 'That tire crossed the whole street for you, {v}.', 'A wheel with a plan.'],
  raccoon: ['{v} lost a fight to a raccoon.', 'The raccoon sends its regards.', ['unfiltered', 'A goddamn raccoon, {v}.']],
  peel: ['{v} slipped, historically.', 'Vaudeville is not dead. {v} is.'],
  hydrant: ['{v} got too close to municipal plumbing.', '{v} was moist and brave.', ['dark', '{v} got absolutely soaked and then finished.']],
  shock: ['{v} has been brought up to code.', 'Water and electricity: still friends.', '{v} is conducting themselves poorly.'],
  fire: ['{v} is done on both sides.', 'Medium well, {v}.', ['unfiltered', '{v} was hot shit, briefly.']],
  edge: ['{v} left the neighbourhood.', '{v} has moved out.', 'There is no more street, {v}.', '{v} found the edge of the model.'],
  pavement: ['{v} was aggressively introduced to the pavement.', 'The ground won.', ['dark', '{v} went down hard. Too hard.']],
  wall: ['{v} tried the wall. The wall said no.', '{v} is now a fixture.', '{v} has been hung with care.'],
  duck: ['{k} fed {v} to the ducks.', '{v} ignored the squeaking.', '{v} was outsmarted by a bath toy.', ['unfiltered', '{k} blew {v} straight to hell with a toy.'], ['dark', '{k} got {v} off the street with a loud finish.']],
  pan: ['{k} served {v}.', '{v} heard the bell.', 'Non-stick. Unlike {v}.', '{v} was cooked by {k}.', ['unfiltered', '{k} rang {v}\'s damn bell.']],
  bat: ['{k} sent {v} to a better place. The next block.', 'And {v} is going, going.', '{v} has cleared the fence.', ['dark', '{k} went deep on {v}.']],
  wing: ['{k} slapped {v} to death.', '{v} lost to a bare wing.', 'Unarmed and still rude, {k}.', ['unfiltered', '{k} bitch-slapped {v} into next week.']],
  door: ['{v} was not on the list.', '{v} has been shown the door. And the road.', 'The bouncer has a name. {v} should have asked.', '{v} asked to speak to a manager.', 'Nobody gets in, {v}. Nobody has ever got in.', ['unfiltered', '{v} told the bouncer to go to hell. He went first.'], ['dark', 'The bouncer handled {v} personally.']],
  cart: ['{v} missed the train. Then did not.', 'It is on rails, {v}. It told you where it would be.', '{v} has been transported.', 'Mind the gold, {v}.', ['unfiltered', '{v} got run the hell over at walking pace.']],
  pit: ['{v} is still falling, probably.', 'Nobody heard {v} land.', '{v} found the way out. It is a way out.', 'There was a bridge, {v}.', '{v} went to look for the bottom.', ['dark', '{v} went down. And down. And down.']],
  flytrap: ['{v} was a bit much.', 'Do not feed the plants, {v}.', '{v} was sent back to the kitchen.', 'Four stars. Chewy. Contained {v}.', ['unfiltered', '{v} got eaten by a goddamn salad.']],
  chandelier: ['{v} has seen the light.', 'It really does tie {v} together.', '{v} brought the house down, or the other way round.', 'Somebody rang, {v}.'],
  ghost: ['{v} was asked to keep it down.', 'The first owner would like {v} to check out.', '{v} does not believe in furniture. Furniture believes in {v}.', ['unfiltered', '{v} got killed by a dead guy. Think about it.']],
  rock: ['{v} was told not to shout.', 'The ceiling has come to {v}.', 'Part of the mine now, {v}.', '{v} struck something. In return.'],
  barrel: ['It did say on the side, {v}.', '{v} was standing next to the label.', 'One careful owner, {v}. Not any more.', ['unfiltered', '{v} got blown the hell up by a barrel.']],
  boulder: ['{v} saw it coming. That was the worst part.', 'It belongs in a museum, {v}. So do you, now.', '{v} was flattened by local history.', 'Next time, {v}, step to one side.', ['unfiltered', '{v} ran from a big-ass rock in a straight line.']],
  discoball: ['{v} was the life of the party, briefly.', 'Saturday night caught up with {v}.', '{v} reflected on this.', 'A thousand tiny {v}s, all flat.', ['unfiltered', '{v} got absolutely flattened by the seventies. Damn.']],
  tumbleweed: ['It was mostly air, {v}.', '{v} lost to a plant that was not even trying.', 'This street was not big enough for {v} and a bush.', ['unfiltered', '{v} got run over by dead grass. Dead. Grass.']],
  dice: ['{v} crapped out.', 'Snake eyes, {v}. Both of them were looking at you.', '{v} was not feeling lucky.', 'The house wins. {v} was under it.', ['unfiltered', 'That is a big-ass die, {v}.']],
  spinner: ['What goes around, {v}.', '{v} stood where the thing goes.', 'It comes round every few seconds, {v}. Every few seconds.', '{v} got the hang of it, then the rest of it.', ['unfiltered', '{v} got smacked in the ass by circular motion.']],
  press: ['{v} has been rounded down.', 'About the size of a suitcase, {v}. Easier to store.', '{v} was compact and practical, in the end.', 'It does this every nine seconds, {v}.', ['unfiltered', '{v} got turned into a goddamn coffee table.']],
  dog: ['Good boy.', '{v} was told there was a dog.', 'He only wants to play, {v}. With your legs.', 'His name is Biscuit, {v}. He is very sorry. He is not.', ['unfiltered', 'Biscuit bit {v} right in the ass.']],
  magnet: ['{v} could have let go of it.', '{v} was attractive, for once.', 'Opposites attract, {v}. So do frying pans.', ['dark', '{v} was picked up in a yard and dropped just as fast.']],
  shredder: ['{v} is now several smaller {v}s.', 'Please shred {v} after reading.', '{v} has been declassified.', '{v} went in as a letter and came out as confetti.', ['unfiltered', '{v} walked into a shredder. What the hell, {v}.']],
  armor: ['There is nobody in there, {v}. We checked.', '{v} was greeted by the staff.', '{v} stood too close to the exhibits.', 'Knight, {v}.', ['unfiltered', '{v} got wrecked by a damn coat stand.']],
  gas: ['{v} lit up the room.', 'The canary did try to tell you, {v}.', '{v} said it did not smell that bad.', 'Something in the air, {v}. Mostly you.', ['unfiltered', '{v} blew up in a fart. A big one, but still.']],
  shelf: ['{v} hit the books.', '{v} is overdue.', 'Heavy reading, {v}.', 'That was volume one, {v}.', '{v} has been shelved.'],
  slammed: ['{v} was behind the door.', 'Knock knock, {v}.', '{v} should have used the other one.', '{k} made an entrance. {v} was in it.'],
  neighbour: ['Some people are trying to sleep, {v}.', '{v} was moderated from the first floor.', 'The neighbours have seen enough of {v}.', '{v} received {w} and a complaint.', ['unfiltered', 'Shut up, {v}. Signed, everybody upstairs.']],
  piano: ['{v} has been composed.', 'It took four people to get that piano up there, {v}.', '{v} went out on a low note.', ['unfiltered', 'A piano, {v}. An actual goddamn piano.']],
  crate: ['{v} signed for it.', 'Delivered to {v}. All of it.', '{v} was standing on the X.', 'Please rate your delivery, {v}.'],
  lid: ['{v} was franked.', 'The road threw something at {v}.', 'Heads, {v}. It was heads.', '{v} caught a municipal frisbee.'],
  hole: ['{v} took the scenic route.', '{v} is familiar with the sewer now.', 'What goes down, {v}.'],
  flop: ['{k} landed. {v} was the landing.', '{k} fell on {v} with intent.', '{v} broke the fall.', ['unfiltered', '{k} dropped their whole ass on {v}.'], ['dark', '{k} was on top. {v} did not finish.']],
  soda: ['{v} should have let it settle.', 'Two litres, {v}. No witnesses.', '{v} was carbonated.', ['dark', '{v} got it in the face when the top came off.']],
  umbrella: ['{v} was seen off with an umbrella.', 'It was not even raining, {v}.', '{k} had a point. {v} found it.', ['unfiltered', '{v} got their ass handed back, folded.']],
  chair: ['{v} was in a meeting that could have been an email.', '{v} has been let go. By the chair.', 'Human resources would like a word about {v}.', '{v} went round, and round, and out.', '{k} has restructured {v}.', ['unfiltered', '{v} got their ass handed back with the chair still attached.'], ['dark', '{v} will not be returning to the office.']],
  label: ['Returned to sender. The sender was {v}.', '{v} got their own post.', '{v} was not in, so it was left on top of them.', 'Signed for by {v}. Face first.', ['unfiltered', '{v}: undeliverable as hell.'], ['dark', '{v} was returned. Contents damaged.']],
  goose: ['{v} was on the list.', 'The sign said it was about {v}.', '{v} did not feel supported.', 'Honk. That was for {v}.', '{k} says it is a service animal, {v}.', ['unfiltered', '{v} got their ass kicked by an emotional support animal.'], ['dark', '{v} has been emotionally supported to death.']],
  gavel: ['{v} was found guilty.', 'Overruled, {v}.', 'Court is adjourned. So is {v}.', 'The bench has seen enough of {v}.', '{k} brought the hammer down, {v}.', ['unfiltered', '{v} was held in contempt as hell.'], ['dark', 'Life, {v}. It was a short sentence.']],
  pointer: ['Next slide, {v}.', '{k} made a point. It went through {v}.', '{v} was asked to hold questions until the end. This is the end.', 'As you can see here, {v}.', '{v} was a visual aid.', ['unfiltered', '{v} got presented the hell out of.'], ['dark', '{v} has been highlighted. Permanently.']],
  bun: ['{v} had something on them.', 'It stuck, {v}.', '{v} was glazed.', 'Everybody could see it except {v}.', '{k} baked that specially, {v}.', ['unfiltered', '{v} got absolutely iced, damn it.'], ['dark', '{v} went out sticky.']],
  birder: ['Common {v}, seen from a great distance.', '{k} has ticked {v} off the list.', '{v} never saw it. {k} saw everything.', 'A rare sighting of {v}. Rarer now.', '{v} stood still for one second.', ['unfiltered', '{k} dropped {v} from another goddamn postcode.'], ['dark', '{k} was watching {v} the whole time.']],
  news: ['{v} is in tomorrow\'s papers. Under them.', 'Breaking: {v}.', '{v} was hit by the evening edition.', 'More on {v} as it develops. It will not.', 'Extra, {v}. Extra.', ['unfiltered', '{v} got the news. All of it. Damn.'], ['dark', '{v} made the obituaries.']],
  lastcall: ['It was closing time, {v}.', '{v} did not have a home to go to.', 'Ten seconds, {v}. You had ten.', 'Drink up, {v}.', '{k} rang. Everybody left.', ['unfiltered', 'Time to go the hell home, {v}.'], ['dark', 'Lights out, {v}. All of them.']],
  bow: ['{v} was pencilled in.', 'A coat hanger did that, {v}.', 'Two B, {v}. Or not.', '{v} has been marked.', '{k} made a note of {v}.', ['unfiltered', '{v} got shot with goddamn stationery.'], ['dark', '{v} has been rubbed out.']],
  magnum: ['{v} caught the cork.', 'Congratulations, {v}. Sort of.', '{k} popped one for {v}.', 'Vintage, {v}. It had a long finish.', '{v} has been toasted.', ['unfiltered', '{k} put a cork in {v}. Hell of a year.'], ['dark', '{k} popped too early. {v} still felt it.']],
  vacuum: ['{v} was not nailed down.', 'What comes in must go out, {v}.', '{k} found something for {v} behind the sofa.', 'There was a switch for that, {v}.', ['unfiltered', '{v} got sucked in and blown the hell out.'], ['dark', '{k} sucks, {v}. And then does not.']],
  stapler: ['{v} has been filed.', 'In triplicate, {v}.', '{v} is attached. See attached.', 'Thirty years of service, and then {v}.', '{k} is holding {v} together.', ['unfiltered', '{v} got stapled to hell.'], ['dark', '{v} is being kept on file.']],
  glove: ['It is all in the spring, {v}.', '{v} walked into it. From four metres.', '{k} pressed the button. {v} took it from there.', 'Seconds out, {v}.', ['unfiltered', '{v} got decked by a goddamn toy.'], ['dark', '{v} saw it coming. It kept coming.']],
  hive: ['{v} had it coming. The bees did not ask what.', 'They were asleep, {v}.', '{v} should have run past somebody slower.', 'Somebody lives in there, {v}.', ['unfiltered', '{v} got royally buzzed. By a shitload of bees.'], ['dark', '{v} was pollinated.']],
  trolley: ['{v} has been returned to the trolley bay.', 'Clean-up wherever {v} was.', '{v} was somebody else\'s shopping.', 'One bad wheel, {v}. It only takes one.', ['unfiltered', '{v} got bagged. Literally, damn it.'], ['dark', '{v} went out in the discount section.']],
  loo: ['{v} was killed by a toilet. It is on the form.', 'Occupied, {v}.', '{v} went when they had to.', ['unfiltered', '{v} died like shit. Technically.']],
  mic: ['{v} is not a fan.', '{k} did all four verses at {v}.', '{v} left before the chorus.', ['unfiltered', '{k} sings like hell and {v} has been there.']],
  dance: ['{v} died doing what {v} was made to do.', 'Last dance, {v}.', '{v} could not stop. That was the problem.'],
  floated: ['{v} had a lovely time until the end.', 'It was somebody\'s birthday, {v}.', '{v} was let down.'],
  plunger: ['{v} was unblocked.', '{k} got {v} right in the face.', ['dark', '{k} did it with a plunger. Nobody is asking.']],
  // On the end of a rope: finished off by what was on the other end, by whoever was, from a height, and by the dog.
  outsourced: ['{k} outsourced it to {w}.', '{k} was not even there. {w} was.', '{v} was {k}\'s idea and {w}\'s job.', 'Technically {k} only tied a knot.', ['unfiltered', '{k} let {w} do the dirty work. Lazy asshole.']],
  leashed: ['{v} and the other one are going to need a lawyer.', '{k} introduced them. It did not work out.', 'Till death did they part, {v}. It took six seconds.', ['dark', '{k} tied two people together and left the room.']],
  dangled: ['{v} saw the whole street first.', '{v} was air mail.', 'Lovely view, {v}. Short stay.', '{k} got {v} an upgrade.'],
  biscuit: ['Biscuit took {v} for a walk.', 'Biscuit has acquired a human. Briefly.', 'Good boy. {k} tied the knot, but good boy.'],
  // And for the ones who are only on their way somewhere.
  towed: ['{v} has been promoted to luggage.', '{v} discovered public transportation.', '{v} is being towed. Collect after nine.', 'No tickets, {v}.', ['unfiltered', '{v} is getting dragged like hell.']],
  walked: ['{v} was taken for a walk.', 'Somebody is walking {v}.', '{v} has found a new friend. Neither of them can leave.', 'Two owls, one rope, no plan.'],
  jet: ['{v} was cleaned.', '{v} was not dishwasher safe.', '{k} got that stain out, {v}.', 'Rinse and repeat, {k}.', ['unfiltered', '{k} washed {v} right off the damn street.'], ['dark', '{k} pumped for that. {v} was not ready.']],
  claw: ['{v} was a prize. Briefly.', 'The claw always drops it, {v}.', '{v} was picked. Finally.', 'So close. Insert coin to try {v} again.', ['unfiltered', 'The claw had {v} by the ass and still let go.']],
  ball: ['{v} was scheduled for demolition.', 'The ball was there first, {v}.', '{v} is part of the old building now.', 'Hard hats, {v}. It is on the sign.', ['unfiltered', '{v} got absolutely wrecked. It is right there in the damn name.'], ['dark', '{v} should have watched how it was swinging.']],
  bass: ['{v} felt that one in the chest.', '{v} requested it. Everybody heard {v}.', 'The drop was {v}.', ['unfiltered', 'The bass kicked {v} square in the ass.']],
  weir: ['{v} went with the flow.', '{v} has been swept up in it all.', 'No lifeguard after dark, {v}.'],
  pool: ['No toasters in the pool, {v}. It is on the sign.', '{v} is well done and slightly damp.', 'Adult swim is over, {v}.', '{v} has been fully charged for the room.', ['unfiltered', '{v} got the shit shocked out of them. In a hotel pool.']],
  egg: ['{v} has been laid on.', 'Scrambled, {v}. You were scrambled.', 'The geese have no quarrel with {v}. They just do not care.', 'Honk, {v}.', ['unfiltered', '{v} got the shit bombed out of them by poultry.'], ['dark', 'A goose dropped one on {v} and it finished them off.']],
  laser: ['{v} was the grand finale.', '{v} looked directly into it.', 'It could not see through a roof, {v}. It said so.', '{v} has been professionally lit.', ['unfiltered', 'Fried by a goddamn disco light, {v}.']],
  pigeon: ['{v} should not have fed them.', '{v} was eaten by something that eats chips.', 'They come back, {v}. They always come back.', 'It was already dead, {v}. What is your excuse?', ['unfiltered', 'Pecked to death. By dead pigeons. Jesus, {v}.']],
  slipper: ['{v} should have been in bed.', 'She did not even look, {v}.', '{v} was told. {v} was told twice.', 'Size four hundred, {v}.', ['unfiltered', '{v} got their ass handed to them by somebody\'s mother.']],
  barge: ['{v} lost to something doing three miles an hour.', 'It honked, {v}.', '{v} had eleven seconds to move.', 'The barge has no comment. It has not noticed.', ['unfiltered', 'Run over by a goddamn boat, {v}. Slowly.']],
  splash: ['{k} was asked not to dive.', '{v} was displaced, scientifically.', 'Ten out of ten, {k}. Nothing left of {v}.', ['dark', '{k} came in hot and got {v} wet.']],
  alive: ['{v} was attacked by {w}. Read that again.', '{w} had been waiting for this.', 'It has eyes now, {v}. It chose you.', 'Nobody will believe {v}.', ['unfiltered', '{v} just got their ass kicked by {w}.']],
  thing: ['{v} was hit by {w}.', '{w} had somewhere to be. {v} was in the way.', 'Cause of death: {w}.'],
  nobody: ['{v} died of natural causes, if you count {w}.', '{v} managed that alone.'],
  any: ['{k} committed a felony over loose change.', '{v} has been asked to leave.', 'Outstanding work, {k}.', '{k} removed {v} from the conversation.', ['unfiltered', '{k} beat the hell out of {v}.'], ['dark', '{k} and {v} got very physical.']],
};

/** Shouted across the screen for exceptional incidents. */
export const HEADLINES = {
  vanHere: ['The cash van has broken down', 'Unattended money in the road', 'The bank is closed. The van is not'],
  vanCracked: ['That was somebody\'s pension', 'Withdrawal complete', 'Security has left the building'],
  vanGone: ['The van got away with it', 'Everybody froze. The van did not'],
  duckLean: ['That duck just moved', 'Has the duck always leaned like that'],
  duckFell: ['The duck has left the building', 'Lucky Duck is under new management', 'Nobody bolt anything down ever again'],
} as const;

/** Picks lines without repeating itself, using a random stream of its own. */
export class Announcer {
  private readonly recent: string[] = [];
  constructor(
    private readonly rng: Rng,
    private readonly level: HumorId,
  ) {}

  lines(tag: Tag): string[] {
    const max = humorRank(this.level);
    return LINES[tag].flatMap((l) => (typeof l === 'string' ? [l] : humorRank(l[0]) <= max ? [l[1]] : []));
  }

  /** The first situation that still has something new to say. */
  comment(tags: readonly Tag[], has: { killer: boolean }): string {
    const usable = (l: string) => has.killer || !l.includes('{k}');
    const heard: string[] = [];
    for (const tag of [...tags, 'any' as const, 'nobody' as const]) {
      const all = this.lines(tag).filter(usable);
      heard.push(...all);
      const pool = all.filter((l) => !this.recent.includes(l));
      if (pool.length) return this.remember(pool[Math.floor(this.rng() * pool.length)]!);
    }
    // Everything fitting was said lately: go with the one heard longest ago.
    const oldest = heard.reduce((a, b) => (this.recent.lastIndexOf(b) < this.recent.lastIndexOf(a) ? b : a));
    return this.remember(oldest);
  }
  headline(kind: keyof typeof HEADLINES): string {
    const all = HEADLINES[kind] as readonly string[];
    const pool = all.filter((l) => !this.recent.includes(l));
    return this.remember((pool.length ? pool : all)[Math.floor(this.rng() * (pool.length || all.length))]!);
  }
  pick<T>(xs: readonly T[]): T {
    return xs[Math.floor(this.rng() * xs.length)]!;
  }
  private remember(l: string): string {
    this.recent.push(l);
    if (this.recent.length > 14) this.recent.shift();
    return l;
  }
}
