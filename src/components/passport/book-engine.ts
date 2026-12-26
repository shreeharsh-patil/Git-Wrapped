import {
  boardPose,
  castShadow,
  keepLeavesInOrder,
  paperPose,
  progressForEdge,
  sampleMotion,
  shade,
  sheetShape,
  type CastShadow,
  type Motion,
  type Pose,
  type SheetShape,
} from "@/lib/page-turn";

/* Stage geometry in px. The spine sits at x = 400 on an 800px wide stage. */
export const PAGE_W = 400;
export const BOARD_W = 409;
export const FLAP_W = 270;

const LEAVES = 7;
const LAST = LEAVES - 1;
const WALL_PAGE = 2;
/** Every strip is a compositor layer, so pages that only flash past in a long jump get fewer. */
const STRIPS = 10;
const STRIPS_FANNED = 5;
/** Strips overlap so antialiasing never opens a gap between them. Whole pixels keep text crisp. */
const SEAM = 2;
const LEAF_GAP = 1.2;

const PAPER_MS = 860;
const BOARD_MS = 1040;
/** Time constant with which a held page catches up with the hand. */
const HAND_LAG_MS = 38;
/** A released page keeps going if its momentum would carry it past halfway within this time. */
const THROW_MS = 200;
const FLAP_MS = 760;
const FLAP_FOLD_MS = 420;
const PEEK_MS = 340;
const PEEK = 0.065;
const PUSH = 4;
const STAGGER_MS = 80;
const POSTCARD_CLEAR_MS = 200;
/** Entrance details on a page get this long before a hovering cursor may lift its edge. */
const PEEK_COOLDOWN_MS = 1100;

/** Invisible, but not zero: the browser does not paint layers at zero, and would do it mid-turn instead. */
const UNSEEN = "0.001";
const fade = (el: HTMLElement, opacity: number) => {
  el.style.opacity = opacity.toFixed(3);
};
/** Room for shadows and tilted corners when deciding which strips an element can show up in. */
const PAINT_MARGIN = 32;

const isBoard = (id: number) => id === 0 || id === LAST;
/** Leaves are stacked with a small gap; the order flips by itself when a leaf turns over. */
export const leafDepth = (id: number) => (LAST / 2 - id) * LEAF_GAP;
const restingAngle = (id: number, page: number) => (id < page ? 1 : 0);
const swing = (p: number) => (1 - Math.cos(Math.PI * p)) / 2;
const ramp = (n: number) => {
  const t = Math.min(1, Math.max(0, n));
  return t * t * (3 - 2 * t);
};

/** Keeps whatever is visible centred: closed cover, open spread, unfolded wall, or back cover plus poster. */
function stageOffset(cover: number, back: number, wall: number): number {
  return -200 * (1 - swing(cover)) - 20 * swing(back) - 136 * swing(wall);
}

const restTransform = (id: number, side: number) => `rotateY(${-180 * side}deg) translateZ(${leafDepth(id)}px)`;

/** Server-rendered styles for the opening page; the engine takes over from exactly this state. */
export function initialSceneTransform(page: number): string {
  return `translate3d(${stageOffset(restingAngle(0, page), restingAngle(LAST, page), 0)}px, 0, 0)`;
}
export function initialLeafTransform(id: number, page: number): string {
  return restTransform(id, restingAngle(id, page));
}

interface Track {
  value: number;
  /** Units per millisecond. */
  speed: number;
  target: number;
  motion: Motion | null;
  elapsed: number;
}

/** Shading for one side of a strip: an even tone, plus a ramp toward whichever joint is darker. */
interface StripShade {
  even: HTMLElement;
  near: HTMLElement;
  far: HTMLElement;
}

interface Strip {
  el: HTMLElement;
  front: StripShade;
  back: StripShade;
}

interface Sheet {
  el: HTMLElement;
  strips: Strip[];
}

interface Leaf extends Track {
  id: number;
  el: HTMLElement;
  faces: HTMLElement[];
  shades: HTMLElement[];
  sheet: Sheet | null;
  stale: boolean;
  shown: boolean;
}

export interface BookEngine {
  goTo: (page: number) => void;
  jumpTo: (page: number) => void;
  setWall: (open: boolean) => void;
  peek: (side: "left" | "right" | null) => void;
  /** Takes hold of the page on one side, at `x` px from the spine. False if there is nothing to take. */
  grab: (side: "left" | "right", x: number) => boolean;
  drag: (x: number) => void;
  /** Lets go. Returns the page the book will fall open at. */
  release: () => number;
  destroy: () => void;
}

function track(value: number): Track {
  return { value, speed: 0, target: value, motion: null, elapsed: 0 };
}

function steer(t: Track, to: number, durationMs: number, delayMs = 0, push = PUSH) {
  const distance = Math.abs(to - t.value);
  const duration = durationMs * Math.max(0.5, Math.sqrt(Math.min(1, distance)));
  t.target = to;
  t.motion = {
    from: t.value,
    to,
    velocity: t.speed * duration,
    push: t.speed === 0 ? push * (to - t.value) : 0,
    durationMs: duration,
  };
  // Only a leaf at rest can wait its turn; one already in the air must keep moving.
  t.elapsed = t.speed === 0 ? -delayMs : 0;
}

function advance(t: Track, dt: number) {
  if (!t.motion) return;
  t.elapsed += dt;
  if (t.elapsed < 0) return;
  const s = sampleMotion(t.motion, t.elapsed);
  t.value = s.value;
  t.speed = s.velocity / t.motion.durationMs;
  if (t.elapsed >= t.motion.durationMs) t.motion = null;
}

function div(className: string, parent?: HTMLElement): HTMLDivElement {
  const el = document.createElement("div");
  el.className = className;
  parent?.appendChild(el);
  return el;
}

/** Entrances and transitions still playing on a page. Endless ones never finish, so they do not count. */
const unfinished = (el: HTMLElement) =>
  el
    .getAnimations({ subtree: true })
    .filter((a) => a.playState !== "finished" && a.effect?.getComputedTiming().endTime !== Infinity);

const SPAN = "data-span";

/** Notes on each copied element how far it and its contents reach across the page, in page px. */
function measureSpans(source: Element, copy: Element, toPage: (clientX: number) => number): [number, number] {
  const rect = source.getBoundingClientRect();
  let lo = Infinity;
  let hi = -Infinity;
  if (rect.width > 0 || rect.height > 0) {
    const [a, b] = [toPage(rect.left), toPage(rect.right)];
    lo = Math.min(a, b);
    hi = Math.max(a, b);
  }
  if (!(source instanceof SVGElement)) {
    for (let i = 0; i < source.children.length; i++) {
      const [childLo, childHi] = measureSpans(source.children[i]!, copy.children[i]!, toPage);
      lo = Math.min(lo, childLo);
      hi = Math.max(hi, childHi);
    }
  }
  copy.setAttribute(SPAN, `${lo} ${hi}`);
  return [lo, hi];
}

/** Hides what cannot be seen through one strip. Layout stays put; the browser just has far less to paint. */
function hideOutside(el: Element, from: number, to: number) {
  const span = el.getAttribute(SPAN);
  if (span === null) return;
  el.removeAttribute(SPAN);
  const [lo, hi] = span.split(" ").map(Number) as [number, number];
  if (hi + PAINT_MARGIN < from || lo - PAINT_MARGIN > to) {
    (el as HTMLElement | SVGElement).style.visibility = "hidden";
    return;
  }
  for (const child of el.children) hideOutside(child, from, to);
}

/** A still, inert copy of a page face for the paper strips to carry. */
function snapshot(face: HTMLElement, mirrored: boolean): HTMLElement {
  const copy = face.cloneNode(true) as HTMLElement;
  const box = face.getBoundingClientRect();
  measureSpans(face, copy, (clientX) => {
    const u = (clientX - box.left) / box.width;
    return (mirrored ? 1 - u : u) * PAGE_W;
  });
  copy.removeAttribute("class");
  copy.removeAttribute("style");
  copy.querySelectorAll(".md\\:hidden").forEach((el) => el.remove());
  copy.querySelectorAll<HTMLElement>("[data-live]").forEach((el) => (el.style.visibility = "hidden"));
  copy.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
  copy.querySelectorAll("img").forEach((img) => {
    img.decoding = "sync";
    img.loading = "eager";
  });
  return copy;
}

function buildSide(
  strip: HTMLElement,
  source: HTMLElement,
  index: number,
  count: number,
  side: "front" | "back",
): StripShade {
  const outer = index === count - 1;
  const stripW = PAGE_W / count;
  const width = stripW + (outer ? 0 : SEAM);
  const face = div(`sheet-face sheet-face-${side}${outer ? " sheet-face-outer" : ""}`, strip);
  face.style.width = `${width}px`;

  const content = source.cloneNode(true) as HTMLElement;
  content.className = "sheet-content";
  content.style.width = `${PAGE_W}px`;
  const start = side === "front" ? index * stripW : PAGE_W - index * stripW - width;
  content.style.left = `${-start}px`;
  // Stickers may stick out past the fore-edge, and the outermost strip carries them.
  hideOutside(content, outer && side === "back" ? -Infinity : start, outer && side === "front" ? Infinity : start + width);
  face.appendChild(content);

  return {
    even: div("sheet-shade sheet-shade-even", face),
    near: div("sheet-shade sheet-shade-near", face),
    far: div("sheet-shade sheet-shade-far", face),
  };
}

function paintShade(layers: StripShade, near: number, far: number) {
  const even = Math.min(near, far);
  // Layers multiply, so the ramp only has to make up the light the even tone lets through.
  const extra = 1 - (1 - Math.max(near, far)) / (1 - even);
  fade(layers.even, even);
  fade(layers.near, near > far ? extra : 0);
  fade(layers.far, far > near ? extra : 0);
}

function buildSheet(leaf: Leaf, count: number): Sheet {
  // The copy shows everything in its final place, so it has to be measured there too.
  for (const animation of unfinished(leaf.el)) animation.finish();
  const el = div("sheet");
  el.style.setProperty("--strip", `${PAGE_W / count}px`);
  el.setAttribute("aria-hidden", "true");
  el.inert = true;
  // A face pointing away from the reader measures back to front.
  const turned = Math.round(leaf.value) === 1;
  const front = snapshot(leaf.faces[0]!, turned);
  const back = snapshot(leaf.faces[1]!, !turned);
  const strips = Array.from({ length: count }, (_, i): Strip => {
    const strip = div("sheet-strip", el);
    return {
      el: strip,
      front: buildSide(strip, front, i, count, "front"),
      back: buildSide(strip, back, i, count, "back"),
    };
  });
  return { el, strips };
}

/**
 * Drives every moving part of the desktop book from one clock. React renders the pages and
 * tells the engine where to go; the engine owns transforms and shading from then on.
 *
 * Covers and the wall flap are stiff board and rotate as they are. Paper leaves swap to a
 * strip-built copy while they are off the table, so they can bend, and swap back at rest.
 */
export function createBookEngine(
  scene: HTMLElement,
  options: {
    page: number;
    onSettle: (page: number) => void;
    /** The closing back cover has swung clear of the right-hand side of the desk. */
    onDeskClear: () => void;
  },
): BookEngine {
  const part = (name: string) => scene.querySelector<HTMLElement>(`[data-book="${name}"]`)!;
  const body = part("body");
  const flapEl = part("flap");
  const flapShades = [...flapEl.querySelectorAll<HTMLElement>("[data-shade]")];
  const flapShadow = part("flap-shadow");
  const flapDeskShadow = part("flap-desk-shadow");
  const deskShadow = part("desk-shadow");
  const pocket = part("pocket");
  const gutter = part("gutter");
  const spine = part("spine");
  const castLeft = part("cast-left");
  const castRight = part("cast-right");
  const edgesLeft = part("edges-left");
  const edgesRight = part("edges-right");

  const leaves: Leaf[] = Array.from({ length: LEAVES }, (_, id) => {
    const el = scene.querySelector<HTMLElement>(`[data-leaf="${id}"]`)!;
    return {
      ...track(restingAngle(id, options.page)),
      id,
      el,
      faces: [...el.querySelectorAll<HTMLElement>(":scope > .book-face")],
      shades: [...el.querySelectorAll<HTMLElement>(":scope > .book-face > [data-shade]")],
      sheet: null,
      stale: true,
      shown: false,
    };
  });
  const flap = track(0);

  let page = options.page;
  let settled = true;
  let fanned = false;
  let deskClear = options.page === LEAVES;
  let frame = 0;
  let last = 0;
  let idle = 0;
  let peekAfter = 0;
  let held: { leaf: Leaf; from: number; aim: number; freeAt: number } | null = null;

  const stageVisible = () => scene.offsetParent !== null;
  const animated = () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches && stageVisible();

  /* ---- paper copies ---- */

  const placeStrips = (leaf: Leaf, sheet: Sheet, shape: SheetShape) => {
    const depth = leafDepth(leaf.id);
    sheet.strips.forEach((strip, i) => {
      const deg = (-shape.angle[i]! * 180) / Math.PI;
      strip.el.style.transform =
        `translate3d(${shape.x[i]!.toFixed(2)}px, 0, ${shape.z[i]!.toFixed(2)}px) rotateY(${deg.toFixed(3)}deg) translateZ(${depth}px)`;
      const near = shape.joint[i]!;
      const far = shape.joint[i + 1]!;
      paintShade(strip.front, shade(near, "front"), shade(far, "front"));
      paintShade(strip.back, shade(near, "back"), shade(far, "back"));
    });
  };

  const dropSheet = (leaf: Leaf) => {
    leaf.sheet?.el.remove();
    leaf.sheet = null;
    leaf.stale = true;
  };
  const prepareSheet = (leaf: Leaf, count: number): Sheet => {
    if (!leaf.sheet || (leaf.stale && !leaf.shown)) {
      dropSheet(leaf);
      leaf.sheet = buildSheet(leaf, count);
      leaf.stale = false;
      const rest = Math.round(leaf.value);
      placeStrips(leaf, leaf.sheet, sheetShape({ root: rest, tip: rest }, PAGE_W, count));
      body.appendChild(leaf.sheet.el);
    }
    return leaf.sheet;
  };
  const showSheet = (leaf: Leaf, visible: boolean) => {
    if (leaf.shown === visible) return;
    leaf.shown = visible;
    leaf.sheet?.el.classList.toggle("sheet-visible", visible);
    // Opacity, not visibility: the real page must stay clickable under a lifted corner.
    for (const face of leaf.faces) face.style.opacity = visible ? UNSEEN : "";
  };

  /** Copies the two leaves that can turn next while nothing is happening, one per idle slot. */
  const prepareSheets = () => {
    window.clearTimeout(idle);
    idle = window.setTimeout(() => {
      if (!settled || !animated()) return;
      for (const leaf of leaves) {
        if (isBoard(leaf.id) || leaf.shown) continue;
        if (leaf.id !== page && leaf.id !== page - 1) {
          if (leaf.sheet) dropSheet(leaf);
        } else if (leaf.stale || leaf.sheet?.strips.length !== STRIPS) {
          // Copying a page is work, and would cut its entrance short. Look again once it has played.
          if (unfinished(leaf.el).length > 0) {
            prepareSheets();
            return;
          }
          dropSheet(leaf);
          prepareSheet(leaf, STRIPS);
          prepareSheets();
          return;
        }
      }
    }, 180);
  };

  const observer = new MutationObserver((records) => {
    for (const record of records) {
      const target = record.target as HTMLElement;
      if (target.nodeType === Node.ELEMENT_NODE && target.closest("[data-live]")) continue;
      // The engine itself restyles the leaf and its faces; only what is printed on them matters.
      const leaf = leaves.find((l) => !isBoard(l.id) && l.el !== target && l.el.contains(target));
      if (leaf && (record.attributeName === "data-arrived" || !leaf.faces.includes(target))) leaf.stale = true;
    }
    if (leaves.some((leaf) => leaf.stale)) prepareSheets();
  });
  for (const leaf of leaves) {
    if (!isBoard(leaf.id)) {
      observer.observe(leaf.el, { subtree: true, childList: true, attributes: true, characterData: true });
    }
  }

  /* ---- drawing ---- */

  const drawBoard = (leaf: Leaf, angle: number): CastShadow => {
    const rad = Math.PI * angle;
    const lying = angle < 5e-4 ? "right" : angle > 1 - 5e-4 ? "left" : "";
    if (leaf.el.dataset.lying !== lying) leaf.el.dataset.lying = lying;
    leaf.el.style.transform = `rotateY(${(-180 * angle).toFixed(3)}deg) translateZ(${leafDepth(leaf.id)}px)`;
    fade(leaf.shades[0]!, shade(rad, "front"));
    fade(leaf.shades[1]!, shade(rad, "back"));
    return castShadow({ x: [0, BOARD_W * Math.cos(rad)], z: [0, BOARD_W * Math.sin(rad)] }, BOARD_W);
  };

  const drawPaper = (leaf: Leaf, pose: Pose): CastShadow => {
    const sheet = prepareSheet(leaf, fanned ? STRIPS_FANNED : STRIPS);
    showSheet(leaf, true);
    const shape = sheetShape(pose, PAGE_W, sheet.strips.length);
    placeStrips(leaf, sheet, shape);
    // The real page waits, unseen, on the side it is heading for, so it is painted by the time it lands.
    leaf.el.style.transform = restTransform(leaf.id, Math.round(leaf.target));
    return castShadow(shape, PAGE_W);
  };

  const draw = () => {
    const targets = leaves.map((leaf) => leaf.target);
    const poses = keepLeavesInOrder(
      leaves.map((leaf) => (isBoard(leaf.id) ? boardPose(leaf.value) : paperPose(leaf.value, leaf.speed * PAPER_MS))),
      targets,
    );

    const cast: CastShadow = { left: 0, right: 0, opacity: 0 };
    const angles = poses.map((pose, id) => {
      if (!isBoard(id)) return (pose.root + pose.tip) / 2;
      return targets[id]! < 0.5 ? Math.max(pose.root, pose.tip) : Math.min(pose.root, pose.tip);
    });

    let topRight = LAST;
    let topLeft = 0;
    for (const leaf of leaves) {
      const pose = poses[leaf.id]!;
      const rest = Math.round(leaf.target);
      const flat = !leaf.motion && held?.leaf !== leaf && leaf.target === rest && Math.abs(pose.root - rest) + Math.abs(pose.tip - rest) < 1e-3;

      let shadow: CastShadow | null = null;
      if (isBoard(leaf.id)) {
        shadow = drawBoard(leaf, angles[leaf.id]!);
      } else if (flat || pose.root + pose.tip < 1e-3 || pose.root + pose.tip > 2 - 1e-3) {
        showSheet(leaf, false);
        leaf.el.style.transform = restTransform(leaf.id, Math.round(pose.root));
      } else {
        shadow = drawPaper(leaf, pose);
      }

      if (shadow && shadow.opacity > 0.004) {
        cast.left = Math.max(cast.left, shadow.left);
        cast.right = Math.max(cast.right, shadow.right);
        cast.opacity = Math.max(cast.opacity, shadow.opacity);
      } else if (Math.round(pose.root) === 0) {
        topRight = Math.min(topRight, leaf.id);
      } else {
        topLeft = Math.max(topLeft, leaf.id);
      }
    }

    // Shadows lie directly on whichever page is on top of each stack.
    const cover = angles[0]!;
    const back = angles[LAST]!;
    castRight.style.transform = `translateZ(${leafDepth(topRight) + LEAF_GAP / 2}px)`;
    castLeft.style.transform = `translateZ(${-leafDepth(topLeft) + LEAF_GAP / 2}px)`;
    fade(castRight, back > 0.02 ? 0 : cast.opacity * ramp(cast.right / (PAGE_W / 2)));
    fade(castLeft, cover < 0.98 ? 0 : cast.opacity * ramp(cast.left / (PAGE_W / 2)));
    (castRight.firstElementChild as HTMLElement).style.transform = `scaleX(${(cast.right / PAGE_W).toFixed(4)})`;
    (castLeft.firstElementChild as HTMLElement).style.transform = `scaleX(${(cast.left / PAGE_W).toFixed(4)})`;

    // Page edges showing past the top sheet: one sliver per leaf that has actually landed.
    let landed = 0;
    let waiting = 0;
    for (let i = 1; i < LAST; i++) {
      landed += ramp(2 * angles[i]! - 1);
      waiting += ramp(1 - 2 * angles[i]!);
    }
    // No edges beside a board that is itself still in the air.
    landed *= ramp((cover - 0.9) / 0.1);
    waiting *= ramp(1 - back / 0.1);
    const inner = LAST - 1;
    (edgesLeft.firstElementChild as HTMLElement).style.transform = `translateX(${(100 * (1 - landed / inner)).toFixed(2)}%)`;
    (edgesRight.firstElementChild as HTMLElement).style.transform = `translateX(${(-100 * (1 - waiting / inner)).toFixed(2)}%)`;
    fade(gutter, 0.42 * ramp((cover - 0.96) / 0.04) * ramp(1 - back / 0.04));

    spine.style.transform = `translateZ(-4.4px) scaleX(${(swing(cover) * (1 - swing(back))).toFixed(3)})`;

    // The postcard is tucked behind the back cover, so it leaves with it.
    pocket.style.transform = `rotateY(${(-180 * back).toFixed(3)}deg)`;

    drawFlap();

    const reachLeft = Math.max(0, -Math.cos(Math.PI * cover));
    const reachRight = Math.max(0, Math.cos(Math.PI * back));
    const center = ((reachRight - reachLeft) / 2) * BOARD_W;
    deskShadow.style.transform = `translate3d(${center.toFixed(2)}px, 0, 0) scaleX(${((reachLeft + reachRight) / 2).toFixed(4)})`;
    scene.style.transform = `translate3d(${stageOffset(cover, back, flap.value).toFixed(2)}px, 0, 0)`;
  };

  const drawFlap = () => {
    const out = flap.value > 0.0005;
    const state = out ? "out" : "folded";
    if (scene.dataset.wall !== state) scene.dataset.wall = state;
    if (!out) return;
    const rad = Math.PI * Math.min(1, Math.max(0, flap.value));
    const depth = leafDepth(WALL_PAGE) + LEAF_GAP / 2;
    flapEl.style.transform = `translateZ(${depth}px) rotateY(${((rad * 180) / Math.PI).toFixed(3)}deg)`;
    // The flap hinges on the far edge, so it catches the light the opposite way round.
    fade(flapShades[0]!, shade(Math.PI - rad, "back"));
    fade(flapShades[1]!, shade(Math.PI - rad, "front"));
    const s = castShadow({ x: [0, FLAP_W * Math.cos(rad)], z: [0, FLAP_W * Math.sin(rad)] }, FLAP_W);
    fade(flapShadow, s.opacity);
    flapShadow.style.transform = `translateZ(${leafDepth(WALL_PAGE) + LEAF_GAP / 4}px) scaleX(${(s.right / FLAP_W).toFixed(4)})`;
    flapDeskShadow.style.transform = `scaleX(${Math.max(0, -Math.cos(rad)).toFixed(4)})`;
  };

  /* ---- clock ---- */

  const tick = (now: number) => {
    // A slow frame holds the animation back rather than making it skip ahead.
    const dt = last === 0 ? 0 : Math.min(32, now - last);
    last = now;
    for (const leaf of leaves) advance(leaf, dt);
    if (held && dt > 0 && now >= held.freeAt && flap.value < 0.05) {
      const before = held.leaf.value;
      held.leaf.value += (held.aim - before) * (1 - Math.exp(-dt / HAND_LAG_MS));
      held.leaf.speed += ((held.leaf.value - before) / dt - held.leaf.speed) * 0.35;
    }
    advance(flap, dt);
    draw();

    const clear = page === LEAVES && leaves[LAST]!.value > 0.54;
    if (clear && !deskClear) options.onDeskClear();
    deskClear = clear;

    const turning = leaves.some((leaf) => leaf.motion);
    if (!turning && !held && !settled) {
      settled = true;
      peekAfter = now + PEEK_COOLDOWN_MS;
      options.onSettle(page);
      prepareSheets();
    }
    frame = turning || held || flap.motion ? requestAnimationFrame(tick) : 0;
  };
  const run = () => {
    if (frame) return;
    last = 0;
    frame = requestAnimationFrame(tick);
  };

  const jumpTo = (next: number) => {
    page = next;
    held = null;
    deskClear = false;
    for (const leaf of leaves) Object.assign(leaf, track(restingAngle(leaf.id, next)));
    if (next !== WALL_PAGE) Object.assign(flap, track(0));
    settled = false;
    run();
  };

  const grab = (side: "left" | "right", x: number) => {
    const leaf = leaves[side === "right" ? page : page - 1];
    if (!leaf || !settled || !animated()) return false;
    // A postcard on the page has to be lifted off first; the flap folds itself (see tick).
    const freeAt = page === 5 && side === "right" ? performance.now() + POSTCARD_CLEAR_MS : 0;
    held = { leaf, from: Math.max(60, Math.abs(x)), aim: leaf.value, freeAt };
    leaf.motion = null;
    leaf.speed = 0;
    settled = false;
    fanned = false;
    drag(x);
    run();
    return true;
  };

  const drag = (x: number) => {
    if (!held) return;
    // The point under the hand stays under it, wherever on the page it was taken.
    const width = isBoard(held.leaf.id) ? BOARD_W : PAGE_W;
    const edge = Math.max(-width, Math.min(width, (x / held.from) * width));
    held.aim = progressForEdge(edge, width, isBoard(held.leaf.id) ? boardPose : (p) => paperPose(p, 0));
  };

  const release = () => {
    if (!held) return page;
    const { leaf } = held;
    held = null;
    const turned = leaf.value + leaf.speed * THROW_MS > 0.5;
    const next = turned ? leaf.id + 1 : leaf.id;
    // Staying put is handled here; an actual change of page comes back through goTo.
    if (next === page) {
      steer(leaf, restingAngle(leaf.id, page), PAPER_MS);
      run();
    }
    return next;
  };

  const goTo = (next: number) => {
    if (next === page) return;
    if (!animated()) {
      jumpTo(next);
      return;
    }
    // A key or button pressed mid-drag takes the page out of the hand.
    held = null;
    const forward = next > page;
    // Whatever lies loose on the spread has to be put away before a page can move over it.
    let wait = 0;
    const inHand = leaves.some((leaf) => leaf.value > 0.1 && leaf.value < 0.9);
    if (inHand) {
      // Already lifted clear of everything.
    } else if (flap.target > 0 || flap.value > 0.05) {
      steer(flap, 0, FLAP_FOLD_MS);
      wait = flap.motion!.durationMs * 0.82;
    } else if (page === 5) {
      wait = POSTCARD_CLEAR_MS;
    }
    fanned = Math.abs(next - page) > 2;
    page = next;
    settled = false;

    const order = forward ? leaves : [...leaves].reverse();
    let queued = 0;
    for (const leaf of order) {
      const target = restingAngle(leaf.id, next);
      if (leaf.target === target) continue;
      if (Math.round(leaf.target) === target) {
        steer(leaf, target, PEEK_MS * 2);
        continue;
      }
      steer(leaf, target, isBoard(leaf.id) ? BOARD_MS : PAPER_MS, wait + queued * STAGGER_MS);
      queued += 1;
    }
    run();
  };

  const setWall = (open: boolean) => {
    const target = open && page === WALL_PAGE ? 1 : 0;
    if (flap.target === target) return;
    if (animated()) steer(flap, target, target ? FLAP_MS : FLAP_FOLD_MS);
    else Object.assign(flap, track(target));
    run();
  };

  const peek = (side: "left" | "right" | null) => {
    if (!settled || !animated()) return;
    let changed = false;
    for (const leaf of leaves) {
      const rest = restingAngle(leaf.id, page);
      const lifted =
        performance.now() > peekAfter &&
        ((side === "right" && leaf.id === page && flap.target === 0) || (side === "left" && leaf.id === page - 1));
      const target = lifted ? Math.abs(rest - (isBoard(leaf.id) ? PEEK * 0.6 : PEEK)) : rest;
      if (leaf.target === target) continue;
      steer(leaf, target, PEEK_MS * 2);
      changed = true;
    }
    if (changed) run();
  };

  draw();
  prepareSheets();

  return {
    goTo,
    jumpTo,
    setWall,
    peek,
    grab,
    drag,
    release,
    destroy: () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(idle);
      observer.disconnect();
      for (const leaf of leaves) {
        showSheet(leaf, false);
        dropSheet(leaf);
      }
    },
  };
}
