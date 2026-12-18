import { type JSX, type ReactNode, useState } from "react";
import clsx from "clsx";
import { ArrowRight, Check, Download, LoaderCircle, Settings2 } from "lucide-react";
import { AppDialogAction } from "@/shared/component/AppDialog";
import { Button } from "@/shared/component/Button";
import { formatSize } from "@/route/_authenticated/_shell/utilities/business/archive";

import type { ArchiveResult } from "./archive";
type Props = {
  outputName: string;
  isBusy: boolean;
  result: ArchiveResult | null;
  startLabel: string;
  downloadLabel: string;
  disabled?: boolean;
  start: () => Promise<void>;
  cancel: () => void;
  progress: string;
  status: ReactNode;
  settings: (close: () => void) => JSX.Element;
};
export function FileOutput({
  outputName,
  isBusy,
  result,
  startLabel,
  downloadLabel,
  disabled = false,
  start,
  cancel,
  progress,
  status,
  settings,
}: Props): JSX.Element {
  const [showOptions, setShowOptions] = useState(false);
  return (
    <footer className="mt-3 shrink-0 border-t border-border pt-3">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">输出文件</p>
          <p className="mt-1 truncate text-sm font-medium" title={outputName}>
            {outputName}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="输出设置"
            aria-haspopup="dialog"
            disabled={isBusy}
            onClick={() => {
              setShowOptions(true);
            }}
          >
            <Settings2 size={16} />
          </Button>
          {isBusy ? (
            <Button type="button" variant="outline" onClick={cancel}>
              取消处理
            </Button>
          ) : result ? (
            <Button
              asChild
              variant="outline"
              className={clsx(
                "border-(--brand-leaf-border) bg-surface-green-50 text-text-green shadow-none",
                "hover:bg-surface-green-100 hover:text-text-green",
              )}
            >
              <a href={result.url} download={outputName}>
                <Download /> {downloadLabel}
              </a>
            </Button>
          ) : (
            <AppDialogAction
              tone="brand"
              disabled={disabled}
              className="h-9 flex-none gap-2"
              onClick={() => {
                void start();
              }}
            >
              {startLabel}
              <ArrowRight size={16} />
            </AppDialogAction>
          )}
        </div>
      </div>
      <div role="status" aria-live="polite" className="mt-1 text-xs text-muted-foreground">
        {isBusy && (
          <span className="flex items-center gap-2">
            <LoaderCircle size={15} className="animate-spin motion-reduce:animate-none" />
            {progress}
          </span>
        )}
        {result && (
          <span className="flex items-center gap-2 text-text-green">
            <Check size={15} /> {status} · {formatSize(result.file.size)}
          </span>
        )}

        {!isBusy && !result && status}
      </div>
      {showOptions &&
        settings(() => {
          setShowOptions(false);
        })}
    </footer>
  );
}
