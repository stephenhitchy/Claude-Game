# What makes this After Hours

The creative direction for Phase 1.95 and everything after it, set by the owner on 25
December 2026. Read this before adding anything a player will see.

## The premise

**Eight dysfunctional owls are trying to get into The Roost, an exclusive nightclub, on
one increasingly disastrous night out.** Every mode is another stage of the same night.
If a feature would fit just as well in anybody else's party game, it is not finished.

- **The Roost** is the point of it all: always in sight or in mind, never easy to enter.
- **The bouncer** is the other main character. Calm, tired, always right. He never
  shouts. He has a list, and you are not on it.
- **The owls** are people with problems, not colours to choose from. CHARACTER_BIBLE.md.
- **The night gets worse.** The street ends in a different state from how it began, and the
  game remembers whose fault it was.

## Priorities, in order

1. Fun with friends
2. Situations people remember and could not have predicted
3. Controls that answer at once, and a picture you can read
4. Characters with something to say
5. Physical comedy that comes out of the rules
6. A look nobody else has
7. Technical quality and speed

**The number of features is not a measure of progress.** One situation retold the next
day is worth ten settings.

## Who may cover whom

You, immediate threats, opponents, objectives, things to pick up, the street, effects. In
that order, always. `render3d/clarity.ts` is where it is decided and CAMERA.md is how.
**An effect that hides a player is a bug**, however good it looks. Make the bang bigger
and shorter, never longer.

## Tests to apply

- Cover the names and the logo. Could anybody say which game this is from one picture?
- What is the bouncer's opinion of it?
- Does the joke come from something a player did? If it plays by itself, it is wallpaper.
- Is it still funny the tenth time? Things that happen to other people age better than words.
- The game is just as good sober, and nothing in it asks anybody to drink.

## Checkpoints

**On 25 December 2026 he put terrain, maps and big events before the rest of this list.** They are built (TERRAIN.md, MAPS.md) and
waiting for his verdict. Then E. His brief for the phase is whole in [PHASE_BRIEF.md](PHASE_BRIEF.md); ROADMAP.md has the state of everything.

One at a time. Each ends with something playable, pictures from before and after
(`npm run baseline`), and the owner's answer. **No racing and no other new modes until he
has approved the whole phase.** Nothing is merged or deployed without him.

| | What | State |
| --- | --- | --- |
| A | Audit and baseline (AUDIT.md) | Done |
| B | See yourself, see the danger: camera, clutter, effects | Done. The owner likes the camera |
| C | The cast, one owl at a time: toys with better faces, opinions of each other, a disguise that fails | Not started |
| D | A street that joins in: chains through hydrants, lamps, dumpsters, signs, vending, and blame for all of it | Most of it built with the new weapons (COMBAT.md, WEAPONS.md), waiting for the owner. Left: rooftop decorations, balconies, traffic lights, karaoke machines |
| E | Two optional rule sets: **The Guest List** (bank loot at The Roost, in front of everybody) and **Act Natural** (do not let the bouncer see). Together, apart or neither | The Guest List is approved, and postponed until the maps have been reviewed (GUEST_LIST.md). Not started |
| F | Paper from a night out: clipboard, ticket, stamp, incident report, security camera | Not started |
| G | Comedy that knows what just happened, from local templates. No paid AI | Not started |
| H | **The Incident Report**: the worst moment of the round, played back, skippable, reusable | The playback is built, for three awards (COMBAT.md, Highlights). Following a whole chain is not |

The existing scoring, modes, characters, reconnecting, controllers and the flat view all
stay. New rules are options beside the old ones, not replacements.
