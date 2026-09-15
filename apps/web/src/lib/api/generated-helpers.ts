import { apiClient, type RequestOptions } from "./client";
import type { paths } from "./generated";

type PathParam<P extends string> = P extends `${string}{${infer Param}}${infer Rest}`
  ? { [K in Param | keyof PathParam<Rest>]: string }
  : Record<string, never>;

type QueryParams<P extends string> = P extends `${string}?${infer Q}`
  ? { [K in Q extends `${infer Name}&${string}` ? Name : Q]?: string }
  : Record<string, never>;

export type ApiPathKey = keyof paths;

export type ResponseData<
  P extends ApiPathKey,
  M extends keyof paths[P] & keyof paths[P],
> = paths[P][M] extends { responses: { 200: { content: { "application/json": infer T } } } }
  ? T
  : paths[P][M] extends { responses: { 200: { schema: infer S } } }
    ? S
    : never;

export function typedGet<P extends ApiPathKey>(
  path: P,
  options?: RequestOptions
): Promise<unknown> {
  return apiClient.get(path, options);
}

export function typedPost<P extends ApiPathKey>(
  path: P,
  data: unknown,
  options?: RequestOptions
): Promise<unknown> {
  return apiClient.post(path, data, options);
}

export function typedPatch<P extends ApiPathKey>(
  path: P,
  data: unknown,
  options?: RequestOptions
): Promise<unknown> {
  return apiClient.patch(path, data, options);
}

export function typedDelete<P extends ApiPathKey>(
  path: P,
  options?: RequestOptions
): Promise<unknown> {
  return apiClient.delete(path, options);
}
