# Audit, 25 December 2026

*A record of that day, kept for comparison. Much of it has been dealt with since: ROADMAP.md says what.*

What the game looked like before Phase 1.95, written after watching it rather
than reading it. The owner's worry: *it still feels like a generic multiplayer
party game.* Mostly fair. This says where, and which checkpoint deals with it.

## How it was looked at

Four fights with fixed seeds, played by the same bots, seen from one player's own
screen. `npm run baseline -- before` takes the pictures and the numbers, and the same command
after a change films the same fights.

| Fight | Street | Owls | Why this one |
| --- | --- | --- | --- |
| `two` | The Corner | 2 | A quiet round, with one stretch of explosions |
| `four` | The Corner | 4 | A brawl in the ring while a car goes up |
| `eight` | The Corner | 8 | A five-bang chain reaction on top of you |
| `strip` | The Strip | 8 | Six owls under a tree, then the van and the duck |

**You clear** is how much of your own owl has nothing in front of it, counted in
pixels twice a second. **Hidden** is how often it was less than half.

| Before | two | four | eight | strip |
| --- | --- | --- | --- | --- |
| You clear, on average | 96% | 87% | 79% | 75% |
| Hidden | 0% | 6% | 15% | 23% |
| Your height on screen | 13% | 14% | 13% | 14% |
| Words written across you | 1% | 6% | 5% | 5% |
| Screen under effects, worst moments | 10% | 19% | 21% | 17% |

| After checkpoint 1 | two | four | eight | strip |
| --- | --- | --- | --- | --- |
| You clear, on average | 96% | 89% | 84% | 81% |
| Hidden | 0% | 3% | 6% | 13% |
| Worst tenth of the time, you clear | 92% | 70% (was 57%) | 52% (was 25%) | 48% (was 19%) |
| Your height on screen | 16% | 16% | 16% | 16% |
| Words written across you | 0% | 3% | 2% | 3% |
| Screen under effects, worst moments | 13% | 19% | 19% | 17% |

The last row is the honest one: explosions still fill about as much of the screen for an instant,
on purpose, and being closer makes them bigger. What changed is what they do to *you*. The outline and
the pin are drawn over everything and are not counted here at all.

These numbers say what covers what. They say nothing about speed, and bots fight
closer together than people do.

## What is already good

The cast: eight bodies nobody could confuse, each with its own way of moving, and none is
an owl in a different hat. Explosions. Destruction that lasts. The ducks. The windows
full of neighbours. The kill feed. The lobby. Keep all of it.

## What is wrong

### You cannot find yourself (fixed in checkpoint 1)

1. In a crowd you disappear. The outline was thin and went behind other owls. Big Tony
   standing in front of Mochi was the end of Mochi.
2. Smoke sat on top of the players for up to a second after each bang, and every
   bang in a chain made as much of it as the first.
3. Every owl on screen had a name and a health bar, whether or not you had
   ever met. Six owls in a ring was a paragraph.
4. Nothing on the ground said how far a lit duck reaches. You found out.
5. Coins landed on top of each other and each had its own glow, spin and sparkle.
6. By the near kerb a third of the screen was empty black.
7. The smoke had faces. Noise that was the same in both directions, seen by a camera
   on the diagonal, mirrors itself. Nobody meant it.

### It could be anybody's game

8. **The premise is missing from the round.** Eight owls are trying to get into The
   Roost, and for 60 seconds nothing says so. The door is one corner of one map,
   the money is only a score, and the club turns up again for five seconds at the end.
   This is the biggest single reason it feels generic. *Stage E, The Guest List.*
9. **The bouncer is scenery that hits.** He has the best face in the game and only speaks
   to whoever is standing by his door. He should judge you, remember you and be the reason
   rounds go wrong. *Stages E and G.*
10. BOOM, KABOOM and POW belong to every game. QUACKABOOM and FARE belong to ours.
    *Stage G.*
11. The display is clean and could belong to anyone: rounded cards, a bar, a clock. No
    clipboard, no stamp, no ticket. *Stage F.*
12. The certificates and awards are the funniest writing in the game and are shown last
    and small. *Stage H.*

### The cast deserves more

13. **They are at their best when something happens to them.** Slips, landings, beatings and
    endings are all their own. The rest of the time they share: ten expressions between
    eight owls, and nobody cares *who* hit them. No rivalries, no opinion about who is
    winning. *Stage C.*
14. **Two Guys come apart when they fall over, and are fine again a second later.** The
    disguise is the joke. It should fail in public, at bad moments, for longer. *Stage C.*
15. Faces are lost at playing distance. Eyes read; beaks and brows mostly do not. The closer
    camera helps. Bigger brows would help more. *Stage C.*
16. Felt, plastic, rubber and brass ought to be tellable apart. Only the shiny things are. *Stage C.*
17. The camera sees everybody from above and behind half the time, and most of the acting is
    on the front. Backs need jokes too. The swag bag was the first. *Stage C.*

### The street breaks, but does not get involved

18. Only ducks, cars and taxis explode. Lamps, dumpsters, boxes and signs break and then lie
    there. Hydrants, puddles and the vending machine show how good the others could be. *Stage D.*
19. A chain knows who started it and what hit whom, and shows it as one line of text.
    *Stages D and H.*
20. The Corner's ground is the plainest thing in every picture: large flat slabs, no
    litter, stickers, posters or chalk. *Stage D.*

### Not checked

Real speed on a graphics card, sound by ear, and whether any of it is fun with eight
people. No amount of filming answers those.
