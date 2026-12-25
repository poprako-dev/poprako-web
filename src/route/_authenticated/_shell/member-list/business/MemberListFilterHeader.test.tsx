import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { MemberListFilterHeader } from "./MemberListFilterHeader";

afterEach(() => vi.useRealTimers());

function renderSearch(): { input: HTMLElement; submit: ReturnType<typeof vi.fn> } {
  vi.useFakeTimers();
  const submit = vi.fn();
  render(
    <MemberListFilterHeader
      activeFuzzyName=""
      activeRole={null}
      onChangeFuzzyName={submit}
      onChangeRole={vi.fn()}
      onCreateMember={vi.fn()}
    />,
  );
  return { input: screen.getByRole("textbox"), submit };
}

test("submits only the latest QQ number after 250ms without Enter", () => {
  const { input, submit } = renderSearch();
  fireEvent.change(input, { target: { value: "123" } });
  act(() => {
    vi.advanceTimersByTime(200);
  });
  fireEvent.change(input, { target: { value: " 123456789 " } });
  act(() => {
    vi.advanceTimersByTime(249);
  });
  expect(submit).not.toHaveBeenCalled();
  act(() => {
    vi.advanceTimersByTime(1);
  });
  expect(submit).toHaveBeenCalledExactlyOnceWith("123456789");
});

test("waits for composition and lets Enter flush the pending search once", () => {
  const { input, submit } = renderSearch();
  fireEvent.compositionStart(input);
  fireEvent.change(input, { target: { value: "中文" } });
  fireEvent.keyDown(input, { key: "Enter", isComposing: true });
  act(() => {
    vi.advanceTimersByTime(300);
  });
  expect(submit).not.toHaveBeenCalled();
  fireEvent.compositionEnd(input);
  fireEvent.keyDown(input, { key: "Enter" });
  expect(submit).toHaveBeenCalledExactlyOnceWith("中文");
  act(() => {
    vi.advanceTimersByTime(300);
  });
  expect(submit).toHaveBeenCalledTimes(1);
});
