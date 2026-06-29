import { redirect } from "next/navigation";

export default function MitarbeitendeRedirect() {
  redirect("/settings/mein-pflegedienst?tab=mitarbeiter");
}
