import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export type EntityType = "patients" | "staff";

export interface UploadResponse {
  importId: string;
  detectedSourceSystem: string | null;
  suggestedMapping: Record<string, string>;
  sourceColumns: string[];
}

export interface ImportSession {
  importId: string;
  status:
    | "mapping"
    | "reviewing"
    | "importing"
    | "done"
    | "cancelled"
    | "error";
  entityType: EntityType;
  totalRows: number;
  validRows: number;
  errorRows: number;
  skippedRows: number;
}

export interface ImportRow {
  rowIndex: number;
  status: "ok" | "error" | "skipped";
  data: Record<string, string>;
  errors?: Record<string, string>;
  duplicateOf?: string;
}

export interface ImportRowsResponse {
  rows: ImportRow[];
  total: number;
  page: number;
  limit: number;
}

function getAuthToken(): string | null {
  return typeof window !== "undefined"
    ? localStorage.getItem("auth-token")
    : null;
}

function apiBase(): string {
  return process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";
}

async function uploadFile(
  entityType: EntityType,
  file: File,
): Promise<UploadResponse> {
  const form = new FormData();
  form.append("file", file);
  const token = getAuthToken();
  const res = await fetch(`${apiBase()}/api/v1/import/${entityType}/upload`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: form,
  });
  if (!res.ok) throw new Error(`Upload failed: ${res.status}`);
  return res.json() as Promise<UploadResponse>;
}

async function fetchSession(
  entityType: EntityType,
  importId: string,
): Promise<ImportSession> {
  const token = getAuthToken();
  const res = await fetch(
    `${apiBase()}/api/v1/import/${entityType}/${importId}`,
    {
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    },
  );
  if (!res.ok) throw new Error(`Session fetch failed: ${res.status}`);
  return res.json() as Promise<ImportSession>;
}

async function patchMapping(
  entityType: EntityType,
  importId: string,
  mapping: Record<string, string>,
): Promise<void> {
  const token = getAuthToken();
  const res = await fetch(
    `${apiBase()}/api/v1/import/${entityType}/${importId}/mapping`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ mapping }),
    },
  );
  if (!res.ok) throw new Error(`Mapping update failed: ${res.status}`);
}

async function getRows(
  entityType: EntityType,
  importId: string,
  page: number,
  limit: number,
): Promise<ImportRowsResponse> {
  const token = getAuthToken();
  const res = await fetch(
    `${apiBase()}/api/v1/import/${entityType}/${importId}/rows?page=${page}&limit=${limit}`,
    {
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    },
  );
  if (!res.ok) throw new Error(`Rows fetch failed: ${res.status}`);
  return res.json() as Promise<ImportRowsResponse>;
}

async function postConfirm(
  entityType: EntityType,
  importId: string,
): Promise<void> {
  const token = getAuthToken();
  const res = await fetch(
    `${apiBase()}/api/v1/import/${entityType}/${importId}/confirm`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    },
  );
  if (!res.ok) throw new Error(`Confirm failed: ${res.status}`);
}

async function postCancel(
  entityType: EntityType,
  importId: string,
): Promise<void> {
  const token = getAuthToken();
  const res = await fetch(
    `${apiBase()}/api/v1/import/${entityType}/${importId}/cancel`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    },
  );
  if (!res.ok) throw new Error(`Cancel failed: ${res.status}`);
}

export function useImportSession(entityType: EntityType) {
  const queryClient = useQueryClient();

  const uploadMutation = useMutation({
    mutationFn: (file: File) => uploadFile(entityType, file),
  });

  const importId = uploadMutation.data?.importId ?? null;

  const sessionQuery = useQuery({
    queryKey: ["import-session", entityType, importId],
    queryFn: () => fetchSession(entityType, importId!),
    enabled: !!importId,
  });

  const mappingMutation = useMutation({
    mutationFn: (mapping: Record<string, string>) =>
      patchMapping(entityType, importId!, mapping),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["import-session", entityType, importId],
      });
    },
  });

  const confirmMutation = useMutation({
    mutationFn: () => postConfirm(entityType, importId!),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["import-session", entityType, importId],
      });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: () => postCancel(entityType, importId!),
  });

  return {
    importId,
    detectedSourceSystem: uploadMutation.data?.detectedSourceSystem ?? null,
    suggestedMapping: uploadMutation.data?.suggestedMapping ?? {},
    sourceColumns: uploadMutation.data?.sourceColumns ?? [],
    session: sessionQuery.data ?? null,
    upload: uploadMutation.mutateAsync,
    isUploading: uploadMutation.isPending,
    uploadError: uploadMutation.error,
    updateMapping: mappingMutation.mutateAsync,
    isMappingPending: mappingMutation.isPending,
    mappingError: mappingMutation.error,
    confirm: confirmMutation.mutateAsync,
    isConfirming: confirmMutation.isPending,
    confirmError: confirmMutation.error,
    cancel: cancelMutation.mutateAsync,
    isCancelling: cancelMutation.isPending,
  };
}

export function useImportRows(
  entityType: EntityType,
  importId: string | null,
  page: number,
  limit = 20,
) {
  return useQuery({
    queryKey: ["import-rows", entityType, importId, page, limit],
    queryFn: () => getRows(entityType, importId!, page, limit),
    enabled: !!importId,
    placeholderData: (prev) => prev,
  });
}
