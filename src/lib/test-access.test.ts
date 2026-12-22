import { describe, it, expect, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({
  prisma: {},
}));

import { evaluateTestAccess } from "./test-access";

describe("evaluateTestAccess", () => {
  it("allows free tests regardless of enrollment or hold", () => {
    expect(
      evaluateTestAccess({
        isFree: true,
        isAdmin: false,
        grantStatus: "HELD",
        hasVerifiedEnrollment: false,
      })
    ).toEqual({ allowed: true, source: "FREE" });
  });

  it("allows admins regardless of grant or enrollment", () => {
    expect(
      evaluateTestAccess({
        isFree: false,
        isAdmin: true,
        grantStatus: "HELD",
        hasVerifiedEnrollment: false,
      })
    ).toEqual({ allowed: true, source: "ADMIN" });
  });

  it("allows direct ACTIVE grant without course enrollment", () => {
    expect(
      evaluateTestAccess({
        isFree: false,
        isAdmin: false,
        grantStatus: "ACTIVE",
        hasVerifiedEnrollment: false,
      })
    ).toEqual({ allowed: true, source: "GRANT" });
  });

  it("blocks HELD grant even when student has a verified course enrollment", () => {
    expect(
      evaluateTestAccess({
        isFree: false,
        isAdmin: false,
        grantStatus: "HELD",
        hasVerifiedEnrollment: true,
      })
    ).toEqual({ allowed: false, source: "HELD" });
  });

  it("allows verified course enrollment when no grant override exists", () => {
    expect(
      evaluateTestAccess({
        isFree: false,
        isAdmin: false,
        grantStatus: null,
        hasVerifiedEnrollment: true,
      })
    ).toEqual({ allowed: true, source: "ENROLLMENT" });
  });

  it("denies access when not free, not admin, no grant, and not enrolled", () => {
    expect(
      evaluateTestAccess({
        isFree: false,
        isAdmin: false,
        grantStatus: null,
        inviteStatus: null,
        hasVerifiedEnrollment: false,
      })
    ).toEqual({ allowed: false, source: "NONE" });
  });

  it("allows ACTIVE email invite without enrollment or direct grant", () => {
    expect(
      evaluateTestAccess({
        isFree: false,
        isAdmin: false,
        grantStatus: null,
        inviteStatus: "ACTIVE",
        hasVerifiedEnrollment: false,
      })
    ).toEqual({ allowed: true, source: "EMAIL_INVITE" });
  });

  it("blocks HELD email invite even when student has a verified course enrollment", () => {
    expect(
      evaluateTestAccess({
        isFree: false,
        isAdmin: false,
        grantStatus: null,
        inviteStatus: "HELD",
        hasVerifiedEnrollment: true,
      })
    ).toEqual({ allowed: false, source: "HELD" });
  });

  it("blocks HELD direct grant even when email invite is ACTIVE", () => {
    expect(
      evaluateTestAccess({
        isFree: false,
        isAdmin: false,
        grantStatus: "HELD",
        inviteStatus: "ACTIVE",
        hasVerifiedEnrollment: false,
      })
    ).toEqual({ allowed: false, source: "HELD" });
  });

  it("allows ACTIVE direct grant even when email invite is HELD", () => {
    expect(
      evaluateTestAccess({
        isFree: false,
        isAdmin: false,
        grantStatus: "ACTIVE",
        inviteStatus: "HELD",
        hasVerifiedEnrollment: false,
      })
    ).toEqual({ allowed: true, source: "GRANT" });
  });
});
