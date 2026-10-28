import { useEffect, useState } from "react";
import { QueryClient, useQueryClient } from "@tanstack/react-query";
import { getSocket } from "./socket";
import type { WorkflowComment, WorkflowDetail } from "./types";

export function mergeComment(queryClient: QueryClient, workflowId: string, comment: WorkflowComment) {
  queryClient.setQueryData<WorkflowDetail>(["workflow", workflowId], (old) => {
    if (!old || old.comments.some((c) => c.id === comment.id)) return old;
    return { ...old, comments: [...old.comments, comment] };
  });
}

export function useWorkflowLive(workflowId: string): boolean {
  const queryClient = useQueryClient();
  const [connected, setConnected] = useState(() => getSocket().connected);

  useEffect(() => {
    const socket = getSocket();

    const join = () => {
      setConnected(true);
      socket.emit("joinWorkflow", workflowId);
    };
    const onConnect = () => {
      join();
      queryClient.invalidateQueries({ queryKey: ["workflow", workflowId] });
    };
    const onDisconnect = () => setConnected(false);
    const onComment = (comment: WorkflowComment & { workflowInstanceId?: string }) => {
      if (comment.workflowInstanceId && comment.workflowInstanceId !== workflowId) return;
      mergeComment(queryClient, workflowId, comment);
    };
    const onUpdated = (payload: { id?: string }) => {
      if (payload?.id && payload.id !== workflowId) return;
      queryClient.invalidateQueries({ queryKey: ["workflow", workflowId] });
      queryClient.invalidateQueries({ queryKey: ["workflows"] });
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("comment:new", onComment);
    socket.on("workflow:updated", onUpdated);
    if (socket.connected) join();

    return () => {
      if (socket.connected) socket.emit("leaveWorkflow", workflowId);
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("comment:new", onComment);
      socket.off("workflow:updated", onUpdated);
    };
  }, [workflowId, queryClient]);

  return connected;
}
