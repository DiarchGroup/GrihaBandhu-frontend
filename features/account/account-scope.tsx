"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { userActionTracker } from "@/lib/client/user-action";
const AccountSubject = createContext<string | null>(null);
/** Identity comes from an authenticated server layout, never browser storage. */
export function AccountScopeProvider({
  userId,
  organizationId,
  children,
}: {
  userId: string;
  organizationId?: string | null;
  children: ReactNode;
}) {
  const subject = userId.trim() || null;
  const scopeKey = JSON.stringify([subject, organizationId ?? null]);
  useEffect(() => {
    userActionTracker.setAccountSubject(scopeKey);
    window.dispatchEvent(new Event("account-subject-changed"));
  }, [subject, scopeKey]);
  return (
    <AccountSubject.Provider value={subject}>
      <ScopedQueryClient key={scopeKey}>{children}</ScopedQueryClient>
    </AccountSubject.Provider>
  );
}
function ScopedQueryClient({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 30_000, refetchOnWindowFocus: false },
        },
      }),
  );
  useEffect(
    () => () => {
      void client.cancelQueries().catch(() => undefined);
      client.clear();
    },
    [client],
  );
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
export function useAccountSubject(): string | null {
  return useContext(AccountSubject);
}
