import { ChannelRows } from "../reminder-channels/ChannelRows";
import type { PageProps } from "../Settings";

export function AdvancedPage({ onPage }: PageProps) {
  return <ChannelRows onPage={onPage} />;
}
