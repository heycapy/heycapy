import { useEffect, useState, useTransition } from "react";
import { TextButton } from "@/components/ui/TextButton";
import { CloseButton } from "@/components/ui/CloseButton";
import { Toggle } from "@/components/ui/Toggle";
import {
  getPushSetupAction,
  removePushDeviceAction,
  savePushDeviceAction,
  sendTestNotificationAction,
  type PushDevice,
} from "@/app/(app)/actions";
import { BOX, LABEL, SECTION, HINT } from "./settings-constants";
import { TestSendButton } from "./TestSendButton";

type Support = "checking" | "supported" | "iosNeedsInstall" | "unsupported";

function detectSupport(): Support {
  if ("serviceWorker" in navigator && "PushManager" in window && "Notification" in window) {
    return "supported";
  }
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
  const standalone = window.matchMedia("(display-mode: standalone)").matches;
  return isIOS && !standalone ? "iosNeedsInstall" : "unsupported";
}

function deviceName(): string {
  const ua = navigator.userAgent;
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /Firefox\//.test(ua)
      ? "Firefox"
      : /Chrome\//.test(ua)
        ? "Chrome"
        : /Safari\//.test(ua)
          ? "Safari"
          : "Browser";
  const os = /Android/.test(ua)
    ? "Android"
    : /iPhone|iPad|iPod/.test(ua)
      ? "iPhone"
      : /Mac OS X/.test(ua)
        ? "Mac"
        : /Windows/.test(ua)
          ? "Windows"
          : /Linux/.test(ua)
            ? "Linux"
            : "";
  return os ? `${browser} on ${os}` : browser;
}

function keyBytes(base64Url: string): Uint8Array<ArrayBuffer> {
  const base64 = (base64Url + "=".repeat((4 - (base64Url.length % 4)) % 4))
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const raw = atob(base64);
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

async function currentSubscription(): Promise<PushSubscription | null> {
  const registration = await navigator.serviceWorker.getRegistration("/");
  return (await registration?.pushManager.getSubscription()) ?? null;
}

type PushSettingsProps = {
  pending: boolean;
  onDevicesChange?: (any: boolean) => void;
  // one row for this device and nothing else, for the setup dialog
  compact?: boolean;
};

export function PushSettings({ pending, onDevicesChange, compact }: PushSettingsProps) {
  const [support, setSupport] = useState<Support>("checking");
  const [publicKey, setPublicKey] = useState<string | null>(null);
  const [devices, setDevices] = useState<PushDevice[]>([]);
  const [thisEndpoint, setThisEndpoint] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [working, startWorking] = useTransition();

  async function load() {
    const result = await getPushSetupAction();
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setPublicKey(result.publicKey);
    setDevices(result.devices);
  }

  useEffect(() => {
    const detected = detectSupport();
    let cancelled = false;
    void (async () => {
      setSupport(detected);
      // Nothing else waits for this device's subscription: some browsers (push turned off, or
      // Firefox under test) never answer, which would leave the whole block empty
      if (detected === "supported") {
        currentSubscription()
          .then((subscription) => {
            if (!cancelled) setThisEndpoint(subscription?.endpoint ?? null);
          })
          .catch((err) => {
            if (!cancelled) setError(err instanceof Error ? err.message : String(err));
          });
      }
      await load();
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const thisDevice = devices.find((d) => d.endpoint === thisEndpoint);

  const anyDevice = devices.length > 0;
  useEffect(() => {
    onDevicesChange?.(anyDevice);
  }, [anyDevice, onDevicesChange]);

  function handleEnable() {
    setError("");
    startWorking(async () => {
      try {
        if (!publicKey) throw new Error("push isn't ready yet, try again");
        // Safari only shows the prompt when it is asked for straight from the tap
        if ((await Notification.requestPermission()) !== "granted") {
          throw new Error("notifications are blocked — allow them for this site in the browser");
        }
        const registration = await navigator.serviceWorker.register("/sw.js", {
          scope: "/",
          updateViaCache: "none",
        });
        await navigator.serviceWorker.ready;
        // A subscription made with other server keys can't be reused
        await (await registration.pushManager.getSubscription())?.unsubscribe();
        const subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: keyBytes(publicKey),
        });
        const result = await savePushDeviceAction(subscription.toJSON(), deviceName());
        if (!result.ok) {
          await subscription.unsubscribe();
          throw new Error(result.error);
        }
        setThisEndpoint(subscription.endpoint);
        await load();
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      }
    });
  }

  function handleRemove(device: PushDevice) {
    setError("");
    startWorking(async () => {
      try {
        if (device.endpoint === thisEndpoint) {
          await (await currentSubscription())?.unsubscribe();
          setThisEndpoint(null);
        }
        const result = await removePushDeviceAction(device.id);
        if (!result.ok) setError(result.error);
        await load();
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      }
    });
  }

  if (compact) {
    return (
      <div className="flex flex-col gap-2">
        <div className="rounded-control border-border flex items-center justify-between gap-3 border p-3">
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className={LABEL}>push on this device</span>
            <span className={HINT}>
              {thisDevice
                ? "on, this device will get your reminders"
                : "notifications on this phone or computer, no extra app needed"}
            </span>
          </div>
          {support === "supported" && (
            <Toggle
              label="push on this device"
              value={thisDevice !== undefined}
              disabled={working || pending || (!thisDevice && !publicKey)}
              onChange={(on) => (on ? handleEnable() : thisDevice && handleRemove(thisDevice))}
            />
          )}
        </div>
        {support === "iosNeedsInstall" && (
          <p className={HINT}>
            on iPhone, push works from the home screen app: tap share → add to home screen, then
            open heycapy from there and turn push on
          </p>
        )}
        {support === "unsupported" && (
          <p className={HINT}>this browser can&apos;t show push notifications</p>
        )}
        {error && <p className="text-destructive font-ui text-2xs">{error}</p>}
      </div>
    );
  }

  return (
    <div className={BOX}>
      <span className={SECTION}>push</span>
      <p className={HINT}>notifications on this phone or computer, no extra app needed</p>

      {support === "supported" && (
        <div className="flex items-center justify-between">
          <div className="flex flex-col gap-0.5">
            <span className={LABEL}>this device</span>
            <span className={HINT}>{thisDevice ? "on" : "off"}</span>
          </div>
          {thisDevice ? (
            <TextButton
              type="button"
              onClick={() => handleRemove(thisDevice)}
              disabled={working || pending}
              className="text-2xs"
            >
              turn off
            </TextButton>
          ) : (
            <TextButton
              type="button"
              onClick={handleEnable}
              disabled={working || pending || !publicKey}
              className="text-2xs"
            >
              {working ? "turning on..." : "turn on"}
            </TextButton>
          )}
        </div>
      )}
      {support === "iosNeedsInstall" && (
        <p className={HINT}>
          on iPhone, push works from the home screen app: tap share → add to home screen, then open
          heycapy from there and turn push on
        </p>
      )}
      {support === "unsupported" && (
        <p className={HINT}>this browser can&apos;t show push notifications</p>
      )}

      {devices.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <span className={LABEL}>devices</span>
          <ul className="flex flex-col gap-1">
            {devices.map((device) => (
              <li key={device.id} className="flex items-center justify-between gap-2">
                <span className="text-foreground/80 font-ui truncate text-xs">
                  {device.name}
                  {device.endpoint === thisEndpoint && " (this device)"}
                  <span className="text-muted-foreground">
                    {" "}
                    · added{" "}
                    {device.addedAt.toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                </span>
                <CloseButton
                  type="button"
                  onClick={() => handleRemove(device)}
                  disabled={working || pending}
                  aria-label={`remove ${device.name}`}
                  className="text-2xs"
                />
              </li>
            ))}
          </ul>
          <TestSendButton
            disabled={pending || working}
            onSend={() => sendTestNotificationAction("push")}
          />
        </div>
      )}

      {error && <p className="text-destructive font-ui text-2xs">{error}</p>}
    </div>
  );
}
