"use client";

import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import { Select } from "@/components/atoms/Select";
import { Modal } from "@/components/molecules/Modal";
import { useState } from "react";
import { useRouter } from "next/navigation";

// ─── Types ───────────────────────────────────────────────────────────────────

interface FormData {
  name: string;
  type: "ambulant" | "wg" | "tagespflege" | "intensiv" | "sonstiges";
  description: string;
}

// ─── Create SubTenant Page ────────────────────────────────────────────────────

export default function StandortAnlegenPage() {
  const router = useRouter();
  const [form, setForm] = useState<FormData>({
    name: "",
    type: "ambulant",
    description: "",
  });
  const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>({});
  const [submitting, setSubmitting] = useState(false);

  const validate = (): boolean => {
    const newErrors: Partial<Record<keyof FormData, string>> = {};
    if (!form.name.trim()) {
      newErrors.name = "Name ist erforderlich";
    } else if (form.name.length > 60) {
      newErrors.name = "Name darf maximal 60 Zeichen haben";
    }
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (field: keyof FormData, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleClose = () => {
    router.back();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      // TODO: call API to create sub-tenant, then navigate back
      router.back();
    } catch (error) {
      console.error("Failed to create sub-tenant:", error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal isOpen={true} onClose={handleClose} title="Neuen Teilmandanten anlegen">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Name"
          value={form.name}
          onChange={(e) => handleChange("name", e.target.value)}
          error={errors.name}
          maxLength={60}
          required
        />
        <Select
          label="Typ"
          value={form.type}
          onValueChange={(value) => handleChange("type", value as FormData["type"])}
        >
          <option value="ambulant">Ambulant</option>
          <option value="wg">WG</option>
          <option value="tagespflege">Tagespflege</option>
          <option value="intensiv">Intensiv</option>
          <option value="sonstiges">Sonstiges</option>
        </Select>
        <Input
          label="Beschreibung (optional)"
          value={form.description}
          onChange={(e) => handleChange("description", e.target.value)}
          maxLength={200}
          helperText="Maximal 200 Zeichen"
        />
        <div className="flex gap-2 justify-end pt-2">
          <Button type="button" variant="secondary" onClick={handleClose}>
            Abbrechen
          </Button>
          <Button type="submit" variant="primary" isLoading={submitting}>
            + Standort
          </Button>
        </div>
      </form>
    </Modal>
  );
}
