import { PlanningBoard } from "@/components/planning/PlanningBoard";
import { MSWProvider } from "@/components/providers/MSWProvider";

export const metadata = {
  title: "Tourenplanung | Aivio Health",
};

export default function PlanningPage() {
  return (
    <MSWProvider>
      <div className="page-transition-in">
        <PlanningBoard />
      </div>
    </MSWProvider>
  );
}
