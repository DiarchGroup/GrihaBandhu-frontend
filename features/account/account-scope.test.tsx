import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { beforeEach, afterEach, expect, it, vi } from "vitest";
import { AccountScopeProvider, useAccountSubject } from "./account-scope";
import NotificationInbox from "./notifications";
import AccountPreferences from "./preferences";
vi.mock("next/link", () => ({
  default: ({ children, href }: { children: ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));
let root: Root;
let host: HTMLDivElement;
let client: QueryClient;
const inbox = (owner: string) => ({
  items: [
    {
      id: owner,
      title: `Private ${owner} notification`,
      body: `Only ${owner} may see this`,
      resource_path: "/account-documents?project=fixture",
      read_at: null,
      created_at: "2026-10-01T12:00:00Z",
    },
  ],
  unread: 1,
  nextBefore: null,
});
beforeEach(() => {
  (
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true;
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
});
afterEach(async () => {
  await act(() => root.unmount());
  client.clear();
  host.remove();
  vi.unstubAllGlobals();
});
async function render(subject?: string) {
  await act(async () => {
    root.render(
      <QueryClientProvider client={client}>
        {subject ? (
          <AccountScopeProvider userId={subject}>
            <NotificationInbox />
          </AccountScopeProvider>
        ) : (
          <NotificationInbox />
        )}
      </QueryClientProvider>,
    );
  });
}
async function settle() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 10));
  });
}
it("keeps private inboxes separate from outer cache and the previous identity", async () => {
  let finishB!: (response: Response) => void;
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(new Response(JSON.stringify(inbox("user-a"))))
    .mockReturnValueOnce(
      new Promise<Response>((resolve) => {
        finishB = resolve;
      }),
    );
  vi.stubGlobal("fetch", fetcher);
  client.setQueryData(["notification-pages", "user-a"], {
    pages: [inbox("untrusted-outer-cache")],
    pageParams: [""],
  });
  await render("user-a");
  await settle();
  expect(host.textContent).toContain("Private user-a notification");
  expect(host.textContent).not.toContain("untrusted-outer-cache");
  await render("user-b");
  expect(host.textContent).not.toContain("user-a");
  await act(async () => {
    finishB(new Response(JSON.stringify(inbox("user-b"))));
  });
  await settle();
  expect(host.textContent).not.toContain("user-a");
  expect(host.textContent).toContain("Private user-b notification");
});

it("isolates subject-free project caches and cancels prior identity work", async () => {
  let finishOld!: (value: { allowed: boolean; label: string }) => void;
  let finishB!: (value: { allowed: boolean; label: string }) => void;
  const old = new Promise<{ allowed: boolean; label: string }>((resolve) => {
    finishOld = resolve;
  });
  const next = new Promise<{ allowed: boolean; label: string }>((resolve) => {
    finishB = resolve;
  });
  const clients: QueryClient[] = [];
  let aCalls = 0;
  function ProjectProbe() {
    const subject = useAccountSubject();
    const inner = useQueryClient();
    if (!clients.includes(inner)) clients.push(inner);
    const query = useQuery({
      queryKey: ["project-access", "same-project"],
      queryFn: () =>
        subject === "project-a"
          ? ++aCalls === 1
            ? Promise.resolve({ allowed: true, label: "Private A document" })
            : old
          : next,
    });
    return query.data?.allowed ? (
      <div>
        {query.data.label}
        <button>Edit private project</button>
      </div>
    ) : (
      <p>{query.isPending ? "Checking project" : "Project access denied"}</p>
    );
  }
  const project = async (subject: string) => {
    await act(async () => {
      root.render(
        <QueryClientProvider client={client}>
          <AccountScopeProvider userId={subject}>
            <ProjectProbe />
          </AccountScopeProvider>
        </QueryClientProvider>,
      );
    });
    await settle();
  };
  await project("project-a");
  expect(host.textContent).toContain("Private A document");
  await act(async () => {
    void clients[0].invalidateQueries({
      queryKey: ["project-access", "same-project"],
    });
  });
  await project("project-b");
  expect(clients[0]).not.toBe(clients[1]);
  expect(clients[0].getQueryCache().getAll()).toHaveLength(0);
  expect(host.textContent).not.toContain("Private A");
  expect(host.querySelector("button")).toBeNull();
  await act(async () => {
    finishB({ allowed: false, label: "Denied B" });
    finishOld({ allowed: true, label: "Late private A" });
  });
  await settle();
  expect(host.textContent).toContain("Project access denied");
  expect(host.textContent).not.toContain("private A");
  expect(host.querySelector("button")).toBeNull();
});

it("fails closed without a server-authenticated account scope", async () => {
  const fetcher = vi.fn();
  vi.stubGlobal("fetch", fetcher);
  await render();
  expect(host.textContent).toContain("Account access is unavailable");
  expect(fetcher).not.toHaveBeenCalled();
});

it("suppresses a previous subject's late saved-preference event after identity changes", async () => {
  let finishSave!: (response: Response) => void;
  const saved = new Promise<Response>((resolve) => {
    finishSave = resolve;
  });
  const fetcher = vi.fn((path: string, init?: RequestInit) => {
    if (init?.method === "PATCH") return saved;
    if (path.includes("erasure-requests"))
      return Promise.resolve(
        new Response(
          JSON.stringify({
            items: [],
            nextBefore: null,
            executionSupported: false,
            retainedRecordsMessage: "No data erased",
          }),
        ),
      );
    return Promise.resolve(
      new Response(
        JSON.stringify({ inAppNotifications: true, analyticsEnabled: false }),
      ),
    );
  });
  vi.stubGlobal("fetch", fetcher);
  const changes = vi.fn();
  window.addEventListener("account-preferences-changed", changes);
  const renderPreferences = async (subject: string) => {
    await act(async () => {
      root.render(
        <QueryClientProvider client={client}>
          <AccountScopeProvider userId={subject}>
            <AccountPreferences />
          </AccountScopeProvider>
        </QueryClientProvider>,
      );
    });
    await settle();
  };
  await renderPreferences("late-a");
  const analytics = host.querySelectorAll<HTMLInputElement>(
    'input[type="checkbox"]',
  )[1];
  await act(async () => {
    analytics.click();
  });
  const save = Array.from(
    host.querySelectorAll<HTMLButtonElement>("button"),
  ).find((button) => button.textContent === "Save account preferences");
  expect(save).toBeDefined();
  await act(async () => {
    save!.click();
  });
  await renderPreferences("late-b");
  await act(async () => {
    finishSave(
      new Response(
        JSON.stringify({ inAppNotifications: true, analyticsEnabled: true }),
      ),
    );
  });
  await settle();
  expect(changes).not.toHaveBeenCalled();
  expect(
    host.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')[1]
      .checked,
  ).toBe(false);
  window.removeEventListener("account-preferences-changed", changes);
});

it("isolates static organization caches when one account changes active tenant", async () => {
  function OrganizationProbe({ label }: { label: string }) {
    const query = useQuery({
      queryKey: ["organization-documents"],
      queryFn: () => Promise.resolve(label),
      staleTime: Infinity,
    });
    return <p>{query.data ?? "Loading organization"}</p>;
  }
  const show = async (organizationId: string, label: string) =>
    act(async () =>
      root.render(
        <QueryClientProvider client={client}>
          <AccountScopeProvider
            userId="same-user"
            organizationId={organizationId}
          >
            <OrganizationProbe label={label} />
          </AccountScopeProvider>
        </QueryClientProvider>,
      ),
    );
  await show("org-a", "Private org A files");
  await settle();
  expect(host.textContent).toContain("Private org A files");
  await show("org-b", "No access to org A");
  expect(host.textContent).not.toContain("Private org A files");
  await settle();
  expect(host.textContent).toContain("No access to org A");
});
