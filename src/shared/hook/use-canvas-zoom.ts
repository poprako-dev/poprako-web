import { useCallback } from "react";
import { MAX_SCALE, MIN_SCALE, ZOOM_BUTTON_STEP, zoomAt, type Transform } from "./page-zoom";
import type { PageInteraction } from "./use-page-interaction";

export type CanvasZoom = {
  scale: number;
  canZoomIn: boolean;
  canZoomOut: boolean;
  zoomIn: () => void;
  zoomOut: () => void;
  reset: () => void;
};

const RESET_TRANSFORM: Transform = { scale: 1, offsetX: 0, offsetY: 0 };

export function useCanvasZoom(interaction: PageInteraction): CanvasZoom {
  const { containerRef, setTransform } = interaction;
  const scale = interaction.transform.scale;

  const zoomBy = useCallback(
    (factor: number) => {
      const container = containerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const anchor = {
        clientX: rect.left + rect.width / 2,
        clientY: rect.top + rect.height / 2,
      };
      setTransform((previous) => zoomAt(previous, factor, anchor, rect));
    },
    [containerRef, setTransform],
  );

  const zoomIn = useCallback(() => {
    zoomBy(1 + ZOOM_BUTTON_STEP);
  }, [zoomBy]);
  const zoomOut = useCallback(() => {
    zoomBy(1 - ZOOM_BUTTON_STEP);
  }, [zoomBy]);
  const reset = useCallback(() => {
    setTransform(RESET_TRANSFORM);
  }, [setTransform]);

  return {
    scale,
    canZoomIn: scale < MAX_SCALE,
    canZoomOut: scale > MIN_SCALE,
    zoomIn,
    zoomOut,
    reset,
  };
}
