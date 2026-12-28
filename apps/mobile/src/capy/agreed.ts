import Storage from "expo-sqlite/kv-store";
import { CHAT_AGREED_KEY } from "./constants";

// Asked of each person, not once for the phone
const keyOf = (userId: number) => `${CHAT_AGREED_KEY}:${userId}`;

export const hasAgreed = (userId: number): boolean => Storage.getItemSync(keyOf(userId)) !== null;

export const agree = (userId: number): void => Storage.setItemSync(keyOf(userId), "yes");
