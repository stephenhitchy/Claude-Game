/** Cosmetic choices. None of these may ever affect gameplay. */
export const OWL_COLORS = [
  { id: 'rose', name: 'Rose', hex: '#ff5d8f' },
  { id: 'amber', name: 'Amber', hex: '#ffb22e' },
  { id: 'mint', name: 'Mint', hex: '#3fd9ae' },
  { id: 'sky', name: 'Sky', hex: '#4fb0ff' },
  { id: 'tomato', name: 'Tomato', hex: '#f0492f' },
  { id: 'lime', name: 'Lime', hex: '#a6db36' },
  { id: 'violet', name: 'Violet', hex: '#a47dff' },
  { id: 'bone', name: 'Bone', hex: '#f3ead7' },
  { id: 'cocoa', name: 'Cocoa', hex: '#a86a3d' },
  { id: 'slate', name: 'Slate', hex: '#8ba0bd' },
] as const;

export const HATS = [
  { id: 'none', name: 'No hat' },
  { id: 'beanie', name: 'Beanie' },
  { id: 'cone', name: 'Traffic cone' },
  { id: 'party', name: 'Party hat' },
  { id: 'headphones', name: 'Headphones' },
  { id: 'shades', name: 'Shades' },
  { id: 'topper', name: 'Top hat' },
  { id: 'chef', name: 'Chef hat' },
] as const;

/**
 * Who you are. Every bird has the same size, speed and reach as far as the
 * rules are concerned. CHARACTER_BIBLE.md says who they are. The list only
 * ever grows at the end: players' browsers remember an id.
 */
export const BIRDS = [
  { id: 'mochi', name: 'Mochi', tag: 'Fragile', bio: 'Has never hurt anyone who did not deserve it. Has a list.' },
  { id: 'greg', name: 'Greg', tag: 'Tired', bio: 'Divorced accountant. Would rather be anywhere else, including here earlier.' },
  { id: 'twoguys', name: 'Two Guys', tag: 'One adult owl', bio: 'A single, normal, tall owl who does business. Please stop asking.' },
  { id: 'tony', name: 'Big Tony', tag: 'Large', bio: 'Knows a guy. Is the guy. Cannot stop once he gets going.' },
  { id: 'vex', name: 'Vex', tag: 'Cool', bio: 'Meant to do that. Meant to do that as well.' },
  { id: 'kevin', name: 'Kevin', tag: 'Present', bio: 'Reacts to things. Not always today.' },
  { id: 'win98', name: 'Windows 98', tag: 'Loading', bio: 'State of the art, for a while. Please do not turn him off.' },
  { id: 'pablo', name: 'Pablo', tag: 'Definitely an owl', bio: 'Ask him about owl things. Hoo. See?' },
] as const;

export type BirdId = (typeof BIRDS)[number]['id'];
export type OwlColorId = (typeof OWL_COLORS)[number]['id'];
export type HatId = (typeof HATS)[number]['id'];
export interface Look {
  color: OwlColorId;
  hat: HatId;
  bird: BirdId;
}

export const COLOR_IDS = OWL_COLORS.map((c) => c.id) as [OwlColorId, ...OwlColorId[]];
export const BIRD_IDS = BIRDS.map((b) => b.id) as [BirdId, ...BirdId[]];
export const HAT_IDS = HATS.map((h) => h.id) as [HatId, ...HatId[]];

export function colorHex(id: OwlColorId): string {
  return OWL_COLORS.find((c) => c.id === id)?.hex ?? OWL_COLORS[0].hex;
}
