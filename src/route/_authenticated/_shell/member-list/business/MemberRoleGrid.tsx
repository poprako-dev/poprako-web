import { CheckCircle2, Circle } from "lucide-react";
import type { JSX } from "react";
import clsx from "clsx";

type RoleConfig = {
  label: string;
  value: number;
};

const ROLE_CONFIG: RoleConfig[] = [
  { label: "图", value: 1 },
  { label: "翻", value: 2 },
  { label: "校", value: 4 },
  { label: "嵌", value: 8 },
  { label: "美", value: 16 },
  { label: "监", value: 32 },
  { label: "传", value: 64 },
  { label: "管", value: 128 },
];

export function MemberRoleGrid({
  selectedBits,
  onToggle,
}: {
  selectedBits: number;
  onToggle?: ((value: number) => void) | undefined;
}): JSX.Element {
  return (
    <div className="grid w-full flex-1 grid-cols-4 gap-1">
      {ROLE_CONFIG.map((role) => {
        const isActive = (selectedBits & role.value) !== 0;
        return (
          <button
            key={role.value}
            type="button"
            disabled={onToggle === undefined}
            aria-pressed={isActive}
            onClick={() => {
              onToggle?.(role.value);
            }}
            className={clsx(
              "flex flex-row items-center justify-center gap-1.5",
              "rounded-sm border px-2 py-1 text-[11px] font-bold",
              onToggle !== undefined && "transition-all active:scale-95",
              isActive
                ? "border-role-active-emphasis bg-role-active text-ink-stone-700"
                : clsx(
                    "border-line-stone-200 bg-surface-white text-ink-stone-400",
                    onToggle !== undefined && "hover:border-line-stone-300",
                  ),
            )}
          >
            {isActive ? (
              <CheckCircle2 className="h-3 w-3 shrink-0" />
            ) : (
              <Circle className="h-3 w-3 shrink-0 opacity-30" />
            )}
            <span>{role.label}</span>
          </button>
        );
      })}
    </div>
  );
}
