import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, cleanup, act } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

const { rpcMock, signInWithOtpMock, verifyOtpMock, updateUserMock } = vi.hoisted(() => ({
  rpcMock: vi.fn(),
  signInWithOtpMock: vi.fn(),
  verifyOtpMock: vi.fn(),
  updateUserMock: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    rpc: rpcMock,
    auth: {
      signInWithOtp: signInWithOtpMock,
      verifyOtp: verifyOtpMock,
      updateUser: updateUserMock,
    },
  },
}));

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));

import Signup from "@/pages/Signup";

describe("Signup OTP flow", () => {
  beforeEach(() => {
    if (!document.elementFromPoint) {
      document.elementFromPoint = () => null;
    }
    rpcMock.mockReset();
    signInWithOtpMock.mockReset();
    verifyOtpMock.mockReset();
    updateUserMock.mockReset();
  });

  afterEach(async () => {
    await act(async () => {
      await new Promise((r) => setTimeout(r, 60));
    });
    cleanup();
  });

  it("shows Account Already Exists popup without sending an OTP when email is already registered", async () => {
    rpcMock.mockResolvedValue({ data: true, error: null });

    render(
      <MemoryRouter>
        <Signup />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: " Existing@Example.com " },
    });
    fireEvent.click(screen.getByRole("button", { name: /send 6-digit code/i }));

    await waitFor(() => expect(screen.getByText(/account already exists/i)).toBeInTheDocument());
    expect(rpcMock).toHaveBeenCalledWith("check_email_registered", {
      target_email: "existing@example.com",
    });
    expect(signInWithOtpMock).not.toHaveBeenCalled();
  });

  it("sends signup OTP when email is not registered", async () => {
    rpcMock.mockResolvedValue({ data: false, error: null });
    signInWithOtpMock.mockResolvedValue({ data: {}, error: null });

    render(
      <MemoryRouter>
        <Signup />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: "newuser@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: /send 6-digit code/i }));

    await waitFor(() => expect(signInWithOtpMock).toHaveBeenCalledTimes(1));
    expect(signInWithOtpMock).toHaveBeenCalledWith({
      email: "newuser@example.com",
      options: { shouldCreateUser: true },
    });
    expect(await screen.findByText(/6-digit verification code/i)).toBeInTheDocument();
  });
});

