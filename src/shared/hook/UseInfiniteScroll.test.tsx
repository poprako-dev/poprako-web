import { useEffect, useRef } from "react";
import { renderHook } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { INFINITE_SCROLL_PREFETCH_PX, useInfiniteScroll } from "./use-infinite-scroll";

type ObserverRecord = {
  callback: IntersectionObserverCallback;
  options: IntersectionObserverInit | undefined;
};

let observers: ObserverRecord[] = [];

class TestObserver {
  constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
    observers.push({ callback, options });
  }
  observe(): void {
    return;
  }
  disconnect(): void {
    return;
  }
}

type HarnessProps = {
  loadMore: () => void;
  isLoading?: boolean;
  hasMore?: boolean;
  error?: string | null;
  enabled?: boolean;
};

function useHarness(props: HarnessProps): void {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    containerRef.current = document.createElement("div");
    sentinelRef.current = document.createElement("div");
  }, []);
  useInfiniteScroll({
    loadMore: props.loadMore,
    isLoading: props.isLoading ?? false,
    hasMore: props.hasMore ?? true,
    error: props.error ?? null,
    enabled: props.enabled ?? true,
    containerRef,
    sentinelRef,
  });
}

function renderGuard(initialProps: HarnessProps): { rerender: (props: HarnessProps) => void } {
  return renderHook(
    (props: HarnessProps) => {
      useHarness(props);
    },
    { initialProps },
  );
}

function intersect(): void {
  const entry = { isIntersecting: true } as IntersectionObserverEntry;
  for (const { callback } of observers) callback([entry], {} as IntersectionObserver);
}

afterEach(() => {
  observers = [];
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function installObserver(height = 300): void {
  vi.stubGlobal("IntersectionObserver", TestObserver);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
    new DOMRect(0, 0, 300, height),
  );
}

test("descends the prefetch margin below the scroll container", () => {
  installObserver();
  const loadMore = vi.fn();
  renderHook(() => {
    useHarness({ loadMore });
  });
  expect(observers).toHaveLength(1);
  expect(observers[0]?.options).toMatchObject({
    rootMargin: `0px 0px ${String(INFINITE_SCROLL_PREFETCH_PX)}px 0px`,
    threshold: 0,
  });
  intersect();
  expect(loadMore).toHaveBeenCalledOnce();
});

test("stays idle while loading, out of data, failed or disabled", () => {
  installObserver();
  const loadMore = vi.fn();
  const { rerender } = renderGuard({ loadMore, isLoading: true });
  intersect();
  expect(observers).toHaveLength(0);
  expect(loadMore).not.toHaveBeenCalled();

  for (const props of [{ hasMore: false }, { error: "加载失败" }, { enabled: false }]) {
    rerender({ loadMore, ...props });
    intersect();
    expect(observers).toHaveLength(0);
  }
  expect(loadMore).not.toHaveBeenCalled();
});

test("re-arms after loading settles so a short page keeps filling", () => {
  installObserver();
  const loadMore = vi.fn();
  const { rerender } = renderGuard({ loadMore, isLoading: true });
  expect(observers).toHaveLength(0);
  rerender({ loadMore, isLoading: false });
  expect(observers).toHaveLength(1);
  intersect();
  expect(loadMore).toHaveBeenCalledOnce();
});

test("ignores a collapsed container", () => {
  installObserver(0);
  const loadMore = vi.fn();
  renderHook(() => {
    useHarness({ loadMore });
  });
  intersect();
  expect(loadMore).not.toHaveBeenCalled();
});
