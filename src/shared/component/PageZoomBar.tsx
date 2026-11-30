import type { JSX } from "react/jsx-runtime";
import clsx from "clsx";
import { Minus, Plus } from "lucide-react";
import { FloatingActionGroup } from "./FloatingActionGroup";
import type { CanvasZoom } from "@/shared/hook/use-canvas-zoom";

type Props = {
  controls: CanvasZoom;
};

// Compact cells keep the bar narrower than the paginator it sits beside.
const stepCellClass = clsx(
  "flex h-8 w-8 shrink-0 items-center justify-center",
  "text-ink-gray-600 transition-colors",
  "hover:bg-surface-stone-400/40 hover:text-ink-gray-900 hover:shadow-inner",
  "active:bg-surface-stone-400/60",
  "disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent",
);

const percentageCellClass = clsx(
  "flex h-8 w-10 shrink-0 items-center justify-center",
  "text-xs font-normal tabular-nums text-ink-gray-600",
  "transition-colors hover:bg-surface-stone-400/40 active:bg-surface-stone-400/60",
);

export function PageZoomBar({ controls }: Props): JSX.Element {
  const percentage = Math.round(controls.scale * 100);
  return (
    <FloatingActionGroup label="画布缩放">
      <button
        type="button"
        title="缩小画布"
        aria-label="缩小画布"
        disabled={!controls.canZoomOut}
        onClick={controls.zoomOut}
        className={stepCellClass}
      >
        <Minus size={16} />
      </button>
      <button
        type="button"
        title="重置缩放"
        aria-label={`当前缩放 ${String(percentage)}%，点击重置`}
        onClick={controls.reset}
        className={percentageCellClass}
      >
        {percentage}%
      </button>
      <button
        type="button"
        title="放大画布"
        aria-label="放大画布"
        disabled={!controls.canZoomIn}
        onClick={controls.zoomIn}
        className={stepCellClass}
      >
        <Plus size={16} />
      </button>
    </FloatingActionGroup>
  );
}
