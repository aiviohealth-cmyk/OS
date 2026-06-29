import { redirect } from "next/navigation";

export default function NutzerverwaltungRedirect() {
  redirect("/settings/mein-pflegedienst?tab=mitarbeiter");
}
