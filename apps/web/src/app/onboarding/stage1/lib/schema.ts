import { z } from "zod";

export const stage1Schema = z.object({
  serviceName: z.string().min(1, "Pflegedienst-Name ist erforderlich"),
  location: z.string().min(1, "Ort/Adresse ist erforderlich"),
  phone: z.string().min(1, "Telefonnummer ist erforderlich"),
});

export type Stage1FormData = z.infer<typeof stage1Schema>;
