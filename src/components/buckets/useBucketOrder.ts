import { useEffect, useState } from "react";
import { notify } from "@/components/ui/notify";
import { reorderBucketsAction } from "@/app/(app)/bucket-actions";
import { useLayoutStore } from "@/store/layout";

export type BucketOrder = {
  order: number[];
  setOrder: (order: number[]) => void;
  saveOrder: () => Promise<void>;
};

// The order as it's being dragged, until the server has it
export function useBucketOrder(serverOrder: number[]): BucketOrder {
  const setBucketOrder = useLayoutStore((s) => s.setBucketOrder);
  const [order, setOrder] = useState(serverOrder);
  const [orderFrom, setOrderFrom] = useState(serverOrder.join());
  if (orderFrom !== serverOrder.join()) {
    setOrderFrom(serverOrder.join());
    setOrder(serverOrder);
  }

  useEffect(() => {
    setBucketOrder(order);
  }, [order, setBucketOrder]);

  async function saveOrder() {
    if (order.join() === serverOrder.join()) return;
    const result = await reorderBucketsAction(order);
    if (!result.ok) {
      setOrder(serverOrder);
      notify.error(result.error);
    }
  }

  return { order, setOrder, saveOrder };
}
