import {
  type AnimationPlaybackControls,
  animate,
  frame,
  type MotionValue,
  motionValue,
} from "motion/react";
import type { GalleryItem } from "@/server/gallery";

const previews = new Map<number, GalleryItem>();

/** Remembers items the page already shows, so the quick-view modal can open without a fetch. */
export function rememberItems(...items: (GalleryItem | null | undefined)[]) {
  for (const item of items) if (item) previews.set(item.id, item);
}

export function getPreview(id: number) {
  return previews.get(id) ?? null;
}

/** Media query of the desktop dialog; only the dialog morphs. */
export const DESKTOP_QUERY = "(min-width: 48rem)";

/** True if the browser can morph the card and the user permits motion. */
export function canMorph() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia(DESKTOP_QUERY).matches &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/*
 * Card <-> dialog morph.
 *
 * A proxy layer flies between the card and the dialog panel: a surface (the
 * box that becomes the panel) and the image. The titles do not fly: the card
 * title stays in place, and the panel title fades in with the other text of
 * the panel. Each edge is its own
 * critically damped spring, so a close during the opening (or a scroll during
 * the closing) re-targets the springs from where they are, at the speed they
 * have. Nothing jumps and nothing waits for the animation to end.
 *
 * One progress value `p` (0 = card, 1 = panel) runs on the same spring and
 * drives the corners and the shadow (the lift), so these follow the geometry
 * on the way in and on the way out.
 */

const SPRING = { type: "spring", bounce: 0, visualDuration: 0.5 } as const;

/** The shadow of the panel (see DesktopDialog); the lift grows it from zero. */
const SHADOW = { y: 24, blur: 64, alpha: 0.25 };

type Rect = { x: number; y: number; w: number; h: number };
type Corners = [number, number, number, number];

/** Where the parts are at one end of the flight. */
type Ends = {
  box: Rect;
  boxRadius: number;
  image: Rect;
  imageRadius: Corners;
  imageScale: number;
};

type RectValues = Record<keyof Rect, MotionValue<number>>;

type Flight = {
  card: HTMLElement;
  cardImagePart: HTMLElement | null;
  panel: HTMLElement | null;
  cardEnds: Ends;
  panelEnds: Ends | null;
  layer: HTMLDivElement;
  box: HTMLDivElement;
  image: HTMLDivElement;
  cardImage: HTMLImageElement;
  values: { box: RectValues; image: RectValues };
  p: MotionValue<number>;
  controls: AnimationPlaybackControls[];
  direction: "open" | "close";
  stopScroll: () => void;
  /** How far the page has scrolled under the closing flight. */
  scrolled: { x: number; y: number };
  landed: boolean;
};

let flight: Flight | null = null;

/** True while a card flies into the dialog. */
export function isMorphing() {
  return flight?.direction === "open";
}

function rectOf(element: Element): Rect {
  const r = element.getBoundingClientRect();
  return { x: r.left, y: r.top, w: r.width, h: r.height };
}

function imagePart(root: HTMLElement) {
  // The card can be the image itself (the hero slots).
  if (root.hasAttribute("data-morph-image")) return root;
  return (
    root.querySelector<HTMLElement>("[data-morph-image]") ??
    root.querySelector<HTMLElement>("img")
  );
}

function measure(root: HTMLElement): Ends | null {
  const image = imagePart(root);
  if (!image) return null;
  const isCard = root.hasAttribute("data-gallery-item");
  const imageStyle = getComputedStyle(image);
  const imageRect = rectOf(image);
  // A pill has a radius of 9999px; the browser draws at most half the short
  // side. Mixing from 9999 would keep the corners round until the end.
  const radius = (value: string, rect: Rect) =>
    Math.min(Number.parseFloat(value) || 0, rect.w / 2, rect.h / 2);
  const boxRect = isCard ? imageRect : rectOf(root);
  const img =
    image instanceof HTMLImageElement ? image : image.querySelector("img");
  // The card image grows a little on hover; the flight starts at that size.
  const matrix = img
    ? new DOMMatrixReadOnly(getComputedStyle(img).transform)
    : null;
  return {
    // On a card, the surface starts as the image frame: it grows out of the
    // image, so no empty surface shows under it.
    box: boxRect,
    boxRadius: radius(
      getComputedStyle(isCard ? image : root).borderTopLeftRadius,
      boxRect,
    ),
    image: imageRect,
    imageRadius: [
      radius(imageStyle.borderTopLeftRadius, imageRect),
      radius(imageStyle.borderTopRightRadius, imageRect),
      radius(imageStyle.borderBottomRightRadius, imageRect),
      radius(imageStyle.borderBottomLeftRadius, imageRect),
    ],
    imageScale: matrix?.a || 1,
  };
}

function proxyImage(src: string) {
  const img = document.createElement("img");
  img.src = src;
  img.alt = "";
  Object.assign(img.style, {
    position: "absolute",
    inset: "0",
    width: "100%",
    height: "100%",
    objectFit: "cover",
  });
  return img;
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** 0 before `start`, 1 after `end`, linear between. */
const ramp = (p: number, start: number, end: number) =>
  Math.min(1, Math.max(0, (p - start) / (end - start)));

function rectValues(rect: Rect): RectValues {
  return {
    x: motionValue(rect.x),
    y: motionValue(rect.y),
    w: motionValue(rect.w),
    h: motionValue(rect.h),
  };
}

function createFlight(
  card: HTMLElement,
  cardEnds: Ends,
  start: Ends,
  p: number,
) {
  const layer = document.createElement("div");
  layer.setAttribute("aria-hidden", "true");
  Object.assign(layer.style, {
    position: "fixed",
    inset: "0",
    zIndex: "50",
    pointerEvents: "none",
    overflow: "hidden",
  });

  const box = document.createElement("div");
  const image = document.createElement("div");
  for (const element of [box, image]) {
    Object.assign(element.style, {
      position: "absolute",
      top: "0",
      left: "0",
      overflow: "hidden",
      willChange: "transform, width, height",
    });
  }
  box.style.background = "var(--color-cream)";
  image.style.background = "var(--color-sand)";

  const sourceImg =
    imagePart(card)?.querySelector("img") ?? card.querySelector("img");
  const cardImage = proxyImage(sourceImg?.currentSrc || sourceImg?.src || "");
  if (sourceImg) cardImage.style.filter = getComputedStyle(sourceImg).filter;
  image.append(cardImage);

  layer.append(box, image);
  document.body.append(layer);

  const next: Flight = {
    card,
    cardImagePart: imagePart(card),
    panel: null,
    cardEnds,
    panelEnds: null,
    layer,
    box,
    image,
    cardImage,
    values: {
      box: rectValues(start.box),
      image: rectValues(start.image),
    },
    p: motionValue(p),
    controls: [],
    direction: "open",
    stopScroll: () => {},
    scrolled: { x: 0, y: 0 },
    landed: false,
  };

  const draw = () => render(next);
  const schedule = () => frame.render(draw);
  for (const group of Object.values(next.values)) {
    for (const value of Object.values(group)) value.on("change", schedule);
  }
  next.p.on("change", schedule);
  draw();
  return next;
}

/** Adds the panel end and its (larger) image. */
function attachPanel(f: Flight, panel: HTMLElement, ends: Ends) {
  f.panel = panel;
  f.panelEnds = ends;
  // The image of this item: the old one can still be in its exit.
  const img = imagePart(panel)?.querySelector<HTMLImageElement>(
    `img[data-morph-item="${panel.dataset.morphItem}"]`,
  );
  const src = img?.currentSrc || img?.src;
  if (src && !f.image.querySelector("[data-panel-image]")) {
    const panelImage = proxyImage(src);
    panelImage.dataset.panelImage = "";
    f.image.append(panelImage);
  }
  render(f);
}

function render(f: Flight) {
  // A frame that was scheduled before the landing must not draw (or re-attach
  // the layer) again.
  if (f.landed) return;
  const p = f.p.get();
  const card = f.cardEnds;
  const panel = f.panelEnds ?? card;
  const { box, image } = f.values;

  place(f.box, box);
  place(f.image, image);

  // The surface starts under the image, then lifts: its shadow grows with p.
  f.box.style.borderRadius = `${mix(card.boxRadius, panel.boxRadius, p)}px`;
  f.box.style.boxShadow = `0 ${SHADOW.y * p}px ${SHADOW.blur * p}px rgb(19 53 44 / ${SHADOW.alpha * p})`;

  f.image.style.borderRadius = card.imageRadius
    .map((r, i) => `${mix(r, panel.imageRadius[i], p)}px`)
    .join(" ");
  f.cardImage.style.transform = `scale(${mix(card.imageScale, 1, p)})`;

  // The panel frame rides on the surface: its top left corner follows the
  // surface, and the clip cuts it to the surface size. Inside that frame, the
  // text rides on the right edge of the image, so it slides out from behind
  // the image while the surface grows. All of this is local to the surface,
  // so a card in any column gives the same motion; the panel frame no longer
  // cuts the text when the surface goes outside the final dialog.
  // `translate`, not `transform`: motion writes the transform (scale).
  if (f.panel && f.panelEnds) {
    const edge = f.panelEnds.box;
    const end = f.panelEnds.image;
    const x = box.x.get();
    const y = box.y.get();
    f.panel.style.translate = `${x - edge.x}px ${y - edge.y}px`;
    const dx = image.x.get() + image.w.get() - x - (end.x + end.w - edge.x);
    const text = f.panel.querySelector<HTMLElement>("[data-morph-text]");
    if (text) text.style.transform = `translateX(${dx}px)`;
    const inset = [0, edge.w - box.w.get(), edge.h - box.h.get(), 0].map(
      (v) => `${Math.max(0, v)}px`,
    );
    f.panel.style.clipPath = `inset(${inset.join(" ")} round ${f.box.style.borderRadius})`;
    f.panel.style.setProperty("--morph-fade", String(ramp(p, 0.1, 0.5)));
  }

  // The dialog unmounts during the closing and takes the layer with it.
  if (!f.layer.isConnected) {
    f.layer.style.zIndex = "50";
    document.body.append(f.layer);
  }
}

function place(element: HTMLElement, values: RectValues) {
  element.style.transform = `translate(${values.x.get()}px, ${values.y.get()}px)`;
  element.style.width = `${values.w.get()}px`;
  element.style.height = `${values.h.get()}px`;
}

/** Springs every value from where it is now to `ends`. */
function flyTo(f: Flight, ends: Ends, p: number) {
  for (const control of f.controls) control.stop();
  const targets: [RectValues, Rect][] = [
    [f.values.box, ends.box],
    [f.values.image, ends.image],
  ];
  const controls: AnimationPlaybackControls[] = [animate(f.p, p, SPRING)];
  for (const [values, rect] of targets) {
    for (const key of ["x", "y", "w", "h"] as const) {
      controls.push(animate(values[key], rect[key], SPRING));
    }
  }
  f.controls = controls;
  Promise.all(controls.map((control) => control.finished)).then(() => {
    // A newer target has taken over.
    if (f.controls === controls) land(f);
  });
}

function hideCard(f: Flight, hidden: boolean) {
  if (f.cardImagePart === held?.part) held = null;
  if (f.cardImagePart) {
    f.cardImagePart.style.visibility = hidden ? "hidden" : "";
  }
}

/**
 * The card image of the item in the open dialog. It stays hidden behind the
 * dialog: the image is in the dialog now, not in two places, and the flight
 * back has an empty place to land in.
 */
let held: { part: HTMLElement; id: string | undefined } | null = null;

function fade(part: HTMLElement, from: number, to: number) {
  for (const animation of part.getAnimations()) animation.cancel();
  return part.animate([{ opacity: from }, { opacity: to }], {
    duration: to ? 300 : 200,
    easing: "ease-out",
    fill: "forwards",
  });
}

/** Fades the held card image back in, unless the dialog shows its item. */
function releaseCard(shownId?: string) {
  if (!held || held.id === shownId) return;
  const { part } = held;
  held = null;
  part.style.visibility = "";
  fade(part, 0, 1).finished.then(
    (animation) => animation.cancel(),
    () => {},
  );
}

/**
 * Holds the card image of item `shownId` hidden while the dialog shows it
 * (undefined: the dialog is closed). The card of the item before fades back
 * in; the card of the new item, if it is on screen, fades out.
 */
export function showCardFor(shownId?: number) {
  const id = shownId === undefined ? undefined : String(shownId);
  releaseCard(id);
  if (id === undefined || held || !canMorph()) return;
  const card = findCard(shownId as number);
  const part = card ? imagePart(card) : null;
  if (!part) return;
  held = { part, id };
  // The flight has hidden it already.
  if (part.style.visibility === "hidden") return;
  fade(part, 1, 0).finished.then(
    (animation) => {
      if (held?.part === part) part.style.visibility = "hidden";
      animation.cancel();
    },
    () => {},
  );
}

/**
 * Puts the layer in the dialog, before the panel: the panel is positioned
 * and comes later, so it paints above the layer. The layer has no z-index
 * there, or it would cover the text of the panel.
 */
function underPanel(f: Flight, panel: HTMLElement) {
  f.layer.style.zIndex = "";
  panel.parentElement?.prepend(f.layer);
}

/** Ends the flight: the real card or panel takes the place of the proxy. */
function land(f: Flight) {
  f.landed = true;
  for (const control of f.controls) control.stop();
  f.stopScroll();
  if (f.direction === "open" && f.panel && f.cardImagePart) {
    releaseCard(f.card.dataset.galleryItem);
    held = { part: f.cardImagePart, id: f.card.dataset.galleryItem };
  } else {
    hideCard(f, false);
  }
  if (f.direction === "open" && f.panel) {
    delete f.panel.dataset.morph;
    f.panel.style.clipPath = "";
    f.panel.style.translate = "";
    f.panel.style.removeProperty("--morph-fade");
    const text = f.panel.querySelector<HTMLElement>("[data-morph-text]");
    if (text) text.style.transform = "";
  }
  f.layer.remove();
  if (flight === f) flight = null;
}

/**
 * Waits until the dialog shows the item of the card. The Radix portal mounts
 * one pass late, and a dialog that is still closing shows the old item first.
 */
function whenPanel(f: Flight, found: (panel: HTMLElement) => void) {
  const started = performance.now();
  const item = f.card.dataset.galleryItem;
  const check = () => {
    if (flight !== f || f.direction !== "open") return;
    const panel = findPanel();
    if (
      panel &&
      panel.dataset.morphItem === item &&
      panel.querySelector(`img[data-morph-item="${item}"]`) &&
      panel.getBoundingClientRect().width > 0
    ) {
      found(panel);
    } else if (performance.now() - started < 3000) requestAnimationFrame(check);
    else land(f);
  };
  check();
}

/**
 * Flies the card into the dialog that `navigate` opens. A card that is still
 * in flight back from the dialog turns around.
 */
export function morphOpen(card: HTMLElement, navigate: () => void) {
  const cardEnds = measure(card);
  if (!cardEnds) {
    navigate();
    return;
  }
  let f = flight;
  if (f && f.card !== card) land(f);
  if (!f || f.card !== card) {
    f = createFlight(card, cardEnds, cardEnds, 0);
    flight = f;
  }
  const current = f;
  current.direction = "open";
  current.stopScroll();
  // A closing flight that turns around: take the scroll into its values.
  if (current.scrolled.x || current.scrolled.y) {
    for (const control of current.controls) control.stop();
    for (const values of [current.values.box, current.values.image]) {
      values.x.set(values.x.get() - current.scrolled.x);
      values.y.set(values.y.get() - current.scrolled.y);
    }
    current.scrolled = { x: 0, y: 0 };
    current.layer.style.transform = "";
  }
  hideCard(current, true);
  navigate();

  whenPanel(current, (panel) => {
    const panelEnds = measure(panel);
    if (!panelEnds) {
      land(current);
      return;
    }
    // Between the dim layer and the panel, so the text of the panel can
    // fade in over the surface. The panel is positioned, so it stays on top.
    underPanel(current, panel);
    attachPanel(current, panel, panelEnds);
    flyTo(current, panelEnds, 1);
  });
}

/**
 * Flies the dialog back into the card of item `id` while `navigate` closes
 * it. Returns false if there is no card to fly to; the caller closes it then.
 */
export function morphClose(id: number, navigate: () => void) {
  const panel = canMorph() ? findPanel() : null;
  const card = panel ? findCard(id) : null;
  const panelEnds = panel ? measure(panel) : null;
  const cardEnds = card ? measure(card) : null;
  if (!panel || !card || !panelEnds || !cardEnds) return false;

  let f = flight;
  if (f && f.card !== card) land(f);
  if (!f || f.card !== card) {
    f = createFlight(card, cardEnds, panelEnds, 1);
    flight = f;
  }
  const current = f;
  if (!current.panelEnds) attachPanel(current, panel, panelEnds);
  current.direction = "close";
  panel.dataset.morph = "fly";
  hideCard(current, true);
  // Under the panel, as in the opening: the surface clips the text.
  underPanel(current, panel);
  render(current);
  navigate();
  flyTo(current, cardEnds, 0);

  // The page can scroll again after the dialog closes. The layer scrolls
  // with the page, as the card does, so the springs keep their target and
  // the flight ends on time.
  const startX = window.scrollX;
  const startY = window.scrollY;
  const follow = () => {
    current.scrolled = {
      x: window.scrollX - startX,
      y: window.scrollY - startY,
    };
    current.layer.style.transform = `translate(${-current.scrolled.x}px, ${-current.scrolled.y}px)`;
  };
  window.addEventListener("scroll", follow, { passive: true });
  current.stopScroll = () => {
    window.removeEventListener("scroll", follow);
  };
  return true;
}

/** The ItemLink for this item that is on screen now, if any. */
export function findCard(id: number) {
  const cards = document.querySelectorAll<HTMLElement>(
    `[data-gallery-item="${id}"]`,
  );
  for (const card of cards) {
    const rect = card.getBoundingClientRect();
    if (rect.width > 0 && rect.bottom > 0 && rect.top < window.innerHeight) {
      return card;
    }
  }
  return null;
}

/** The desktop dialog panel that a card morphs into. */
export function findPanel() {
  return document.querySelector<HTMLElement>("[data-morph-panel]");
}
