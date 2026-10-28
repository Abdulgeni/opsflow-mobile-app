import { api } from "./api";
import type { Property, PropertyDetail } from "./types";
export async function fetchProperties(params: { search?: string; status?: string }): Promise<Property[]> {
  const parts: string[] = []; if (params.search) parts.push(`search=${encodeURIComponent(params.search)}`); if (params.status) parts.push(`status=${encodeURIComponent(params.status)}`); const query = parts.length ? `?${parts.join("&")}` : "";
  const res = await api<Property[] | { items: Property[] }>(`/properties${query}`); return Array.isArray(res) ? res : res.items;
}
export const fetchProperty = (id: string) => api<PropertyDetail>(`/properties/${id}`);
export const createMaintenanceRequest = (propertyId: string, description: string) => api(`/properties/${propertyId}/maintenance`, { method: "POST", body: JSON.stringify({ description }) });
export const resolveMaintenanceRequest = (requestId: string) => api(`/properties/maintenance/${requestId}`, { method: "PATCH" });
