import { useCallback } from "react";
import type { z } from "zod";
import { useSession } from "@/auth/SessionProvider";
import { SERVER } from "./current";
import { request, type Method, type Result } from "./request";

export type ServerCall<T> = { path: string; method: Method; body?: unknown; answer: z.ZodType<T> };

// As the person who is signed in
export function useServerCall() {
  const { session } = useSession();
  const token = session?.token;
  return useCallback(
    <T>({ path, ...call }: ServerCall<T>): Promise<Result<T>> =>
      request({ ...call, url: `${SERVER}/api/v1/${path}`, token }),
    [token]
  );
}
