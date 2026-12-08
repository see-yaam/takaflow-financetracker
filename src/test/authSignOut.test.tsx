import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { ReactNode } from "react";
import { renderHook, act, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

vi.mock("@/integrations/supabase/client", async () => {
  const m = await import("./mocks/supabase");
  return { supabase: m.supabaseMock.client };
});
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), loading: vi.fn(), dismiss: vi.fn() } }));

import { supabaseMock } from "./mocks/supabase";
import { seedStoredSession } from "./helpers";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";

const UID = "user-a";

function renderAuth() {
  const qc = new QueryClient();
  qc.setQueryData(["wallets", UID], [{ id: "w1" }]);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={qc}>
      <AuthProvider>{children}</AuthProvider>
    </QueryClientProvider>
  );
  return { qc, ...renderHook(() => useAuth(), { wrapper }) };
}

beforeEach(() => {
  localStorage.clear();
  supabaseMock.reset();
  seedStoredSession(UID);
  localStorage.setItem("TAKAPERSIST_CACHE_V1", "{}");
  localStorage.setItem("takaflow_privacy_mode", "true");
  localStorage.setItem("unrelated_key", "keep");
});

afterEach(() => vi.restoreAllMocks());

describe("signOut", () => {
  it("clears the session, the query cache and the app's local data", async () => {
    const { result, qc } = renderAuth();
    await waitFor(() => expect(result.current.user?.id).toBe(UID));

    await act(() => result.current.signOut());

    expect(result.current.user).toBeNull();
    expect(qc.getQueryData(["wallets", UID])).toBeUndefined();
    expect(localStorage.getItem("sb-testproject-auth-token")).toBeNull();
    expect(localStorage.getItem("TAKAPERSIST_CACHE_V1")).toBeNull();
    expect(localStorage.getItem("takaflow_privacy_mode")).toBeNull();
    expect(localStorage.getItem("unrelated_key")).toBe("keep");
    expect(supabaseMock.client.auth.signOut).toHaveBeenCalled();
  });
});
