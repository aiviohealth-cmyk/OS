import { DailySchedule } from "@/components/screens/DailySchedule";
<<<<<<< HEAD
import { Breadcrumb } from "@/components/molecules/Breadcrumb";
import { FeatureOverlayTrigger } from "@/components/molecules/FeatureOverlayTrigger";

export const metadata = {
  title: "Tagesplan | Aivio Health",
};

export default function ToursPage() {
  return (
    <>
      <FeatureOverlayTrigger
        id="demo-tours"
        title="Tourenplanung"
        body="Planen Sie Touren per Drag & Drop, lassen Sie KI optimale Routen vorschlagen und überwachen Sie den Status Ihrer Pflegekräfte in Echtzeit."
        ctaLabel="Mehr erfahren"
        ctaHref="/onboarding"
      />
      <div className="bg-white dark:bg-slate-800 border-b border-slate-100 dark:border-slate-700 px-4 py-2">
        <Breadcrumb items={[{ label: "Startseite", href: "/" }, { label: "Tagesplan" }]} />
      </div>
      <DailySchedule />
    </>
  );
=======

export const metadata = {
  title: "Mein Tag | Aivio Health",
};

export default function ToursPage() {
  return <DailySchedule />;
>>>>>>> develop
}
