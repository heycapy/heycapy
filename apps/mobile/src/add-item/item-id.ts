import { getRandomBytes } from "expo-crypto";
import { v7 } from "uuid";

// Time-ordered like the server's own ids. The phone has no crypto.getRandomValues for uuid to use
export const newItemId = (): string => v7({ random: getRandomBytes(16) });
