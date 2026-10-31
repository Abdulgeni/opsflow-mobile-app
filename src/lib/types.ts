export type PropertyStatus = "AVAILABLE" | "OCCUPIED" | "UNDER_MAINTENANCE" | "DECOMMISSIONED";
export type MaintenanceStatus = "OPEN" | "IN_PROGRESS" | "RESOLVED";
export interface Property { id: string; name: string; address: string; type: string; status: PropertyStatus; }
export interface MaintenanceRequest { id: string; description: string; status: MaintenanceStatus; createdAt: string; resolvedAt: string | null; }
export interface PropertyDetail extends Property { maintenanceRequests: MaintenanceRequest[]; occupancyRecords?: { id: string; client: { id: string; name: string } }[]; }

export type StageRole = "ADMIN" | "MANAGER" | "STAFF";

export type RawStage = string | { name: string; role: StageRole };
export interface Stage {
  name: string;
  role: StageRole;
}

export interface Workflow {
  rejected?: boolean;
  id: string;
  title: string;
  stages: RawStage[];
  currentStageIndex: number;
  createdAt: string;
  linkedEntityType?: string | null;
  linkedEntityName?: string | null;
}

export interface WorkflowTransition {
  id: string;
  fromStage: string;
  toStage: string;
  comment: string | null;
  createdAt: string;
  actor: { name: string };
}

export interface WorkflowComment {
  id: string;
  body: string;
  createdAt: string;
  author: { name: string };
}

export interface WorkflowDetail extends Workflow {
  transitions: WorkflowTransition[];
  comments: WorkflowComment[];
}
