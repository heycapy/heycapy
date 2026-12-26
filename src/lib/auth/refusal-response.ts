import type { LoginRefusal } from "./login";

const STATUS = { invalid: 400, wrongCode: 401, limited: 429, failed: 502 } as const;

export function refusalResponse({ reason, error }: LoginRefusal, limitedForMs: number): Response {
  return Response.json(
    { error },
    {
      status: STATUS[reason],
      ...(reason === "limited" && {
        headers: { "retry-after": String(Math.ceil(limitedForMs / 1000)) },
      }),
    }
  );
}
