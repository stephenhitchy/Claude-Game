import { powerLevels } from '../../src/client/powerAudio.ts';
import { standby } from '../../src/client/standbyAudio.ts';
import { detailFiles, distantKeys } from '../../src/client/detailAudio.ts';
import { beds, depotMix, hazardMix, toolMix, paKeys } from '../../src/client/mapAudio.ts';
import { feedbackKeys } from '../../src/client/feedbackAudio.ts';
import { impacts, machinery } from '../../src/client/environmentAudio.ts';
import { owlKeys } from '../../src/client/owlAudio.ts';
import { expect, test } from 'playwright/test';
import { mix } from '../../src/client/itemAudio.ts';

test('the production build decodes each game WAV once on audio unlock', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Check embedded assets once on Chromium');
  await page.addInitScript(() => {
    const decode = AudioContext.prototype.decodeAudioData;
    let decoded = 0;
    AudioContext.prototype.decodeAudioData = function (bytes, success, failure) {
      const wav = new DataView(bytes).getUint32(0) === 0x52494646;
      const promise = decode.call(this, bytes, success, failure);
      if (wav) void promise.then(b => {
        if (b.duration > 0 && b.getChannelData(0).some(v => Math.abs(v) > 0.05)) {
          document.documentElement.dataset.wavCount = String(++decoded);
        }
      }, () => {});
      return promise;
    };
  });
  await page.goto('/');
  await page.getByPlaceholder('Your name').click();
  await page.keyboard.press('Shift');
  const mapEffects = [...Object.keys(hazardMix), ...Object.keys(depotMix), ...Object.keys(toolMix), ...paKeys, 'map-bellcap'];
  await expect(page.locator('html')).toHaveAttribute('data-wav-count', String(Object.keys(powerLevels).length + Object.keys(standby).length + detailFiles.length - distantKeys.length + Object.keys(mix).length + mapEffects.length + feedbackKeys.length + owlKeys.length + Object.keys(impacts).length + Object.keys(machinery).length));
});

test('a desktop AudioContext decodes every compressed map loop and distant cue', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'One browser pass across all maps');
  const { itemAudio } = await import('../../scripts/foley.mjs');
  const bank = JSON.parse(itemAudio) as Record<string, string>;
  const loops = Object.entries(bank).filter(([key]) => key.startsWith('bed-'));
  expect(loops.map(([key]) => key).sort()).toEqual([...Object.keys(beds), 'geode'].map(k => 'bed-' + k).sort());
  const far = distantKeys.map(k => ['detail-'+k, bank['detail-'+k]!] as [string,string]);
  const ok = await page.evaluate(async clips => {
    const ctx = new AudioContext();
    try {
      for (const [key, clip] of clips) {
        const buffer = await ctx.decodeAudioData(Uint8Array.from(atob(clip), c => c.charCodeAt(0)).buffer);
        if (buffer.duration < (key.startsWith('bed-') ? 12 : .25) || !buffer.getChannelData(0).some(n => Math.abs(n) > .05)) return false;
      }
      return true;
    } finally { await ctx.close(); }
  }, [...loops,...far]);
  expect(ok).toBe(true);
});
