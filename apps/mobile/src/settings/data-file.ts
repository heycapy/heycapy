import { File, Paths } from "expo-file-system";
import { Share } from "react-native";

export const dataFileName = (now: Date) => `heycapy-export-${now.toISOString().slice(0, 10)}.json`;

// Only the iPhone's share menu takes a file. Nothing stays behind in the app once it closes
export async function shareData(data: unknown, now: Date): Promise<void> {
  const file = new File(Paths.cache, dataFileName(now));
  try {
    file.create({ overwrite: true });
    file.write(JSON.stringify(data, null, 2));
    await Share.share({ url: file.uri });
  } finally {
    if (file.exists) file.delete();
  }
}
