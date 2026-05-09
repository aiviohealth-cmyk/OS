// @ts-nocheck
import type React from "react";
import { useFormValidation, type FormErrors } from "@/hooks/useFormValidation";
import { Input } from "../atoms/Input";
import { Button } from "../atoms/Button";
import { Card, CardContent, CardHeader } from "../molecules/Card";
import { Form } from "../molecules/Form";

interface ContactFormValues {
  name: string;
  email: string;
  phone: string;
  message: string;
}

const validateContactForm = (values: any): FormErrors => {
  const errors: FormErrors = {};

  if (!values.name?.trim()) {
    errors.name = "Name ist erforderlich";
  } else if (values.name.trim().length < 2) {
    errors.name = "Name muss mindestens 2 Zeichen lang sein";
  }

  if (!values.email?.trim()) {
    errors.email = "E-Mail ist erforderlich";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
    errors.email = "Bitte geben Sie eine gültige E-Mail-Adresse ein";
  }

  if (values.phone && !/^[\d\s\-+()]+$/.test(values.phone)) {
    errors.phone = "Bitte geben Sie eine gültige Telefonnummer ein";
  }

  if (!values.message?.trim()) {
    errors.message = "Nachricht ist erforderlich";
  } else if (values.message.trim().length < 10) {
    errors.message = "Nachricht muss mindestens 10 Zeichen lang sein";
  }

  return errors;
};

interface FormExampleProps {
  onSubmit?: (values: ContactFormValues) => Promise<void>;
}

export const FormExample: React.FC<FormExampleProps> = ({ onSubmit }) => {
  const form = useFormValidation({
    initialValues: {
      name: "",
      email: "",
      phone: "",
      message: "",
    },
    validate: validateContactForm,
    onSubmit: async (values) => {
      if (onSubmit) {
        await onSubmit(values as ContactFormValues);
      }
    },
  });

  return (
    <Card>
      <CardHeader>
        <h2 className="text-h3 font-semibold">Kontaktformular</h2>
        <p className="text-caption text-slate-600 dark:text-slate-400 mt-2">
          Dieses Formular demonstriert Validierungsmuster
        </p>
      </CardHeader>
      <CardContent>
        <Form onSubmit={form.handleSubmit}>
          <Input
            id="name"
            label="Name *"
            placeholder="Vollständiger Name"
            {...form.getFieldProps("name")}
            error={form.touched.name ? form.errors.name : undefined}
            helperText={
              !form.errors.name
                ? "Geben Sie Ihren vollständigen Namen ein"
                : undefined
            }
          />

          <Input
            id="email"
            label="E-Mail *"
            type="email"
            placeholder="name@example.com"
            {...form.getFieldProps("email")}
            error={form.touched.email ? form.errors.email : undefined}
            helperText={
              !form.errors.email
                ? "Wir kontaktieren Sie unter dieser Adresse"
                : undefined
            }
          />

          <Input
            id="phone"
            label="Telefon"
            type="tel"
            placeholder="+49 (0) 30 12345678"
            {...form.getFieldProps("phone")}
            error={form.touched.phone ? form.errors.phone : undefined}
            helperText={
              !form.errors.phone
                ? "Optional: Telefonnummer für Rückfragen"
                : undefined
            }
          />

          <div>
            <label
              htmlFor="message"
              className="block text-body font-medium text-slate-900 dark:text-slate-50 mb-2"
            >
              Nachricht *
            </label>
            <textarea
              id="message"
              placeholder="Ihre Nachricht..."
              className={`
                w-full px-3 py-2 text-body rounded-md border
                ${
                  form.touched.message && form.errors.message
                    ? "border-error-500 focus:ring-error-500"
                    : "border-slate-300 dark:border-slate-700 focus:ring-primary-500"
                }
                bg-white dark:bg-slate-900
                text-slate-900 dark:text-slate-50
                placeholder-slate-500 dark:placeholder-slate-400
                focus:outline-none focus:ring-2 focus:border-transparent
                disabled:opacity-disabled disabled:cursor-not-allowed
                transition-colors
                resize-none h-32 font-mono text-sm
              `}
              {...form.getFieldProps("message")}
            />
            {form.touched.message && form.errors.message && (
              <p className="text-caption text-error-600 dark:text-error-400 mt-1">
                {form.errors.message}
              </p>
            )}
            {!form.errors.message && (
              <p className="text-caption text-slate-600 dark:text-slate-400 mt-1">
                Mindestens 10 Zeichen erforderlich
              </p>
            )}
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            disabled={form.isSubmitting}
            isLoading={form.isSubmitting}
          >
            Senden
          </Button>
        </Form>
      </CardContent>
    </Card>
  );
};

FormExample.displayName = "FormExample";
