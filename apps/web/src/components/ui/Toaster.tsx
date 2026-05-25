"use client";

import { Toaster as SonnerToaster, toast as sonnerToast } from "sonner";

export interface ToastOptions {
  duration?: number;
}

export const toast = {
  success: (message: string, options?: ToastOptions) => {
    return sonnerToast.success(message, {
      duration: options?.duration ?? 4000,
    });
  },
  error: (message: string, options?: ToastOptions) => {
    return sonnerToast.error(message, {
      duration: options?.duration,
    });
  },
  loading: (message: string) => {
    return sonnerToast.loading(message);
  },
  promise: async <T,>(
    promise: Promise<T>,
    msgs: { loading: string; success: string; error: string }
  ) => {
    return sonnerToast.promise(promise, msgs);
  },
};

export const useToast = () => toast;

export function Toaster() {
  return (
    <SonnerToaster
      position="bottom-center"
      toastOptions={{
        style: {
          backgroundColor: "#fff",
          color: "#0f172a",
          border: "1px solid #e2e8f0",
          borderRadius: "8px",
          boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)",
          fontSize: "14px",
          fontWeight: 500,
        },
        className: "font-sans",
      }}
      icons={{
        success: (
          <svg
            xmlns="http://www3.org/2000/svg"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#34D399"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <title>Success</title>
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
            <path d="m9 11 3 3L22 4" />
          </svg>
        ),
        error: (
          <svg
            xmlns="http://www3.org/2000/svg"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#EF4444"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <title>Error</title>
            <circle cx="12" cy="12" r="10" />
            <path d="m15 9-6 6" />
            <path d="m9 9 6 6" />
          </svg>
        ),
      }}
    />
  );
}
