import { useEffect, useRef } from "react";
import type { Dispatch, RefObject, SetStateAction } from "react";
import { zoomAt, type Transform, type ZoomAnchor } from "./page-zoom";

type PinchStart = {
  firstId: number;
  secondId: number;
  lastDistance: number;
};

type Args = {
  containerRef: RefObject<HTMLDivElement | null>;
  imgRef: RefObject<HTMLImageElement | HTMLCanvasElement | null>;
  setTransform: Dispatch<SetStateAction<Transform>>;
  cancelDrag: () => void;
};

type PinchContext = {
  container: HTMLDivElement;
  pinchRef: RefObject<PinchStart | null>;
  imgRef: Args["imgRef"];
  setTransform: Args["setTransform"];
  cancelDrag: () => void;
};

function touchDistance(first: Touch, second: Touch): number {
  return Math.hypot(first.clientX - second.clientX, first.clientY - second.clientY);
}

function touchAnchor(first: Touch, second: Touch): ZoomAnchor {
  return {
    clientX: (first.clientX + second.clientX) / 2,
    clientY: (first.clientY + second.clientY) / 2,
  };
}

function findPinchTouches(event: TouchEvent, start: PinchStart): [Touch, Touch] | null {
  let first: Touch | null = null;
  let second: Touch | null = null;
  for (const touch of event.touches) {
    if (touch.identifier === start.firstId) first = touch;
    else if (touch.identifier === start.secondId) second = touch;
  }
  return first && second ? [first, second] : null;
}

function isAnnotationTarget(target: EventTarget): boolean {
  return target instanceof Element && target.closest("[data-canvas-annotation]") !== null;
}

function insideImage(target: ZoomAnchor, img: Element): boolean {
  const rect = img.getBoundingClientRect();
  return (
    target.clientX >= rect.left &&
    target.clientX <= rect.right &&
    target.clientY >= rect.top &&
    target.clientY <= rect.bottom
  );
}

function handlePinchStart(event: TouchEvent, context: PinchContext): void {
  if (context.pinchRef.current || event.touches.length < 2) return;
  const first = event.touches[0];
  const second = event.touches[1];
  if (!first || !second) return;
  if (isAnnotationTarget(first.target) || isAnnotationTarget(second.target)) return;
  const img = context.imgRef.current;
  if (!img || !insideImage(touchAnchor(first, second), img)) return;
  // The first finger may already be panning or dragging a marker.
  context.cancelDrag();
  event.preventDefault();
  context.pinchRef.current = {
    firstId: first.identifier,
    secondId: second.identifier,
    lastDistance: Math.max(1, touchDistance(first, second)),
  };
}

function handlePinchMove(event: TouchEvent, context: PinchContext): void {
  const pinch = context.pinchRef.current;
  if (!pinch) return;
  const touches = findPinchTouches(event, pinch);
  if (!touches) {
    context.pinchRef.current = null;
    return;
  }
  event.preventDefault();
  const [first, second] = touches;
  const distance = Math.max(1, touchDistance(first, second));
  const factor = distance / pinch.lastDistance;
  pinch.lastDistance = distance;
  const rect = context.container.getBoundingClientRect();
  context.setTransform((previous) => zoomAt(previous, factor, touchAnchor(first, second), rect));
}

function handlePinchEnd(event: TouchEvent, context: PinchContext): void {
  if (event.touches.length < 2) context.pinchRef.current = null;
}

function bindPinchZoom(context: PinchContext): () => void {
  const onStart = (event: TouchEvent): void => {
    handlePinchStart(event, context);
  };
  const onMove = (event: TouchEvent): void => {
    handlePinchMove(event, context);
  };
  const onEnd = (event: TouchEvent): void => {
    handlePinchEnd(event, context);
  };
  context.container.addEventListener("touchstart", onStart, { passive: false });
  context.container.addEventListener("touchmove", onMove, { passive: false });
  context.container.addEventListener("touchend", onEnd);
  context.container.addEventListener("touchcancel", onEnd);
  return () => {
    context.pinchRef.current = null;
    context.container.removeEventListener("touchstart", onStart);
    context.container.removeEventListener("touchmove", onMove);
    context.container.removeEventListener("touchend", onEnd);
    context.container.removeEventListener("touchcancel", onEnd);
  };
}

/** Two-finger pinch zoom for the paged canvas; single-finger pan stays in page drag. */
export function usePinchZoom({ containerRef, imgRef, setTransform, cancelDrag }: Args): void {
  const pinchRef = useRef<PinchStart | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    return bindPinchZoom({ container, pinchRef, imgRef, setTransform, cancelDrag });
  }, [cancelDrag, containerRef, imgRef, setTransform]);
}
