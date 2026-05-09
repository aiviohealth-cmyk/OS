"use client";

import { useState, useCallback } from "react";

export type ValidationRule = {
  validate: (value: any) => boolean;
  message: string;
};

export type FormFields = Record<string, any>;

export type FormErrors = Record<string, string>;

export type FormTouched = Record<string, boolean>;

interface UseFormValidationOptions {
  initialValues: FormFields;
  onSubmit?: (values: FormFields) => void | Promise<void>;
  validate?: (values: FormFields) => FormErrors;
}

export function useFormValidation({ initialValues, onSubmit, validate }: UseFormValidationOptions) {
  const [values, setValues] = useState<FormFields>(initialValues);
  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<FormTouched>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validateField = useCallback(
    (name: string, value: any) => {
      if (!validate) return "";

      const allErrors = validate({ ...values, [name]: value });
      return allErrors[name] || "";
    },
    [values, validate]
  );

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      const { name, value, type } = e.target;

      let fieldValue: any = value;
      if (type === "checkbox") {
        fieldValue = (e.target as HTMLInputElement).checked;
      } else if (type === "number") {
        fieldValue = value ? Number.parseFloat(value) : "";
      }

      setValues((prev) => ({ ...prev, [name]: fieldValue }));

      if (touched[name]) {
        const fieldError = validateField(name, fieldValue);
        setErrors((prev) => ({
          ...prev,
          [name]: fieldError,
        }));
      }
    },
    [touched, validateField]
  );

  const handleBlur = useCallback(
    (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      const { name } = e.target;

      setTouched((prev) => ({ ...prev, [name]: true }));

      const fieldError = validateField(name, values[name]);
      setErrors((prev) => ({
        ...prev,
        [name]: fieldError,
      }));
    },
    [values, validateField]
  );

  const handleSubmit = useCallback(
    async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();

      if (!validate) {
        if (onSubmit) {
          setIsSubmitting(true);
          try {
            await onSubmit(values);
          } finally {
            setIsSubmitting(false);
          }
        }
        return;
      }

      const newErrors = validate(values);
      setErrors(newErrors);

      const allTouched: FormTouched = {};
      for (const key of Object.keys(values)) {
        allTouched[key] = true;
      }
      setTouched(allTouched);

      if (Object.keys(newErrors).length === 0) {
        if (onSubmit) {
          setIsSubmitting(true);
          try {
            await onSubmit(values);
          } finally {
            setIsSubmitting(false);
          }
        }
      }
    },
    [values, validate, onSubmit]
  );

  const reset = useCallback(() => {
    setValues(initialValues);
    setErrors({});
    setTouched({});
    setIsSubmitting(false);
  }, [initialValues]);

  const setFieldValue = useCallback((name: string, value: any) => {
    setValues((prev) => ({ ...prev, [name]: value }));
  }, []);

  const setFieldError = useCallback((name: string, error: string) => {
    setErrors((prev) => ({ ...prev, [name]: error }));
  }, []);

<<<<<<< HEAD
  const setFieldTouched = useCallback((name: string, touched: boolean = true) => {
=======
  const setFieldTouched = useCallback((name: string, touched = true) => {
>>>>>>> develop
    setTouched((prev) => ({ ...prev, [name]: touched }));
  }, []);

  return {
    values,
    errors,
    touched,
    isSubmitting,
    handleChange,
    handleBlur,
    handleSubmit,
    reset,
    setFieldValue,
    setFieldError,
    setFieldTouched,
    getFieldProps: (name: string) => ({
      name,
      value: values[name],
      onChange: handleChange,
      onBlur: handleBlur,
    }),
  };
}
