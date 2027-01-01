import type { JSX } from "react";
import { Ellipsis, UserRound } from "lucide-react";
import type { AssignmentInfo } from "@/route/_authenticated/business/assignment/assignment";

export function WorkflowMemberAvatar({
  assignments,
}: {
  assignments: AssignmentInfo[];
}): JSX.Element | null {
  if (!assignments.length) return null;
  const user = assignments[0]?.user;
  const url = user?.avatarThumbnailUrl ?? user?.avatarUrl;
  return (
    <span className="flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface-stone-100">
      {assignments.length >= 2 ? (
        <Ellipsis size={15} aria-label={String(assignments.length) + " 人"} />
      ) : url ? (
        <img src={url} alt={user?.name ?? ""} className="h-full w-full object-cover" />
      ) : (
        <UserRound size={13} aria-hidden="true" />
      )}
    </span>
  );
}
