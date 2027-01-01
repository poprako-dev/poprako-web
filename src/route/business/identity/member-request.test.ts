import { afterEach, expect, test, vi } from "vitest";
import type { ApiMember } from "@/api/identity-contract";
import { createTestApi, requestAddress } from "@/test-resource/api-client";
import { installFetch, okJson } from "@/route/business/test/account-contract-test-utils";
import { toMemberInfo } from "@/route/business/identity/api-adapter";
import {
  createMemberParticipationLoader,
  createMemberSearch,
  isQidKeyword,
} from "./member-request";

afterEach(() => vi.unstubAllGlobals());

function apiMember(id: string): ApiMember {
  return { id, userId: id, teamId: "team-1", nickname: id, lastActiveAt: 0, roles: 0 };
}

function requestedUrls(fetchMock: ReturnType<typeof installFetch>): string[] {
  return fetchMock.mock.calls.map(([url]) => requestAddress(url));
}

test("detects pure-digit keywords after trimming", () => {
  expect(isQidKeyword("123456789")).toBe(true);
  expect(isQidKeyword(" 123456789 ")).toBe(true);
  expect(isQidKeyword("12a")).toBe(false);
  expect(isQidKeyword("")).toBe(false);
  expect(isQidKeyword(undefined)).toBe(false);
});

test("requests working state with the team's member page", async () => {
  const fetchMock = installFetch(okJson([{ ...apiMember("member-a"), working_state: "busy" }]));
  const search = createMemberSearch(createTestApi(), {
    teamId: "team-1",
    includes: ["user", "working_state"],
  });

  expect(await search(0, 20)).toMatchObject({
    success: true,
    data: [{ id: "member-a", workingState: "busy" }],
  });
  expect(requestedUrls(fetchMock)).toEqual([
    "/api/v1/members?team_id=team-1&incl=user&incl=working_state&offset=0&limit=20",
  ]);
});

test("loads a page of participation with the assignment and completion timestamps", async () => {
  const fetchMock = installFetch(
    okJson([
      {
        assignment_id: "assignment-1",
        chapter_id: "chapter-1",
        chapter_index: 1,
        chapter_subtitle: "第 1 话",
        comic_id: "comic-1",
        comic_title: "春日来信",
        roles: [{ role: 2, assigned_at: 1000, completed_at: null }],
      },
    ]),
  );
  const loader = createMemberParticipationLoader(createTestApi(), "member-1");

  expect(await loader(20, 20)).toMatchObject({
    success: true,
    data: [
      {
        assignmentId: "assignment-1",
        comicTitle: "春日来信",
        roles: [{ role: 2, assignedAt: 1000, completedAt: null }],
      },
    ],
  });
  expect(requestedUrls(fetchMock)).toEqual([
    "/api/v1/members/member-1/participations?offset=20&limit=20",
  ]);
});

test("searches nicknames only for non-numeric keywords", async () => {
  const fetchMock = installFetch(okJson([apiMember("member-a")]));
  const search = createMemberSearch(createTestApi(), {
    teamId: "team-1",
    includes: ["user"],
    nickname: "alice",
    role: 2,
  });

  const result = await search(0, 20);

  expect(requestedUrls(fetchMock)).toEqual([
    "/api/v1/members?team_id=team-1&incl=user&offset=0&limit=20&fuzzy_nickname=alice&role=2",
  ]);
  expect(result).toEqual({ success: true, data: [toMemberInfo(apiMember("member-a"))] });
});

test("recalls the exact qid and lists it before nickname matches", async () => {
  const fetchMock = installFetch();
  fetchMock
    .mockResolvedValueOnce(okJson([apiMember("nickname-match")]))
    .mockResolvedValueOnce(okJson([apiMember("qid-match")]));
  const search = createMemberSearch(createTestApi(), {
    teamId: "team-1",
    includes: ["user"],
    nickname: " 123456789 ",
    role: 2,
  });

  const result = await search(0, 20);

  expect(requestedUrls(fetchMock)).toEqual([
    "/api/v1/members?team_id=team-1&incl=user&offset=0&limit=20&fuzzy_nickname=+123456789+&role=2",
    "/api/v1/members?team_id=team-1&incl=user&offset=0&limit=1&qid=123456789&role=2",
  ]);
  expect(result.success ? result.data.map((member) => member.id) : []).toEqual([
    "qid-match",
    "nickname-match",
  ]);
});

test("keeps one copy when the qid member also matches the nickname", async () => {
  const fetchMock = installFetch();
  fetchMock
    .mockResolvedValueOnce(okJson([apiMember("nickname-match"), apiMember("qid-match")]))
    .mockResolvedValueOnce(okJson([apiMember("qid-match")]));
  const search = createMemberSearch(createTestApi(), {
    teamId: "team-1",
    nickname: "123456789",
  });

  const result = await search(0, 20);

  expect(result.success ? result.data.map((member) => member.id) : []).toEqual([
    "qid-match",
    "nickname-match",
  ]);
});

test("carries the displaced member across pages without gaps", async () => {
  const fetchMock = installFetch();
  fetchMock
    .mockResolvedValueOnce(okJson([apiMember("n1"), apiMember("n2"), apiMember("n3")]))
    .mockResolvedValueOnce(okJson([apiMember("qid-match")]))
    .mockResolvedValueOnce(okJson([apiMember("n4"), apiMember("n5"), apiMember("n6")]))
    .mockResolvedValueOnce(okJson([apiMember("n7")]));
  const search = createMemberSearch(createTestApi(), {
    teamId: "team-1",
    nickname: "123456789",
  });

  const first = await search(0, 3);
  const second = await search(3, 3);
  const third = await search(6, 3);

  expect(first.success ? first.data.map((member) => member.id) : []).toEqual([
    "qid-match",
    "n1",
    "n2",
  ]);
  expect(second.success ? second.data.map((member) => member.id) : []).toEqual(["n3", "n4", "n5"]);
  expect(third.success ? third.data.map((member) => member.id) : []).toEqual(["n6", "n7"]);
  expect(requestedUrls(fetchMock).slice(2)).toEqual([
    "/api/v1/members?team_id=team-1&offset=3&limit=3&fuzzy_nickname=123456789",
    "/api/v1/members?team_id=team-1&offset=6&limit=3&fuzzy_nickname=123456789",
  ]);
});

test("surfaces a failed exact recall instead of hiding it", async () => {
  const fetchMock = installFetch();
  fetchMock
    .mockResolvedValueOnce(okJson([apiMember("nickname-match")]))
    .mockResolvedValueOnce(Response.json({ code: 4, message: "成员查询失败" }, { status: 403 }));
  const search = createMemberSearch(createTestApi(), {
    teamId: "team-1",
    nickname: "123456789",
  });

  expect(await search(0, 20)).toMatchObject({ success: false });
});

test("skips the exact recall outside team mode", async () => {
  const fetchMock = installFetch(okJson([apiMember("member-a")]));
  const search = createMemberSearch(createTestApi(), { nickname: "123456789" });

  await search(0, 20);

  expect(requestedUrls(fetchMock)).toEqual([
    "/api/v1/members?offset=0&limit=20&fuzzy_nickname=123456789",
  ]);
});

test("honors the requested offset for a one-shot search", async () => {
  const fetchMock = installFetch(okJson([apiMember("member-a")]));
  const search = createMemberSearch(createTestApi(), {
    teamId: "team-1",
    nickname: "alice",
  });

  await search(20, 20);

  expect(requestedUrls(fetchMock)).toEqual([
    "/api/v1/members?team_id=team-1&offset=20&limit=20&fuzzy_nickname=alice",
  ]);
});
