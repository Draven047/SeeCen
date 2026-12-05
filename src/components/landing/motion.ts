// The maths behind the scroll story. Pure functions, so the motion can be
// tested without a browser.

export const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));

export function smoothstep(start: number, end: number, value: number) {
  const t = clamp((value - start) / (end - start));
  return t * t * (3 - 2 * t);
}

/**
 * Turns scroll progress (0–1) through the pinned section into a position on
 * the chapter track (0 … count-1). Each chapter holds still for most of its
 * share of the scroll, then eases to the next, so there is time to read.
 */
export function chapterTrack(progress: number, count: number, hold = 0.62) {
  const p = clamp(progress) * count;
  const index = Math.min(count - 1, Math.floor(p));
  const within = p - index;
  if (index >= count - 1) return count - 1;
  return index + smoothstep(hold, 1, within);
}

/** The scroll progress at which a chapter sits fully in view. */
export function chapterStop(index: number, count: number) {
  return clamp((index + 0.3) / count);
}

export interface PanelPose { x: number; y: number; z: number; rotateX: number; opacity: number; scale: number }

/**
 * Where a panel sits given how far it is from the chapter in view.
 * distance > 0: still to come, stacked behind and above.
 * distance < 0: already seen, lifting away towards the viewer.
 */
export function panelPose(distance: number): PanelPose {
  if (distance >= 0) {
    const d = Math.min(distance, 4);
    return { x: d * 26, y: -d * 54, z: -d * 240, rotateX: 0, opacity: clamp(1 - d * 0.34), scale: 1 };
  }
  const d = Math.min(-distance, 1.2);
  return { x: -d * 70, y: d * 150, z: d * 340, rotateX: -d * 10, opacity: clamp(1 - d * 2.3), scale: 1 };
}

/** How visible a chapter's text is at a given track position. */
export function captionOpacity(index: number, track: number) {
  return clamp(1 - Math.abs(track - index) * 2.4);
}
