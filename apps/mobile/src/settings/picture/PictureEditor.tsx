import { useEffect, useRef, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { avatarFor, defaultAvatar, type AvatarCells } from "@heycapy/core/people/avatar";
import { presetCells } from "@heycapy/core/people/avatar-drawing";
import { AVATAR_PRESETS } from "@heycapy/core/people/avatar-presets";
import { Face } from "@/components/Face";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import { useLookParts } from "@/looks/LookProvider";
import { SPACE } from "@/theme/constants";
import { NOT_SAVED } from "../constants";
import { Board } from "./Board";
import { START_SIZE } from "./constants";
import { changedTo, drawn, pictureOf, undone, type Drawing, type Pen } from "./drawing";
import { Tools } from "./Tools";

// A drawing that wasn't saved, for when the panel was closed by accident
const unsaved = new Map<number, Drawing>();

type PictureEditorProps = {
  userId: number;
  avatar: string | null;
  // Answers with what was wrong, if anything
  onSave: (avatar: string | null) => Promise<string | undefined>;
  onSaved: () => void;
};

export function PictureEditor({ userId, avatar, onSave, onSaved }: PictureEditorProps) {
  const [drawing, setDrawing] = useState<Drawing>(
    () => unsaved.get(userId) ?? { cells: avatarFor(avatar, userId), past: [] }
  );
  const [pen, setPen] = useState<Pen>({ tool: "pencil", colour: 0, mirror: false });
  const [saving, setSaving] = useState(false);
  const { heading } = useLookParts();
  const strokeFrom = useRef<AvatarCells>(undefined);
  const picture = pictureOf(drawing.cells, userId);
  const changed = picture !== avatar;

  useEffect(() => {
    if (changed) unsaved.set(userId, drawing);
    else unsaved.delete(userId);
  }, [changed, drawing, userId]);

  const starts = [
    { name: "the one made for you", cells: defaultAvatar(userId) },
    ...AVATAR_PRESETS.map(({ name, rows, background }) => ({
      name,
      cells: presetCells(rows, background),
    })),
  ];

  async function save() {
    setSaving(true);
    const problem = await onSave(picture);
    setSaving(false);
    if (problem) return Alert.alert(NOT_SAVED, problem);
    unsaved.delete(userId);
    onSaved();
  }

  return (
    <View style={styles.page}>
      <View style={styles.top}>
        <Text accessibilityRole="header" style={heading}>
          picture
        </Text>
        <View style={styles.save}>
          <TextButton
            label={saving ? "saving" : "save"}
            spoken="save the picture"
            disabled={saving || !changed}
            onPress={() => void save()}
          />
        </View>
      </View>
      <Board
        cells={drawing.cells}
        onDraw={(from, to) => {
          if (from === undefined) strokeFrom.current = drawing.cells;
          setDrawing((now) => ({ ...now, cells: drawn(now.cells, pen, from, to) }));
        }}
        onLift={() => {
          const before = strokeFrom.current;
          strokeFrom.current = undefined;
          if (before) setDrawing((now) => changedTo(now, now.cells, before));
        }}
      />
      <Tools
        pen={pen}
        onPen={setPen}
        onUndo={drawing.past.length > 0 ? () => setDrawing(undone) : undefined}
      />
      <View style={styles.starts}>
        <Text size="small" color="mutedForeground">
          start from
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.strip}
        >
          {starts.map(({ name, cells }) => (
            <Pressable
              key={name}
              accessibilityRole="button"
              accessibilityLabel={`start from ${name}`}
              onPress={() => setDrawing((now) => changedTo(now, cells))}
              style={({ pressed }) => pressed && styles.pressed}
            >
              <Face userId={userId} avatar={cells.join("")} size={START_SIZE} />
            </Pressable>
          ))}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { gap: SPACE.small },
  starts: { gap: SPACE.small },
  strip: { gap: 12 },
  top: { justifyContent: "center" },
  // Beside the title without making its line taller than on the other pages
  save: { position: "absolute", right: 0 },
  pressed: { opacity: 0.6 },
});
