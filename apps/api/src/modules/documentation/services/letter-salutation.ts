import type { salutationTypeEnum } from "@orai/db";

export interface SalutationConfig {
  greeting: string;
  titlePrefix: string;
}

export type SalutationType = (typeof salutationTypeEnum.enumValues)[number];

export function getSalutationConfig(
  salutation: SalutationType | null | undefined
): SalutationConfig {
  switch (salutation) {
    case "herr":
      return {
        greeting: "Sehr geehrter Herr",
        titlePrefix: "Herr",
      };
    case "frau":
      return {
        greeting: "Sehr geehrte Frau",
        titlePrefix: "Frau",
      };
    default:
      return {
        greeting: "Guten Tag",
        titlePrefix: "",
      };
  }
}

export function buildSalutationLine(
  salutation: SalutationType | null | undefined,
  firstName: string,
  lastName: string
): string {
  const config = getSalutationConfig(salutation);

  if (salutation === "divers" || salutation === "keine_angabe" || salutation == null) {
    return `${config.greeting} ${firstName} ${lastName},`;
  }

  return `${config.greeting} ${lastName},`;
}
