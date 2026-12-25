import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import type { ChapterWorkflowRecord } from "@/route/_authenticated/business/chapter/chapter-workflow-record";
import {
  makeChapter,
  mockComic,
} from "@/route/_authenticated/_shell/business/comic-detail/test/comic-detail-story-fixtures";
import { ComicProgressItem } from "./ComicProgressItem";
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
  expect(dates).toEqual({ translate: "2026/5/5", raw_provide: "2026/5/1" });
});

test("omits missing dates and never falls back to superseded transitions", async () => {
  const dates = await loadWorkflowDates(chapter, () =>
    Promise.resolve({ success: true, data: [transition(5, "pending"), transition(3, "active")] }),
  );
  expect(dates).toEqual({});
});

test("desktop hover and mobile details share dates loaded on demand", async () => {
  const loadDates = vi.fn(() => Promise.resolve({ translate: "2026/5/5" }));
  render(
    <ComicProgressItem
      comicInfo={{ ...mockComic, pinnedChapter: chapter }}
      mode="reviewer"
      onClick={vi.fn()}
      loadDates={loadDates}
    />,
  );
  expect(loadDates).not.toHaveBeenCalled();
  const step = screen.getByText("翻");
  fireEvent.mouseEnter(step);
  expect(await screen.findByText("2026/5/5")).toBeTruthy();
  fireEvent.mouseLeave(step);
  expect(screen.queryByText("2026/5/5")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "" }));
  expect(screen.getByText("2026/5/5")).toBeTruthy();
  expect(loadDates).toHaveBeenCalledTimes(1);
});
