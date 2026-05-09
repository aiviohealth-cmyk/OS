export type PlanSnapshot = {
  id: string;
  versionNumber: number;
  label: string;
  status: "draft" | "published";
  autoAssigned: boolean;
  createdAt: string;
  publishedAt: string | null;
};
