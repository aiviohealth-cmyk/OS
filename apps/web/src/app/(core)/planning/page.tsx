import { MSWProvider } from "@/components/providers/MSWProvider";
import { PlanningBoard } from "@/components/planning/PlanningBoard";

export const metadata = {
  title: "Tourenplanung | Aivio Health",
};

export default function PlanningPage() {
  return (
    <MSWProvider>
      <PlanningBoard />
    </MSWProvider>
  );
}
