import { describe, it, expect } from "vitest";
import { generateBatchTempPassword, deriveNameFromEmail } from "./test-invite-account";

describe("test-invite-account helpers", () => {
  it("generates readable batch temp passwords with HKA- prefix", () => {
    const p1 = generateBatchTempPassword();
    const p2 = generateBatchTempPassword();
    expect(p1).toMatch(/^HKA-[A-HJ-NP-Z2-9]{6}$/);
    expect(p2).toMatch(/^HKA-[A-HJ-NP-Z2-9]{6}$/);
    expect(p1).not.toBe(p2);
  });

  it("derives readable student names from email local parts", () => {
    expect(deriveNameFromEmail("rahim.ahmed@gmail.com")).toBe("Rahim Ahmed");
    expect(deriveNameFromEmail("sadia_khan2026@yahoo.com")).toBe("Sadia Khan");
    expect(deriveNameFromEmail("12345@example.com")).toBe("Student");
  });
});
