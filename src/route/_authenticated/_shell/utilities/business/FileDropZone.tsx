import { type JSX, useRef, useState } from "react";
import clsx from "clsx";
import { FilePlus2 } from "lucide-react";

type Props = {
  inputLabel: string;
  accept?: string | undefined;
  multiple: boolean;
  isBusy: boolean;
  hasFiles: boolean;
  selectLabel: string;
  addLabel: string;
  format: string;
  limits: string;
  onAdd: (files: File[]) => void;
};

export function FileDropZone({
  inputLabel,
  accept,
  multiple,
  isBusy,
  hasFiles,
  selectLabel,
  addLabel,
  format,
  limits,
  onAdd,
}: Props): JSX.Element {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  return (
    <>
      <input
        ref={inputRef}
        type="file"
        className="hidden"
        aria-label={inputLabel}
        multiple={multiple}
        accept={accept}
        disabled={isBusy}
        onChange={(event) => {
          onAdd([...(event.target.files ?? [])]);
          event.target.value = "";
        }}
      />
      <button
        type="button"
        disabled={isBusy}
        onClick={() => {
          inputRef.current?.click();
        }}
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => {
          setIsDragging(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setIsDragging(false);
          onAdd([...event.dataTransfer.files]);
        }}
        className={clsx(
          "flex w-full items-center justify-center gap-3 rounded-lg border border-dashed",
          "px-4 transition-colors disabled:opacity-50",
          hasFiles ? "h-10 shrink-0" : "min-h-0 flex-1 flex-col",
          isDragging
            ? "border-(--brand-leaf-border) bg-surface-green-50"
            : "border-input bg-muted/30 hover:border-(--brand-leaf-border) hover:bg-muted/50",
        )}
      >
        <FilePlus2 size={hasFiles ? 18 : 32} strokeWidth={1.4} className="text-text-green" />
        <span className="text-sm font-medium">{hasFiles ? addLabel : selectLabel}</span>
        <span className={clsx("text-xs text-muted-foreground", hasFiles && "hidden sm:inline")}>
          {format}
        </span>
      </button>
      <p className="mt-2 shrink-0 text-xs text-muted-foreground">{limits}</p>
    </>
  );
}
