import { api } from "./api";
import type { Workflow, WorkflowComment, WorkflowDetail } from "./types";

export * from "./workflow-logic";

export const fetchWorkflows = () => api<Workflow[]>("/workflows");
export const fetchWorkflow = (id: string) => api<WorkflowDetail>(`/workflows/${id}`);

export const advanceWorkflow = (id: string, comment?: string) =>
  api(`/workflows/${id}/advance`, { method: "POST", body: JSON.stringify({ comment }) });

export const rejectWorkflow = (id: string, comment?: string) =>
  api(`/workflows/${id}/reject`, { method: "POST", body: JSON.stringify({ comment }) });

export const postWorkflowComment = (id: string, body: string) =>
  api<WorkflowComment>(`/workflows/${id}/comments`, { method: "POST", body: JSON.stringify({ body }) });

export const reopenWorkflow = (id: string, comment: string) =>
  api(`/workflows/${id}/reopen`, { method: "POST", body: JSON.stringify({ comment }) });
