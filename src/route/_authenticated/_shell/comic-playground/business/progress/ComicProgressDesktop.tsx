import { useEffect, useRef, type Dispatch, type JSX, type SetStateAction } from "react";
import { Popover } from "radix-ui";
import clsx from "clsx";
import { matchesAssignmentRole } from "@/route/business/identity/role";
import type { AssignmentInfo } from "@/route/_authenticated/business/assignment/assignment";
import type { ChapterInfo } from "@/route/_authenticated/business/chapter/chapter";
import { WorkflowStepDropdown } from "./WorkflowStepDropdown";
import { WorkflowMemberAvatar } from "./WorkflowMemberAvatar";
import {
  STATUS_CONFIG,
  STATUS_LABELS,
  ROLE_NAMES,
  WORKFLOW_STEPS,
  workflowStatus,
} from "./workflow-steps";
import type { WorkflowStep } from "./workflow-steps";
import type { WorkflowDates } from "./use-workflow-dates";

type Props = {
  chapter: ChapterInfo | null;
  assignments: AssignmentInfo[];
  dates: WorkflowDates;
  hoveredStep: string | null;
  setHoveredStep: Dispatch<SetStateAction<string | null>>;
};
export function ComicProgressDesktop(props: Props): JSX.Element {
  return (
    <div className="flex shrink-0 items-center gap-1 max-sm:w-full max-sm:justify-end">
      {WORKFLOW_STEPS.map((step) => (
        <DesktopWorkflowStep key={step.label} {...props} step={step} />
      ))}
    </div>
  );
}
function DesktopWorkflowStep({
  step,
  chapter,
  assignments,
  dates,
  hoveredStep,
  setHoveredStep,
}: Props & { step: WorkflowStep }): JSX.Element {
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(
    () => () => {
      clearTimeout(timerRef.current);
    },
    [],
  );
  const matched = assignments.filter((assignment) => matchesAssignmentRole(assignment, step.field));
  const status = workflowStatus(step, chapter);
  const config = STATUS_CONFIG[status];
  function open(): void {
    clearTimeout(timerRef.current);
    setHoveredStep(step.label);
  }
  function dismiss(): void {
    setHoveredStep((current) => (current === step.label ? null : current));
  }
  function close(): void {
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(dismiss, 150);
  }
  return (
    <Popover.Root
      open={hoveredStep === step.label && Boolean(chapter)}
      onOpenChange={(value) => {
        clearTimeout(timerRef.current);
        if (value) setHoveredStep(step.label);
        else dismiss();
      }}
    >
      <Popover.Trigger asChild>
        <button
          type="button"
          aria-label={(ROLE_NAMES[step.label] ?? step.label) + "，" + STATUS_LABELS[status]}
          onMouseEnter={open}
          onMouseLeave={close}
          onFocus={open}
          onKeyDown={(event) => {
            event.stopPropagation();
          }}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            open();
          }}
          className={clsx(
            "relative flex h-6 w-11 shrink-0 items-center justify-start gap-1 rounded-xs px-1 text-xs font-bold",
            config.bg,
            config.text,
          )}
        >
          <span className={clsx("absolute left-0 h-2.5 w-1 rounded-full", config.dot)} />
          {step.label}
          <WorkflowMemberAvatar assignments={matched} />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          side="bottom"
          align="center"
          sideOffset={6}
          collisionPadding={8}
          onMouseEnter={open}
          onMouseLeave={close}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
          }}
          onClick={(event) => {
            event.stopPropagation();
          }}
          onKeyDown={(event) => {
            event.stopPropagation();
          }}
          className="z-50 rounded-sm border border-line-stone-200 bg-surface-white px-2.5 py-1.5 text-ink-stone-700 shadow-sm"
        >
          <WorkflowStepDropdown step={step} assignments={matched} dates={dates} />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
