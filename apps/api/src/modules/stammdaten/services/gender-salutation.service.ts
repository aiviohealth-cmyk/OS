import { SalutationEnum } from "../../../schemas/stammdaten.js";

export function deriveGenderFromSalutation(salutation: string | undefined): string | undefined {
  if (!salutation) return undefined;
  switch (salutation) {
    case "herr":
      return "male";
    case "frau":
      return "female";
    case "divers":
    case "keine_angabe":
      return "other";
    default:
      return undefined;
  }
}

export function deriveSalutationFromGender(gender: string | undefined): string | undefined {
  if (!gender) return undefined;
  switch (gender) {
    case "male":
      return "herr";
    case "female":
      return "frau";
    case "other":
      return "divers";
    default:
      return undefined;
  }
}

export function applyPatientAutoDerivation(data: any): any {
  const result = { ...data };
  if (result.salutation && (result.gender === null || result.gender === undefined)) {
    result.gender = deriveGenderFromSalutation(result.salutation);
  }
  if (result.gender && (result.salutation === null || result.salutation === undefined)) {
    result.salutation = deriveSalutationFromGender(result.gender);
  }
  return result;
}

export function applyStaffAutoDerivation(data: any): any {
  const result = { ...data };
  if (result.salutation && (result.gender === null || result.gender === undefined)) {
    result.gender = deriveGenderFromSalutation(result.salutation);
  }
  if (result.gender && (result.salutation === null || result.salutation === undefined)) {
    result.salutation = deriveSalutationFromGender(result.gender);
  }
  return result;
}
