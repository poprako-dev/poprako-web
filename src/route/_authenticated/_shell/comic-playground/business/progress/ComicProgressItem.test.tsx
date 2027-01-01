import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import type { ChapterWorkflowRecord } from "@/route/_authenticated/business/chapter/chapter-workflow-record";
import {
  makeChapter,
  mockComic,
} from "@/route/_authenticated/_shell/business/comic-detail/test/comic-detail-story-fixtures";
import { ComicProgressItem } from "./ComicProgressItem";
import { formatWorkflowTime } from "./workflow-history";
import { loadWorkflowDates } from "./use-workflow-dates";

const chapter = makeChapter(1, { stages: 6 });

function transition(
  day: number,
  nextPhase: "active" | "completed" | "pending",
): ChapterWorkflowRecord {
  return {
    id: String(day),
    chapterId: chapter.id,
    actorUserId: null,
    createdAt: new Date(2026, 4, day).getTime(),
    event: {
      kind: "stage_transitioned",
      data: { stage: "translate", previousPhase: "completed", nextPhase, origin: "manual" },
    },
  };
}

test("uses the latest phase after rollback and finds completed stages on older pages", async () => {
  const upload: ChapterWorkflowRecord = {
    ...transition(1, "completed"),
    event: {
      kind: "stage_transitioned",
      data: {
        stage: "raw_provide",
        previousPhase: "pending",
        nextPhase: "completed",
        origin: "manual",
      },
    },
  };
  const dates = await loadWorkflowDates(chapter, (offset, limit) =>
    Promise.resolve({
      success: true,
      data:
        offset === 0
          ? [
              transition(5, "active"),
              ...Array.from({ length: limit - 1 }, () => transition(4, "completed")),
            ]
          : [transition(3, "active"), upload],
    }),
  );
  expect(dates).toEqual({
    translate: { start: formatWorkflowTime(transition(5, "active").createdAt) },
    raw_provide: { finish: formatWorkflowTime(upload.createdAt) },
  });
});

test("omits missing dates and never falls back to superseded transitions", async () => {
  const dates = await loadWorkflowDates(chapter, () =>
    Promise.resolve({ success: true, data: [transition(5, "pending"), transition(3, "active")] }),
  );
  expect(dates).toEqual({});
});

test("stage details open without opening the chapter and load history on demand", async () => {
  const loadDates = vi.fn(() => Promise.resolve({ translate: { start: "2026/5/5" } }));
  const onClick = vi.fn();
  render(
    <ComicProgressItem
      comicInfo={{ ...mockComic, pinnedChapter: chapter }}
      mode="reviewer"
      onClick={onClick}
      loadDates={loadDates}
    />,
  );
  expect(loadDates).not.toHaveBeenCalled();
  const step = screen.getByRole("button", { name: "翻译，进行中" });
  fireEvent.click(step);
  expect(await screen.findByText("2026/5/5")).toBeTruthy();
  expect(onClick).not.toHaveBeenCalled();
  expect(screen.queryByText("耗时")).toBeNull();
  expect(screen.getByText("完成")).toBeTruthy();
  expect(loadDates).toHaveBeenCalledTimes(1);
});

test("keeps independent starts and completions for concurrent stages", async () => {
  const active = transition(3, "active");
  const completed = transition(5, "completed");
  const dates = await loadWorkflowDates(makeChapter(1, { stages: 26 }), () =>
    Promise.resolve({ success: true, data: [completed, active] }),
  );
  expect(dates.translate).toEqual({
    start: formatWorkflowTime(active.createdAt),
    finish: formatWorkflowTime(completed.createdAt),
  });
  expect(dates.proofread).toBeUndefined();
});

test("tracks a newly added role separately and clears removed roles", async () => {
  const created = transition(1, "active");
  const updated = transition(2, "active");
  const dates = await loadWorkflowDates(chapter, () =>
    Promise.resolve({
      success: true,
      data: [
        {
          ...updated,
          event: {
            kind: "assignment_roles_updated",
            data: {
              subjectUserId: "member",
              previousRoles: 2,
              nextRoles: 10,
            },
          },
        },
        {
          ...created,
          event: {
            kind: "assignment_created",
            data: {
              subjectUserId: "member",
              roles: 2,
            },
          },
        },
      ],
    }),
  );
  expect(dates.joined?.["member"]).toEqual({
    translate: formatWorkflowTime(created.createdAt),
    typeset_redraw: formatWorkflowTime(updated.createdAt),
  });
});
