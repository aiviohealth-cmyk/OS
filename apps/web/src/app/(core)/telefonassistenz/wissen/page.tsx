import { WissenDashboard } from "@/components/telefonassistenz/WissenDashboard";
import { TelephoneToastContainer } from "@/components/telefonassistenz/TelephoneToast";

export const metadata = { title: "Wissensdatenbank – Telefonassistenz – orai" };

export default function WissenRoute() {
  return (
    <>
      <WissenDashboard />
      <TelephoneToastContainer />
    </>
  );
}
