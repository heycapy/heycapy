import { createContext, use, useEffect, useMemo, useState, type PropsWithChildren } from "react";
import { BackHandler } from "react-native";
import { useRouter } from "expo-router";
import { TODAY } from "@/buckets/constants";
import { SidePanel } from "@/components/SidePanel";
import { BucketOf } from "./BucketOf";

type Panel = { open: (bucketId: number) => void; close: () => void };
const Context = createContext<Panel | null>(null);

export function useBucketPanel(): Panel {
  const value = use(Context);
  if (!value) throw new Error("useBucketPanel needs a BucketPanel above it");
  return value;
}

export function BucketPanel({ children }: PropsWithChildren) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  // Stays until the panel is out of sight
  const [bucketId, setBucketId] = useState<number>();
  const panel = useMemo(
    () => ({
      open: (id: number) => {
        setBucketId(id);
        setOpen(true);
      },
      close: () => setOpen(false),
    }),
    []
  );

  useEffect(() => {
    if (!open) return;
    const listener = BackHandler.addEventListener("hardwareBackPress", () => {
      panel.close();
      return true;
    });
    return () => listener.remove();
  }, [open, panel]);

  return (
    <Context value={panel}>
      <SidePanel
        side="right"
        open={open}
        onOpenChange={setOpen}
        onClosed={() => setBucketId(undefined)}
        panel={
          bucketId !== undefined && (
            <BucketOf
              key={bucketId}
              id={bucketId}
              closing={!open}
              onClose={panel.close}
              onRemoved={() => {
                panel.close();
                router.dismissTo({ pathname: "/", params: { bucket: TODAY } });
              }}
            />
          )
        }
      >
        {children}
      </SidePanel>
    </Context>
  );
}
