import { Mesh, PlaneGeometry, type Scene, ShaderMaterial, Vector2 } from 'three';

/**
 * Three shops with somebody in them. The camera never turns, so every window
 * is always seen from the same slant, and a room behind glass is a matter of
 * sliding each layer along by how far back it stands. One flat pane each: no
 * extra geometry, no lights, and nothing drawn that you could not see.
 */
const ROOMS = [
  // Pizza By The Slice. Dough goes up. Dough usually comes down.
  { kind: 0, x: 6.85, y: 0.63, z: 0.104, w: 1.9, h: 0.8, side: false },
  // Karaoke. Third verse of a song with two.
  { kind: 1, x: 15.3, y: 0.83, z: 0.104, w: 1.9, h: 0.8, side: false },
  // The arcade, and somebody who has been on that machine since Tuesday.
  { kind: 2, x: 0.104, y: 0.74, z: 11.85, w: 1.6, h: 0.9, side: true },
] as const;

const FRAGMENT = /* glsl */ `
uniform float uTime, uFlinch, uKind, uSide;
uniform vec2 uSize;
varying vec2 vUv;
const float FALL = 1.187;
const float FLOOR = -0.4;
float egg(vec2 p, vec2 r) { return (length(p / r) - 1.0) * min(r.x, r.y); }
float slab(vec2 p, vec2 h) { vec2 q = abs(p) - h; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0); }
float bar(vec2 p, vec2 a, vec2 b, float r) { vec2 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0.0, 1.0)) - r; }
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
/** Where this line of sight has got to, once it is d behind the glass. */
vec2 at(vec2 p, float d) { return vec2(p.x + uSide * d, p.y - FALL * d); }
/** A bird, feet on the floor. Returns the outline; squash makes it duck. */
float bird(vec2 p, float lean) {
  p.y = (p.y - FLOOR) / (1.0 - 0.34 * uFlinch) + FLOOR;
  p.x -= lean * (p.y - FLOOR);
  vec2 h = p - vec2(0.0, 0.34);
  float d = min(egg(p - vec2(0.0, -0.06), vec2(0.24, 0.33)), egg(h, vec2(0.215, 0.165)));
  vec2 e = vec2(abs(h.x), h.y);
  return min(d, bar(e, vec2(0.13, 0.1), vec2(0.175, 0.185), 0.04 - 0.22 * clamp(e.y - 0.1, 0.0, 0.14)));
}
/** Light and dark sides, and a face. look is where the pupils are. */
vec3 plumage(vec2 p, vec3 col, float d, vec2 look) {
  p.y = (p.y - FLOOR) / (1.0 - 0.34 * uFlinch) + FLOOR;
  vec3 c = col * mix(0.42, 1.0, smoothstep(-0.16, 0.12, -p.x * 0.7 + p.y * 0.35 + 0.06));
  c = mix(c, col * 1.5, smoothstep(-0.022, 0.0, d) * 0.5);
  vec2 h = p - vec2(0.0, 0.35);
  vec2 e = vec2(abs(h.x) - 0.085, h.y);
  float wide = mix(0.062, 0.085, uFlinch);
  if (length(e) < wide) c = vec3(0.95, 0.92, 0.82);
  if (length(vec2(h.x - sign(h.x) * 0.085, h.y) - look * 0.024) < 0.03) c = vec3(0.02, 0.01, 0.03);
  if (abs(h.x) < 0.024 - abs(h.y + 0.05) * 0.5) c = vec3(0.85, 0.36, 0.03);
  return c;
}

vec3 pizza(vec2 p) {
  float d = (p.y - FLOOR) / FALL;
  vec2 f = vec2(p.x + uSide * d, d);
  vec2 tile = floor(f * 5.2);
  vec3 c = mix(vec3(0.62, 0.09, 0.05), vec3(0.95, 0.74, 0.45), mod(tile.x + tile.y, 2.0)) * (1.05 - d * 0.75);
  // The oven at the back: a mouth full of fire.
  vec2 o = at(p, 0.62) - vec2(-0.05, FLOOR + 0.2);
  if (slab(o, vec2(0.62, 0.2)) < 0.0) {
    c = vec3(0.2, 0.07, 0.05);
    float mouth = egg(o + vec2(0.0, 0.05), vec2(0.34, 0.16));
    float lick = 0.75 + 0.25 * sin(uTime * 11.0 + o.x * 24.0) * sin(uTime * 7.3 - o.x * 13.0);
    if (mouth < 0.0) c = mix(vec3(1.4, 0.32, 0.03), vec3(1.7, 1.05, 0.3), smoothstep(-0.02, -0.12, mouth)) * lick;
  }
  // Counter down one side, stacked with boxes.
  vec2 k = at(p, 0.34) - vec2(0.62, FLOOR + 0.17);
  if (slab(k, vec2(0.3, 0.17)) < 0.0) c = vec3(0.36, 0.13, 0.05);
  if (slab(k - vec2(0.0, 0.17), vec2(0.32, 0.02)) < 0.0) c = vec3(0.95, 0.66, 0.36);
  for (int i = 0; i < 4; i++) if (slab(k - vec2(0.05 * sin(float(i) * 2.0), 0.21 + 0.042 * float(i)), vec2(0.16, 0.017)) < 0.0) c = mod(float(i), 2.0) < 1.0 ? vec3(0.98, 0.9, 0.76) : vec3(0.85, 0.16, 0.08);
  // The chef.
  float beat = fract(uTime / 1.7);
  float up = beat < 0.2 ? 0.0 : sin((beat - 0.2) / 0.8 * 3.1416);
  vec2 q = at(p, 0.17) - vec2(-0.3, 0.02 * sin(uTime * 7.4));
  // Short, so that he shows under the awning.
  q = vec2(q.x / 0.78, (q.y - FLOOR) / 0.72 + FLOOR);
  float b = bird(q, 0.0);
  float reach = beat < 0.2 ? beat / 0.2 : 1.0 - min(1.0, (beat - 0.2) * 5.0);
  for (float s = -1.0; s < 2.0; s += 2.0) if (bar(q, vec2(s * 0.18, 0.08), vec2(s * 0.32, 0.2 + 0.16 * reach + 0.05 * up), 0.042) < 0.0) c = vec3(0.45, 0.2, 0.09);
  if (b < 0.0) {
    c = plumage(q, vec3(0.5, 0.23, 0.1), b, vec2(0.0, up));
    if (q.y < 0.14 && abs(q.x) < 0.17) c = vec3(0.98, 0.94, 0.86) * (q.y > 0.1 ? 0.8 : 1.0);
  }
  if (slab(q - vec2(0.0, 0.5), vec2(0.13, 0.04)) < 0.0 || egg(q - vec2(0.0, 0.57), vec2(0.17, 0.08)) < 0.0) c = vec3(1.0);
  // The dough, spinning, wider the longer it has been up there.
  float w = mix(0.13, 0.25, up);
  vec2 g = q - vec2(0.0, 0.42 + 0.42 * up);
  float r = egg(g, vec2(w, mix(0.032, 0.095, abs(sin(uTime * 5.0)))));
  if (uFlinch < 0.3 && r < 0.0) c = mix(vec3(1.0, 0.8, 0.5), vec3(0.95, 0.62, 0.3), smoothstep(-0.03, 0.0, r));
  return c * vec3(1.05, 0.96, 0.86);
}

vec3 karaoke(vec2 p) {
  float d = (p.y - FLOOR) / FALL;
  vec2 f = vec2(p.x + uSide * d, d);
  vec3 c = vec3(0.11, 0.03, 0.17) * (1.2 - d * 0.7);
  // Two spotlights with minds of their own, and what the ball throws about.
  vec2 one = f - vec2(-0.35 + 0.42 * sin(uTime * 0.9), 0.42 + 0.16 * sin(uTime * 1.3));
  vec2 two = f - vec2(-0.1 + 0.5 * sin(uTime * 0.7 + 2.0), 0.5 + 0.16 * cos(uTime * 1.1));
  c += vec3(1.1, 0.18, 0.5) * smoothstep(0.26, 0.12, length(one * vec2(1.0, 1.25)));
  c += vec3(0.1, 0.55, 1.1) * smoothstep(0.24, 0.1, length(two * vec2(1.0, 1.25)));
  vec2 dots = f * 7.0 + vec2(uTime * 1.1, uTime * 0.4);
  c += vec3(0.8, 0.75, 1.0) * step(length(fract(dots) - 0.5), 0.13) * step(0.55, hash(floor(dots))) * 0.7;
  // Words on a television nobody is following.
  vec2 s = at(p, 0.5) - vec2(0.36, FLOOR + 0.36);
  if (slab(s, vec2(0.34, 0.2)) < 0.0) c = vec3(0.03, 0.02, 0.07);
  if (slab(s, vec2(0.31, 0.17)) < 0.0) {
    c = vec3(0.12, 0.2, 0.75);
    float line = floor((s.y + 0.17) / 0.085);
    float sung = fract(uTime * 0.22) * 2.6 - 0.8 - line * 0.05;
    if (line > 0.0 && line < 4.0 && abs(fract((s.y + 0.17) / 0.085) - 0.5) < 0.2 && abs(s.x) < 0.24 - 0.04 * hash(vec2(line, 3.0))) c = s.x < sung * 0.3 ? vec3(1.0, 0.75, 0.1) : vec3(0.95);
  }
  // The singer, giving it everything.
  float sway = 0.16 * sin(uTime * 2.2);
  vec2 q = at(p, 0.2) - vec2(-0.38, 0.035 * abs(sin(uTime * 4.4)));
  float b = bird(q, sway);
  vec2 mouth = vec2(sway * 0.72, 0.29);
  if (bar(q, vec2(-0.18 + sway * 0.4, 0.06), vec2(-0.38, 0.36 + 0.12 * sin(uTime * 2.2)), 0.042) < 0.0) c = vec3(0.16, 0.5, 0.42);
  if (b < 0.0) c = plumage(q - vec2(sway * (q.y - FLOOR), 0.0), vec3(0.2, 0.62, 0.5), b, vec2(0.0, 1.0));
  float open = 0.03 + 0.03 * abs(sin(uTime * 9.0));
  if (uFlinch < 0.3 && egg(q - mouth, vec2(0.036, open)) < 0.0) c = vec3(0.25, 0.01, 0.04);
  if (bar(q, vec2(0.12 + sway * 0.4, 0.02), mouth + vec2(0.05, -0.09), 0.04) < 0.0) c = vec3(0.16, 0.5, 0.42);
  if (length(q - mouth - vec2(0.035, -0.055)) < 0.04) c = vec3(0.7, 0.72, 0.8);
  // Two people who came with the singer and are regretting it.
  for (float i = 0.0; i < 2.0; i++) {
    vec2 a = at(p, 0.05) - vec2(0.36 + i * 0.36, -0.36 + 0.03 * sin(uTime * 4.4 + i * 1.4));
    float e = bird(a, 0.05 * sin(uTime * 2.2 + i));
    if (e < 0.0) c = mix(vec3(0.035, 0.012, 0.06), vec3(0.75, 0.16, 0.5), smoothstep(-0.03, 0.0, e) * 0.8);
  }
  return c;
}

vec3 arcade(vec2 p) {
  float d = (p.y - FLOOR) / FALL;
  vec2 f = vec2(p.x + uSide * d, d);
  vec2 g = abs(fract(f * 4.6) - 0.5);
  vec3 c = vec3(0.025, 0.035, 0.13) + vec3(0.1, 0.5, 0.55) * smoothstep(0.44, 0.5, max(g.x, g.y)) * (1.0 - d * 0.6);
  for (float i = 0.0; i < 3.0; i++) {
    vec3 paint = i < 1.0 ? vec3(0.85, 0.06, 0.22) : i < 2.0 ? vec3(0.95, 0.5, 0.05) : vec3(0.1, 0.6, 0.45);
    vec2 q = at(p, 0.4) - vec2(-0.42 + i * 0.52, FLOOR + 0.4);
    // What the screens put on the floor in front of them.
    vec2 pool = f - vec2(-0.42 + i * 0.52, 0.27);
    float blink = 0.75 + 0.25 * step(0.35, hash(vec2(floor(uTime * 9.0), i)));
    c += paint * 0.55 * smoothstep(0.26, 0.0, length(pool)) * blink;
    if (slab(q, vec2(0.19, 0.4)) < 0.0) c = paint * (abs(q.x) > 0.155 ? 0.7 : 0.2);
    if (slab(q - vec2(0.0, 0.08), vec2(0.135, 0.13)) < 0.0) {
      vec2 px = floor((q - vec2(0.0, 0.08)) * 34.0);
      // Three games, all of them won by the machine.
      float t = floor(uTime * 8.0);
      c = vec3(0.01, 0.02, 0.06);
      if (i < 1.0) {
        if (mod(px.x + floor(t * 0.25), 3.0) < 2.0 && mod(px.y, 3.0) < 1.0 && px.y > -1.0) c = vec3(0.3, 1.2, 0.5);
        if (px.y < -3.0 && abs(px.x - floor(3.0 * sin(t * 0.3))) < 1.5) c = vec3(1.2, 1.1, 0.4);
      } else if (i < 2.0) {
        float gap = floor(mod(t * 0.6, 9.0)) - 4.0;
        if (abs(px.x - gap) < 1.0 && abs(px.y) > 1.5) c = vec3(0.2, 1.0, 0.25);
        if (length(px - vec2(-2.0, floor(2.0 * sin(t * 0.7)))) < 1.3) c = vec3(1.4, 0.9, 0.1);
      } else c = hash(px + t) > 0.72 ? vec3(0.4, 0.8, 1.4) : c;
      c *= blink * 1.25;
    }
    if (slab(q + vec2(0.0, 0.12), vec2(0.18, 0.035)) < 0.0) c = vec3(0.06, 0.06, 0.12);
  }
  // Somebody's whole evening, from behind.
  float jab = step(0.6, hash(vec2(floor(uTime * 7.0), 4.0)));
  vec2 q = at(p, 0.2) - vec2(0.1 + 0.014 * jab, 0.0);
  float b = bird(q, 0.1 * sin(uTime * 1.3) + 0.03 * jab);
  if (bar(q, vec2(0.13, 0.02), vec2(0.23, 0.1 + 0.045 * jab), 0.04) < 0.0) c = vec3(0.12, 0.09, 0.22);
  if (b < 0.0) c = mix(vec3(0.1, 0.075, 0.2), vec3(1.0, 0.5, 0.12), smoothstep(-0.028, 0.0, b) * 0.85);
  return c;
}

void main() {
  vec2 p = vec2((vUv.x - 0.5) * uSize.x, vUv.y * uSize.y);
  vec3 c = uKind < 0.5 ? pizza(p) : uKind < 1.5 ? karaoke(p) : arcade(p);
  // The frame shades the top of the room.
  c *= mix(0.55, 1.0, smoothstep(uSize.y, uSize.y - 0.16, p.y)) * mix(0.7, 1.0, smoothstep(0.0, 0.1, uSide > 0.0 ? uSize.x * 0.5 - p.x : p.x + uSize.x * 0.5));
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

export class Interiors {
  private readonly rooms: Array<{ mesh: Mesh<PlaneGeometry, ShaderMaterial>; flinch: number; x: number; y: number }> = [];
  private time = 0;

  constructor(scene: Scene) {
    for (const r of ROOMS) {
      const mesh = new Mesh(new PlaneGeometry(r.w, r.h), new ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uFlinch: { value: 0 }, uKind: { value: r.kind }, uSide: { value: r.side ? 1 : -1 }, uSize: { value: new Vector2(r.w, r.h) } },
        vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: FRAGMENT,
      }));
      mesh.position.set(r.x, r.y, r.z);
      if (r.side) mesh.rotation.y = Math.PI / 2;
      scene.add(mesh);
      this.rooms.push({ mesh, flinch: 0, x: r.x, y: r.z });
    }
  }
  /** They live on the corner. */
  set here(on: boolean) {
    for (const r of this.rooms) r.mesh.visible = on;
  }
  /** Something went off out there. */
  bang(x: number, y: number): void {
    for (const r of this.rooms) if (Math.hypot(r.x - x, r.y - y) < 6) r.flinch = 1.6;
  }
  update(dt: number, calm: boolean): void {
    this.time += calm ? 0 : dt;
    for (const r of this.rooms) {
      r.flinch = Math.max(0, r.flinch - dt);
      const u = r.mesh.material.uniforms;
      // Down at once, up when it seems safe.
      u.uFlinch!.value += ((r.flinch > 0 ? 1 : 0) - (u.uFlinch!.value as number)) * Math.min(1, dt * (r.flinch > 0 ? 26 : 4));
      u.uTime!.value = this.time;
    }
  }
}
