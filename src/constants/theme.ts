import { Platform } from "react-native";
export const colors = { charcoal: "#1A1A1A", gold: "#C5A059", ivory: "#FAF9F6", white: "#FFFFFF", ink: "#1A1C1C", muted: "#6B6B6B", border: "#E2E2E2", danger: "#9C3D2E", dangerBg: "#F3DEDA" };
export const serif = Platform.select({ ios: "Georgia", default: "serif" });
