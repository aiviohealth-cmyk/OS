import { toast as sonnerToast } from "sonner";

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
      duration: options?.duration, // undefined means no auto-dismiss
    });
  },
  loading: (message: string) => {
    return sonnerToast.loading(message);
  },
  promise: async <T>(
    promise: Promise<T>,
    msgs: { loading: string; success: string; error: string }
  ) => {
    return sonnerToast.promise(promise, msgs);
  },
};

export { toast as default };
