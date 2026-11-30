import type { ReactElement, ReactNode } from "react";
import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { PageCanvas } from "@/shared/component/PageCanvas";
import { usePageInteraction } from "./use-page-interaction";

const PAGE_SRC = "/page.png";

type TouchLike = {
  identifier: number;
  clientX: number;
  clientY: number;
  target: EventTarget;
};

type HarnessProps = {
  onAddMarker: (x: number, y: number, alternate: boolean, shiftKey: boolean) => void;
  overlay: ReactNode;
};

beforeEach(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe(): void {
        /* Geometry is controlled directly in this DOM test. */
      }
      disconnect(): void {
        /* No observer resources are allocated. */
      }
    },
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function Harness({ onAddMarker, overlay }: HarnessProps): ReactElement {
  const interaction = usePageInteraction({
    imageSrc: PAGE_SRC,
    editing: {
      isMarkerCreationEnabled: true,
      enableReadOnly: false,
      onFocusMarker: () => undefined,
      onMoveMarker: () => undefined,
      onAddMarker,
      onDeleteMarker: () => undefined,
    },
  });
  return (
    <PageCanvas
      ref={null}
      interaction={interaction}
      imageSrc={PAGE_SRC}
      isLoading={false}
      overlay={overlay}
    />
  );
}

function mount(overlay: ReactNode = null): {
  view: ReturnType<typeof render>;
  canvas: HTMLElement;
  image: HTMLImageElement;
  onAddMarker: ReturnType<typeof vi.fn>;
} {
  const onAddMarker = vi.fn();
  const view = render(<Harness onAddMarker={onAddMarker} overlay={overlay} />);
  const canvas = view.getByRole("application");
  const image = view.container.querySelector("img");
  if (!image) throw new Error("缺少页面图片");
  vi.spyOn(image, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 400, 300));
  return { view, canvas, image, onAddMarker };
}

function touches(
  points: readonly (readonly [number, number])[],
  target: EventTarget,
  firstId = 1,
): TouchLike[] {
  return points.map(([clientX, clientY], index) => ({
    identifier: firstId + index,
    clientX,
    clientY,
    target,
  }));
}

function dispatch(
  type: string,
  element: Element,
  active: TouchLike[],
  changed: TouchLike[] = active,
): void {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperty(event, "touches", { value: active });
  Object.defineProperty(event, "changedTouches", { value: changed });
  element.dispatchEvent(event);
}

function scaleOf(view: ReturnType<typeof render>): string | undefined {
  return view.container.querySelector<HTMLElement>('[style*="scale"]')?.style.transform;
}

test("pinching zooms the page and cancels the pending pan", () => {
  const { view, canvas, image, onAddMarker } = mount();
  act(() => {
    dispatch("touchstart", canvas, touches([[200, 150]], image));
    dispatch(
      "touchstart",
      canvas,
      touches(
        [
          [150, 150],
          [250, 150],
        ],
        image,
      ),
    );
    dispatch(
      "touchmove",
      canvas,
      touches(
        [
          [50, 150],
          [350, 150],
        ],
        image,
      ),
    );
  });
  expect(scaleOf(view)).toBe("scale(3)");

  act(() => {
    const lifted = touches([[50, 150]], image);
    dispatch("touchend", canvas, lifted, lifted);
  });
  expect(onAddMarker).not.toHaveBeenCalled();
  expect(scaleOf(view)).toBe("scale(3)");
});

test("pinching stops at the maximum scale", () => {
  const { view, canvas, image } = mount();
  act(() => {
    dispatch("touchstart", canvas, touches([[150, 150]], image));
    dispatch(
      "touchstart",
      canvas,
      touches(
        [
          [150, 150],
          [250, 150],
        ],
        image,
      ),
    );
    dispatch(
      "touchmove",
      canvas,
      touches(
        [
          [0, 150],
          [1000, 150],
        ],
        image,
      ),
    );
  });
  expect(scaleOf(view)).toBe("scale(5)");
});

test("a pinch that starts on a review annotation leaves the canvas alone", () => {
  const { view, canvas } = mount(<div data-canvas-annotation="note" />);
  const note = canvas.querySelector("[data-canvas-annotation]");
  if (!note) throw new Error("缺少标注");
  act(() => {
    dispatch("touchstart", note, touches([[200, 150]], note));
    dispatch(
      "touchstart",
      note,
      touches(
        [
          [150, 150],
          [250, 150],
        ],
        note,
      ),
    );
    dispatch(
      "touchmove",
      note,
      touches(
        [
          [50, 150],
          [350, 150],
        ],
        note,
      ),
    );
  });
  expect(scaleOf(view)).toBe("scale(1)");
});
