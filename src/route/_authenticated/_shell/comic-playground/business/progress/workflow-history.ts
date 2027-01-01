import type {
  ChapterWorkflowRecord,
  ChapterWorkflowRecordStage,
} from "@/route/_authenticated/business/chapter/chapter-workflow-record";
import type { ChapterInfo } from "@/route/_authenticated/business/chapter/chapter";
import { WORKFLOW_STEPS } from "./workflow-steps";

export type StageDates = { start?: string; finish?: string };
export type WorkflowDates = Partial<Record<ChapterWorkflowRecordStage, StageDates>> & {
  joined?: Record<string, Partial<Record<ChapterWorkflowRecordStage, string>>>;
};
export function formatWorkflowTime(timestamp: number): string {
  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(timestamp);
}
export function collectWorkflowDates(
  chapter: ChapterInfo,
  records: ChapterWorkflowRecord[],
): WorkflowDates {
  const dates: WorkflowDates = { joined: {} };
  for (const step of WORKFLOW_STEPS) {
    const status = step.getStatus(chapter);
    if (status === "pending" || status === "unset") continue;
    const value: StageDates = {};
    for (const record of records) {
      if (record.event.kind !== "stage_transitioned" || record.event.data.stage !== step.stage)
        continue;
      const { nextPhase } = record.event.data;
      if (nextPhase === "pending") break;
      if (nextPhase === "completed" && !value.finish && !value.start && status === "completed") {
        value.finish = formatWorkflowTime(record.createdAt);
      }
      if (nextPhase === "active") {
        value.start = formatWorkflowTime(record.createdAt);
        break;
      }
    }
    if (value.start || value.finish) dates[step.stage] = value;
  }
  collectJoinedDates(records, dates);
  if (!Object.keys(dates.joined ?? {}).length) delete dates.joined;
  return dates;
}
function collectJoinedDates(records: ChapterWorkflowRecord[], dates: WorkflowDates): void {
  for (const { event, createdAt } of [...records].reverse()) {
    if (event.kind === "assignment_deleted") {
      if (dates.joined)
        dates.joined = Object.fromEntries(
          Object.entries(dates.joined).filter(([id]) => id !== event.data.subjectUserId),
        );
      continue;
    }
    if (event.kind !== "assignment_created" && event.kind !== "assignment_roles_updated") continue;
    const { subjectUserId } = event.data;
    const previous = event.kind === "assignment_created" ? 0 : event.data.previousRoles;
    const next = event.kind === "assignment_created" ? event.data.roles : event.data.nextRoles;
    let joined = dates.joined?.[subjectUserId] ?? {};
    WORKFLOW_STEPS.forEach((step, i) => {
      const bit = 1 << (i > 3 ? i + 1 : i);
      const mask = i === 3 ? bit | 16 : bit;
      if (!(next & mask)) {
        joined = Object.fromEntries(
          Object.entries(joined).filter(([stage]) => stage !== step.stage),
        );
      } else if (!(previous & mask)) joined[step.stage] = formatWorkflowTime(createdAt);
    });
    if (dates.joined) dates.joined[subjectUserId] = joined;
  }
}
