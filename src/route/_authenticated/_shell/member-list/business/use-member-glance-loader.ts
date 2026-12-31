import { useMemo } from "react";
import type { PageLoader } from "@/shared/hook/paged-list";
import { useApiClient } from "@/route/business/api-context";
import { createMemberSearch } from "@/route/business/identity/member-request";
import { roleMask } from "@/route/business/identity/role";
import type { MemberInfo } from "@/route/business/identity/member";
import type { RoleFilter } from "@/route/_authenticated/_shell/member-list/business/member-list-type";
import type { Result } from "@/shared/utility/result";

function emptyMemberLoader(): Promise<Result<MemberInfo[]>> {
  return Promise.resolve({ success: true, data: [] });
}

export function useMemberGlanceLoader(
  activeTeamId: string | null,
  fuzzyName: string,
  activeRole: RoleFilter | null,
): PageLoader<MemberInfo> {
  const client = useApiClient();
  return useMemo(
    () =>
      activeTeamId === null
        ? emptyMemberLoader
        : createMemberSearch(client, {
            teamId: activeTeamId,
            includes: ["user", "working_state"],
            nickname: fuzzyName.trim() || undefined,
            role: activeRole ? roleMask([activeRole]) : undefined,
          }),
    [activeRole, activeTeamId, client, fuzzyName],
  );
}
