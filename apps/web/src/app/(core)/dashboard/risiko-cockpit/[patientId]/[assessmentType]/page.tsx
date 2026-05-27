"use client";

import { useParams, useRouter } from "next/navigation";
import { AssessmentForm } from "@/components/organisms/assessments/AssessmentForm";

type AssessmentType = "barthel" | "braden" | "nrs" | "sturzrisiko" | "bmi" | "mini-cog";

export default function AssessmentFormPage() {
  const params = useParams();
  const router = useRouter();
  const patientId = params.patientId as string;
  const assessmentType = params.assessmentType as AssessmentType;

  const handleSuccess = () => {
    router.push("/dashboard/risiko-cockpit");
  };

  const handleCancel = () => {
    router.back();
  };

  return (
    <div className="container mx-auto max-w-2xl p-4">
      <div className="mb-6">
        <h1 className="text-2xl font-bold capitalize">
          {assessmentType === "nrs" ? "NRS" : assessmentType === "bmi" ? "BMI" : assessmentType}{" "}
          Assessment erfassen
        </h1>
        <p className="text-sm text-gray-600">Patient ID: {patientId}</p>
      </div>

      <AssessmentForm
        patientId={patientId}
        assessmentType={assessmentType}
        onSuccess={handleSuccess}
        onCancel={handleCancel}
      />
    </div>
  );
}
