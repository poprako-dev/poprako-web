import { useEffect, type RefObject } from "react";

type Options = {
  loadMore: () => void | Promise<void>;
  isLoading: boolean;
  hasMore: boolean;
  error?: string | null | undefined;
  enabled?: boolean | undefined;
  containerRef: RefObject<HTMLDivElement | null>;
  sentinelRef: RefObject<HTMLDivElement | null>;
  prefetchPx?: number | undefined;
};

export const INFINITE_SCROLL_PREFETCH_PX = 400;

export function useInfiniteScroll({
  loadMore,
  isLoading,
  hasMore,
  error,
  enabled = true,
  containerRef,
  sentinelRef,
  prefetchPx = INFINITE_SCROLL_PREFETCH_PX,
}: Options): void {
  useEffect(() => {
    const container = containerRef.current;
    const sentinel = sentinelRef.current;
    const hasError = error !== null && error !== undefined;
    if (!enabled || !container || !sentinel || isLoading || !hasMore || hasError) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting) return;
        if (container.getBoundingClientRect().height === 0) return;
        void loadMore();
      },
      { root: container, rootMargin: `0px 0px ${String(prefetchPx)}px 0px`, threshold: 0 },
    );
    observer.observe(sentinel);
    return () => {
      observer.disconnect();
    };
  }, [loadMore, isLoading, hasMore, error, enabled, containerRef, sentinelRef, prefetchPx]);
}
