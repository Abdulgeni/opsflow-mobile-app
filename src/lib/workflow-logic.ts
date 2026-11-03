import type { Role } from "./storage";
import type { RawStage, Stage, Workflow, WorkflowDetail, WorkflowTransition } from "./types";

type StageInfo = Pick<Workflow, "stages" | "currentStageIndex" | "rejected">;

export const roleLabel = (r: string) => r.charAt(0) + r.slice(1).toLowerCase();

export function normalizeStages(raw: RawStage[]): Stage[] {
  return raw.map((s) => (typeof s === "string" ? { name: s, role: "MANAGER" as const } : s));
}

export const currentStageOf = (wf: StageInfo): Stage | undefined =>
  normalizeStages(wf.stages)[wf.currentStageIndex];

export const isFinalStage = (wf: StageInfo) => wf.currentStageIndex >= wf.stages.length - 1;

export function canActOnCurrentStage(wf: StageInfo, role?: Role): boolean {
  if (!role || wf.rejected || isFinalStage(wf)) return false;
  const stage = currentStageOf(wf);
  if (!stage) return false;
  return role === "ADMIN" || role === stage.role;
}

export function rejectionOf(wf: WorkflowDetail): WorkflowTransition | null {
  const last = wf.transitions[wf.transitions.length - 1];
  return last && last.toStage === "Rejected" ? last : null;
}

export const canReopen = (wf: Pick<Workflow, "rejected">, role?: Role): boolean =>
  !!wf.rejected && role === "ADMIN";
