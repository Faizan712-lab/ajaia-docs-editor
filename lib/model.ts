export const users = [
  {
    id: "user-alice",
    name: "Alice Chen",
    email: "alice@ajaia.demo",
    avatar_color: "#e5deff",
  },
  {
    id: "user-bob",
    name: "Bob Patel",
    email: "bob@ajaia.demo",
    avatar_color: "#c9ebff",
  },
  {
    id: "user-maya",
    name: "Maya Lin",
    email: "maya@ajaia.demo",
    avatar_color: "#fce1cb",
  },
];
export type User = (typeof users)[number];
export type Role = "viewer" | "editor" | "owner";
export type Doc = {
  id: string;
  title: string;
  owner_id: string;
  owner: string;
  role: Role;
  updated_at: string;
  shares: number;
};
export type FullDoc = Doc & { content: string };
export function allowed(
  role: unknown,
  action: "read" | "edit" | "share" | "delete",
) {
  return (
    role === "owner" ||
    (role === "editor" && (action === "read" || action === "edit")) ||
    (role === "viewer" && action === "read")
  );
}
export function fileError(file: Pick<File, "name" | "size">) {
  if (!/\.(txt|md)$/i.test(file.name)) return "Choose a .txt or .md file.";
  if (!file.size) return "This file is empty.";
  if (file.size > 2 * 1024 * 1024) return "File exceeds the 2 MB limit.";
}
