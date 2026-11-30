import type { PageImageSource } from "@/shared/utility/page-geometry";
import { useCallback, useEffect, useRef, useState } from "react";
import { ZOOM_STEP, zoomAt, type Transform } from "./page-zoom";

export type { Transform } from "./page-zoom";

type Args = {
  imageSrc: PageImageSource | null;
};

type Viewport = {
  containerRef: React.RefObject<HTMLDivElement | null>;
  imgRef: React.RefObject<HTMLImageElement | HTMLCanvasElement | null>;
  transform: Transform;
  setTransform: React.Dispatch<React.SetStateAction<Transform>>;
  containerSize: { w: number; h: number };
  handleWheel: (e: WheelEvent) => void;
};

function useContainerSize(containerRef: Viewport["containerRef"]): Viewport["containerSize"] {
  const [containerSize, setContainerSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    let resizeFrame: number | null = null;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const { width, height } = entry.contentRect;
      if (resizeFrame !== null) cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(() => {
        resizeFrame = null;
        setContainerSize({ w: width, h: height });
      });
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      if (resizeFrame !== null) cancelAnimationFrame(resizeFrame);
    };
  }, [containerRef]);

  return containerSize;
}

function useViewportWheel(
  imgRef: Viewport["imgRef"],
  containerRef: Viewport["containerRef"],
  setTransform: Viewport["setTransform"],
): Viewport["handleWheel"] {
  const handleWheel = useCallback(
    (e: WheelEvent) => {
      const img = imgRef.current;
      const container = containerRef.current;
      if (!img || !container) return;

      const imgRect = img.getBoundingClientRect();
      if (
        e.clientX < imgRect.left ||
        e.clientX > imgRect.right ||
        e.clientY < imgRect.top ||
        e.clientY > imgRect.bottom
      ) {
        return;
      }

      e.preventDefault();
      const direction = e.deltaY < 0 ? 1 : -1;
      const factor = 1 + ZOOM_STEP * direction;
      const containerRect = container.getBoundingClientRect();
      const anchor = { clientX: e.clientX, clientY: e.clientY };

      setTransform((previous) => zoomAt(previous, factor, anchor, containerRect));
    },
    [containerRef, imgRef, setTransform],
  );

  return handleWheel;
}

export function useCanvasViewport({ imageSrc }: Args): Viewport {
  const containerRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement | HTMLCanvasElement>(null);
  const [transform, setTransform] = useState<Transform>({
    scale: 1,
    offsetX: 0,
    offsetY: 0,
  });
  const containerSize = useContainerSize(containerRef);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect, @eslint-react/set-state-in-effect -- reset transform when the image source changes.
    setTransform({ scale: 1, offsetX: 0, offsetY: 0 });
  }, [imageSrc]);

  const handleWheel = useViewportWheel(imgRef, containerRef, setTransform);

  return {
    containerRef,
    imgRef,
    transform,
    setTransform,
    containerSize,
    handleWheel,
  };
}
