import { type JSX, useState } from "react";
import clsx from "clsx";
import { Clock, Loader2, ShieldCheck, User as UserIcon } from "lucide-react";
import { useToastStore } from "@/shared/component/notification-toast/toast-store";
import { showLocalApiFailure } from "@/route/business/request-error";
import type { MemberInfo, MemberParticipation } from "@/route/business/identity/member";
import { hasRole } from "@/route/business/identity/role";
import type { Result } from "@/shared/utility/result";
import { MemberRoleGrid } from "@/route/_authenticated/_shell/member-list/business/MemberRoleGrid";
import { MemberParticipationList } from "@/route/_authenticated/_shell/member-list/business/MemberParticipationList";
import { AppDialogClose } from "@/shared/component/AppDialog";
import { overlayPanelClass, overlayScrollBodyClass } from "@/shared/component/overlay-panel";
import type { PageLoader } from "@/shared/hook/paged-list";

// ── Role config ──────────────────────────────────────────────────────────────

// ── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(ts?: number): string {
  if (!ts) return "—";
  const d = new Date(ts);
  return `${String(d.getFullYear())}/${String(d.getMonth() + 1)}/${String(d.getDate())}`;
}

// ── Props ────────────────────────────────────────────────────────────────────

type Props = {
  member: MemberInfo;
  loadParticipations: PageLoader<MemberParticipation>;
  onClose: () => void;
  onUpdateRole?: ((id: string, roles: number) => Promise<Result<void>>) | undefined;
};

// ── Component ────────────────────────────────────────────────────────────────

export function MemberDetailModal({
  member,
  loadParticipations,
  onClose,
  onUpdateRole,
}: Props): JSX.Element {
  const { showToast } = useToastStore();
  const [selectedBits, setSelectedBits] = useState<number>(member.roles);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { user } = member;
  const isAdmin = Boolean(user?.isSuperAdmin) || hasRole(member, "admin");
  const lastActive = formatDate(user?.lastActiveAt);
  const isDirty = selectedBits !== member.roles;

  const toggleBit = (value: number): void => {
    setSelectedBits((prev) => ((prev & value) === 0 ? prev | value : prev & ~value));
  };

  const handleConfirm = async (): Promise<void> => {
    if (onUpdateRole === undefined || !isDirty || isSubmitting) return;
    setIsSubmitting(true);
    try {
      const result = await onUpdateRole(member.id, selectedBits);
      if (!result.success) {
        console.error("[MemberDetailModal] 更新角色失败:", result.error);
        showLocalApiFailure(result, showToast);
        return;
      }
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className={clsx(
        "fixed inset-0 z-50 flex items-center justify-center p-4",
        "bg-surface-white/60 backdrop-blur-sm",
        "animate-in fade-in duration-200",
      )}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={user?.name ?? "成员详情"}
        className={clsx(
          overlayPanelClass,
          "w-full max-w-sm overflow-hidden",
          "bg-surface-white border border-line-slate-200 rounded-xl",
          "shadow-(--shadow-sm)",
          "animate-in zoom-in-95 duration-200",
        )}
      >
        <AppDialogClose onClose={onClose} />
        {/* ── Top accent bar ────────────────────────────────────────────── */}
        <div
          className="absolute top-0 left-0 right-0 h-1 opacity-20 z-1"
          style={{ background: "var(--brand-leaf)" }}
        />

        {/* ── Header ────────────────────────────────────────────────────── */}
        <div
          className={clsx(
            "flex shrink-0 items-center justify-between",
            "bg-surface-slate-50/60 border-b border-line-slate-200/60",
            "px-6 py-2 pr-14",
          )}
        >
          <div className="flex flex-col min-w-0">
            <span className="text-md font-bold text-ink-slate-700 truncate">
              {user?.name ?? "未知成员"}
            </span>
            {user?.qq && (
              <span className="text-xs font-semibold text-text-muted-cool font-mono leading-none mt-0.5">
                {user.qq}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1 shrink-0 ml-4">
            <Clock className="h-3 w-3 text-icon-muted-cool" />
            <span className="text-[11px] text-text-muted-cool font-mono">{lastActive}</span>
          </div>
        </div>

        {/* ── Body ──────────────────────────────────────────────────────── */}
        <div className={clsx(overlayScrollBodyClass, "flex flex-col")}>
          <div className="flex shrink-0 items-center gap-3 px-5 py-2.5">
            {/* Avatar */}
            <div className="relative hidden shrink-0 min-[370px]:block">
              <div
                className={clsx(
                  "w-12 h-12 rounded-full bg-surface-slate-100 overflow-hidden",
                  "border border-line-slate-200",
                )}
              >
                {(user?.avatarThumbnailUrl ?? user?.avatarUrl) ? (
                  <img
                    src={user.avatarThumbnailUrl ?? user.avatarUrl}
                    alt={user.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div
                    className={clsx(
                      "w-full h-full flex items-center",
                      "justify-center text-text-muted-cool",
                    )}
                  >
                    <UserIcon size={28} />
                  </div>
                )}
              </div>
              {isAdmin && (
                <div
                  className={clsx(
                    "absolute -bottom-1 -right-1",
                    "bg-surface-white rounded-full p-0.5",
                    "shadow-sm border border-line-slate-100",
                  )}
                >
                  <ShieldCheck size={16} className="text-text-amber fill-fill-amber-50" />
                </div>
              )}
            </div>

            {/* Role grid: 2 rows × 4 cols */}
            <MemberRoleGrid
              selectedBits={selectedBits}
              onToggle={onUpdateRole === undefined ? undefined : toggleBit}
            />
          </div>
          <MemberParticipationList loader={loadParticipations} />
        </div>

        {/* ── Footer ────────────────────────────────────────────────────── */}
        {onUpdateRole !== undefined && (
          <div className="shrink-0 px-5 py-2">
            <button
              type="button"
              disabled={!isDirty || isSubmitting}
              onClick={() => {
                void handleConfirm();
              }}
              className={clsx(
                "flex items-center justify-center gap-1 rounded-sm px-4 py-1.5 w-full",
                "text-xs font-semibold transition-all active:scale-[0.98]",
                isDirty && !isSubmitting
                  ? [
                      "bg-surface-slate-50 text-ink-slate-600 border border-line-slate-100",
                      "hover:bg-surface-emerald-50 hover:text-text-emerald",
                      "hover:border-line-emerald-100",
                    ]
                  : "bg-surface-slate-50 text-ink-slate-300 cursor-not-allowed border border-line-slate-100",
              )}
            >
              {isSubmitting && <Loader2 className="h-3 w-3 animate-spin" />}
              确认
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
