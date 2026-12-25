import { useEffect, useState } from "react";
import type { ChapterInfo } from "@/route/_authenticated/business/chapter/chapter";
import type { ChapterWorkflowRecordStage } from "@/route/_authenticated/business/chapter/chapter-workflow-record";
import type { listChapterWorkflowRecords } from "@/route/_authenticated/business/chapter/chapter-request";
import { toApiRequestError } from "@/route/business/request-error";
import { WORKFLOW_STEPS } from "./workflow-steps";

export type WorkflowDates = Partial<Record<ChapterWorkflowRecordStage, string>>;
export type LoadWorkflowDates = (chapter: ChapterInfo) => Promise<WorkflowDates>;

export function formatDate(timestamp: number): string {
  const date = new Date(timestamp);
  return `${String(date.getFullYear())}/${String(date.getMonth() + 1)}/${String(date.getDate())}`;
}

export async function loadWorkflowDates(
  chapter: ChapterInfo,
  load: (offset: number, limit: number) => ReturnType<typeof listChapterWorkflowRecords>,
): Promise<WorkflowDates> {
  const dates: WorkflowDates = {};
  const remaining = new Map<ChapterWorkflowRecordStage, "active" | "completed">();
  for (const step of WORKFLOW_STEPS) {
    const status = step.getStatus(chapter);
    if (status === "ongoing") remaining.set(step.stage, "active");
    if (status === "completed") remaining.set(step.stage, "completed");
  }

  // Records are newest first. A rollback supersedes earlier transitions for the same stage.
  const limit = 50;
  for (let offset = 0; remaining.size > 0; offset += limit) {
    const result = await load(offset, limit);
    if (!result.success) throw toApiRequestError(result);
    for (const { event, createdAt } of result.data) {
      if (event.kind !== "stage_transitioned") continue;
      const { stage, nextPhase } = event.data;
      if (remaining.get(stage) === nextPhase) dates[stage] = formatDate(createdAt);
      remaining.delete(stage);
    }
    if (result.data.length < limit) break;
  }
  return dates;
}

type Snapshot = { chapter: ChapterInfo; dates: WorkflowDates };

export function useWorkflowDates(
  chapter: ChapterInfo | null,
  open: boolean,
  load: LoadWorkflowDates,
): WorkflowDates {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const dates = snapshot?.chapter === chapter ? snapshot.dates : undefined;
  useEffect(() => {
    if (!open || !chapter || dates) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      void load(chapter)
        .then((data) => {
          if (!cancelled) setSnapshot({ chapter, dates: data });
        })
        .catch((error: unknown) => {
          console.error("[ComicProgressItem] 加载阶段时间失败", chapter.id, error);
        });
    }, 120);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [chapter, dates, load, open]);
  return dates ?? {};
}
