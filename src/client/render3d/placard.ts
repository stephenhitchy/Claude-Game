import { CanvasTexture, Sprite, SpriteMaterial, SRGBColorSpace } from 'three';

/** A piece of cardboard on a string, with something written on it. Made once for each thing anybody has ever had to say. */
const made = new Map<string, CanvasTexture>();
const [W, H] = [320, 96];
function card(text: string, col: string): CanvasTexture {
  const key = `${text}|${col}`;
  let t = made.get(key);
  if (t) return t;
  const cv = document.createElement('canvas');
  [cv.width, cv.height] = [W, H];
  const c = cv.getContext('2d')!;
  c.translate(W / 2, H / 2);
  c.rotate(-0.03);
  c.fillStyle = '#131c38';
  c.beginPath();
  c.roundRect(-W / 2 + 6, -H / 2 + 8, W - 12, H - 16, 14);
  c.fill();
  c.fillStyle = '#fff3d6';
  c.beginPath();
  c.roundRect(-W / 2 + 12, -H / 2 + 14, W - 24, H - 28, 9);
  c.fill();
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  let size = 44;
  do c.font = `400 ${size}px Anton, Impact, sans-serif`;
  while (c.measureText(text).width > W - 46 && (size -= 2) > 14);
  c.fillStyle = col;
  c.fillText(text, 0, 3);
  t = new CanvasTexture(cv);
  t.colorSpace = SRGBColorSpace;
  made.set(key, t);
  return t;
}
export class Placard {
  readonly sprite: Sprite;
  private said = '';
  /** In front of everything. A warning that somebody is standing in front of is not one. */
  constructor(wide = 1.7) {
    this.sprite = new Sprite(new SpriteMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false }));
    this.sprite.scale.set(wide, (wide * H) / W, 1);
    this.sprite.renderOrder = 6;
    this.sprite.visible = false;
  }
  /** Nothing to say is no card at all. */
  say(text: string, mine = false): void {
    this.sprite.visible = !!text;
    if (!text || text + mine === this.said) return;
    this.said = text + mine;
    this.sprite.material.map = card(text, mine ? '#e0243f' : '#1b2148');
    this.sprite.material.needsUpdate = true;
  }
}
