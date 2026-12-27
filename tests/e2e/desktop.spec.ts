import { expect, test, type Page } from 'playwright/test';
import type { ServerMessage } from '../../src/shared/protocol.ts';
import { RARITY, weapon, weaponCode } from '../../src/shared/sim/chaos/weapons.ts';
import type { RoundEvent } from '../../src/shared/sim/round.ts';
import { SimClient } from '../helpers/client.ts';
import { createRoom, houseRule, joinByLink, pickMap, player, PORT, slotOf, watchForErrors, witness } from './helpers.ts';
import { MAP_IDS } from '../../src/shared/sim/chaos/maps.ts';

/** A PC with a mouse and keyboard is the machine this game is made for. */
test.skip(({ isMobile }) => isMobile, 'mouse and keyboard');
watchForErrors();

/** Network players who fight like they mean it. */
async function rivals(code: string, n: number): Promise<{ all: SimClient[]; go(): void; close(): void }> {
  const all: SimClient[] = [];
  for (let i = 0; i < n; i++) {
    const c = await SimClient.open(PORT, ['Dizzy', 'Mabel', 'Turbo', 'Pickles', 'Gus', 'Waffles', 'Biscuit'][i]);
    await c.join(code);
    c.ready();
    all.push(c);
  }
  const stops: Array<() => void> = [];
  return { all, go: () => void stops.push(...all.map((c) => c.autopilot())), close: () => (stops.forEach((s) => s()), all.forEach((c) => c.close())) };
}
async function start(page: Page): Promise<void> {
  await page.getByRole('button', { name: /Start round|Practice solo/ }).click();
  // Seen first, or "hidden" would also be true before it appears.
  await expect(page.locator('.countdown')).toBeVisible();
  await expect(page.locator('.countdown')).toBeHidden({ timeout: 8000 });
}

test('mouse aims and attacks; the keyboard dashes, taunts and shows scores', async ({ browser }) => {
  const page = await player(browser);
  const code = await createRoom(page, 'Priya');
  await houseRule(page, 'Competitive');
  const w = await witness(code);
  await start(page);
  const slot = slotOf(w, 'Priya');
  const mine = () => w.snaps.at(-1)!.q!.find((r) => r[0] === slot)!;
  const heard = (k: string) => w.snaps.some((s) => s.e?.some((e) => e.k === k && 'p' in e && e.p === slot));

  // Pointing left and right of the owl aims in different directions on the server.
  const size = page.viewportSize()!;
  await page.mouse.move(4, size.height / 2);
  await w.until(() => Math.cos(mine()[7] / 100 + Math.PI / 4) < -0.2, 'aiming left');
  await page.mouse.move(size.width - 4, size.height / 2);
  await w.until(() => Math.cos(mine()[7] / 100 + Math.PI / 4) > 0.2, 'aiming right');

  await page.mouse.click(size.width / 2, size.height / 2);
  await w.until(() => heard('swing'), 'a swing');
  await page.keyboard.press('ShiftLeft');
  await w.until(() => w.snaps.some((s) => s.p.find((r) => r[0] === slot)![7] > 0), 'a dash');
  await page.keyboard.press('Space');
  await w.until(() => w.snaps.some((s) => s.q!.find((r) => r[0] === slot)![1] > 40), 'a jump');
  await page.keyboard.press('KeyT');
  await w.until(() => heard('taunt'), 'a taunt');

  await page.keyboard.down('Tab');
  await expect(page.locator('.board')).toContainText('Priya');
  await page.keyboard.up('Tab');
  await expect(page.locator('.board')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Settings' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Settings' })).toBeHidden();
  w.close();
});

test('keys can be changed, and stay changed', async ({ browser }) => {
  const page = await player(browser);
  await page.goto('/');
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('radio', { name: 'Controls' }).click();
  await page.getByRole('button', { name: /^Dash/ }).click();
  await page.keyboard.press('KeyF');
  await expect(page.getByRole('button', { name: /^Dash.*: F$/ })).toBeVisible();
  // Taking a key from another action leaves that one unset instead of doubled up.
  await page.getByRole('button', { name: /^Taunt/ }).click();
  await page.keyboard.press('KeyF');
  await expect(page.getByRole('button', { name: /^Dash.*: Not set$/ })).toBeVisible();
  await page.getByRole('button', { name: /^Dash/ }).click();
  await page.mouse.click(300, 300, { button: 'middle' });
  await expect(page.getByRole('button', { name: /^Dash.*: Middle click$/ })).toBeVisible();
  await page.getByRole('button', { name: /^Dash/ }).click();
  await page.keyboard.press('KeyG');
  await page.reload();
  const code = await createRoom(page, 'Priya');
  const w = await witness(code);
  await start(page);
  await page.keyboard.press('KeyG');
  await w.until(() => w.snaps.some((s) => s.p[0]![7] > 0), 'a dash on G');
  w.close();
});

test('waiting is practice: walk about, swing, and still press the buttons', async ({ browser }) => {
  const [host, guest] = [await player(browser), await player(browser)];
  const code = await createRoom(host, 'Priya');
  await joinByLink(guest, code, 'Sam');
  const w = await witness(code);
  const slot = slotOf(w, 'Sam');
  await w.until(() => w.idling.length > 0, 'the street outside');
  const row = () => w.idling.at(-1)!.p.find((r) => r[0] === slot)!;
  const from = row();
  await guest.keyboard.down('KeyS');
  await w.until(() => Math.hypot(row()[1] - from[1], row()[2] - from[2]) > 80, 'a walk');
  await guest.keyboard.up('KeyS');
  // A click on the street swings; a click on a button is only a click.
  const swings = () => w.idling.flatMap((s) => s.e ?? []).filter((e) => e.k === 'swing' && e.p === slot).length;
  await guest.getByRole('button', { name: "I'm ready" }).click();
  await expect(guest.getByRole('button', { name: /Tap to undo/ })).toBeVisible();
  expect(swings()).toBe(0);
  // The button let go of the keyboard, so this is a dash and not a change of mind.
  await guest.keyboard.press('ShiftLeft');
  await w.until(() => w.idling.some((s) => s.p.find((r) => r[0] === slot)![7] > 0), 'a dash');
  await expect(guest.getByRole('button', { name: /Tap to undo/ })).toBeVisible();
  // Nobody swings in mid-air, and the bouncer has his moods. Ask again, like a person would.
  await expect(async () => {
    await guest.mouse.click(760, 330);
    await expect.poll(swings, { timeout: 1500 }).toBeGreaterThan(0);
  }).toPass({ timeout: 15_000 });
  // Typing a name is not walking.
  const stood = row();
  await guest.getByRole('button', { name: 'Change your owl' }).first().click();
  await guest.getByRole('dialog').getByPlaceholder('Your name').fill('');
  await guest.getByRole('dialog').getByPlaceholder('Your name').pressSequentially('Swaddawsd');
  await guest.getByRole('button', { name: 'Done' }).click();
  await expect(host.locator('.guest').nth(1)).toContainText('Swaddawsd');
  expect(Math.hypot(row()[1] - stood[1], row()[2] - stood[2])).toBeLessThan(260);
  w.close();
});

test('the dressing room: everybody sees you change, and nobody loses their colour', async ({ browser }) => {
  const [host, guest] = [await player(browser), await player(browser)];
  const code = await createRoom(host, 'Priya');
  await joinByLink(guest, code, 'Sam');
  const w = await witness(code);
  const sam = () => w.room!.players.find((p) => p.id !== w.room!.hostId)!;
  const theirs = w.room!.players.find((p) => p.id === w.room!.hostId)!.look.color;
  await guest.locator('.guest.mine').click();
  const room = guest.getByRole('dialog', { name: 'Your owl' });
  await room.getByRole('radio', { name: 'Kevin' }).click();
  await w.until(() => sam().look.bird === 'kevin', 'Kevin, at once');
  await expect(room).toContainText('Reacts to things');
  await room.getByRole('radio', { name: 'Traffic cone' }).click();
  await w.until(() => sam().look.hat === 'cone', 'a hat');
  // The host's colour is spoken for.
  await expect(room.getByRole('radio', { name: /taken by Priya/ })).toBeDisabled();
  await room.getByRole('radiogroup', { name: 'Your color' }).locator('button:enabled').last().click();
  await w.until(() => sam().look.color !== theirs, 'a colour of their own');
  await w.until(() => w.idling.length > 0, 'the street');
  await room.getByRole('button', { name: 'Show off' }).click();
  await w.until(() => w.idling.some((s) => s.e?.some((e) => e.k === 'taunt' && e.p === sam().slot)), 'showing off');
  // Half a name typed while trying on hats is not a name yet.
  await room.getByPlaceholder('Your name').fill('Samw');
  await room.getByRole('radio', { name: 'Beanie' }).click();
  await w.until(() => sam().look.hat === 'beanie', 'another hat');
  expect(sam().name).toBe('Sam');
  await room.getByPlaceholder('Your name').fill('Samwise');
  // Dragging the street turns the owl; clicking it says you are finished.
  await guest.mouse.move(300, 400);
  await guest.mouse.down();
  await guest.mouse.move(420, 400, { steps: 4 });
  await guest.mouse.up();
  await expect(room).toBeVisible();
  await guest.mouse.click(300, 400);
  await expect(room).toBeHidden();
  await w.until(() => sam().name === 'Samwise', 'the whole name');
  w.close();
});

test('the host picks the chaos and guests see it', async ({ browser }) => {
  const [host, guest] = [await player(browser), await player(browser)];
  const code = await createRoom(host, 'Priya');
  await joinByLink(guest, code, 'Sam');
  await expect(guest.locator('.bill')).toContainText('Party, 2 min');
  await houseRule(host, 'What The Hell', 'Clean');
  await expect(guest.locator('.bill')).toContainText('What The Hell');
  await guest.getByRole('button', { name: /^House rules/ }).click();
  await expect(guest.getByRole('radio', { name: 'What The Hell' })).toHaveAttribute('aria-checked', 'true');
  await expect(guest.getByRole('radio', { name: 'Clean' })).toHaveAttribute('aria-checked', 'true');
  await expect(guest.getByRole('radio', { name: 'Party' })).toBeDisabled();
  await host.getByRole('button', { name: /^House rules/ }).click();
  await host.getByRole('button', { name: /fine-tune/i }).click();
  await host.getByLabel(/^Gravity/).fill('0.5');
  await expect(guest.getByRole('button', { name: /1 changed/ })).toBeVisible();
  await host.getByRole('radio', { name: 'Classic' }).click();
  await expect(guest.getByRole('radio', { name: 'What The Hell' })).toHaveCount(0);
});

test('setting up: a picture of every map, a switch for every item, and guests may look but not touch', async ({ browser }) => {
  const [host, guest] = [await player(browser), await player(browser)];
  const code = await createRoom(host, 'Priya');
  await joinByLink(guest, code, 'Sam');
  const w = await witness(code);
  await host.getByRole('button', { name: /^Change map/ }).click();
  await expect(host.locator('.map-card')).toHaveCount(MAP_IDS.length + 1);
  // Lazy ones load when they are looked at. All of them are really there.
  for (const img of await host.locator('.map-card img').all()) {
    await img.scrollIntoViewIfNeeded();
    await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
  }
  await host.getByRole('radio', { name: 'Quiet Hours' }).click();
  await expect.poll(() => w.room!.settings.map).toBe('manor');
  await expect(guest.locator('.bill-where')).toContainText('Quiet Hours');
  await host.getByRole('tab', { name: 'Items' }).click();
  await expect(host.getByRole('switch')).toHaveCount(13);
  await host.getByRole('switch', { name: 'Mystery Button' }).click();
  await host.getByRole('switch', { name: 'Baseball Bat' }).click();
  await expect.poll(() => w.room!.settings.off).toEqual(['bat', 'button']);
  await expect(guest.locator('.bill-facts')).toContainText('11 of 13');
  await host.getByRole('switch', { name: 'Baseball Bat' }).click();
  await expect.poll(() => w.room!.settings.off).toEqual(['button']);
  await host.getByRole('button', { name: 'All off' }).click();
  await expect(guest.locator('.bill-facts')).toContainText('None');
  await host.getByRole('button', { name: 'All on' }).click();
  await expect.poll(() => w.room!.settings.off).toEqual([]);
  // A guest can go through the maps. It changes what they see and nothing else.
  await guest.getByRole('button', { name: /^See the maps/ }).click();
  await guest.getByRole('radio', { name: 'All In' }).click();
  await expect(guest.locator('.map-big h3')).toHaveText('All In');
  await guest.getByRole('tab', { name: 'Items' }).click();
  await expect(guest.getByRole('switch', { name: 'Baseball Bat' })).toBeDisabled();
  expect(w.room!.settings.map).toBe('manor');
  w.close();
});

for (const [width, height] of [[1280, 720], [1366, 768], [1920, 1080], [2560, 1440]] as const) {
  test(`eight players fit on a ${width}x${height} screen, from lobby to death certificate`, async ({ browser }) => {
    test.setTimeout(90_000);
    const page = await player(browser, { viewport: { width, height } });
    const inside = (sel: string, timeout = 4000) =>
      expect(async () => {
        const b = (await page.locator(sel).first().boundingBox({ timeout: 1000 }))!;
        expect(b, 'on the page').not.toBeNull();
        expect(Math.min(b.x, b.y), 'top left').toBeGreaterThanOrEqual(-0.5);
        expect(b.x + b.width, 'right').toBeLessThanOrEqual(width + 0.5);
        expect(b.y + b.height, 'bottom').toBeLessThanOrEqual(height + 0.5);
      }, sel).toPass({ timeout });
    const code = await createRoom(page, 'Priya');
    const others = await rivals(code, 7);
    await expect(page.locator('.guest')).toHaveCount(8);
    // Every page of the setup screen fits, with its button.
    await page.getByRole('button', { name: /^Change map/ }).click();
    await page.getByRole('radio', { name: 'The Strip' }).click();
    for (const tab of ['Map', 'Items', 'Rules']) {
      await page.getByRole('tab', { name: tab }).click();
      for (const s of ['.dialog-wide', '.tabs', '.setup-foot .btn']) await inside(s);
      const [is, room] = await page.locator('.setup').evaluate((e) => [e.scrollWidth, e.clientWidth]);
      expect(is, `${tab} does not scroll sideways`).toBeLessThanOrEqual(room! + 1);
    }
    await page.getByRole('radio', { name: 'What The Hell' }).click();
    await page.getByRole('button', { name: 'Done' }).click();
    for (const s of ['.stub .btn', '.door', '.you', '.bill', '.go p']) await inside(s);
    if (height >= 768) {
      const spare = await page.locator('.list').evaluate((el) => el.scrollHeight - el.clientHeight);
      expect(spare, 'the lobby needs no scrolling').toBeLessThanOrEqual(1);
    }
    await start(page);
    others.go();
    // A street with a small map of it, where people are never far from being hit.
    for (const s of ['.clock', '.scores', '.minimap', '.kit', '.hp']) await inside(s);
    const [map, over, under] = await Promise.all(['.minimap', '.scores', '.hp'].map((s) => page.locator(s).first().boundingBox()));
    expect(map!.y, 'clear of the scores').toBeGreaterThanOrEqual(over!.y + over!.height - 1);
    expect(map!.y + map!.height, 'clear of your health').toBeLessThanOrEqual(under!.y + 1);
    // Looked for and measured in one go: the round may end right after a death.
    await inside('.feed li', 14_000);
    await expect(page.locator('.receipt')).toBeVisible({ timeout: 25_000 });
    for (const s of ['.receipt', '.again .btn-main']) await inside(s);
    await expect(page.locator('.receipt ol li')).toHaveCount(8);
    await page.getByRole('button', { name: /death certificate/ }).click();
    await expect(page.locator('.cert dl')).toContainText('Dignity left');
    await inside('.dialog');
    others.close();
  });
}

test('the round ends with three awards, played back, and the points are on the receipt', async ({ browser }) => {
  test.slow();
  const page = await player(browser, { settings: { highlights: true } });
  await page.goto('/');
  const code = await createRoom(page, 'Priya');
  const w = await witness(code);
  for (let i = 0; i < 7; i++) await page.getByRole('button', { name: 'One more regular' }).click();
  await start(page);
  await expect(page.locator('.reel')).toBeVisible({ timeout: 40_000 });
  const { highlights, rows } = w.room!.results!;
  expect(highlights.length).toBeGreaterThan(0);
  const titles = { deaths: 'Most Killed', damage: 'Most Damage Done', kills: 'Top Killer' };
  for (const [i, h] of highlights.entries()) {
    const card = page.locator('.reel-card');
    await expect(card.getByRole('heading')).toHaveText(titles[h.id], { timeout: 20_000 });
    await expect(card).toContainText(rows.find((r) => r.slot === h.slot)!.name);
    // The first one is watched. After that she has places to be.
    if (i === 0) await expect(card.locator('.reel-bonus')).toHaveText('+2', { timeout: 20_000 });
    else if (i < highlights.length - 1) await page.keyboard.press('Space');
    else await page.getByRole('button', { name: 'Skip all' }).click();
  }
  await expect(page.locator('.reel')).toHaveCount(0);
  await expect(page.locator('.receipt .bonus')).toHaveCount(new Set(highlights.map((h) => h.slot)).size);
  w.close();
});

/**
 * Nobody can be knocked out to order in thirteen seconds, so the wire is told
 * that she was. The rules have tests of their own; this is about what she sees.
 */
async function wiretap(page: Page) {
  const tap = { slot: -1, hp: 0, out: 0, news: [] as RoundEvent[] };
  await page.routeWebSocket(/\/ws$/, (ws) => {
    const server = ws.connectToServer();
    server.onMessage((text) => {
      const m = JSON.parse(String(text)) as ServerMessage;
      if (m.t !== 'snap' || tap.slot < 0) return ws.send(text);
      m.e = [...(m.e ?? []).filter((e) => !('p' in e) || e.p !== tap.slot), ...tap.news.splice(0)];
      const row = m.q?.find((r) => r[0] === tap.slot);
      const left = Math.max(0, tap.out - Date.now());
      if (row) [row[3], row[9]] = [left ? 0 : tap.hp, left];
      ws.send(JSON.stringify(m));
    });
  });
  const code = await createRoom(page, 'Priya');
  const w = await witness(code);
  await page.getByRole('button', { name: 'One more regular' }).click();
  await w.until(() => w.room!.players.length === 2, 'company');
  await start(page);
  await expect(page.locator('.kit')).toBeVisible();
  const me = slotOf(w, 'Priya');
  Object.assign(tap, { slot: me, hp: 300 });
  return { tap, w, me, them: w.room!.players.find((p) => p.name !== 'Priya')!.slot, at: { x: 800, y: 700, z: 0 } };
}

test('you see who hit you, where the nearest health is, what it did for you and what you picked up', async ({ browser }) => {
  const page = await player(browser);
  const { tap, w, me, them, at } = await wiretap(page);
  tap.hp = 120;
  tap.news.push({ k: 'hit', p: me, by: them, d: 45, m: 'crack', ...at, a: 0, f: 800 });
  await expect(page.locator('.from').first()).toBeAttached();
  await expect(page.locator('.hp span')).toHaveText('120');
  // Not much left, so it points at the nearest green cross.
  await expect(page.locator('.way')).toHaveClass(/on/);
  await expect(page.locator('.way')).toContainText(/health/i);
  tap.hp = 220;
  tap.news.push({ k: 'ate', p: me, d: 100, s: 0, ...at });
  await expect(page.locator('.gain')).toHaveText('+100');
  await expect(page.locator('.hp span')).toHaveText('220');
  tap.news.push({ k: 'take', p: me, w: weaponCode('duck') });
  await expect(page.locator('.got')).toContainText(weapon('duck').name);
  await expect(page.locator('.got')).toContainText(RARITY[weapon('duck').rarity].name);
  w.close();
});

test('knocked out: one line in the kill feed, a small countdown, and no box in the way', async ({ browser }) => {
  const page = await player(browser);
  const { tap, me, them, at, w } = await wiretap(page);
  // Something for the film to start with.
  await page.waitForTimeout(3500);
  // Two of the ten seconds are spent already, because the round is only thirteen.
  tap.out = Date.now() + 8000;
  tap.news.push({ k: 'kill', p: me, by: them, what: 'bat', n: 1, anim: 'timber', seed: 1, ...at, a: 0, f: 900 });
  const scene = page.locator('section.out');
  const row = page.locator('.feed li', { hasText: 'Priya' });
  await expect(row).toHaveCount(1);
  await expect(row).toHaveText(/.+Priya/);
  // Nothing over the middle of the screen but the film.
  const visible = scene.locator('h1, h2, h3, p:not(.sr-only)');
  for (const box of await visible.all()) expect((await box.boundingBox())?.height ?? 0).toBeLessThan(60);
  await expect(scene.locator('.out-ring')).toHaveText(/^[678]$/);
  await expect(page.locator('.kit')).toHaveCSS('opacity', '0');
  await expect(scene).toHaveClass(/out-is-film/);
  await expect(scene).toHaveClass(/out-is-back/, { timeout: 9000 });
  expect(Date.now()).toBeGreaterThan(tap.out - 1300);
  await expect(scene).toHaveCount(0);
  w.close();
});

test('Space jumps, and the Scrapyard can be picked', async ({ browser }) => {
  const page = await player(browser);
  await page.goto('/');
  const code = await createRoom(page, 'Priya');
  const w = await witness(code);
  await pickMap(page, 'The Scrapyard');
  await expect.poll(() => w.room!.settings.map).toBe('yard');
  const slot = slotOf(w, 'Priya');
  const high = () => Math.max(0, ...w.idling.slice(-40).map((s) => s.q?.find((r) => r[0] === slot)?.[1] ?? 0));
  await w.until(() => w.idling.length > 0, 'the street outside');
  // A step first: until then the keyboard still belongs to the button that opened the rules.
  await page.keyboard.press('KeyS', { delay: 80 });
  // The street is being changed under her at this very moment, so she may have to ask twice.
  await expect(async () => {
    await page.keyboard.press('Space', { delay: 80 });
    await expect.poll(high, { timeout: 1500 }).toBeGreaterThan(100);
  }).toPass({ timeout: 15_000 });
  await expect(page.locator('.kit, .hud, .lobby').first()).toBeVisible();
  w.close();
});

test('alone is not alone: the host fills the street with regulars and plays them', async ({ browser }) => {
  const page = await player(browser);
  const code = await createRoom(page, 'Priya');
  await expect(page.getByRole('button', { name: 'Practice solo' })).toBeVisible();
  const more = page.getByRole('button', { name: 'One more regular' });
  for (let n = 2; n <= 8; n++) {
    await more.click();
    await expect(page.locator('.guest')).toHaveCount(n);
  }
  await expect(more).toBeDisabled();
  await page.getByRole('button', { name: 'One fewer regular' }).click();
  await expect(page.locator('.guest')).toHaveCount(7);
  // One in particular can be sent home, and none can be handed the room.
  await page.getByRole('button', { name: /Regular\. Host options/ }).first().click();
  await expect(page.getByRole('button', { name: 'Make host' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Remove from room' }).click();
  await expect(page.locator('.guest')).toHaveCount(6);
  // Somewhere small, so that they find each other in thirteen seconds.
  await pickMap(page, 'The Corner');
  const w = await witness(code);
  await start(page);
  await expect(page.locator('.receipt')).toBeVisible({ timeout: 40_000 });
  await expect(page.locator('.receipt ol li')).toHaveCount(6);
  expect(w.snaps.some((s) => s.e?.some((e) => e.k === 'swing')), 'they came to fight').toBe(true);
  w.close();
});

/** A controller made of nothing, for a browser with no hands. */
async function plugIn(page: Page): Promise<{ press: (b: number, ms?: number) => Promise<void>; stick: (x: number, y: number, ax?: number, ay?: number) => Promise<void> }> {
  await page.addInitScript(() => {
    const fake = { connected: true, id: 'Pretend Pad', index: 0, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })), vibrationActuator: { playEffect: () => { (window as unknown as { rumbles: number }).rumbles++; return Promise.resolve('complete'); } } };
    Object.assign(window, { fake, rumbles: 0 });
    navigator.getGamepads = () => [fake as unknown as Gamepad, null, null, null];
  });
  type Fake = { fake: { axes: number[]; buttons: Array<{ pressed: boolean; value: number }> } };
  const set = (b: number, on: boolean) => page.evaluate(([i, v]) => Object.assign((window as unknown as Fake).fake.buttons[i as number]!, { pressed: v, value: v ? 1 : 0 }), [b, on] as const);
  return {
    press: async (b, ms = 90) => {
      await set(b, true);
      await page.waitForTimeout(ms);
      await set(b, false);
      await page.waitForTimeout(90);
    },
    stick: (x, y, ax = 0, ay = 0) => page.evaluate((a) => void ((window as unknown as Fake).fake.axes = a), [x, y, ax, ay]),
  };
}

test('a controller can do all of it: menus, walking, aiming, swinging, and back to the mouse', async ({ browser }) => {
  const page = await player(browser);
  const pad = await plugIn(page);
  await page.goto('/');
  await expect(page.locator('canvas.city[data-renderer]')).toBeVisible({ timeout: 30_000 });
  await page.getByPlaceholder('Your name').fill('Priya');
  // Typing put the controller down. Picking it up again finds the big button.
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await pad.press(13);
  await expect(page.locator(':focus')).toHaveClass(/btn-main/);
  await pad.press(0);
  await expect(page.locator('.stub-code strong')).toBeVisible();
  await expect(page.locator('.you-keys'), 'it talks about the thing in your hands').toContainText('RT swing');
  const w = await witness((await page.locator('.stub-code strong').textContent())!);
  const slot = slotOf(w, 'Priya');
  await w.until(() => w.idling.length > 0, 'the street outside');
  const row = () => w.idling.at(-1)!.p.find((r) => r[0] === slot)!;
  const from = row();
  await pad.stick(0, 1);
  await w.until(() => Math.hypot(row()[1] - from[1], row()[2] - from[2]) > 80, 'a walk');
  // Aim up and to the left while standing still, and swing that way.
  await pad.stick(0, 0, -0.9, -0.3);
  await expect(async () => {
    await pad.press(7, 160);
    await expect.poll(() => w.idling.flatMap((s) => s.e ?? []).filter((e) => e.k === 'swing' && e.p === slot).length, { timeout: 1500 }).toBeGreaterThan(0);
  }).toPass({ timeout: 12_000 });
  const swing = w.idling.flatMap((s) => s.e ?? []).findLast((e) => e.k === 'swing' && e.p === slot)!;
  assertUpLeft((swing as { a: number }).a / 100);
  await pad.stick(0, 0);
  // Settings open and shut without touching anything else.
  await pad.press(9);
  await expect(page.getByRole('dialog')).toBeVisible();
  await pad.press(1);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  // And the mouse is still a mouse.
  await page.mouse.move(300, 300);
  await page.mouse.move(420, 380);
  await expect(page.locator('.you-keys')).toContainText('Left click swing');
  // While we are here: the number the owner is going to be asked for.
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('radio', { name: 'Picture' }).click();
  await page.getByLabel(/Show speed/).check();
  await page.getByRole('button', { name: 'Close' }).click();
  await expect(page.locator('.speed')).toContainText(/\d+ fps/);
  w.close();
});
/** World angle for "up and to the left on the screen": towards smaller x, more or less level in y. */
function assertUpLeft(a: number): void {
  expect(Math.cos(a), `aimed at ${a.toFixed(2)}`).toBeLessThan(-0.3);
}

test('somewhere that is not on the corner: wait outside The Roost, play up there, and come back', async ({ browser }) => {
  const page = await player(browser);
  await page.goto('/');
  const code = await createRoom(page, 'Priya');
  const w = await witness(code);
  await pickMap(page, 'The Penthouse');
  expect(w.room!.map, 'nobody waits on a roof').toBe('corner');
  await page.getByRole('button', { name: 'Practice solo' }).click();
  await expect.poll(() => w.room!.map).toBe('penthouse');
  await expect(page.locator('.kit')).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('.receipt')).toBeVisible({ timeout: 45_000 });
  await page.getByRole('button', { name: 'Back to lobby' }).click();
  await expect.poll(() => w.room!.map, 'and nobody is left up there').toBe('corner');
  w.close();
});
