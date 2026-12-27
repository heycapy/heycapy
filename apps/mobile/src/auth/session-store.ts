import * as SecureStore from "expo-secure-store";
import { Session } from "./api";
import { SESSION_KEY } from "./constants";

// The token names this one device, so a backup restored on another phone must not carry it along
const OPTIONS = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

export async function readSession(): Promise<Session | null> {
  try {
    const saved = await SecureStore.getItemAsync(SESSION_KEY, OPTIONS);
    return saved === null ? null : Session.parse(JSON.parse(saved));
  } catch {
    // Unreadable is the same as signed out: signing in again replaces it
    return null;
  }
}

export function saveSession(session: Session): Promise<void> {
  return SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(session), OPTIONS);
}

export function clearSession(): Promise<void> {
  return SecureStore.deleteItemAsync(SESSION_KEY, OPTIONS);
}
