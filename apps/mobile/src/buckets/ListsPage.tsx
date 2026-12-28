import { useEffect, type PropsWithChildren } from "react";
import { BackHandler, StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import { useLookParts } from "@/looks/LookProvider";
import { PageBar } from "@/settings/PageBar";
import { SPACE } from "@/theme/constants";

export type ListsPageProps = { onBack: () => void; onClose: () => void };

// A page in the lists drawer
export function ListsPage({
  title,
  onBack,
  onClose,
  children,
}: PropsWithChildren<ListsPageProps & { title: string }>) {
  const { heading } = useLookParts();

  useEffect(() => {
    const listener = BackHandler.addEventListener("hardwareBackPress", () => {
      onBack();
      return true;
    });
    return () => listener.remove();
  }, [onBack]);

  return (
    <View>
      <PageBar from="lists" onBack={onBack} onClose={onClose} />
      <View style={styles.content}>
        <Text accessibilityRole="header" style={heading}>
          {title}
        </Text>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: SPACE.medium, paddingHorizontal: SPACE.medium, paddingTop: SPACE.small },
});
