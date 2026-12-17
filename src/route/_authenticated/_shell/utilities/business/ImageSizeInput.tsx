import type { JSX } from "react";
import clsx from "clsx";
import { limitBytes } from "@/route/_authenticated/_shell/utilities/business/bounded-images";
type Props = {
  compact?: boolean;
  label: string;
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
};

export function ImageSizeInput({
  compact = false,
  label,
  value,
  disabled,
  onChange,
}: Props): JSX.Element {
  return (
    <label className="block text-xs text-muted-foreground">
      {!compact && (
        <span className="block max-w-36 truncate" title={label}>
          {label}
        </span>
      )}
      <span className={clsx("flex items-center gap-2", !compact && "mt-1")}>
        <input
          type="number"
          min="1"
          step="1"
          value={value}
          disabled={disabled}
          aria-label={label}
          aria-invalid={limitBytes(value) === null}
          onChange={(event) => {
            onChange(event.target.value);
          }}
          className={clsx(
            compact ? "h-7 w-20" : "h-9 w-24",
            "rounded-md border border-input bg-background px-2 text-sm text-foreground",
            "disabled:opacity-50",
            "aria-invalid:border-destructive",
          )}
        />
        KiB
      </span>
    </label>
  );
}
