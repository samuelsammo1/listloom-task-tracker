import { describe, expect, it } from "vitest";
import {
  listNameSchema,
  loginSchema,
  parseTaskFilter,
  signupSchema,
  taskTitleSchema,
  uuidSchema,
} from "@/lib/taskflow.schemas";

describe("TaskFlow input validation", () => {
  it("trims a valid list name", () => {
    expect(listNameSchema.parse("  Launch plan  ")).toBe("Launch plan");
  });

  it("rejects empty and overlong list names", () => {
    expect(listNameSchema.safeParse("   ").success).toBe(false);
    expect(listNameSchema.safeParse("a".repeat(81)).success).toBe(false);
  });

  it("trims tasks and rejects empty or overlong titles", () => {
    expect(taskTitleSchema.parse("  Send the proposal ")).toBe("Send the proposal");
    expect(taskTitleSchema.safeParse("").success).toBe(false);
    expect(taskTitleSchema.safeParse("a".repeat(201)).success).toBe(false);
  });

  it("requires a valid email and password at login", () => {
    expect(loginSchema.safeParse({ email: "", password: "" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "not-an-email", password: "secret" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "person@example.com", password: "secret" }).success).toBe(true);
  });

  it("requires at least eight password characters at signup", () => {
    expect(signupSchema.safeParse({ email: "person@example.com", password: "short" }).success).toBe(false);
    expect(signupSchema.safeParse({ email: "person@example.com", password: "eightchars" }).success).toBe(true);
  });

  it("accepts only valid UUID record identifiers", () => {
    expect(uuidSchema.safeParse("not-a-uuid").success).toBe(false);
    expect(uuidSchema.safeParse("d73f0f0f-196f-4d24-bbc5-23d06a0f0aa5").success).toBe(true);
  });

  it("falls back to the all-task filter for unknown URL values", () => {
    expect(parseTaskFilter("open")).toBe("open");
    expect(parseTaskFilter("done")).toBe("done");
    expect(parseTaskFilter("tampered")).toBe("all");
  });
});
