import { z } from "zod";
import { DEVICE_NAME_MAX_LENGTH } from "@heycapy/core/auth/constants";
import { request, type Result } from "@/server/request";
import { UNNAMED_DEVICE } from "./constants";

export const Session = z.object({
  token: z.string().min(1),
  user: z.object({ id: z.number().int(), email: z.string() }),
});
export type Session = z.infer<typeof Session>;

// Only a server with no email set up sends the code back
const CodeSent = z.object({ devCode: z.string().optional() });

export function sendCode(server: string, email: string): Promise<Result<{ devCode?: string }>> {
  return request({
    url: `${server}/api/v1/auth/otp`,
    method: "POST",
    body: { email },
    answer: CodeSent,
  });
}

export function createSession(
  server: string,
  email: string,
  code: string,
  device: string | null
): Promise<Result<Session>> {
  const deviceName = device?.trim().slice(0, DEVICE_NAME_MAX_LENGTH) || UNNAMED_DEVICE;
  return request({
    url: `${server}/api/v1/auth/token`,
    method: "POST",
    body: { email, code, deviceName },
    answer: Session,
  });
}

export function endSession(server: string, token: string): Promise<Result<undefined>> {
  return request({
    url: `${server}/api/v1/auth/token`,
    method: "DELETE",
    token,
    answer: z.undefined(),
  });
}
