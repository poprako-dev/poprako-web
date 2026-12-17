import { useCallback, useRef, type RefObject } from "react";
import { useApiClient } from "@/route/business/api-context";
import { showLocalApiFailure } from "@/route/business/request-error";
import { useToastStore } from "@/shared/component/notification-toast/toast-store";
import { useInfiniteScroll } from "@/shared/hook/use-infinite-scroll";
import { useMailStore } from "@/route/_authenticated/_shell/business/mail/mail-store";

export function useMailPagination(
  enabled: boolean,
  pageSize: number,
): {
  containerRef: RefObject<HTMLDivElement | null>;
  sentinelRef: RefObject<HTMLDivElement | null>;
  fetchMore: () => Promise<void>;
} {
  const client = useApiClient();
  const showToast = useToastStore((state) => state.showToast);
  const loadMore = useMailStore((state) => state.loadMore);
  const hasMore = useMailStore((state) => state.hasMore);
  const isLoadingMore = useMailStore((state) => state.isLoadingMore);
  const loadMoreError = useMailStore((state) => state.loadMoreError);
  const containerRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const fetchMore = useCallback(async () => {
    const result = await loadMore(client, pageSize);
    if (!result.success) showLocalApiFailure(result, showToast);
  }, [client, loadMore, pageSize, showToast]);

  useInfiniteScroll({
    loadMore: fetchMore,
    isLoading: isLoadingMore,
    hasMore,
    error: loadMoreError,
    enabled,
    containerRef,
    sentinelRef,
  });

  return { containerRef, sentinelRef, fetchMore };
}
