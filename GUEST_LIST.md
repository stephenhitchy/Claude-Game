# The Guest List

Stage E, first half, with the first of stage F. **Approved by the owner on 25 December 2026. Not built yet.
Postponed the same day, not cancelled:** terrain and maps come first. Branch from whatever is newest by then (HANDOFF.md).

The numbers below were taken before the new weapons, jumping, 300 health, ten seconds out, two-minute rounds and eleven of the maps. **Take them again
with the real rules before building anything.** On maps away from the corner there is no Roost and no bouncer, so decide where the list is there, or offer the
option only on The Corner, The Strip and The Roost District. Then ask
what happens to somebody paying at the rope when a person lands on them, and keep the rope somewhere with a floor above it or none.

## The rules

An option under House rules, off by default, on top of Mayhem. Today's scoring stays as it is.
Act Natural gets its own separate switch later, so either works alone or both together.

1. What you pick up goes in your **pockets**. The bag on your back shows it, and it can be knocked out of
   you exactly as now: 1 or 2 a hit, half when you go down.
2. Stand at the rope beside the bouncer for **1 second** without being hurt, and all of it goes on
   **the list** next to your name. Nobody can take that back.
3. Being hurt starts the second again. Several owls can be paying at once, each with their own count.
4. **Last call (10 s): the list pays double.**
5. **When time runs out, what is still in your pockets counts half.**
6. Top of the list is let into The Roost. The ending already plays that scene.
7. The bouncer leaves paying customers alone. Empty pockets in his doorway get thrown out as now, which is
   what stops camping. Hit him while somebody is paying and he throws everybody in reach: that is a
   feature, and the best way to rob somebody.

## What the bots said

Real rules plus a throwaway banking script, 100 seeded 60 second rounds a row (40 where marked *).
Bots, not people. They show what the rules allow, not what is fun.

**Whoever leads with 10 seconds left goes on to win:**

| | Today | Banking alone | With rules 2, 4 and 5 |
| --- | --- | --- | --- |
| The Corner, 2 | 70%* | 90%* | 71% |
| The Corner, 4 | 45% | 87% | 63% |
| The Corner, 8 | 34% | 90% | 49% |
| The Strip, 8 | 29% | 81% | 55% |

- Banking alone kills the ending. Double at last call does most of the repair, half for pockets the rest.
- Without rule 5, 53% of owls end an eight player round on The Corner with nothing. With all of it, 9%.
- **One counter is enough on The Strip.** A trip takes 3.5 s. A second counter changed the ending not at all
  (55% both ways) and cut the share of knock-outs near the door from 19% to 4%. The Roost should be the point.
- **The bouncer's patience is not the problem the handoff expected.** Leaving customers alone lowers his throws
  from 6.6 to 5.2 a round with eight, 3.8 to 3.3 with four. Worth doing because it reads as fair.
- Making the leader wait longer helped with eight and not with four. Left out: a rule nobody can see.

The last column is still more settled than today with four or more. Look at it again with people.

## Build order, each step playable and pushed

1. **Rules, bots, tests.** `sim/guestList.ts` for the counting; `mayhem.ts` splits pockets from the list;
   `bot.ts` learns to pay; a strict on/off field in `settings` (`protocol.ts`, `modes.ts`), `PROTOCOL_VERSION` up by one.
   Tests: interrupting, last call, half pockets, leaving, reconnecting mid-payment, host change, refused
   settings, and **the same seed gives the same round as today when it is off**.
2. **The street.** A rope and a small counter by the bouncer, a meter while you pay, arrow and small map to the
   door when you are carrying a lot, the bouncer writing you down and having an opinion of you.
3. **Paper.** The scores become his clipboard, names written in as they pay. The room code becomes a ticket,
   Ready becomes a stamp. Keyboard, controller and speed as good as now. The flat view gets plain versions.
4. **Report.** Baseline before and after, footage, measurements, limits, what next. In a pull request of its own.

Alongside: the real library types, once npm works.

## Who reads which number

| Pockets | The list |
| --- | --- |
| Bag size, who bots chase, arrow to the door | Place, crown, clipboard, small map leader, results, winner |

Announcer: "was winning" reads the list. Awards for leads and comebacks read the final total. Two new awards: the
most lost on the way to the door, and the most paid at last call.

## New since the plan

Balloons, the plunger, the mic and a thrown trash can all interrupt somebody at the rope, which is what they are for.
The Disco Grenade at the door may be too good. Neighbours throw things at whoever is loud, and a fight at the door is loud.

## Not settled

- The golden feather is worth 10, so 20 if it is paid in at last call. The figures above include that. If it
  decides too many rounds, do not double it.
- 1 second at the rope may feel too safe or too long. One constant.
- With eight, about a third of bots never pay at all. People may be braver.
