import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { MemberInfo } from "@/route/business/identity/member";
import type { PageLoader } from "@/shared/hook/paged-list";
import type { WorkerRole } from "@/route/business/identity/role";
import { MemberSelectorModal } from "./MemberSelectorModal";

beforeEach(() => {
  const observer = vi.fn(function () {
    return { observe: vi.fn(), disconnect: vi.fn(), unobserve: vi.fn() };
  });
  vi.stubGlobal("ResizeObserver", observer);
  vi.stubGlobal("IntersectionObserver", observer);
});

afterEach(() => vi.unstubAllGlobals());

function renderModal(members: MemberInfo[] = []): ReturnType<typeof vi.fn<PageLoader<MemberInfo>>> {
  const role: WorkerRole = "translator";
  const onLoadMembers = vi.fn<PageLoader<MemberInfo>>((offset, limit) =>
    Promise.resolve({ success: true, data: members.slice(offset, offset + limit) }),
  );
  render(
    <MemberSelectorModal
      title="添加「翻译」成员"
      chapterId="chapter-1"
      role={role}
      createSearch={() => onLoadMembers}
      setIsLoading={vi.fn()}
      onSelectUser={vi.fn()}
      onClose={vi.fn()}
    />,
  );
  return onLoadMembers;
}

test("loads assignable members once for an unchanged query", async () => {
  const onLoadMembers = renderModal();

  await waitFor(() => {
    expect(onLoadMembers).toHaveBeenCalledTimes(1);
  });
  await new Promise((resolve) => setTimeout(resolve, 800));
  expect(onLoadMembers).toHaveBeenCalledTimes(1);
});

test("loads assignable members again after the keyword changes", async () => {
  const onLoadMembers = renderModal();
  await waitFor(() => {
    expect(onLoadMembers).toHaveBeenCalledTimes(1);
  });

  fireEvent.change(screen.getByPlaceholderText("搜索昵称 / QQ"), { target: { value: "LB" } });

  await waitFor(() => {
    expect(onLoadMembers).toHaveBeenCalledTimes(2);
  });
  await new Promise((resolve) => setTimeout(resolve, 800));
  expect(onLoadMembers).toHaveBeenCalledTimes(2);
});

test("loads the next page and keeps the first 20 candidates selectable", async () => {
  let intersect: (() => void) | undefined;
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
        intersect = () => {
          callback([{ isIntersecting: true }]);
        };
      }
      observe = vi.fn();
      disconnect = vi.fn();
    },
  );
  const bounds = vi
    .spyOn(HTMLElement.prototype, "getBoundingClientRect")
    .mockReturnValue(new DOMRect(0, 0, 320, 400));

  const members = Array.from({ length: 21 }, (_, index) => ({
    id: String(index),
    userId: `user-${String(index)}`,
    teamId: "team",
    roles: 2,
  }));
  const load = renderModal(members);
  expect(await screen.findByText("user-19")).toBeInTheDocument();
  await waitFor(() => {
    expect(intersect).toBeDefined();
  });
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  load.mockResolvedValueOnce({ success: false, error: "分页失败" });
  act(() => {
    intersect?.();
  });
  expect(await screen.findByRole("alert")).toHaveTextContent("分页失败");
  expect(screen.getByText("user-19")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "重试" }));
  expect(load.mock.calls.map(([offset]) => offset)).toEqual([0, 20, 20]);
  expect(await screen.findByText("user-20")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /user-0/ })).toBeEnabled();
  bounds.mockRestore();
});
