import { z } from "zod";
import { REQUEST_TIMEOUT_MS, UNEXPECTED_ERROR, UNREACHABLE_ERROR } from "./constants";

export type Result<T> = { ok: true; value: T } | { ok: false; error: string };

export type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

// Either kind of zod schema
export type Answer<T> = {
  safeParse: (data: unknown) => { success: true; data: T } | { success: false };
};

type Call<T> = {
  url: string;
  method: Method;
  body?: unknown;
  token?: string;
  answer: Answer<T>;
};

const Refusal = z.object({ error: z.string() });

export async function request<T>({
  url,
  method,
  body,
  token,
  answer,
}: Call<T>): Promise<Result<T>> {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      method,
      signal: abort.signal,
      // Only the token says who is calling, never a cookie the phone may have kept
      credentials: "omit",
      headers: {
        ...(body !== undefined && { "content-type": "application/json" }),
        ...(token && { authorization: `Bearer ${token}` }),
      },
      ...(body !== undefined && { body: JSON.stringify(body) }),
    });
    const text = await response.text();
    const data = parsed(text);
    if (!response.ok) {
      const refusal = Refusal.safeParse(data);
      return { ok: false, error: refusal.success ? refusal.data.error : UNEXPECTED_ERROR };
    }
    const valid = answer.safeParse(data);
    return valid.success ? { ok: true, value: valid.data } : { ok: false, error: UNEXPECTED_ERROR };
  } catch {
    return { ok: false, error: UNREACHABLE_ERROR };
  } finally {
    clearTimeout(timer);
  }
}

function parsed(text: string): unknown {
  if (text === "") return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}
