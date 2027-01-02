import type { ApiClient } from "@/api/client";
import type { AssignmentInfo } from "@/route/_authenticated/business/assignment/assignment";
import type { MemberInfo } from "@/route/business/identity/member";
import { createMemberParticipationLoader } from "@/route/business/identity/member-request";

const PARTICIPATION_PAGE_SIZE = 200;

export async function loadWorkspaceParticipationStatus(
  client: ApiClient,
  assignments: AssignmentInfo[],
  members: readonly MemberInfo[],
  signal?: AbortSignal,
): Promise<Map<string, boolean>> {
  const memberIdsByTeam = new Map(members.map((member) => [member.teamId, member.id]));
  const assignmentIdsByMember = new Map<string, Set<string>>();
  for (const assignment of assignments) {
    const comic = assignment.chapter?.comic;
    const teamId = comic?.workset?.teamId ?? comic?.team?.id;
    const memberId = teamId === undefined ? undefined : memberIdsByTeam.get(teamId);
    if (memberId === undefined) continue;
    const ids = assignmentIdsByMember.get(memberId) ?? new Set<string>();
    ids.add(assignment.id);
    assignmentIdsByMember.set(memberId, ids);
  }

  const status = new Map<string, boolean>();
  await Promise.all(
    [...assignmentIdsByMember].map(([memberId, ids]) =>
      loadMemberAssignmentStatus(client, memberId, ids, status, signal),
    ),
  );
  return status;
}

async function loadMemberAssignmentStatus(
  client: ApiClient,
  memberId: string,
  pendingIds: Set<string>,
  status: Map<string, boolean>,
  signal?: AbortSignal,
): Promise<void> {
  const load = createMemberParticipationLoader(client, memberId);
  for (let offset = 0; pendingIds.size > 0 && !signal?.aborted; offset += PARTICIPATION_PAGE_SIZE) {
    const page = await load(offset, PARTICIPATION_PAGE_SIZE, signal);
    if (!page.success) return;
    for (const { assignmentId, roles } of page.data) {
      if (pendingIds.delete(assignmentId)) {
        status.set(
          assignmentId,
          roles.length > 0 && roles.every((role) => typeof role.completedAt === "number"),
        );
      }
    }
    if (page.data.length < PARTICIPATION_PAGE_SIZE) return;
  }
}
