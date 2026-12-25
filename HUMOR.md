# Humor

The game is not funny because it says funny things. It is funny because a
frying pan came back. The writing's job is to notice, briefly, and leave.

## Voice

A tired night clerk filling in an incident report. Dry, short, specific. Never
excited, never explaining, never "epic".

| Yes | No |
| --- | --- |
| "{v} successfully hailed a taxi." | "OMG {v} got WRECKED!!!" |
| "It was a sign. It is now on {v}." | "{v} was hit by a sign lol" |

## Levels

The host chooses. Each level includes the ones before it.

- **Clean**: no swearing. Must be funny on its own; it is what everyone gets.
- **Unfiltered** (default): swears a little, judges a lot.
- **After Dark**: innuendo and double meanings. Never explicit.

A line above Clean is written `['unfiltered', '...']` or `['dark', '...']`.
Headlines and interface text stay Clean at every level. An award can have a
ruder title for the higher levels, but always has a Clean one. Tests check it.

**Never, at any level**: jokes about race, religion, disability, orientation,
gender or bodies; sexual violence; real people; anything about how much someone
drinks. The target is always the *situation* or the *decision*.

## How a line is chosen

1. The simulation tags the death with facts: `taxi`, `selfDuck`, `revenge`,
   `streak`, `chainLong`, `broke`. Most specific first.
2. `Announcer` picks an unused line for the best tag, falling back through
   less specific ones. When all have been heard, the oldest comes back.
3. The kill feed shows who and what for every death, but only tells a joke
   about once a second. Eight deaths at once are one joke.

No AI service, no network calls. It is a list, and it is quick to extend.

The neighbours shout from their windows (`UPSTAIRS` in `stage3.ts`) and get a headline of their own (`main.tsx`). Being attacked by
a vending machine is `alive`; anything thrown out of a window is `neighbour`, except pianos, which have earned their own.

## Adding lines

Edit `LINES` in `sim/chaos/humor.ts`. `{v}` is the victim, `{k}` the killer,
`{w}` the weapon with its article. Only use `{k}` under tags that always have a
killer; a test will catch you. Aim for under 60 characters.

Write your own. No song lyrics, film quotes, titles or other games' catch
phrases, however short.

## Awards and certificates

Awards (`awards.ts`) are measured, so they can be argued with: every one prints
the number behind it. Certificates (`certificates.ts`) use only facts from the
round. The comedy is a straight face over an accurate account.
