# Progress

Last updated 24 December 2026, end of Phase 1.

## Works now

- Title screen: a live miniature city, with bots playing a real round
- Private rooms: six-character codes, links, share sheet, QR code
- Names, 10 owl colours, 8 hats, unique names and colours per room
- Lobby: ready states, round length, host handover, removing people
- Synchronised countdown, then *Last Slice* for 1 to 8 players
- Touch (floating stick plus dash, left-handed option) and keyboard
- Results with awards, session wins, play again, back to lobby
- Reconnecting to your own owl, host migration, joining mid-round
- TV view at `/tv/CODE`
- Settings: sound, volume, reduced motion, left-handed
- Production build, Render blueprint, CI workflow

## Not verified

- Nothing has run on a physical phone. Use the checklist in TESTING.md.
- Not yet deployed to Render.
- Sound has not been heard by a person.

## Known limitations

- A server restart or a sleeping free server closes every room.
- One mode, one map, no music.
- Portrait shows about half the street at once; landscape shows most of it.
- Phones must support iOS 16.4 or Chrome 111.
- Removing a player does not stop them rejoining with the link.
- Balance numbers are untested by people.

## Open bugs

None known.

## Next

1. Deploy, run the real-phone checklist, and write down what feels wrong.
2. In a session with npm access: swap `types/vendor.d.ts` for the real
   `@types` packages (DECISIONS.md #7).
3. Start Phase 2, Sabotage Speedway. ROADMAP.md breaks it into five steps.
   Begin with the mode picker.
