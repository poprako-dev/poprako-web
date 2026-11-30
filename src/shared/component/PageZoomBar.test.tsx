import { fireEvent, render } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { PageZoomBar } from "./PageZoomBar";
import type { CanvasZoom } from "@/shared/hook/use-canvas-zoom";

function zoomControls(overrides: Partial<CanvasZoom> = {}): CanvasZoom {
  return {
    scale: 1,
    canZoomIn: true,
    canZoomOut: true,
    zoomIn: vi.fn(),
    zoomOut: vi.fn(),
    reset: vi.fn(),
    ...overrides,
  };
}

test("shows the current percentage and forwards zoom actions", () => {
  const zoomIn = vi.fn();
  const zoomOut = vi.fn();
  const reset = vi.fn();
  const view = render(
    <PageZoomBar controls={zoomControls({ scale: 1.25, zoomIn, zoomOut, reset })} />,
  );
  expect(view.getByText("125%")).toBeVisible();
  fireEvent.click(view.getByRole("button", { name: "放大画布" }));
  fireEvent.click(view.getByRole("button", { name: "缩小画布" }));
  fireEvent.click(view.getByRole("button", { name: "当前缩放 125%，点击重置" }));
  expect(zoomIn).toHaveBeenCalledOnce();
  expect(zoomOut).toHaveBeenCalledOnce();
  expect(reset).toHaveBeenCalledOnce();
});

test("disables the step buttons at the zoom limits", () => {
  const view = render(<PageZoomBar controls={zoomControls({ scale: 5, canZoomIn: false })} />);
  expect(view.getByRole("button", { name: "放大画布" })).toBeDisabled();
  expect(view.getByRole("button", { name: "缩小画布" })).toBeEnabled();
  view.rerender(<PageZoomBar controls={zoomControls({ scale: 0.5, canZoomOut: false })} />);
  expect(view.getByRole("button", { name: "缩小画布" })).toBeDisabled();
  expect(view.getByRole("button", { name: "放大画布" })).toBeEnabled();
});
