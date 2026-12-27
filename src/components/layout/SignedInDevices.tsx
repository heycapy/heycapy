import { useEffect, useState, useTransition } from "react";
import { TextButton } from "@/components/ui/TextButton";
import { getSignedInDevicesAction, signOutDeviceAction } from "@/app/(app)/actions";
import type { SignedInDevice } from "@/lib/auth/api-tokens";
import { ConfirmRow } from "./ConfirmRow";
import { BOX, HINT, MUTED, SECTION } from "./settings-constants";

export function SignedInDevices() {
  const [devices, setDevices] = useState<SignedInDevice[]>([]);
  const [confirming, setConfirming] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    let cancelled = false;
    getSignedInDevicesAction()
      .then((result) => {
        if (cancelled) return;
        if (result.ok) setDevices(result.devices);
        else setError(result.error);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function signOut(id: number) {
    setError("");
    startTransition(async () => {
      try {
        const result = await signOutDeviceAction(id);
        if (!result.ok) {
          setError(result.error);
          return;
        }
        setDevices((list) => list.filter((device) => device.id !== id));
        setConfirming(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      }
    });
  }

  if (devices.length === 0 && !error) return null;

  return (
    <div className={BOX}>
      <span className={SECTION}>signed-in devices</span>
      <p className={MUTED}>
        phones and tablets using the heycapy app with your account. browsers aren&apos;t listed.
      </p>
      {devices.length > 0 && (
        <ul className="flex flex-col gap-3">
          {devices.map((device) => (
            <li key={device.id} className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="font-ui truncate text-xs">{device.name}</span>
                  <span className={HINT}>
                    last used{" "}
                    {device.lastUsedAt.toLocaleDateString(undefined, { dateStyle: "medium" })}
                  </span>
                </div>
                {confirming !== device.id && (
                  <TextButton
                    type="button"
                    variant="destructive"
                    aria-label={`sign out ${device.name}`}
                    onClick={() => setConfirming(device.id)}
                    disabled={pending}
                    className="shrink-0"
                  >
                    sign out
                  </TextButton>
                )}
              </div>
              {confirming === device.id && (
                <ConfirmRow
                  text="sign this device out?"
                  onConfirm={() => signOut(device.id)}
                  onCancel={() => setConfirming(null)}
                  disabled={pending}
                />
              )}
            </li>
          ))}
        </ul>
      )}
      {error && (
        <p role="alert" className="text-destructive font-ui text-xs">
          {error}
        </p>
      )}
    </div>
  );
}
