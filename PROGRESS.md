# Progress

Last updated 24 December 2026, end of Phase 1.5.

## Works now

Everything from Phase 1 (rooms, lobby, sync, reconnecting, TV view), plus:

- **Mayhem**, the new default: *Last Slice* with health, weapons, respawns and
  a street that breaks. **Classic** is still there, unchanged.
- Mouse and keyboard, rebindable keys, crosshair, full screen, scoreboard
- Frying Pan, Baseball Bat, Explosive Rubber Duck and the Mystery Button
- 33 props that break, explode, leak, burn, roll and hit people
- Chain reactions with a full history: who started it, who finished it
- 18 death animations in five rarities, 20 owl states, squash and stretch
- Contextual kill feed, headlines, 23 awards, death certificates
- Three humor levels, four chaos presets, eleven sliders, enforced ranges
- About 40 synthesised sounds on two channels
- Settings for shake, detail, reduced motion, volumes and controls

## Not verified

- **No person has played it.** Fun, balance and sound need ears and hands.
- Real 60 FPS on a graphics card. Drawing takes about 3 ms a frame at 1080p on
  a machine with none, which is a good sign and not proof.
- Not deployed. CI runs Firefox and Edge; nobody has watched them.

## Known limitations

- A server restart or a sleeping free server closes every room.
- One map, no music, no controller support.
- Touch can move, dash and attack, but not throw or use items.
- No friendly fire setting, because there are no teams. "Self damage" exists.
- Bots walk into taxis more than people will, so expect fewer taxi deaths.
- Removing a player does not stop them rejoining with the link.

## Open bugs

None known.

## Next

1. Deploy (DEPLOYMENT.md), play one evening, write down what was not funny.
2. Tune from that: weapon numbers in `chaos/weapons.ts`, taxi frequency.
3. Pick one: a second Questionable Decision (WEAPONS.md has a list, and the
   Leaf Blower is the best first one), or Phase 2, Sabotage Speedway.
4. In a session with npm access: swap `types/vendor.d.ts` for the real
   `@types` packages (DECISIONS.md #7).
