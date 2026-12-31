import { DUEL_CARDS } from '../data/duelCards';
import { originLabel } from '../data/topics';
import type { RoleId } from '../types';
import { forRole, traceConnections, LINKS, NEAR, NODES, NODE, PERIODS, THREAD_NODES, TOPICS, type Kind, type MapNode } from './graph';

export type Mode = 'web' | 'time';
export interface View {
  /** Ämnet, källan eller beröringspunkten som nätet ordnar sig kring. */
  root: string | null;
  selected: string | null;
  mode: Mode;
  hidden: ReadonlySet<Kind>;
  /** Ämnen som fått en röst. */
  picked: ReadonlySet<string>;
  papers: ReadonlySet<string>;
}

interface Body {
  node: MapNode;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Mål i tidsvyn. */
  tx: number;
  ty: number;
  r: number;
  charge: number;
  alpha: number;
  phase: number;
}
type Point = { x: number; y: number };

const PAPER = '#1fa88f';
const DISCUSSED = '#d98a1a';
const GOLD = '#ffda92';
const CREAM = '#fffaf0';
const NIGHT = '#10363e';
const FONT = "'DM Sans', system-ui, sans-serif";
const SIZE: Record<Kind, [r: number, charge: number]> = {
  topic: [32, 34],
  source: [40, 24],
  thread: [30, 20],
  article: [6, 4],
};
/** Avståndet från mitten när nätet ordnas kring en nod. Artiklarna har egna platser. */
const RINGS = { thread: 230, source: 230, topic: 350 };
/** Hela nätet på en telefon. */
const PHONE_ZOOM = 0.5;
/** Plats för knapparna och förklaringen på en telefon. */
const PHONE_TOP = 68;
const PHONE_BOTTOM = 92;
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));

export class MapEngine {
  private bodies: Body[] = NODES.map((node, i) => {
    const [r, charge] = SIZE[node.kind];
    const angle = i * 2.4;
    const far = 40 + 24 * Math.sqrt(i);
    return {
      node,
      x: Math.cos(angle) * far,
      y: Math.sin(angle) * far,
      vx: 0,
      vy: 0,
      tx: 0,
      ty: 0,
      r: node.main ? 9 : r,
      charge,
      alpha: 1,
      phase: i * 1.7,
    };
  });
  private byId = new Map(this.bodies.map((b) => [b.node.id, b]));
  private links = LINKS.map(([a, b]) => ({ a: this.byId.get(a)!, b: this.byId.get(b)!, key: a + '/' + b }));
  private ctx: CanvasRenderingContext2D;
  private width = 1;
  private height = 1;
  private unit = 1;
  private ratio = 1;
  private cam = { x: 0, y: 0, k: 0.5 };
  private aim = { x: 0, y: 0, k: 0.5 };
  /** Kameran följer nätet tills någon själv flyttar eller zoomar. */
  private follow = true;
  private view: View = { root: null, selected: null, mode: 'web', hidden: new Set(), picked: new Set(), papers: new Set() };
  private focus: Map<string, number> | null = null;
  private slots = new Map<string, Point>();
  /** Om en nod hör hemma ovanför (-1) eller under (1) artiklarna. */
  private sides = new Map<string, number>();
  private widths = new Map<string, number>();
  private articleTargets: { body: Body; left: number; right: number; y: number; halfHeight: number }[] = [];
  /** Telefon: varje ämnes hemplats i ett rutnät, som [kolumn, rad]. */
  private homes = new Map<string, [number, number]>();
  /** Större skärm: platsen varje nod har i det färdiga nätet, så att det ser likadant ut igen. */
  private places = new Map<string, Point>();
  private phoneLabels = new Map<string, Point>();
  private placesAim = { x: 0, y: 0, k: 1 };
  private lit: Set<string> | null = null;
  private previewId: string | null = null;
  private trace: ReturnType<typeof traceConnections> | null = null;
  private tracedId: string | null = null;
  preview(id: string | null) {
    this.previewId = id;
  }
  private hover: string | null = null;
  private pointers = new Map<number, Point>();
  private drag: { body: Body | null; start: Point; moved: boolean; pinched: boolean } | null = null;
  /** Det som kastats eller fått en knuff, och hur många steg det flyger fritt. */
  private flying = new Map<Body, number>();
  /** Fingrets senaste lägen, för att veta hur hårt någon kastar. */
  private trail: (Point & { at: number })[] = [];
  private routes = new Map<string, Body[][]>();
  private confirmation: { id: string; start: number } | null = null;
  private rings: { x: number; y: number; age: number }[] = [];
  private pictures = new Map<string, HTMLCanvasElement>();
  private gone = false;
  private frame = 0;
  private last = 0;
  private debt = 0;
  private clock = 0;
  /** Steg sedan nätet ordnades om. */
  private age = 0;
  private calm = matchMedia('(prefers-reduced-motion: reduce)');
  private resize = new ResizeObserver(() => this.measure());

  /** Ämnen som hamnat nära varandra i nätet blir grannar även i rutnätet. */
  private findHomes() {
    const topics = this.bodies.filter((b) => b.node.kind === 'topic').sort((a, b) => a.y - b.y);
    for (let row = 0; row * 3 < topics.length; row++)
      topics
        .slice(row * 3, row * 3 + 3)
        .sort((a, b) => a.x - b.x)
        .forEach((b, column) => this.homes.set(b.node.id, [column, row]));
  }

  constructor(
    private canvas: HTMLCanvasElement,
    private onSelect: (id: string | null) => void,
    private role: RoleId,
  ) {
    this.ctx = canvas.getContext('2d')!;
    // Settle on a roomy screen first. The homes on a phone follow from that.
    this.width = this.height = 1000;
    for (let i = 0; i < 500; i++) this.step();
    this.findHomes();
    this.measure();
    for (const b of this.bodies) Object.assign(b, this.places.get(b.node.id));
    this.settle();
    if (!this.calm.matches)
      for (const b of this.bodies) {
        b.x *= 0.15;
        b.y *= 0.15;
      }
    this.resize.observe(canvas);
    canvas.addEventListener('pointerdown', this.down);
    canvas.addEventListener('pointermove', this.move);
    canvas.addEventListener('pointerup', this.up);
    canvas.addEventListener('pointercancel', this.up);
    canvas.addEventListener('pointerleave', this.leave);
    canvas.addEventListener('wheel', this.wheel, { passive: false });
    this.loadPictures();
    void this.loadFont();
    this.frame = requestAnimationFrame(this.tick);
  }

  /** Namnen måste mätas med rätt typsnitt. Tills det har laddats gäller ett reservtypsnitt. */
  private async loadFont() {
    const missing = [550, 650].map((w) => `${w} 16px ${FONT}`).filter((f) => !document.fonts.check(f));
    if (!missing.length) return;
    await Promise.allSettled(missing.map((f) => document.fonts.load(f)));
    if (this.gone) return;
    this.widths.clear();
    this.places.clear();
    this.measure();
  }

  destroy() {
    this.gone = true;
    cancelAnimationFrame(this.frame);
    this.resize.disconnect();
    this.canvas.removeEventListener('pointerdown', this.down);
    this.canvas.removeEventListener('pointermove', this.move);
    this.canvas.removeEventListener('pointerup', this.up);
    this.canvas.removeEventListener('pointercancel', this.up);
    this.canvas.removeEventListener('pointerleave', this.leave);
    this.canvas.removeEventListener('wheel', this.wheel);
  }

  show(view: View) {
    const before = this.view;
    this.view = view;
    if (before.picked !== view.picked || before.papers !== view.papers) {
      const id = [...view.papers].find((paper) => !before.papers.has(paper)) ??
        [...view.picked].find((topic) => !before.picked.has(topic));
      this.confirmation = id && view.selected && !this.calm.matches ? { id, start: this.clock } : null;
    }
    if (before.selected !== view.selected || before.mode !== view.mode) this.previewId = this.hover = null;
    if (before.root !== view.root || view.mode === 'time') this.flying.clear();
    if (before.root !== view.root) {
      // What was under the pointer has moved away.
      this.hover = null;
      this.slots.clear();
      this.focus = view.root ? this.surroundings(view.root) : null;
    }
    this.lit = view.selected ? new Set([view.selected, ...NEAR.get(view.selected)!]) : null;
    if (before.root !== view.root || before.mode !== view.mode) {
      this.follow = true;
      this.age = 0;
      const root = view.root && this.byId.get(view.root);
      if (root && view.mode === 'web' && !this.calm.matches) this.ripple(root);
    }
    if (view.mode === 'time') this.columns();
    if (this.calm.matches) {
      if (view.mode === 'web') this.settle();
      else this.place(true);
    }
  }

  /** Räknar fram nätet för skärmens form utan att det syns. */
  private findPlaces() {
    const { focus, slots, aim, cam, follow, view, age } = this;
    const now = this.bodies.map(({ x, y, vx, vy, alpha }) => ({ x, y, vx, vy, alpha }));
    this.places.clear();
    this.focus = null;
    this.slots = new Map();
    this.aim = { x: 0, y: 0, k: 0.8 * this.unit };
    // The size of the text follows the camera, so it has to go along.
    this.cam = { ...this.aim };
    this.follow = true;
    this.view = { ...view, mode: 'web', root: null, hidden: new Set() };
    this.bodies.forEach((b, i) => {
      const far = 40 + 24 * Math.sqrt(i);
      Object.assign(b, { x: Math.cos(i * 2.4) * far, y: Math.sin(i * 2.4) * far, vx: 0, vy: 0 });
    });
    this.age = 0;
    for (let i = 0; i < 400; i++) {
      this.step();
      if (i % 10 === 0) this.place();
      this.cam.k = this.aim.k;
    }
    // The zoom decides how much room the names need, and the room they take decides the zoom.
    let k = Infinity;
    for (let round = 0; round < 20; round++) {
      this.place();
      k = Math.min(k, this.aim.k);
      this.aim.k = this.cam.k = k;
      if (!this.separate()) break;
    }
    for (const b of this.bodies) this.places.set(b.node.id, { x: b.x, y: b.y });
    this.placesAim = { ...this.aim };
    this.bodies.forEach((b, i) => Object.assign(b, now[i]));
    Object.assign(this, { focus, slots, aim, cam, follow, view, age });
  }

  /** Flyttar isär bilder och namn tills inget skymmer något annat. Artiklarna följer med sitt ämne. */
  private separate() {
    const boxes = this.bodies.flatMap((b) => {
      const box = this.space(b);
      return box ? [{ b, box, x: b.x, y: b.y }] : [];
    });
    let moved = false;
    for (let pass = 0; pass < 400; pass++) {
      let apart = true;
      for (const [i, p] of boxes.entries())
        for (const q of boxes.slice(i + 1)) {
          const dx = q.b.x + q.box[0] - p.b.x - p.box[0];
          const dy = q.b.y + q.box[1] - p.b.y - p.box[1];
          const ox = p.box[2] + q.box[2] - Math.abs(dx);
          const oy = p.box[3] + q.box[3] - Math.abs(dy);
          if (ox <= 0.5 || oy <= 0.5) continue;
          apart = false;
          const axis = ox < oy ? 'x' : 'y';
          const by = ox < oy ? ox * Math.sign(dx || 1) : oy * Math.sign(dy || 1);
          p.b[axis] -= by / 2;
          q.b[axis] += by / 2;
        }
      if (apart) break;
      moved = true;
      // Too tight to sort out in place: let the whole web grow a little.
      if (pass % 40 === 39)
        for (const { b } of boxes) {
          b.x *= 1.05;
          b.y *= 1.05;
        }
    }
    for (const { b, x, y } of boxes)
      if (b.node.kind === 'topic')
        for (const a of this.bodies)
          if (a.node.kind === 'article' && a.node.topics[0] === b.node.id) {
            a.x += b.x - x;
            a.y += b.y - y;
          }
    return moved;
  }

  private settle() {
    for (let i = 0; i < 600; i++) {
      this.step();
      if (i % 10 === 0) this.place(true);
    }
    this.place(true);
  }

  zoom(factor: number, at: Point = { x: this.width / 2, y: this.height / 2 }) {
    if (this.view.mode === 'time') return;
    this.follow = false;
    const k = clamp(this.aim.k * factor, 0.25 * this.unit, 4 * this.unit);
    const wx = (at.x - this.width / 2) / this.aim.k + this.aim.x;
    const wy = (at.y - this.height / 2) / this.aim.k + this.aim.y;
    this.aim = { k, x: wx - (at.x - this.width / 2) / k, y: wy - (at.y - this.height / 2) / k };
  }
  fit() {
    this.follow = true;
  }

  /** För testerna: var på skärmen en nod ligger just nu. */
  where(id: string) {
    const b = this.byId.get(id)!;
    return { ...this.toScreen(b), alpha: b.alpha, moving: Math.hypot(b.vx, b.vy) };
  }

  /** För testerna: namn som skymmer varandra kring det valda. */
  clashes() {
    return this.overlaps(this.bodies.filter((b) => this.focus?.has(b.node.id)));
  }
  private overlaps(bodies: Body[]) {
    const boxes = bodies.flatMap((b) => {
      const box = this.space(b);
      return box ? [{ id: b.node.label, x: b.x + box[0], y: b.y + box[1], w: box[2] - 5, h: box[3] - 5 }] : [];
    });
    return boxes.flatMap((a, i) =>
      boxes
        .slice(i + 1)
        .filter((b) => Math.abs(a.x - b.x) < a.w + b.w && Math.abs(a.y - b.y) < a.h + b.h)
        .map((b) => a.id + ' / ' + b.id),
    );
  }

  /** För testerna: ytan som varje ämne och dess namn tar på skärmen. */
  names() {
    return this.bodies.flatMap((b) => {
      const box = b.node.kind === 'topic' && this.space(b);
      if (!box || this.nameless()) return [];
      const p = this.toScreen({ x: b.x + box[0], y: b.y + box[1] });
      const [w, h] = [(box[2] - 6) * this.cam.k, (box[3] - 5) * this.cam.k];
      return [{ label: b.node.label, left: p.x - w, right: p.x + w, top: p.y - h, bottom: p.y + h }];
    });
  }

  // Layout

  private surroundings(root: string) {
    const from = NODE.get(root)!;
    const out = new Map([[root, 0]]);
    this.slots.clear();
    const articles = [...NEAR.get(root)!].map((id) => NODE.get(id)!).filter((n) => n.kind === 'article');
    // Neighbours with the same topic sit together. Around a topic, the newest is at the top.
    articles.sort((a, b) => a.topics[0].localeCompare(b.topics[0]) || b.year! - a.year!);
    const left = Math.ceil(articles.length / 2);
    // On a phone only the main articles are named, and a name needs more room than a dot.
    const wrapped = (n: MapNode) => this.articleLines(n).length;
    const room = (n: MapNode) =>
      !this.phone() ? (wrapped(n) > 1 ? wrapped(n) * 30 + 6 : 31) : n.main && n.topics[0] === root ? (this.width < 350 ? 118 : 92) : 30;
    const tall = (list: MapNode[]) => list.reduce((sum, n) => sum + room(n), 0);
    const halves = [articles.slice(0, left), articles.slice(left)];
    const radius = Math.max(120, Math.max(...halves.map(tall)) / 1.7);
    const [inner, bend] = this.phone() ? [75, 0.45] : [50, 0.75];
    // The name in the middle is a wide pill when it is not a topic.
    const middle = from.kind === 'topic' ? 0 : this.pill(this.byId.get(root)!).w / 2 / this.floor() + 16;
    articles.forEach((n, i) => {
      const side = i < left ? -1 : 1;
      const half = halves[i < left ? 0 : 1];
      const y = tall(half.slice(0, half.indexOf(n))) + room(n) / 2 - tall(half) / 2;
      this.slots.set(n.id, { x: side * Math.max(middle, inner + Math.sqrt(Math.max(radius ** 2 - y ** 2, 0)) * bend), y });
      out.set(n.id, 1);
    });
    for (const id of NEAR.get(root)!) {
      const { kind } = NODE.get(id)!;
      if (kind === 'topic') out.set(id, this.phone() ? 230 + Math.max(from.topics.length - 5, 0) * 30 : 230);
      if (kind === 'source') out.set(id, RINGS.source);
    }
    if (from.kind === 'topic') {
      for (const t of THREAD_NODES.filter((t) => t.topics.includes(root))) {
        out.set(t.id, RINGS.thread);
        if (!this.phone()) for (const id of t.topics) if (!out.has(id)) out.set(id, RINGS.topic);
      }
    } else for (const id of from.topics) if (!out.has(id)) out.set(id, 330);
    this.sides.clear();
    const around = [...out.keys()].filter((id) => id !== root && !this.slots.has(id));
    const topics = around.filter((id) => NODE.get(id)!.kind === 'topic');
    topics.sort((a, b) => this.byId.get(a)!.y - this.byId.get(b)!.y);
    topics.forEach((id, i) => this.sides.set(id, i < topics.length / 2 ? -1 : 1));
    for (const id of around)
      if (NODE.get(id)!.kind !== 'topic') this.sides.set(id, NODE.get(id)!.kind === 'thread' ? -1 : 1);
    return out;
  }

  private textWidth(text: string, size: number, weight: number) {
    const key = `${weight} ${Math.round(size * 2)} ${text}`;
    let w = this.widths.get(key);
    if (w === undefined) {
      this.font(size, weight);
      w = this.ctx.measureText(text).width;
      this.widths.set(key, w);
    }
    return w;
  }

  /** Ytan som noden och dess text behöver, i kartans egna mått: förskjutning, halv bredd och halv höjd. */
  private space(b: Body): [dx: number, dy: number, hw: number, hh: number] | null {
    const { k } = this.aim;
    const { kind, label } = b.node;
    if (this.view.hidden.has(kind)) return null;
    if (kind === 'article') {
      const slot = this.slots.get(b.node.id);
      if (!slot || !this.named(b)) return null;
      const size = this.textSize('small');
      const lines = this.articleLines(b.node);
      const w = Math.max(...lines.map((l) => this.textWidth(l, size, 550))) / k + 14;
      return [Math.sign(slot.x) * (w / 2), 0, w / 2 + 8, Math.max(13, (lines.length * size * 0.62) / k)];
    }
    if (kind !== 'topic') {
      const { w, h } = this.pill(b);
      return [0, 0, w / k / 2 + 7, h / k / 2 + 7];
    }
    if (this.nameless()) return [0, 0, b.r + 6, b.r + 6];
    const size = this.textSize('topic');
    const lines = this.topicLines(label);
    const text = Math.max(...lines.map((l) => this.textWidth(l, size, 650))) / k;
    const tall = (lines.length * size * 1.12 + 6) / k;
    return [0, tall / 2, Math.max(text / 2, b.r) + 6, b.r + tall / 2 + 5];
  }
  private wrap(label: string, size: number, weight: number, max: number) {
    const lines: string[] = [];
    for (const word of label.split(' ')) {
      const joined = lines.length ? lines[lines.length - 1] + ' ' + word : word;
      if (lines.length && this.textWidth(joined, size, weight) <= max) lines[lines.length - 1] = joined;
      else lines.push(word);
    }
    return lines;
  }
  private topicLines(label: string) {
    const size = this.textSize('topic');
    return this.wrap(label, size, 650, size * (this.phone() ? 7.2 : 9));
  }
  private articleLines(node: MapNode) {
    const size = this.textSize('small');
    return this.phone()
      ? this.wrap(node.label.replace(/(operations)(sjuksköt)/i, '$1- $2'), size, 550, Math.min(112, this.width / 2 - 58))
      : this.wrap(`${node.label} · ${node.year}`, size, 550, Math.max(this.width / 2 - 120 * this.unit, 130));
  }
  private named(b: Body) {
    return !this.phone() || (b.node.main && this.view.root === b.node.topics[0]);
  }

  private step() {
    const { bodies, focus } = this;
    const bands = !focus && this.phoneLabels.size > 0;
    const time = this.view.mode === 'time';
    const aspect = clamp(this.width / this.height, 0.55, 1.8);
    const ex = aspect ** (aspect < 1 ? 0.8 : 0.5);
    const ey = 1 / ex;
    this.clock += 1;
    this.age += 1;
    const flight = [...this.flying.keys()].map((b) => ({ b, vx: b.vx, vy: b.vy }));
    // Whatever still overlaps after a while is pushed harder, so nothing stays locked.
    const firm = 1 + clamp((this.age - 80) / 80, 0, 2.5);
    if (time) {
      for (const b of bodies) {
        b.vx += (b.tx - b.x) * 0.03;
        b.vy += (b.ty - b.y) * 0.03;
      }
    } else {
      const small = this.phone() && !focus;
      // The finished web is held by springs alone, so nothing gets stuck on its way home.
      const home = !focus && this.places.size > 0;
      const pushing = !home || !!(this.drag?.moved && this.drag.body);
      for (let i = 0; pushing && i < bodies.length; i++) {
        const a = bodies[i];
        for (let j = i + 1; j < bodies.length; j++) {
          const b = bodies[j];
          let dx = b.x - a.x;
          const dy = b.y - a.y;
          if (!dx && !dy) dx = 0.1;
          const d = Math.hypot(dx, dy);
          const push = (focus ? 0.12 : 0.42) / Math.max(d, 12);
          const near = Math.max(a.r + b.r + 5 - d, 0) * 0.12;
          const sum = a.charge + b.charge;
          const pa = b.charge * push + (near * b.charge) / sum;
          const pb = a.charge * push + (near * a.charge) / sum;
          // On a phone the topics hold their places, here too.
          if (!small || a.node.kind === 'article' || (!bands && a.node.kind !== 'topic')) {
            a.vx -= (dx / d) * pa;
            a.vy -= (dy / d) * pa;
          }
          if (!small || b.node.kind === 'article' || (!bands && b.node.kind !== 'topic')) {
            b.vx += (dx / d) * pb;
            b.vy += (dy / d) * pb;
          }
        }
      }
      // Pictures and labels never cover each other.
      const boxes = bodies.flatMap((b) => {
        if (!pushing || bands || (focus && !focus.has(b.node.id))) return [];
        const box = this.space(b);
        return box ? [{ b, box, fixed: this.slots.has(b.node.id) || b.node.id === this.view.root }] : [];
      });
      for (let i = 0; i < boxes.length; i++)
        for (let j = i + 1; j < boxes.length; j++) {
          const a = boxes[i];
          const b = boxes[j];
          if (a.fixed && b.fixed) continue;
          if (small && a.b.node.kind === 'topic' && b.b.node.kind === 'topic') continue;
          const dx = b.b.x + b.box[0] - a.b.x - a.box[0];
          const dy = b.b.y + b.box[1] - a.b.y - a.box[1];
          const ox = a.box[2] + b.box[2] - Math.abs(dx);
          const oy = a.box[3] + b.box[3] - Math.abs(dy);
          if (ox <= 0 || oy <= 0) continue;
          if (a.fixed || b.fixed) {
            // Leave the article names upwards or downwards, never in between them.
            const free = a.fixed ? b.b : a.b;
            free.vy += (this.sides.get(free.node.id) ?? 1) * 2.2 * firm;
            continue;
          }
          // Two on their way past each other step aside instead of blocking the road.
          const passing = focus && this.age < 140 && this.sides.get(a.b.node.id) !== this.sides.get(b.b.node.id);
          const across = passing || ox < oy;
          const push = Math.min((across ? ox : oy) * firm, 60) * 0.13 * (Math.sign(across ? dx : dy) || 1);
          const axis = across ? 'vx' : 'vy';
          if (focus && this.age > 160) {
            // Still in each other's way: ease them apart along the shortest way, whatever pulls them together.
            const short = ox < oy ? 'x' : 'y';
            const shift = Math.min(ox, oy) * 0.12 * (Math.sign(ox < oy ? dx : dy) || 1);
            a.b[short] -= shift;
            b.b[short] += shift;
          }
          // On a phone the topics hold their places and the small marks give way.
          if (!small || a.b.node.kind !== 'topic') a.b[axis] -= push;
          if (!small || b.b.node.kind !== 'topic') b.b[axis] += push;
        }
      if (small) {
        const column = this.width / 3 / PHONE_ZOOM;
        const row = (this.height - PHONE_TOP - this.phoneBottom()) / (TOPICS.length / 3 + 0.2) / PHONE_ZOOM;
        for (const b of bodies) {
          const target = this.phoneLabels.get(b.node.id);
          if (target) {
            b.vx += (target.x - b.x) * 0.05;
            b.vy += (target.y - b.y) * 0.05;
            continue;
          }
          const home = this.homes.get(b.node.id);
          if (!home) continue;
          // The middle column hangs a little lower, so it reads as a web and not as a table.
          b.vx += ((home[0] - 1) * column - b.x) * 0.05;
          const stagger = bands ? 0.025 : 0.1;
          const offset = this.nameless() ? 0 : bands ? 21 : 14;
          b.vy += ((home[1] - 2 + (home[0] === 1 ? stagger : -stagger)) * row - offset - b.y) * 0.05;
        }
      }
      for (const { a, b } of pushing ? this.links : []) {
        const kinds = a.node.kind + b.node.kind;
        const [rest, k] =
          kinds === 'articletopic' ? [58, 0.05] : kinds === 'articlethread' ? [110, 0.0035] : [180, 0.002];
        const strength = focus ? 0.0012 : k;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 1;
        const pull = ((d - rest) / d) * strength;
        const heavy = b.node.kind === 'topic' ? (small ? 0 : 0.12) : 0.3;
        // An article with a place of its own draws others closer but stays put.
        if (!this.slots.has(a.node.id) && !(bands && this.phoneLabels.has(a.node.id))) {
          a.vx += dx * pull;
          a.vy += dy * pull;
        }
        if (this.slots.has(b.node.id) || (bands && this.phoneLabels.has(b.node.id))) continue;
        b.vx -= dx * pull * heavy;
        b.vy -= dy * pull * heavy;
      }
      for (const b of bodies) {
        if (focus) {
          const ring = focus.get(b.node.id);
          const slot = this.slots.get(b.node.id);
          if (slot) {
            b.vx += (slot.x - b.x) * 0.07;
            b.vy += (slot.y - b.y) * 0.07;
            continue;
          }
          const d = Math.hypot(b.x / ex, b.y / ey) || 1;
          // The rest of the web gives way, but stays in sight at the edge.
          const goal = ring ?? Math.max(d, 620);
          const pull = ((goal - d) / d) * (ring === 0 ? 0.08 : ring === undefined ? 0.03 : 0.018);
          b.vx += b.x * pull;
          b.vy += b.y * pull;
          b.vy += (this.sides.get(b.node.id) ?? 0) * 0.5;
          if (ring === undefined) {
            b.vx -= b.x * 0.0008;
            b.vy -= b.y * 0.0008;
          }
        } else {
          const place = this.places.get(b.node.id);
          if (place) {
            // Articles come along when their topic is moved.
            const topic = b.node.kind === 'article' ? this.byId.get(b.node.topics[0]) : undefined;
            const from = topic && this.places.get(topic.node.id);
            const [dx, dy] = topic && from ? [topic.x - from.x, topic.y - from.y] : [0, 0];
            b.vx += (place.x + dx * 0.9 - b.x) * 0.03;
            b.vy += (place.y + dy * 0.9 - b.y) * 0.03;
          } else if (!bands || b.node.kind === 'article') {
            b.vx -= (b.x / ex) * 0.0028;
            b.vy -= (b.y / ey) * 0.0028;
          }
        }
        if (!this.calm.matches) {
          b.vx += Math.sin(this.clock * 0.011 + b.phase) * 0.022;
          b.vy += Math.cos(this.clock * 0.009 + b.phase * 1.3) * 0.022;
        }
      }
    }
    const held = this.drag?.moved ? this.drag.body : null;
    // What flies is not held by anything until it has slowed down.
    for (const f of flight) if (f.b !== held) Object.assign(f.b, { vx: f.vx, vy: f.vy });
    this.bounce(held);
    for (const b of bodies) {
      if (b === held) continue;
      if (this.flying.has(b)) {
        b.vx *= 0.986;
        b.vy *= 0.986;
        b.x += b.vx;
        b.y += b.vy;
        continue;
      }
      b.vx = clamp(b.vx * 0.87, -40, 40);
      b.vy = clamp(b.vy * 0.87, -40, 40);
      b.x += b.vx;
      b.y += b.vy;
    }
    for (const b of bodies) b.alpha += (this.goalAlpha(b) - b.alpha) * 0.12;
  }

  /** Halva längden på nodens raka del och dess radie. Ett ämne är runt, ett namn är en liggande kapsel. */
  private shape(b: Body): [half: number, radius: number] {
    if (b.node.kind === 'topic' || b.node.kind === 'article') return [0, b.r + 3];
    const { w, h } = this.pill(b);
    return [Math.max(w - h, 0) / 2 / this.aim.k, h / 2 / this.aim.k + 2];
  }

  /** Kastade noder studsar mot andra och mot skärmens kanter, och far sedan hem igen. */
  private bounce(held: Body | null) {
    if (!this.flying.size) return;
    const { x, y, k } = this.cam;
    const others = this.bodies.filter((b) => b.node.kind !== 'article' && b !== held && b.alpha > 0.5);
    for (const [a, left] of [...this.flying]) {
      if (left <= 0 || Math.hypot(a.vx, a.vy) < 1 || a === held) {
        this.flying.delete(a);
        continue;
      }
      this.flying.set(a, left - 1);
      const [half, radius] = this.shape(a);
      const wall = { x: this.width / 2 / k - half - radius, y: this.height / 2 / k - radius };
      for (const [axis, v, middle] of [
        ['x', 'vx', x],
        ['y', 'vy', y],
      ] as const) {
        const out = a[axis] - middle;
        if (Math.abs(out) > wall[axis] && out * a[v] > 0) a[v] *= -0.82;
      }
      for (const b of others) {
        if (a === b) continue;
        const [otherHalf, otherRadius] = this.shape(b);
        const across = b.x - a.x;
        const dx = Math.sign(across) * Math.max(Math.abs(across) - half - otherHalf, 0);
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 1;
        const speed = ((a.vx - b.vx) * dx + (a.vy - b.vy) * dy) / d;
        // Only when they are on their way into each other.
        if (d > radius + otherRadius || speed <= 0) continue;
        const push = speed * 0.92;
        a.vx -= (dx / d) * push;
        a.vy -= (dy / d) * push;
        b.vx += (dx / d) * push;
        b.vy += (dy / d) * push;
        if (!this.flying.has(b) && push > 2) this.flying.set(b, 40);
      }
    }
  }

  private goalAlpha({ node }: Body) {
    const { mode, hidden } = this.view;
    if (hidden.has(node.kind)) return 0;
    if (mode === 'time') {
      if (node.kind === 'thread' || node.kind === 'source') return 0;
      return !this.lit || this.lit.has(node.id) || node.id === this.hover ? 1 : 0.22;
    }
    if (!this.focus) return 1;
    if (!this.focus.has(node.id)) return node.kind === 'topic' ? 0.16 : 0.07;
    if (this.view.selected !== this.view.root) return this.lit!.has(node.id) ? 1 : 0.4;
    return 1;
  }

  /** Place the names between the five rows of pictures on taller phones.
   * If even one line will not fit, keep the short-screen index instead. */
  private arrangePhoneLabels() {
    this.phoneLabels.clear();
    if (!this.phone() || this.height < 720 || this.width < 360) return;
    const bands = [
      ['staff', 'infection', 'team'],
      ['patient', 'council', 'children'],
      ['apt', 'handover', 'training'],
      ['jc', 'hip', 'joint', 'pain'],
    ];
    const row = (this.height - PHONE_TOP - PHONE_BOTTOM) / 5.2;
    for (const [i, ids] of bands.entries()) {
      const widths = ids.map((id) => this.pill(this.byId.get(id)!, true).w);
      const gap = (this.width - widths.reduce((a, b) => a + b, 0)) / (ids.length + 1);
      if (gap < 5) {
        this.phoneLabels.clear();
        return;
      }
      let left = gap;
      ids.forEach((id, j) => {
        this.phoneLabels.set(id, {
          x: (left + widths[j] / 2 - this.width / 2) / PHONE_ZOOM,
          y: ((i - 1.5) * row + 7) / PHONE_ZOOM,
        });
        left += widths[j] + gap;
      });
    }
  }

  private phoneBottom() {
    return this.nameless() ? 8 : PHONE_BOTTOM;
  }
  /** När läsdelen är öppen på en telefon ryms bara bilderna. Namnen står i listan under. */
  private nameless() {
    return this.phone() && !this.focus && this.height < 470;
  }
  /** Så långt ut kameran går på egen hand. */
  private floor() {
    return this.phone() ? 0.36 : 0.55 * this.unit;
  }
  private phone() {
    return this.width < 560 * this.unit;
  }

  /** Tidsvyn: ett ämne per rad och utgivningsår i kolumner. */
  private grid() {
    const { width, height, unit } = this;
    const left = this.phone() ? 118 : 300 * unit;
    const top = this.phone() ? 98 : 92 * unit;
    const bottom = height - (this.phone() ? 54 : 62 * unit);
    return {
      left,
      top,
      row: (bottom - top) / TOPICS.length,
      column: (width - left - (this.phone() ? 6 : 14 * unit)) / this.periods().length,
    };
  }
  /** En smal skärm samlar alla äldre år i en kolumn. */
  private periods() {
    return this.phone() ? [{ label: '–2019', from: 0, to: 2019 }, ...PERIODS.slice(3)] : PERIODS;
  }
  private columns() {
    const { left, top, row, column } = this.grid();
    const k = this.unit;
    const spot = (x: number, y: number) => ({ x: (x - this.width / 2) / k, y: (y - this.height / 2) / k });
    const cells = new Map<string, Body[]>();
    for (const b of this.bodies) {
      const at = TOPICS.findIndex((t) => t.id === b.node.topics[0]);
      const y = top + row * (Math.max(at, 0) + 0.5);
      if (b.node.kind === 'article') {
        const col = this.periods().findIndex((p) => b.node.year! >= p.from && b.node.year! <= p.to);
        const key = at + ' ' + col;
        cells.set(key, [...(cells.get(key) ?? []), b]);
        continue;
      }
      const p = spot(b.node.kind === 'topic' ? (this.phone() ? 14 : 34 * k) : left, y);
      b.tx = p.x;
      b.ty = p.y;
    }
    const step = this.phone() ? 10.5 : Math.min(19 * k, column / 3.2);
    for (const [key, list] of cells) {
      const [at, col] = key.split(' ').map(Number);
      list.sort((a, b) => Number(b.node.main ?? 0) - Number(a.node.main ?? 0));
      const wide = Math.min(list.length, Math.max(2, Math.floor(column / step)));
      const rows = Math.ceil(list.length / wide);
      list.forEach((b, i) => {
        const inRow = Math.min(wide, list.length - Math.floor(i / wide) * wide);
        const p = spot(
          left + column * (col + 0.5) + ((i % wide) - (inRow - 1) / 2) * step,
          top + row * (at + 0.5) + (Math.floor(i / wide) - (rows - 1) / 2) * Math.min(step * 1.05, row / 2),
        );
        b.tx = p.x;
        b.ty = p.y;
      });
    }
  }

  // Kamera

  private measure() {
    const box = this.canvas.getBoundingClientRect();
    const before = this.width / this.height;
    this.width = Math.max(box.width, 1);
    this.height = Math.max(box.height, 1);
    this.unit = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16;
    this.arrangePhoneLabels();
    this.ratio = Math.min(devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.width * this.ratio);
    this.canvas.height = Math.round(this.height * this.ratio);
    if (!this.phone() && (!this.places.size || Math.abs(this.width / this.height / before - 1) > 0.05))
      this.findPlaces();
    if (this.phone()) this.places.clear();
    if (this.view.mode === 'time') this.columns();
    if (this.calm.matches) {
      if (this.view.mode === 'web') this.settle();
      else this.place(true);
    }
    this.canvas.toggleAttribute('data-compact', this.phone() && !this.phoneLabels.size);
    this.draw();
  }

  private place(now = false) {
    if (this.view.mode === 'time') {
      this.aim = { x: 0, y: 0, k: this.unit };
      if (now)
        for (const b of this.bodies) {
          b.x = b.tx;
          b.y = b.ty;
          b.vx = b.vy = 0;
        }
    } else if (this.follow && this.phone() && !this.focus) {
      this.aim = { x: 0, y: (this.phoneBottom() - PHONE_TOP) / 2 / PHONE_ZOOM, k: PHONE_ZOOM };
    } else if (this.follow && !this.focus && this.places.size) {
      this.aim = { ...this.placesAim };
    } else if (this.follow) {
      const inside = this.focus
        ? this.bodies.filter((b) => {
            const ring = this.focus!.get(b.node.id);
            return ring !== undefined;
          })
        : this.bodies.filter((b) => b.node.kind !== 'article');
      let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
      for (const b of inside) {
        const [dx, dy, hw, hh] = this.space(b) ?? [0, 0, b.r, b.r];
        x0 = Math.min(x0, b.x + dx - hw);
        x1 = Math.max(x1, b.x + dx + hw);
        y0 = Math.min(y0, b.y + dy - hh);
        y1 = Math.max(y1, b.y + dy + hh);
      }
      // Leave room for the buttons above and below the web.
      const small = this.phone();
      const [side, above, below] = small
        ? [6, 58, this.height < 400 ? 6 : 58]
        : [20 * this.unit, 40 * this.unit, (this.height < 560 * this.unit ? 24 : 56) * this.unit];
      const k = clamp(
        Math.min((this.width - 2 * side) / (x1 - x0), (this.height - above - below) / (y1 - y0)),
        this.floor(),
        1.5 * this.unit,
      );
      this.aim = { x: (x0 + x1) / 2, y: (y0 + y1) / 2 - (above - below) / 2 / k, k };
    }
    if (now) {
      this.cam = { ...this.aim };
      for (const b of this.bodies) b.alpha = this.goalAlpha(b);
    }
  }

  private toScreen(b: Point) {
    return {
      x: (b.x - this.cam.x) * this.cam.k + this.width / 2,
      y: (b.y - this.cam.y) * this.cam.k + this.height / 2,
    };
  }
  private toWorld(p: Point) {
    return {
      x: (p.x - this.width / 2) / this.cam.k + this.cam.x,
      y: (p.y - this.height / 2) / this.cam.k + this.cam.y,
    };
  }

  private tick = (now: number) => {
    this.frame = requestAnimationFrame(this.tick);
    const passed = Math.min(now - (this.last || now), 50);
    this.last = now;
    this.debt += passed / (1000 / 60);
    while (this.debt >= 1) {
      this.debt -= 1;
      this.step();
      if (this.calm.matches) this.place(!this.drag);
      else {
        this.place();
        for (const key of ['x', 'y', 'k'] as const) this.cam[key] += (this.aim[key] - this.cam[key]) * 0.1;
      }
      this.rings = this.rings.filter((r) => ++r.age < 45);
    }
    this.draw();
  };

  // Beröring

  private at(e: PointerEvent | WheelEvent): Point {
    const box = this.canvas.getBoundingClientRect();
    return { x: e.clientX - box.left, y: e.clientY - box.top };
  }
  private hit(p: Point, reach: number) {
    // Article names are painted last. Test the visible lines in reverse paint order.
    let best: Body | null = null;
    let least = reach;
    for (let i = this.articleTargets.length - 1; i >= 0; i--) {
      const { body, left, right, y, halfHeight } = this.articleTargets[i];
      const d = Math.hypot(Math.max(left - p.x, p.x - right, 0), Math.max(Math.abs(p.y - y) - halfHeight, 0));
      if (d === 0) return body;
      // Give fingers some room while still letting a closer dot or picture win.
      if (d < Math.min(least, reach / 2)) {
        best = body;
        least = d;
      }
    }
    // A printed name is as much a target as the picture. Do this before
    // searching for the closest dot, including when a paper is behind the text.
    const time = this.view.mode === 'time';
    for (const topic of TOPICS) {
      const b = this.byId.get(topic.id)!;
      if (b.alpha < 0.4) continue;
      const at = this.toScreen(b);
      if (time) {
        const { left, row } = this.grid();
        if (p.x < left && Math.abs(p.y - at.y) < row / 2) return b;
      } else {
        const root = topic.id === this.view.root;
        const radius = b.r * this.cam.k * (root ? 1.35 : 1);
        if (Math.hypot(p.x - at.x, p.y - at.y) <= radius) return b;
        if (this.nameless() || p.y < at.y + radius || p.y > at.y + radius + 110 * this.unit) continue;
        const size = this.textSize('topic') * (root ? 1.12 : 1);
        const lines = this.topicLines(topic.label);
        const i = Math.round(((p.y - at.y - radius) / size - 1) / 1.12);
        if (lines[i] && Math.abs(p.x - at.x) <= this.textWidth(lines[i], size, 650) / 2 + 3) return b;
      }
    }
    for (const b of this.bodies) {
      if (b.alpha < 0.08) continue;
      const s = this.toScreen(b);
      const [hw, hh] = this.extent(b);
      const d = Math.hypot(Math.max(Math.abs(s.x - p.x) - hw, 0), Math.max(Math.abs(s.y - p.y) - hh, 0));
      // Prefer what is lit when a dim node lies in the way.
      const cost = d + (b.alpha < 0.3 ? 8 : 0) + (b.node.kind === 'article' ? 0 : 0.5);
      if (cost < least) {
        least = cost;
        best = b;
      }
    }
    return best;
  }
  private extent(b: Body): [number, number] {
    if (this.view.mode === 'time' && b.node.kind === 'topic') return [14, this.grid().row / 2.4];
    if (b.node.kind === 'thread' || b.node.kind === 'source') {
      const box = this.pill(b);
      return [box.w / 2, box.h / 2];
    }
    const r = b.r * this.cam.k * 0.8;
    return [r, r];
  }
  private down = (e: PointerEvent) => {
    if (e.button) return;
    this.canvas.setPointerCapture(e.pointerId);
    const p = this.at(e);
    this.pointers.set(e.pointerId, p);
    if (this.pointers.size > 1) {
      if (this.drag) this.drag = { ...this.drag, body: null, moved: true, pinched: true };
      return;
    }
    this.trail = [];
    this.drag = { body: this.hit(p, e.pointerType === 'mouse' ? 8 : 24), start: p, moved: false, pinched: false };
  };
  private move = (e: PointerEvent) => {
    const p = this.at(e);
    const old = this.pointers.get(e.pointerId);
    if (!old || !this.drag) {
      if (e.pointerType === 'mouse') {
        this.hover = this.hit(p, 8)?.node.id ?? null;
        this.canvas.style.cursor = this.hover ? 'pointer' : this.view.mode === 'web' ? 'grab' : 'default';
      }
      return;
    }
    if (this.pointers.size === 2) {
      const other = [...this.pointers].find(([id]) => id !== e.pointerId)![1];
      const before = Math.hypot(old.x - other.x, old.y - other.y);
      const after = Math.hypot(p.x - other.x, p.y - other.y);
      this.zoom(after / Math.max(before, 1), { x: (p.x + other.x) / 2, y: (p.y + other.y) / 2 });
      this.cam = { ...this.aim };
      this.pointers.set(e.pointerId, p);
      return;
    }
    this.pointers.set(e.pointerId, p);
    if (!this.drag.moved && Math.hypot(p.x - this.drag.start.x, p.y - this.drag.start.y) < 9) return;
    this.drag.moved = true;
    const { body } = this.drag;
    if (body) {
      const w = this.toWorld(p);
      body.vx = (w.x - body.x) * 0.6;
      body.vy = (w.y - body.y) * 0.6;
      body.x = w.x;
      body.y = w.y;
      this.trail = [...this.trail.filter((t) => e.timeStamp - t.at < 90), { ...w, at: e.timeStamp }];
      this.follow = this.follow && this.view.mode === 'time';
    } else if (this.view.mode === 'web') {
      this.follow = false;
      this.aim.x -= (p.x - old.x) / this.aim.k;
      this.aim.y -= (p.y - old.y) / this.aim.k;
      this.cam.x = this.aim.x;
      this.cam.y = this.aim.y;
    }
  };
  private up = (e: PointerEvent) => {
    this.pointers.delete(e.pointerId);
    const { drag } = this;
    if (this.pointers.size || !drag) return;
    this.drag = null;
    if (e.type === 'pointercancel' || drag.pinched) return;
    if (!drag.moved) this.onSelect(drag.body?.node.id ?? null);
    else if (drag.body) {
      this.hover = null;
      this.fling(drag.body, e.timeStamp);
    }
  };
  private fling(b: Body, now: number) {
    const first = this.trail[0];
    const last = this.trail[this.trail.length - 1];
    b.vx = b.vy = 0;
    // A finger that has stopped puts the node down instead of throwing it.
    if (this.calm.matches || this.view.mode === 'time' || !first || now - last.at > 70) return;
    const steps = Math.max(last.at - first.at, 16) / (1000 / 60);
    const [vx, vy] = [(last.x - first.x) / steps, (last.y - first.y) / steps];
    const speed = Math.hypot(vx, vy);
    if (speed < 5) return;
    const slower = Math.min(1, 34 / speed);
    b.vx = vx * slower;
    b.vy = vy * slower;
    this.flying.set(b, 130);
  }
  private leave = () => {
    this.hover = null;
  };
  private wheel = (e: WheelEvent) => {
    if (this.view.mode === 'time') return;
    e.preventDefault();
    this.zoom(Math.exp(-clamp(e.deltaY, -60, 60) * (e.ctrlKey ? 0.012 : 0.004)), this.at(e));
  };
  /** En knuff utåt från det man trycker på. */
  private ripple(from: Body) {
    this.rings.push({ x: from.x, y: from.y, age: 0 });
    for (const b of this.bodies) {
      const dx = b.x - from.x;
      const dy = b.y - from.y;
      const d = Math.hypot(dx, dy);
      if (!d || d > 420) continue;
      const kick = 9 * (1 - d / 420);
      b.vx += (dx / d) * kick;
      b.vy += (dy / d) * kick;
    }
  }

  // Bild

  private loadPictures() {
    // The panel's CSS already holds the artwork. Reuse it instead of embedding it twice.
    const probe = document.createElement('span');
    probe.className = 'topic-art';
    probe.hidden = true;
    probe.append(document.createElement('span'));
    document.body.append(probe);
    const url = /url\("?(.*?)"?\)$/.exec(getComputedStyle(probe.firstElementChild!).backgroundImage)?.[1];
    probe.remove();
    if (!url) return;
    const sheet = new Image();
    sheet.onload = () => {
      const tile = sheet.width / 4;
      for (const { id } of TOPICS) {
        const at = DUEL_CARDS[id].tile;
        const size = 200;
        const picture = document.createElement('canvas');
        picture.width = picture.height = size;
        const c = picture.getContext('2d')!;
        c.imageSmoothingQuality = 'high';
        c.arc(size / 2, size / 2, size / 2, 0, 7);
        c.clip();
        const crop = tile * 0.03;
        const x = (at % 4) * tile + crop;
        const y = Math.floor(at / 4) * tile + crop;
        c.drawImage(sheet, x, y, tile - 2 * crop, tile - 2 * crop, 0, 0, size, size);
        this.pictures.set(id, picture);
      }
    };
    sheet.src = url;
  }

  private textSize(of: 'topic' | 'small') {
    const { unit, cam } = this;
    if (this.phone()) return of === 'topic' ? 12 : 11.5;
    return of === 'topic' ? clamp(17 * cam.k, 14 * unit, 21 * unit) : clamp(14.5 * cam.k, 12.5 * unit, 17 * unit);
  }
  private font(size: number, weight = 600) {
    this.ctx.font = `${weight} ${size}px ${FONT}`;
  }
  private pill(b: Body, measuring = false) {
    const size = this.textSize('small');
    const source = b.node.kind === 'source';
    // The short-screen index has the names where the web has room only for marks.
    if (this.phone() && !this.focus && !measuring && !this.phoneLabels.size) return { size, period: '', bare: true, w: source ? 20 : 26, h: 14 };
    const period = source && b.node.id !== 'jc' && !this.phone() ? '2025–2026' : '';
    const w = this.textWidth(b.node.label, size, 650) + size * (source ? 2 : 1.7);
    return { size, period, bare: false, w, h: size * (period ? 3.1 : this.phone() && !this.focus ? 1.82 : 2.1) };
  }
  private halo(text: string, x: number, y: number, color: string) {
    const { ctx } = this;
    ctx.lineJoin = 'round';
    ctx.lineWidth = 4 * this.unit;
    ctx.strokeStyle = NIGHT;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }

  private draw() {
    const { ctx, view, unit, cam } = this;
    const time = view.mode === 'time';
    ctx.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
    ctx.clearRect(0, 0, this.width, this.height);
    ctx.textBaseline = 'middle';
    if (time) this.drawGrid();

    const hold = this.drag && !this.drag.moved ? this.drag.body?.node.id : null;
    const candidate = this.previewId ?? hold ?? (!this.drag ? this.hover : null);
    const strong = candidate && !view.hidden.has(NODE.get(candidate)!.kind) ? candidate : view.selected;
    const traceId = time ? null : strong;
    if (traceId !== this.tracedId) {
      this.tracedId = traceId;
      this.trace = traceId ? traceConnections(traceId) : null;
    }
    ctx.lineCap = 'round';
    for (const { a, b, key } of this.links) {
      const direct = a.node.id === strong || b.node.id === strong;
      const lit = direct || this.trace?.edges.has(key);
      let alpha = Math.min(a.alpha, b.alpha);
      if (time) alpha *= lit && strong !== a.node.topics[0] ? 0.8 : 0;
      else if (!lit) alpha *= this.focus ? 0.32 : strong ? 0.065 : 0.16;
      else if (!direct) alpha *= 0.9;
      if (alpha < 0.015) continue;
      const p = this.toScreen(a);
      const q = this.toScreen(b);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = lit ? (direct ? GOLD : '#8be9d1') : '#b8dcd6';
      ctx.lineWidth = (lit ? 1.8 : 1.1) * unit;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(q.x, q.y);
      ctx.stroke();
    }
    if (!time && !this.calm.matches) this.drawLights(strong);
    if (this.confirmation && !this.calm.matches) {
      const { id, start } = this.confirmation;
      const t = (this.clock - start) / 35;
      const b = this.byId.get(id)!;
      if (t >= 1) this.confirmation = null;
      else {
        const p = this.toScreen(b);
        const r = time ? Math.min(this.grid().row * 0.4, 20 * unit) : b.r * cam.k * (id === view.root ? 1.35 : 1);
        ctx.globalAlpha = b.alpha * (1 - t);
        ctx.strokeStyle = GOLD;
        ctx.lineWidth = 3 * unit;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + unit * (5 + (time ? 14 : 42) * (1 - (1 - t) ** 3)), 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    for (const ring of this.rings) {
      const p = this.toScreen(ring);
      ctx.globalAlpha = 0.5 * (1 - ring.age / 45);
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 2 * unit;
      ctx.beginPath();
      ctx.arc(p.x, p.y, (34 + ring.age * 8) * cam.k, 0, 7);
      ctx.stroke();
    }
    const order = [...this.bodies].sort((a, b) => a.alpha - b.alpha || a.r - b.r);
    for (const b of order) if (b.node.kind === 'article') this.drawArticle(b, b.node.id === strong);
    for (const b of order)
      if (b.node.kind === 'thread' || b.node.kind === 'source') this.drawPill(b, b.node.id === strong);
    for (const b of order) if (b.node.kind === 'topic') this.drawTopic(b, b.node.id === strong);
    this.drawArticleLabels(strong);
    ctx.globalAlpha = 1;
  }

  /**
   * Små ljus längs linjerna. Kring det valda går de utåt. I hela nätet går ett från varje ämne, lika ofta
   * för alla, till ett annat ämne via två artiklar och det som de har gemensamt.
   */
  private drawLights(strong: string | null) {
    if (strong) {
      const from = this.byId.get(strong)!;
      let i = 0;
      for (const { a, b } of this.links)
        if (a === from || b === from) this.light([from, a === from ? b : a], ((this.clock + i++ * 37) % 130) / 95);
      return;
    }
    if (this.focus) return;
    TOPICS.forEach((t, i) => {
      const now = this.clock + i * 97;
      const route = this.route(t.id, Math.floor(now / 420));
      if (route) this.light(route, (now % 420) / 330);
    });
  }
  private route(topic: string, turn: number) {
    if (!this.routes.size) this.planRoutes();
    const routes = this.routes.get(topic)!;
    return routes[turn % routes.length];
  }
  /** Alla ämnen ska synas lika mycket, så ljusen går alltid dit det har kommit minst hittills. */
  private planRoutes() {
    const ways = new Map(TOPICS.map((t) => [t.id, new Map<string, Body[]>()]));
    for (const thread of THREAD_NODES)
      for (const from of thread.topics)
        for (const to of thread.topics) {
          const via = (id: string) =>
            [...NEAR.get(thread.id)!].find((n) => NODE.get(n)!.kind === 'article' && NEAR.get(n)!.has(id));
          const ids = [from, via(from), thread.id, via(to), to];
          if (from !== to && ids.every(Boolean)) ways.get(from)!.set(to, ids.map((id) => this.byId.get(id!)!));
        }
    const arrived = new Map(TOPICS.map((t) => [t.id, 0]));
    for (const t of TOPICS) this.routes.set(t.id, []);
    for (let turn = 0; turn < 60; turn++)
      // Those with the fewest connections choose first.
      for (const [from, goals] of [...ways].sort((a, b) => a[1].size - b[1].size)) {
        const least = Math.min(...[...goals.keys()].map((id) => arrived.get(id)!));
        const best = [...goals.keys()].filter((id) => arrived.get(id) === least);
        const to = best[turn % best.length];
        if (!to) continue;
        arrived.set(to, least + 1);
        this.routes.get(from)!.push(goals.get(to)!);
      }
  }
  private light(route: Body[], progress: number) {
    if (progress >= 1 || route.some((b) => b.alpha < 0.35)) return;
    const { ctx, unit } = this;
    const spots = route.map((b) => this.toScreen(b));
    ctx.fillStyle = '#ffeec4';
    // A short tail shows the direction.
    for (let tail = 3; tail >= 0; tail--) {
      const at = (progress - (tail * 0.028) / (route.length - 1)) * (route.length - 1);
      if (at < 0) continue;
      const i = Math.min(Math.floor(at), route.length - 2);
      const [p, q, part] = [spots[i], spots[i + 1], at - i];
      ctx.globalAlpha = Math.min(1, progress * 8, (1 - progress) * 8) * (1 - tail * 0.24);
      ctx.beginPath();
      ctx.arc(p.x + (q.x - p.x) * part, p.y + (q.y - p.y) * part, (2.9 - tail * 0.45) * unit, 0, 7);
      ctx.fill();
    }
  }

  private drawArticle(b: Body, strong: boolean) {
    if (b.alpha < 0.03) return;
    const { ctx } = this;
    const p = this.toScreen(b);
    const time = this.view.mode === 'time';
    const small = time && this.phone();
    const least = b.node.main ? 4.5 : 3;
    const chosen = this.view.papers.has(b.node.id);
    const quiet = !chosen && !time && !this.focus && !this.trace?.nodes.has(b.node.id);
    const r = small ? least : Math.max(b.r * (time ? 0.85 * this.unit : this.cam.k), least) * (quiet ? 0.74 : 1);
    ctx.globalAlpha = b.alpha * (quiet ? (this.trace ? 0.28 : 0.72) : 1);
    // A ring in the background colour keeps dots apart when they touch.
    ctx.fillStyle = NIGHT;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r + (small ? 1 : 2), 0, 7);
    ctx.fill();
    ctx.fillStyle = b.node.discussed ? DISCUSSED : PAPER;
    ctx.beginPath();
    if (b.node.discussed) {
      // Diamond: the difference does not depend on colour.
      const s = r * 1.35;
      ctx.moveTo(p.x, p.y - s);
      ctx.lineTo(p.x + s, p.y);
      ctx.lineTo(p.x, p.y + s);
      ctx.lineTo(p.x - s, p.y);
      ctx.closePath();
    } else ctx.arc(p.x, p.y, r, 0, 7);
    ctx.fill();
    // A light centre is distinct from the outer selection ring and preserves the shape.
    if (forRole(b.node, this.role)) {
      ctx.fillStyle = CREAM;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * 0.52, 0, 7);
      ctx.fill();
    }
    if (strong || chosen || b.node.id === this.view.selected) {
      ctx.strokeStyle = chosen ? GOLD : CREAM;
      ctx.lineWidth = 2.5 * this.unit;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r + (chosen ? 2 : 5) * this.unit, 0, 7);
      ctx.stroke();
    }
  }

  private drawPill(b: Body, strong: boolean) {
    if (b.alpha < 0.03) return;
    const { ctx } = this;
    const p = this.toScreen(b);
    const { size, period, bare, w, h } = this.pill(b);
    const source = b.node.kind === 'source';
    ctx.globalAlpha = b.alpha;
    ctx.beginPath();
    ctx.roundRect(p.x - w / 2, p.y - h / 2, w, h, source ? (bare ? 4 : size * 0.5) : h / 2);
    const connected = this.trace?.nodes.has(b.node.id);
    ctx.fillStyle = source ? GOLD : connected ? '#185349' : '#0b2a31';
    ctx.fill();
    ctx.strokeStyle = strong ? CREAM : source ? GOLD : connected ? '#8be9d1' : '#7fb9ae';
    ctx.lineWidth = (strong ? 2.6 : 1.4) * this.unit;
    ctx.stroke();
    if (bare) return;
    ctx.textAlign = 'center';
    ctx.fillStyle = source ? '#153c42' : '#e3f4ef';
    this.font(size, 650);
    ctx.fillText(b.node.label, p.x, p.y - (period ? size * 0.62 : 0) + size * 0.05);
    if (period) {
      this.font(size * 0.92, 500);
      ctx.fillText(period, p.x, p.y + size * 0.68);
    }
  }

  private drawTopic(b: Body, strong: boolean) {
    if (b.alpha < 0.03) return;
    const { ctx, unit } = this;
    const time = this.view.mode === 'time';
    const p = this.toScreen(b);
    const grid = this.grid();
    const root = !time && b.node.id === this.view.root;
    const r = time
      ? Math.min(grid.row * 0.4, 22 * unit, this.phone() ? 11 : 99)
      : b.r * this.cam.k * (root ? 1.35 : 1);
    ctx.globalAlpha = b.alpha;
    ctx.fillStyle = strong || root ? GOLD : this.trace?.nodes.has(b.node.id) ? '#8be9d1' : CREAM;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r + clamp(r * 0.1, 1.5, 5), 0, 7);
    ctx.fill();
    const picture = this.pictures.get(b.node.id);
    if (picture) ctx.drawImage(picture, p.x - r, p.y - r, r * 2, r * 2);
    const picked = this.view.picked.has(b.node.id);
    if (picked) {
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = (time ? 2.5 : 4.5) * unit;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r + (time ? 1 : 3) * unit, 0, 7);
      ctx.stroke();
    }
    if (picked && !time) {
      const s = Math.max(r * 0.36, 8);
      const x = p.x + r * 0.76;
      const y = p.y - r * 0.76;
      ctx.fillStyle = GOLD;
      ctx.strokeStyle = NIGHT;
      ctx.lineWidth = 1.6 * unit;
      ctx.beginPath();
      ctx.arc(x, y, s, 0, 7);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - s * 0.42, y);
      ctx.lineTo(x - s * 0.08, y + s * 0.36);
      ctx.strokeStyle = NIGHT;
      ctx.lineTo(x + s * 0.46, y - s * 0.34);
      ctx.stroke();
    }
    if (time) {
      ctx.textAlign = 'left';
      const x = p.x + r + (this.phone() ? 6 : 14 * unit);
      const max = grid.left - (this.phone() ? 30 : 92 * unit);
      let size = this.phone() ? 11 : Math.min(16 * unit, grid.row * 0.42);
      this.font(size, 650);
      const lines = this.phone() && grid.row >= 25 ? this.wrap(b.node.label, size, 650, max) : [b.node.label];
      while (lines.some((l) => ctx.measureText(l).width > max) && size > 9) this.font((size -= 0.5), 650);
      const source = !this.phone() && grid.row > 30 * unit;
      ctx.fillStyle = CREAM;
      lines.forEach((l, i) =>
        ctx.fillText(l, x, p.y + (i - (lines.length - 1) / 2) * size * 1.12 - (source ? size * 0.55 : 0)),
      );
      if (source) {
        this.font(size * 0.78, 500);
        ctx.fillStyle = '#c9dfdb';
        const from = originLabel(b.node.topic!).replace('Tema från ', '');
        ctx.fillText(from[0].toUpperCase() + from.slice(1), x, p.y + size * 0.72);
      }
      return;
    }
    if (b.alpha < 0.4 || this.nameless()) return;
    const size = this.textSize('topic') * (root ? 1.12 : 1);
    this.font(size, 650);
    ctx.textAlign = 'center';
    this.topicLines(b.node.label).forEach((line, i) =>
      this.halo(line, p.x, p.y + r + size * (1 + i * 1.12), picked ? GOLD : CREAM),
    );
  }

  private drawArticleLabels(strong: string | null) {
    const { ctx, view, unit } = this;
    this.articleTargets.length = 0;
    if (view.hidden.has('article')) return;
    const size = this.textSize('small');
    const drawLine = (body: Body, text: string, x: number, y: number, color: string) => {
      this.halo(text, x, y, color);
      if (body.alpha < 0.08) return;
      const width = this.textWidth(text, size, 550);
      const left = x - (ctx.textAlign === 'right' ? width : ctx.textAlign === 'center' ? width / 2 : 0);
      this.articleTargets.push({ body, left, right: left + width, y, halfHeight: size * 0.6 });
    };
    const show =
      view.mode === 'web'
        ? this.bodies.filter((b) => this.slots.has(b.node.id) && this.focus && this.named(b))
        : [];
    this.font(size, 550);
    for (const b of show) {
      const p = this.toScreen(b);
      const side = Math.sign(this.slots.get(b.node.id)!.x);
      ctx.globalAlpha = b.alpha;
      ctx.textAlign = side < 0 ? 'right' : 'left';
      const x = p.x + side * (b.r * this.cam.k + 9 * unit);
      const lines = this.articleLines(b.node);
      lines.forEach((line, i) =>
        drawLine(
          b,
          line,
          x,
          p.y + (i - (lines.length - 1) / 2) * size * 1.15,
          b.node.id === strong || view.papers.has(b.node.id) ? GOLD : '#e6f2ef',
        ),
      );
    }
    // One label by the pointer when nothing else names the dot.
    const id = strong && NODE.get(strong)!.kind === 'article' ? strong : null;
    const b = id && this.byId.get(id);
    if (!b || show.includes(b) || b.alpha < 0.1) return;
    const p = this.toScreen(b);
    const text = `${b.node.label} · ${b.node.year}`;
    const half = ctx.measureText(text).width / 2 + 6;
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    drawLine(b, text, clamp(p.x, half, this.width - half), p.y - 20 * unit, GOLD);
  }

  private drawGrid() {
    const { ctx, unit } = this;
    const { left, top, row, column } = this.grid();
    const small = this.phone();
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    this.periods().forEach((p, i) => {
      const x = left + column * i;
      if (i % 2) {
        ctx.fillStyle = '#ffffff0a';
        ctx.fillRect(x, top - 34 * unit, column, row * TOPICS.length + 34 * unit);
      }
      this.font(small ? 10.5 : 14 * unit, 600);
      ctx.fillStyle = '#d9ebe9';
      ctx.fillText(p.label, x + column / 2, top - 17 * unit);
    });
    const from = this.periods().findIndex((p) => p.from === 2025);
    TOPICS.forEach((t, i) => {
      const y = top + row * i;
      ctx.fillStyle = '#ffffff1c';
      ctx.fillRect(small ? 0 : 14 * unit, y, this.width - (small ? 0 : 28 * unit), 1);
      if (t.topic!.origin === 'past_jc' || t.topic!.origin === 'frontier') return;
      ctx.globalAlpha = this.byId.get(t.id)!.alpha;
      ctx.beginPath();
      const inset = Math.min(4 * unit, row * 0.12);
      ctx.roundRect(left + column * from + 3, y + inset, column * 2 - 6, row - 2 * inset, 8 * unit);
      ctx.fillStyle = '#ffda921c';
      ctx.fill();
      ctx.strokeStyle = '#ffda92a0';
      ctx.lineWidth = 1.2 * unit;
      ctx.stroke();
      ctx.globalAlpha = 1;
    });
  }
}
