export type Transform = {
  scale: number;
  offsetX: number;
  offsetY: number;
};

export type ZoomAnchor = { clientX: number; clientY: number };

export type ContainerRect = {
  left: number;
  top: number;
  width: number;
  height: number;
};

export const MIN_SCALE = 0.5;
export const MAX_SCALE = 5;
export const ZOOM_STEP = 0.08;
export const ZOOM_BUTTON_STEP = 0.2;

export function clampScale(scale: number): number {
  return Math.max(MIN_SCALE, Math.min(MAX_SCALE, scale));
}

/** Zoom around an anchor, keeping the point under it fixed within the container. */
export function zoomAt(
  transform: Transform,
  factor: number,
  anchor: ZoomAnchor,
  containerRect: ContainerRect,
): Transform {
  const scale = clampScale(transform.scale * factor);
  if (scale === transform.scale) return transform;

  const actualFactor = scale / transform.scale;
  const centerX = containerRect.left + containerRect.width / 2;
  const centerY = containerRect.top + containerRect.height / 2;
  const anchorX = anchor.clientX - centerX - transform.offsetX;
  const anchorY = anchor.clientY - centerY - transform.offsetY;

  return {
    scale,
    offsetX: transform.offsetX - anchorX * (actualFactor - 1),
    offsetY: transform.offsetY - anchorY * (actualFactor - 1),
  };
}
