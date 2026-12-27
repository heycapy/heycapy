import { DEV_WEB_PORT, HOSTED_URL } from "./constants";

type Surroundings = {
  // EXPO_PUBLIC_API_URL
  override: string | undefined;
  dev: boolean;
  // Where the phone loaded the app from while developing, e.g. "192.168.1.17:8081"
  expoHost: string | undefined;
};

// While developing, the web app runs on the computer that serves this one
export function serverAddress({ override, dev, expoHost }: Surroundings): string {
  if (override) return override.replace(/\/+$/, "");
  const computer = dev ? expoHost?.split(":")[0] : undefined;
  return computer ? `http://${computer}:${DEV_WEB_PORT}` : HOSTED_URL;
}
