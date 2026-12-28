import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { listBuckets } from "@heycapy/core/buckets/list";
import { NO_MATCH, SEARCH_HINT } from "@/buckets/constants";
import { useItemActions } from "@/buckets/ItemActionsProvider";
import { ItemList } from "@/buckets/ItemList";
import { matching, openItems } from "@/buckets/items";
import { SearchBox } from "@/buckets/SearchBox";
import { useKeyboardHeight } from "@/components/use-keyboard-height";
import { useSync } from "@/sync/SyncProvider";
import { SPACE } from "@/theme/constants";

export default function Search() {
  const { userId } = useSync();
  const { snapshot } = useItemActions();
  const { bottom } = useSafeAreaInsets();
  const keyboard = useKeyboardHeight();
  const [query, setQuery] = useState("");
  const open = useMemo(
    () => (snapshot ? openItems(snapshot, listBuckets(snapshot.records, userId), userId) : []),
    [snapshot, userId]
  );
  const found = useMemo(() => matching(open, query), [open, query]);

  if (!snapshot) return null;
  return (
    <View
      // An iPhone's sheet stretches a scroll view over all of itself when no real view is around it
      collapsable={false}
      style={[
        styles.drawer,
        { paddingBottom: keyboard > 0 ? keyboard + SPACE.small : Math.max(bottom, SPACE.medium) },
      ]}
    >
      <ItemList
        items={found}
        now={snapshot.readAt}
        emptyText={query.trim() ? NO_MATCH : SEARCH_HINT}
        showBucket
        inDrawer
      />
      <SearchBox label="search every bucket" value={query} onChange={setQuery} autoFocus />
    </View>
  );
}

const styles = StyleSheet.create({
  drawer: { flex: 1, paddingTop: SPACE.large },
});
