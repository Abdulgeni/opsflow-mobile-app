import {
  canActOnCurrentStage, currentStageOf, isFinalStage, normalizeStages, rejectionOf, roleLabel, canReopen,
} from "../workflow-logic";
import type { RawStage, WorkflowDetail } from "../types";

const stages: RawStage[] = [
  { name: "Submitted", role: "STAFF" },
  { name: "Manager Review", role: "MANAGER" },
  { name: "Approved", role: "ADMIN" },
];

const at = (currentStageIndex: number, extra: { rejected?: boolean } = {}) => ({
  stages,
  currentStageIndex,
  ...extra,
});

describe("normalizeStages", () => {
  it("treats a legacy plain-string stage as Manager-authorized, like the backend", () => {
    expect(normalizeStages(["Review"])).toEqual([{ name: "Review", role: "MANAGER" }]);
  });
  it("leaves stages that already carry a role unchanged", () => {
    expect(normalizeStages(stages)).toEqual(stages);
  });
});

describe("currentStageOf / isFinalStage", () => {
  it("returns the stage at the current index", () => {
    expect(currentStageOf(at(1))).toEqual({ name: "Manager Review", role: "MANAGER" });
  });
  it("knows only the last stage is final", () => {
    expect(isFinalStage(at(1))).toBe(false);
    expect(isFinalStage(at(2))).toBe(true);
  });
});

describe("canActOnCurrentStage", () => {
  it("lets only the stage's own role act, plus Admin as an override", () => {
    expect(canActOnCurrentStage(at(0), "STAFF")).toBe(true);
    expect(canActOnCurrentStage(at(0), "MANAGER")).toBe(false);
    expect(canActOnCurrentStage(at(0), "ADMIN")).toBe(true);
    expect(canActOnCurrentStage(at(1), "MANAGER")).toBe(true);
    expect(canActOnCurrentStage(at(1), "STAFF")).toBe(false);
  });
  it("never lets Executive or Client accounts act", () => {
    expect(canActOnCurrentStage(at(0), "EXECUTIVE")).toBe(false);
    expect(canActOnCurrentStage(at(1), "EXECUTIVE")).toBe(false);
    expect(canActOnCurrentStage(at(0), "CLIENT")).toBe(false);
  });
  it("denies everyone when there is no signed-in role", () => {
    expect(canActOnCurrentStage(at(0), undefined)).toBe(false);
  });
  it("denies everyone, Admin included, once the workflow is complete", () => {
    expect(canActOnCurrentStage(at(2), "ADMIN")).toBe(false);
  });
  it("denies everyone, Admin included, once the workflow is rejected", () => {
    expect(canActOnCurrentStage(at(1, { rejected: true }), "ADMIN")).toBe(false);
    expect(canActOnCurrentStage(at(1, { rejected: true }), "MANAGER")).toBe(false);
  });
});

describe("rejectionOf", () => {
  const entry = (id: string, toStage: string) => ({
    id, fromStage: "x", toStage, comment: null, createdAt: "2026-01-01T00:00:00Z", actor: { name: "A" },
  });
  const detail = (transitions: ReturnType<typeof entry>[]) =>
    ({ ...at(1), id: "w", title: "t", createdAt: "", transitions, comments: [] }) as unknown as WorkflowDetail;

  it("returns the final audit entry when it is a rejection", () => {
    const rejected = entry("2", "Rejected");
    expect(rejectionOf(detail([entry("1", "Manager Review"), rejected]))).toBe(rejected);
  });
  it("returns null when the latest entry is anything else", () => {
    expect(rejectionOf(detail([entry("1", "Rejected"), entry("2", "Approved")]))).toBeNull();
  });
  it("returns null for an empty audit trail", () => {
    expect(rejectionOf(detail([]))).toBeNull();
  });
});

describe("roleLabel", () => {
  it("title-cases a role", () => {
    expect(roleLabel("MANAGER")).toBe("Manager");
  });
});

describe("canReopen", () => {
  it("is offered only to an Admin, and only for a rejected workflow", () => {
    expect(canReopen({ rejected: true }, "ADMIN")).toBe(true);
    expect(canReopen({ rejected: true }, "MANAGER")).toBe(false);
    expect(canReopen({ rejected: true }, "STAFF")).toBe(false);
    expect(canReopen({ rejected: true }, "EXECUTIVE")).toBe(false);
    expect(canReopen({ rejected: true }, undefined)).toBe(false);
  });
  it("is not offered when the workflow is not rejected", () => {
    expect(canReopen({ rejected: false }, "ADMIN")).toBe(false);
    expect(canReopen({}, "ADMIN")).toBe(false);
  });
});
