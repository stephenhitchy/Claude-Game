// Both esbuild entry points ship the exact same sounds, even when opened via file://.
import { readdirSync, readFileSync } from 'node:fs';

const folder = new URL('../src/client/foley/', import.meta.url);
const files = readdirSync(folder).filter(name => name.endsWith('.wav') || ((name.startsWith('bed-') || name.startsWith('detail-')) && name.endsWith('.mp3'))).sort();
export const itemAudio = JSON.stringify(Object.fromEntries(files.map(name => [
  name.slice(0, -4), readFileSync(new URL(name, folder)).toString('base64'),
])));
