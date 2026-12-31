import type { JSX } from "react";
import { CircleCheck, Play, UserPlus } from "lucide-react";
import type { AssignmentInfo } from "@/route/_authenticated/business/assignment/assignment";
import type { WorkflowStep } from "./workflow-steps";
import type { WorkflowDates } from "./workflow-history";

type Props = { step: WorkflowStep; assignments: AssignmentInfo[]; dates: WorkflowDates };
export function WorkflowStepDropdown({ step, assignments, dates }: Props): JSX.Element {
  const value = dates[step.stage];
  const hasStart = ["translate", "proofread", "typeset_redraw"].includes(step.stage);
  return (
    <div className="w-56 max-w-[calc(100vw-1rem)] text-xs font-normal">
      <div className="max-h-[40vh] overflow-y-auto space-y-1">
        {assignments.map((assignment) => (
          <div key={assignment.userId} className="flex items-center gap-2">
            <span className="min-w-0 flex-1 break-words">
              {assignment.user?.name ?? assignment.userId}
            </span>
            <span
              title="加入分工"
              className="flex shrink-0 items-center gap-1 text-text-muted-cool"
            >
              <UserPlus size={12} aria-hidden="true" />
              <span className="sr-only">加入分工</span>
              <span className="font-mono">
                {dates.joined?.[assignment.userId]?.[step.stage] ?? "—"}
              </span>
            </span>
          </div>
        ))}
        {!assignments.length && <span className="text-text-muted-cool">未分配</span>}
      </div>
      <div className="mt-2 space-y-1 border-t border-line-stone-200 pt-2 text-text-muted-cool">
        {hasStart && (
          <div className="flex items-center gap-1">
            <Play size={12} aria-hidden="true" />
            开始
            <span className="ml-auto font-mono">{value?.start ?? "—"}</span>
          </div>
        )}
        <div className="flex items-center gap-1">
          <CircleCheck size={12} aria-hidden="true" />
          完成
          <span className="ml-auto font-mono">{value?.finish ?? "—"}</span>
        </div>
      </div>
    </div>
  );
}
