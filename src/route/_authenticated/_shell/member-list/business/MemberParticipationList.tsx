import type { JSX } from "react";
import { Tooltip } from "radix-ui";
import clsx from "clsx";
import { LoaderCircle } from "lucide-react";
import { ROLE_TITLE_LABEL } from "@/route/_authenticated/_shell/business/comic-detail/comic-detail-type";
import type { MemberParticipation } from "@/route/business/identity/member";
import { WORKER_ROLES, roleMask, type WorkerRole } from "@/route/business/identity/role";
import { Button } from "@/shared/component/Button";
import type { PageLoader } from "@/shared/hook/paged-list";
import { usePagedList } from "@/shared/hook/use-paged-list";

type Props = {
  loader: PageLoader<MemberParticipation>;
};

type ComicParticipations = {
  id: string;
  title: string;
  assignments: MemberParticipation[];
};

const participationTime = new Intl.DateTimeFormat("zh-CN", {
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

function groupParticipations(items: MemberParticipation[]): ComicParticipations[] {
  const comics = new Map<string, ComicParticipations>();

  for (const assignment of items) {
    const comic = comics.get(assignment.comicId);
    if (comic) {
      comic.assignments.push(assignment);
    } else {
      comics.set(assignment.comicId, {
        id: assignment.comicId,
        title: assignment.comicTitle,
        assignments: [assignment],
      });
    }
  }

  return [...comics.values()];
}

export function MemberParticipationList({ loader }: Props): JSX.Element {
  const { items, error, isLoading, hasMore, loadMore, retry } = usePagedList({
    loader,
    pageSize: 20,
  });
  const comics = groupParticipations(items);

  return (
    <section className="flex min-h-0 flex-col px-5 ">
      <h3 className="shrink-0 border-y border-line-stone-100 py-1 text-[11px] font-medium text-text-muted-cool">
        参与分工
      </h3>
      <div
        role="region"
        aria-label="参与分工"
        aria-busy={isLoading}
        tabIndex={0}
        className="max-h-48 min-h-0 overflow-y-auto overscroll-contain"
      >
        <Tooltip.Provider delayDuration={150}>
          <ul className="divide-y divide-line-stone-200">
            {comics.map((comic) => (
              <ComicParticipationItem key={comic.id} comic={comic} />
            ))}
          </ul>
        </Tooltip.Provider>
        {isLoading && (
          <p
            role="status"
            className="flex items-center justify-center gap-1 py-2 text-xs text-text-muted-cool"
          >
            <LoaderCircle aria-hidden="true" size={12} className="animate-spin" />
            加载中
          </p>
        )}
        {error !== null && (
          <div className="flex items-center justify-center gap-2 py-1 text-xs text-text-muted-cool">
            <p role="alert">{error}</p>
            <Button type="button" size="sm" variant="ghost" onClick={() => void retry()}>
              重试
            </Button>
          </div>
        )}
        {!isLoading && error === null && !hasMore && items.length === 0 && (
          <p className="py-2 text-center text-xs text-text-muted-cool">暂无参与分工</p>
        )}
        {!isLoading && error === null && hasMore && (
          <div className="flex justify-center pt-1">
            <Button type="button" size="sm" variant="ghost" onClick={() => void loadMore()}>
              加载更多
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}

function ComicParticipationItem({ comic }: { comic: ComicParticipations }): JSX.Element {
  return (
    <li>
      <h4
        className="sticky top-0 z-10 truncate bg-surface-white py-1 text-xs font-semibold text-ink-slate-700"
        title={comic.title}
      >
        {comic.title}
      </h4>
      <ul className="divide-y divide-line-stone-100">
        {comic.assignments.map((assignment) => (
          <ChapterItem key={assignment.chapterId} assignment={assignment} />
        ))}
      </ul>
    </li>
  );
}

type Role = MemberParticipation["roles"][number];

type ChapterProps = { assignment: MemberParticipation };

function ChapterItem({ assignment }: ChapterProps): JSX.Element {
  const chapter = assignment.chapterSubtitle || "第 " + String(assignment.chapterIndex) + " 话";
  return (
    <li className="flex h-8 items-center gap-2 text-xs">
      <span className="min-w-0 flex-1 truncate text-ink-slate-600" title={chapter}>
        {chapter}
      </span>
      <div className="flex shrink-0 gap-1">
        {WORKER_ROLES.map((worker) => {
          const role = assignment.roles.find((item) => item.role === roleMask([worker]));
          return role ? (
            <RoleIndicator key={worker} worker={worker} role={role} />
          ) : (
            <span
              key={worker}
              aria-hidden="true"
              className="size-6 rounded-sm border border-line-stone-100 bg-surface-stone-50"
            />
          );
        })}
      </div>
    </li>
  );
}

type IndicatorProps = { worker: WorkerRole; role: Role };

function RoleIndicator({ worker, role }: IndicatorProps): JSX.Element {
  const label = ROLE_TITLE_LABEL[worker];
  const done = role.completedAt !== null;
  const status = done ? "已完成" : "未完成";
  return (
    <Tooltip.Root>
      <Tooltip.Trigger
        type="button"
        aria-label={label + " " + status}
        className={clsx(
          "relative size-6 rounded-sm border text-[11px] font-semibold",
          done
            ? "border-line-emerald-200 bg-surface-emerald-50 text-text-emerald"
            : "border-line-amber-200 bg-surface-amber-50 text-text-amber",
        )}
      >
        {label.slice(0, 1)}
        {done && (
          <span aria-hidden="true" className="absolute -bottom-0.5 right-0 text-[8px] leading-none">
            ✓
          </span>
        )}
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          sideOffset={5}
          collisionPadding={8}
          className="z-[9999] rounded-md border border-line-stone-200 bg-surface-white px-3 py-2 text-[11px] tabular-nums text-ink-slate-600 shadow-md"
        >
          <p className="font-semibold">
            {label} · {status}
          </p>
          <p>分配 {participationTime.format(role.assignedAt)}</p>
          {role.completedAt !== null && <p>完成 {participationTime.format(role.completedAt)}</p>}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}
