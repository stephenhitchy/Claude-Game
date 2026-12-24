# Testing

```sh
npm run check        # types, 64 unit and network tests, production build
npm run test:e2e     # browser tests (first time: npx playwright install chromium)
npm run load -- 5    # five full rooms of bots against the production build
```

## What is covered

| Area | How |
| --- | --- |
| Rules: movement, bumps, taxi, pickups, timing, replay | Unit |
| Rooms, joining, ready, host duty, kick, isolation | Real sockets |
| Full matches with 2, 4 and 8 players | Real sockets |
| Countdown sync, scoring, winner, back to lobby | Real sockets |
| Reconnecting, second tab, dead phones, server restart | Real sockets |
| Tampering, floods, junk, code guessing, foreign websites | Real sockets |
| Prediction at up to 150 ms each way plus 80 ms jitter, and a 1 s stall | Simulated clock |
| Touch and keyboard, reload mid-round, TV page | Browser |
| Eight screen sizes, 320x568 to 1366x768, both ways round | Browser |
| QR codes | Every length from 5 to 106 characters was decoded by OpenCV; three are locked in as tests |

## Measured

On a 2-core cloud machine, production build, bots playing constantly:

| | 1 room, 8 players | 5 rooms, 40 players |
| --- | --- | --- |
| Server CPU | 4.7% of one core | 6.7% of one core |
| Memory | 76 MB | 91 MB |
| Download per player | 6.8 KB/s | 6.9 KB/s |
| Gap between snapshots | 65 ms median, 82 ms p99 | 65 ms median, 82 ms p99 |

Render's free plan is listed at 0.1 CPU and 512 MB. One room should fit with
room to spare, but this has not been measured on Render itself.

## Not covered

- **A real iPhone or Android phone.** The phone tests are desktop Chromium at
  phone size. CI adds WebKit, the engine Safari uses, which is closer but still
  not a phone. Touch feel, sound after unlocking, battery, heat, the address
  bar and switching apps need hands.
- Real mobile networks. Lag is simulated.
- Whether it is fun.

## Real-phone checklist

- [ ] Join from the link and from the QR code
- [ ] Steering and dashing with two thumbs at once, in both orientations
- [ ] Sound plays after the first tap; the volume slider works
- [ ] Turn the phone mid-round
- [ ] Switch to Messages for 20 seconds mid-round, then come back
- [ ] Turn Wi-Fi off mid-round so it moves to mobile data
- [ ] Nothing sits under the notch or the home bar
- [ ] No zooming, scrolling or text selection while playing
- [ ] Still smooth after ten minutes
