import { describe, it, expect } from "vitest";
import { avatarPathFromUrl, dataUrlToBlob, isInlineAvatar } from "@/lib/avatarStorage";

describe("avatar storage helpers", () => {
  it("detects inline avatars and converts data URLs", () => {
    expect(isInlineAvatar("data:image/jpeg;base64,AAAA")).toBe(true);
    expect(isInlineAvatar("https://x.supabase.co/storage/v1/object/public/avatars/u/a.jpg")).toBe(false);
    const blob = dataUrlToBlob("data:image/png;base64,aGVsbG8=");
    expect(blob.type).toBe("image/png");
    expect(blob.size).toBe(5);
  });
  it("extracts our own object path from a public URL", () => {
    expect(avatarPathFromUrl("https://p.supabase.co/storage/v1/object/public/avatars/uid-1/avatar-1.jpg?v=2")).toBe("uid-1/avatar-1.jpg");
    expect(avatarPathFromUrl("https://elsewhere.com/a.jpg")).toBeNull();
  });
});
