import { useState } from "react";
import type { IconName } from "@/components/icons";
import { useLook } from "@/looks/LookProvider";
import { useReminders } from "@/reminders/RemindersProvider";
import { PAGES, type Page } from "./constants";
import { PageRow } from "./PageRow";
import { Rows } from "./Rows";
import { hasNews } from "./whats-new";

const ICONS: Record<(typeof PAGES)[number], IconName> = {
  general: "sliders",
  look: "brush",
  "bottom bar": "bar",
  reminders: "bell",
  capy: "chat",
  account: "user",
  advanced: "more",
  "what's new": "megaphone",
  feedback: "mail",
};

export function PageList({ onPage }: { onPage: (page: Page) => void }) {
  const { look } = useLook();
  const { choice } = useReminders();
  // Read again each time the list comes back from a page
  const [news] = useState(hasNews);
  const values: Partial<Record<Page, string>> = { look, reminders: choice === "on" ? "on" : "off" };
  return (
    <Rows>
      {PAGES.map((page) => (
        <PageRow
          key={page}
          icon={ICONS[page]}
          label={page}
          value={values[page]}
          marked={page === "what's new" && news}
          onPress={() => onPage(page)}
        />
      ))}
    </Rows>
  );
}
