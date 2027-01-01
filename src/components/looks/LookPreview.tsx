"use client";

import { useState } from "react";
import { DAY_MS } from "@/lib/account/constants";

import { cn } from "@/lib/utils";
import { TickBox } from "@/components/buckets/TickBox";
import { ItemDue } from "@/components/buckets/ItemDue";
import { Icon } from "@/components/ui/Icon";
import { BarButton } from "@/components/ui/BarButton";
import { LookProvider, useLookParts } from "./LookProvider";
import { LOOK_PREVIEW_BUCKET, LOOK_PREVIEW_ITEMS, type Look } from "./constants";
import { ITEM_STATUS } from "@heycapy/core/items/constants";

const PREVIEW_COLOR = "var(--p2)";

export function LookPreview({ look }: { look: Look }) {
  return (
    <div
      data-look={look}
      inert
      className="bg-card text-foreground font-ui rounded-panel overflow-hidden pb-1 text-left"
    >
      <LookProvider look={look}>
        <PreviewTop />
        <PreviewList />
        <PreviewBar />
      </LookProvider>
    </div>
  );
}

function PreviewTop() {
  return (
    <div className="px-3 pt-3 pb-1">
      <div className="mb-2 flex justify-between">
        <BarButton className="size-9">
          <Icon name="menu" />
        </BarButton>
        <BarButton className="size-9">
          <Icon name="more" />
        </BarButton>
      </div>
      <p className="truncate text-xl font-semibold">{LOOK_PREVIEW_BUCKET}</p>
    </div>
  );
}

function PreviewList() {
  const framed = useLookParts().listFrame === "framed";
  const [today] = useState(() => Date.now());
  return (
    <div className={cn(framed && "border-border border-b-frame")}>
      {LOOK_PREVIEW_ITEMS.map((item) => (
        <div
          key={item.title}
          className={cn(
            "hand-left:flex-row-reverse flex items-stretch px-3",
            item.done && "opacity-45"
          )}
        >
          <TickBox title={item.title} checked={item.done} color={PREVIEW_COLOR} />
          <span className="flex min-w-0 flex-1 flex-col items-start gap-1 py-2.5">
            <span className="max-w-full truncate text-sm">{item.title}</span>
            <ItemDue
              due={
                item.dueInDays === null
                  ? null
                  : { at: new Date(today + item.dueInDays * DAY_MS), allDay: true }
              }
              status={item.done ? ITEM_STATUS.completed : ITEM_STATUS.active}
            />
          </span>
        </div>
      ))}
    </div>
  );
}

function PreviewBar() {
  return (
    <div className="hand-left:flex-row-reverse mt-2 flex gap-2 px-3 py-2">
      <BarButton className="h-10 min-w-0 shrink px-3">
        <span
          className="size-2.5 shrink-0 rounded-(--dot-radius)"
          style={{ backgroundColor: PREVIEW_COLOR }}
        />
        <span className="truncate">{LOOK_PREVIEW_BUCKET}</span>
      </BarButton>
      <BarButton strong data-testid="preview-add" className="h-10 flex-1 px-3 font-medium">
        <Icon name="plus" />
        add item
      </BarButton>
    </div>
  );
}
