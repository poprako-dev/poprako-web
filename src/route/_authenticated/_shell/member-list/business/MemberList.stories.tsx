import { type JSX, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { MemberList } from "@/route/_authenticated/_shell/member-list/business/MemberList";
import { MemberCard } from "@/route/_authenticated/_shell/member-list/business/member/MemberCard";
import { EmbeddedMemberList } from "@/route/_authenticated/_shell/member-list/business/EmbeddedMemberList";
import { MemberListFilterHeader } from "@/route/_authenticated/_shell/member-list/business/MemberListFilterHeader";
import { MemberDetailModal } from "@/route/_authenticated/_shell/member-list/business/MemberDetailModal";
import type { RoleFilter } from "@/route/_authenticated/_shell/member-list/business/member-list-type";
import type { MemberInfo, MemberParticipation } from "@/route/business/identity/member";
import type { Result } from "@/shared/utility/result";

const now = Date.now();

// ── Mock Builders ─────────────────────────────────

function makeMockMember(idx: number): MemberInfo {
  return {
    id: `member-${String(idx)}`,
    userId: `user-${String(idx)}`,
    teamId: "team-1",
    user: {
      id: `user-${String(idx)}`,
      qq: `100${String(idx)}0000`,
      name: ["苍井翔太", "草莓大福", "云雀小队", "星河制作", "翡翠工坊"][idx % 5] ?? "",
      avatarUrl:
        "data:image/svg+xml," +
        encodeURIComponent(
          '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" fill="gray"/></svg>',
        ),
      isSuperAdmin: idx === 0,
      lastActiveAt: now - 1000 * 60 * 60 * idx,
      createdAt: now - 1000 * 60 * 60 * 24 * 30,
      updatedAt: now - 1000 * 60 * 60 * idx,
    },
    roles: (1 << idx % 7) | (idx === 0 ? 128 : 0),
    workingState: idx % 2 === 0 ? "busy" : "idle",
    createdAt: now - 1000 * 60 * 60 * 24 * 30,
    updatedAt: now - 1000 * 60 * 60 * idx,
  };
}

const MOCK_MEMBERS = Array.from({ length: 24 }, (_, i) => makeMockMember(i));

async function mockLoadMembers(offset: number, limit: number): Promise<Result<MemberInfo[]>> {
  await new Promise((r) => setTimeout(r, 400));
  return { success: true, data: MOCK_MEMBERS.slice(offset, offset + limit) };
}

// ── MemberList Story ──────────────────────────────

const meta: Meta<typeof MemberList> = {
  title: "features/MemberList",
  component: MemberList,
  parameters: { layout: "fullscreen" },
};

export default meta;
type Story = StoryObj<typeof MemberList>;

function MemberListDemo(): JSX.Element {
  const [fuzzyName, setFuzzyName] = useState("");
  const [activeRole, setActiveRole] = useState<RoleFilter | null>(null);

  return (
    <div className="h-screen p-6 bg-surface-slate-50">
      <MemberList
        fuzzyName={fuzzyName}
        onChangeFuzzyName={setFuzzyName}
        activeRole={activeRole}
        onChangeRole={setActiveRole}
        onCreateMember={() => {
          return;
        }}
        onLoadMembers={mockLoadMembers}
      />
    </div>
  );
}

export const Default: Story = {
  render: () => <MemberListDemo />,
};

// ── EmbeddedMemberList Story ──────────────────────

export const Embedded: StoryObj<typeof EmbeddedMemberList> = {
  render: () => (
    <div className="h-screen p-6 bg-surface-slate-50">
      <EmbeddedMemberList onLoadMembers={mockLoadMembers} />
    </div>
  ),
};

export const RoleStates: StoryObj<typeof MemberCard> = {
  render: () => (
    <div className="max-w-md space-y-3 p-6">
      {[0, 2, 14, 127].map((roles) => (
        <MemberCard key={roles} member={{ ...makeMockMember(0), roles }} />
      ))}
    </div>
  ),
};

const WORKLOAD_MEMBER = makeMockMember(0);
const PARTICIPATIONS: MemberParticipation[] = Array.from({ length: 8 }, (_, index) => ({
  assignmentId: `assignment-${String(index)}`,
  chapterId: `chapter-${String(index)}`,
  chapterIndex: index + 1,
  chapterSubtitle: `第 ${String(index + 1)} 话`,
  comicId: "comic-1",
  comicTitle: "春日来信",
  roles: [
    { role: 2, assignedAt: now, completedAt: index === 0 ? null : now },
    ...(index === 0 ? [{ role: 4, assignedAt: now, completedAt: now }] : []),
  ],
}));

function mockLoadParticipations(): Promise<Result<MemberParticipation[]>> {
  return Promise.resolve({ success: true, data: PARTICIPATIONS });
}

function MemberWorkloadDemo(): JSX.Element {
  const [open, setOpen] = useState(false);

  return (
    <div className="max-w-80 p-4">
      <MemberCard
        member={WORKLOAD_MEMBER}
        onClick={() => {
          setOpen(true);
        }}
      />
      {open && (
        <MemberDetailModal
          member={WORKLOAD_MEMBER}
          loadParticipations={mockLoadParticipations}
          onClose={() => {
            setOpen(false);
          }}
          onUpdateRole={() => Promise.resolve({ success: true, data: undefined })}
        />
      )}
    </div>
  );
}

export const Workload: Story = {
  render: () => <MemberWorkloadDemo />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const card = canvas.getByRole("button", { name: /苍井翔太/ });
    const name = within(card).getByRole("heading");
    const tag = within(card).getByText("忙碌");
    const gap = tag.getBoundingClientRect().left - name.getBoundingClientRect().right;

    await expect(tag).toBeVisible();
    await expect(getComputedStyle(tag).flexShrink).toBe("0");
    await expect(gap).toBeLessThan(8);

    await userEvent.click(card);
    const dialog = within(await canvas.findByRole("dialog", { name: "苍井翔太" }));
    const assignments = dialog.getByRole("region", { name: "参与分工" });
    const comicTitle = await within(assignments).findByText("春日来信");

    await waitFor(async () => {
      await expect(comicTitle).toBeVisible();
      await expect(within(assignments).getByRole("button", { name: "翻译 未完成" })).toBeVisible();
      await expect(
        within(assignments).getByText("第 5 话").getBoundingClientRect().bottom,
      ).toBeLessThanOrEqual(assignments.getBoundingClientRect().bottom);
      await expect(assignments.scrollHeight).toBeGreaterThan(assignments.clientHeight);
      await expect(dialog.getByRole("button", { name: "确认" })).toBeVisible();
    });
    const chapter = within(assignments).getByText("第 1 话");
    const parent = chapter.parentElement;
    if (!parent) throw new Error("缺少章节行");
    const row = within(parent);
    const translation = row.getByRole("button", { name: "翻译 未完成" });
    const proof = row.getByRole("button", { name: "校对 已完成" });
    await expect(translation.offsetTop).toBe(proof.offsetTop);
    await userEvent.hover(proof);
    const tip = await within(canvasElement.ownerDocument.body).findByRole("tooltip");
    await expect(tip).toHaveTextContent(/校对 · 已完成分配 .+完成 /);
    await userEvent.unhover(proof);
  },
};

// ── FilterHeader Story ────────────────────────────

function FilterHeaderDemo(): JSX.Element {
  const [fuzzyName, setFuzzyName] = useState("");
  const [activeRole, setActiveRole] = useState<RoleFilter | null>(null);
  return (
    <div className="p-6 bg-surface-slate-50 max-w-xl">
      <MemberListFilterHeader
        activeFuzzyName={fuzzyName}
        onChangeFuzzyName={setFuzzyName}
        activeRole={activeRole}
        onChangeRole={setActiveRole}
        onCreateMember={() => {
          return;
        }}
      />
    </div>
  );
}

export const FilterHeader: StoryObj<typeof MemberListFilterHeader> = {
  render: () => <FilterHeaderDemo />,
};
