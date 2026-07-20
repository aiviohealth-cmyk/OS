export interface AiFinding {
  type: string;
  severity: "info" | "warning" | "error";
  title: string;
  description: string;
  recommendation?: string;
}
