import { useEffect, useState } from "react";
import { BackHandler, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { SyncedBucket } from "@heycapy/core/buckets/list";
import type { BucketSettingsPatch } from "@heycapy/core/buckets/settings";
import { FROM_TWEAKS } from "@heycapy/core/buckets/settings";
import { ARRANGE_ITEMS } from "@/buckets/constants";
import { Text } from "@/components/Text";
import type { Person } from "@/item-form/people";
import { useLookParts } from "@/looks/LookProvider";
import { remindersText } from "@/settings/default-reminders";
import { PageBar } from "@/settings/PageBar";
import { PageRow } from "@/settings/PageRow";
import { Rows } from "@/settings/Rows";
import { SPACE } from "@/theme/constants";
import { themedStyles } from "@/theme/themed-styles";
import { BucketName } from "./BucketName";
import { BUCKET_PAGES, PAGE_ICONS, SAME_AS_TWEAKS, SORT_NAMES, type BucketPage } from "./constants";
import { ItemsPage } from "./ItemsPage";
import { PeoplePage } from "./PeoplePage";
import type { Removal } from "./removal";
import { RemoveRows } from "./RemoveRows";
import { RemindersPage } from "./RemindersPage";
import type { BucketValues } from "./values";

const CONTENT = { items: ItemsPage, reminders: RemindersPage };

type BucketDrawerProps = {
  bucket: SyncedBucket;
  // Whose bucket it is, undefined when it is this person's own
  owner: Person | undefined;
  people: Person[];
  values: BucketValues;
  onChange: (patch: BucketSettingsPatch) => void;
  onRename: (name: string) => Promise<string | undefined>;
  onRemove: (how: Removal) => Promise<string | undefined>;
  // Left out when there is no order of one's own to change
  onArrange?: () => void;
  onClose: () => void;
};

export function BucketDrawer({
  bucket,
  owner,
  people,
  values,
  onChange,
  onRename,
  onRemove,
  onArrange,
  onClose,
}: BucketDrawerProps) {
  const styles = useStyles();
  const { bottom } = useSafeAreaInsets();
  const { heading } = useLookParts();
  const [page, setPage] = useState<BucketPage>();
  const { defaultReminders, sortBy } = values.settings;
  const summary: Record<BucketPage, string> = {
    items: SORT_NAMES[sortBy],
    reminders:
      defaultReminders === FROM_TWEAKS && !owner
        ? SAME_AS_TWEAKS
        : remindersText(
            defaultReminders === FROM_TWEAKS ? values.own.defaultReminders : defaultReminders
          ),
    people: String(people.length),
  };
  const Content = page && page !== "people" ? CONTENT[page] : undefined;

  useEffect(() => {
    if (!page) return;
    const listener = BackHandler.addEventListener("hardwareBackPress", () => {
      setPage(undefined);
      return true;
    });
    return () => listener.remove();
  }, [page]);

  return (
    // The drawer takes its height from this view, so it has to stay a real one
    <View collapsable={false} style={[styles.drawer, { paddingBottom: bottom + SPACE.medium }]}>
      <PageBar from={page && bucket.name} onBack={() => setPage(undefined)} onClose={onClose} />
      <View style={styles.content}>
        {page && (
          <Text accessibilityRole="header" style={heading}>
            {page}
          </Text>
        )}
        {page === "people" && <PeoplePage bucket={bucket} people={people} owned={!owner} />}
        {Content && (
          <>
            <Content {...values} onChange={owner ? undefined : onChange} />
            {owner && (
              <Text size="small" color="mutedForeground">
                set by {owner.name}, the owner
              </Text>
            )}
          </>
        )}
        {!page && (
          <>
            <BucketName
              name={bucket.name}
              icon={bucket.icon}
              onRename={owner ? undefined : onRename}
            />
            <Rows>
              {BUCKET_PAGES.map((each) => (
                <PageRow
                  key={each}
                  icon={PAGE_ICONS[each]}
                  label={each}
                  value={summary[each]}
                  onPress={() => setPage(each)}
                />
              ))}
              {onArrange && <PageRow icon="grip" label={ARRANGE_ITEMS} onPress={onArrange} />}
            </Rows>
            <View style={styles.remove}>
              <RemoveRows
                name={bucket.name}
                owned={!owner}
                shared={people.length > 1}
                onRemove={onRemove}
              />
            </View>
          </>
        )}
      </View>
    </View>
  );
}

const useStyles = themedStyles((colors) =>
  StyleSheet.create({
    drawer: { paddingTop: SPACE.medium },
    remove: { borderTopWidth: 1, borderTopColor: colors.muted },
    content: { gap: SPACE.small, paddingHorizontal: SPACE.medium, paddingTop: SPACE.small },
  })
);
