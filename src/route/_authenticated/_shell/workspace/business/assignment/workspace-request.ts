import type { ApiClient } from "@/api/client";
import {
  listAssignmentsByChapter,
  listMyAssignments,
} from "@/route/_authenticated/business/assignment/assignment-request";
import type { ComicInfo } from "@/route/_authenticated/business/comic/comic";
import type { AssignmentInfo } from "@/route/_authenticated/business/assignment/assignment";
import {
  publishWorkflowStatus,
  type ChapterInfo,
} from "@/route/_authenticated/business/chapter/chapter";
import type { Result } from "@/shared/utility/result";
import type { MemberInfo } from "@/route/business/identity/member";
import { ASSIGNMENT_ROLE_DEFS } from "@/route/_authenticated/_shell/business/comic-detail/assignment-workflow";
import type { ComicTranslationListItem } from "@/route/_authenticated/_shell/business/comic-list/comic-list";
import { loadWorkspaceParticipationStatus } from "./workspace-participation";

type WorkspacePage = {
  userId: string;
  memberInfos: readonly MemberInfo[];
  offset: number;
  limit: number;
};

function isAssignmentCompleted(assignment: AssignmentInfo, chapter: ChapterInfo): boolean {
  if (publishWorkflowStatus(chapter) === "completed") return true;
  const assignedRoles = ASSIGNMENT_ROLE_DEFS.filter((role) => role.matches(assignment));
  return (
    assignedRoles.length > 0 &&
    assignedRoles.every((role) => role.getStatus(chapter) === "completed")
  );
}

export async function fetchMyAssignmentComicCards(
  client: ApiClient,
  { userId, offset, limit, memberInfos }: WorkspacePage,
  signal?: AbortSignal,
): Promise<Result<ComicTranslationListItem[]>> {
  const result = await listMyAssignments(
    client,
    { userId, includes: ["chapter.comic.workset.team"], offset, limit },
    signal,
  );
  if (!result.success) return result;
  const participationStatus = await loadWorkspaceParticipationStatus(
    client,
    result.data,
    memberInfos,
    signal,
  );
  const cards: ComicTranslationListItem[] = [];
  for (const assignment of result.data) {
    const chapter = assignment.chapter;
    if (chapter?.comic) {
      cards.push({
        comicInfo: chapter.comic,
        chapter,
        assignmentCompleted:
          participationStatus.get(assignment.id) ?? isAssignmentCompleted(assignment, chapter),
      });
    }
  }
  return { success: true, data: cards };
}

export async function fetchComicAssignments(
  client: ApiClient,
  comicInfo: ComicInfo,
): Promise<Result<AssignmentInfo[]>> {
  const chapterId = comicInfo.pinnedChapter?.id;
  if (!chapterId) return { success: true, data: [] };
  return listAssignmentsByChapter(client, {
    chapterId,
    offset: 0,
    limit: 20,
    includes: ["user"],
  });
}
