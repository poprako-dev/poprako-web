import { useEffect } from "react";
import { markSelfOnline } from "@/api/identity/identity-api";
import { useApiClient } from "@/route/business/api-context";
import { useAppStore } from "./session-store";
import { useReadySession } from "./ready-session";
import { useTeamSelection } from "./use-active-team";

const LEASE_RENEW_INTERVAL_MS = 5 * 60 * 1000;

export function useTeamOnlineLease(): void {
  const api = useApiClient();
  const { generation } = useReadySession();
  const selection = useTeamSelection();
  const teamId = selection.status === "ready" ? selection.activeTeamId : null;

  useEffect(() => {
    return teamId === null ? undefined : startOnlineLease(api, generation, teamId);
  }, [api, generation, teamId]);
}

function startOnlineLease(
  api: ReturnType<typeof useApiClient>,
  generation: number,
  teamId: string,
): () => void {
  let active = true;
  let pending: AbortController | null = null;
  const isCurrent = (): boolean => {
    const current = useAppStore.getState();
    return active && current.generation === generation && current.selectedTeamId === teamId;
  };
  const renew = async (): Promise<void> => {
    if (!isCurrent() || pending !== null) return;
    const request = new AbortController();
    pending = request;
    try {
      await renewOnlineLease(api, teamId, request, isCurrent);
    } finally {
      pending = null;
    }
  };
  const handleVisibilityChange = (): void => {
    if (document.visibilityState === "visible") void renew();
  };
  void renew();
  const intervalId = window.setInterval(() => void renew(), LEASE_RENEW_INTERVAL_MS);
  document.addEventListener("visibilitychange", handleVisibilityChange);
  return () => {
    active = false;
    pending?.abort();
    window.clearInterval(intervalId);
    document.removeEventListener("visibilitychange", handleVisibilityChange);
  };
}

async function renewOnlineLease(
  api: ReturnType<typeof useApiClient>,
  teamId: string,
  request: AbortController,
  isCurrent: () => boolean,
): Promise<void> {
  try {
    const result = await markSelfOnline(api, teamId, request.signal);
    // The heartbeat only refreshes presence; keep failures quiet and retry on the next tick.
    if (!isCurrent() || request.signal.aborted || result.success) return;
    console.error("[TeamOnline] 刷新在线状态失败", result);
  } catch (error) {
    if (!isCurrent() || request.signal.aborted) return;
    console.error("[TeamOnline] 刷新在线状态失败", error);
  }
}
