import type { ApiClient } from "@/api/client";
import type { ApiMemberInclude } from "@/api/identity-contract";
import {
  joinTeam as joinTeamApi,
  listMembers as listMembersApi,
  listMemberParticipations as listMemberParticipationsApi,
  listMyMembers as listMyMembersApi,
  updateMemberRoles,
} from "@/api/identity/identity-api";
import type { PageLoader } from "@/shared/hook/paged-list";
import type { Result } from "@/shared/utility/result";
import { toMemberInfo } from "@/route/business/identity/api-adapter";
import type { MemberInfo, MemberParticipation } from "@/route/business/identity/member";

type ListMyMembersArgs = {
  offset: number;
  limit: number;
  includes?: readonly ApiMemberInclude[] | undefined;
};

export async function listMyMembers(
  client: ApiClient,
  args: ListMyMembersArgs,
  signal?: AbortSignal,
): Promise<Result<MemberInfo[]>> {
  const result = await listMyMembersApi(client, args, signal);
  return result.success ? { success: true, data: result.data.map(toMemberInfo) } : result;
}

type ListMembersArgs = {
  ownerId?: string | undefined;
  teamId?: string | undefined;
  offset: number;
  limit: number;
  includes?: readonly ApiMemberInclude[] | undefined;
  nickname?: string | undefined;
  qid?: string | undefined;
  role?: number | undefined;
};

export async function listMembers(
  client: ApiClient,
  args: ListMembersArgs,
  signal?: AbortSignal,
): Promise<Result<MemberInfo[]>> {
  const result = await listMembersApi(client, args, signal);
  return result.success ? { success: true, data: result.data.map(toMemberInfo) } : result;
}

type MemberSearchArgs = {
  teamId?: string | undefined;
  includes?: readonly ApiMemberInclude[] | undefined;
  nickname?: string | undefined;
  role?: number | undefined;
};

type MemberSearchState = {
  seen: Set<string>;
  carry: MemberInfo[];
  nicknameOffset: number;
};

type MemberSearchPage = {
  leading: MemberInfo[];
  page: MemberInfo[];
};

export function isQidKeyword(keyword: string | undefined): boolean {
  return /^\d+$/u.test(keyword?.trim() ?? "");
}

export function createMemberSearch(
  client: ApiClient,
  args: MemberSearchArgs,
): PageLoader<MemberInfo> {
  let state: MemberSearchState | null = null;
  return async (offset, limit, signal) => {
    if (state === null || offset === 0) state = createMemberSearchState(offset);
    return loadMemberSearchPage(client, args, state, offset === 0, limit, signal);
  };
}

function createMemberSearchState(nicknameOffset: number): MemberSearchState {
  return { seen: new Set(), carry: [], nicknameOffset };
}

async function loadMemberSearchPage(
  client: ApiClient,
  args: MemberSearchArgs,
  state: MemberSearchState,
  isFirstPage: boolean,
  limit: number,
  signal?: AbortSignal,
): Promise<Result<MemberInfo[]>> {
  const recall = await recallMemberPages(client, args, state, isFirstPage, limit, signal);
  if (!recall.success) return recall;
  return finishMemberPage(client, args, state, recall.data, limit, signal);
}

async function recallMemberPages(
  client: ApiClient,
  args: MemberSearchArgs,
  state: MemberSearchState,
  isFirstPage: boolean,
  limit: number,
  signal?: AbortSignal,
): Promise<Result<MemberSearchPage>> {
  const qid = qidRecallFilter(args, isFirstPage);
  const [nicknameResult, qidResult] = await Promise.all([
    listMembers(
      client,
      {
        teamId: args.teamId,
        includes: args.includes,
        nickname: args.nickname,
        role: args.role,
        offset: state.nicknameOffset,
        limit,
      },
      signal,
    ),
    qid === null
      ? null
      : listMembers(
          client,
          {
            teamId: args.teamId,
            includes: args.includes,
            qid,
            role: args.role,
            offset: 0,
            limit: 1,
          },
          signal,
        ),
  ]);
  if (!nicknameResult.success) return nicknameResult;
  if (qidResult !== null && !qidResult.success) return qidResult;
  return {
    success: true,
    data: { leading: qidResult?.data ?? [], page: nicknameResult.data },
  };
}

function qidRecallFilter(args: MemberSearchArgs, isFirstPage: boolean): string | null {
  if (!isFirstPage || args.teamId === undefined || !isQidKeyword(args.nickname)) return null;
  return args.nickname?.trim() ?? "";
}

async function finishMemberPage(
  client: ApiClient,
  args: MemberSearchArgs,
  state: MemberSearchState,
  recall: MemberSearchPage,
  limit: number,
  signal?: AbortSignal,
): Promise<Result<MemberInfo[]>> {
  const queue = [...state.carry];
  const seen = new Set(state.seen);
  let nicknameOffset = state.nicknameOffset;
  appendUniqueMembers(queue, seen, recall.leading);
  let page = recall.page;
  appendUniqueMembers(queue, seen, page);
  nicknameOffset += page.length;
  while (queue.length < limit && page.length === limit) {
    const result = await listMembers(
      client,
      {
        teamId: args.teamId,
        includes: args.includes,
        nickname: args.nickname,
        role: args.role,
        offset: nicknameOffset,
        limit,
      },
      signal,
    );
    if (!result.success) return result;
    page = result.data;
    appendUniqueMembers(queue, seen, page);
    nicknameOffset += page.length;
  }
  state.seen = seen;
  state.nicknameOffset = nicknameOffset;
  state.carry = queue.slice(limit);
  return { success: true, data: queue.slice(0, limit) };
}

function appendUniqueMembers(
  target: MemberInfo[],
  seen: Set<string>,
  members: readonly MemberInfo[],
): void {
  for (const member of members) {
    if (seen.has(member.id)) continue;
    seen.add(member.id);
    target.push(member);
  }
}

export function updateMemberRole(
  client: ApiClient,
  memberId: string,
  roles: number,
): Promise<Result<void>> {
  return updateMemberRoles(client, memberId, roles);
}

export function createMemberParticipationLoader(
  client: ApiClient,
  memberId: string,
): PageLoader<MemberParticipation> {
  return (offset, limit, signal) =>
    listMemberParticipationsApi(client, memberId, { offset, limit }, signal);
}

export async function joinMember(client: ApiClient, invitationCode: string): Promise<Result<void>> {
  const result = await joinTeamApi(client, invitationCode);
  return result.success ? { success: true, data: undefined } : result;
}
