import Constants from "expo-constants";
import { serverAddress } from "./address";

export const SERVER = serverAddress({
  override: process.env.EXPO_PUBLIC_API_URL,
  dev: __DEV__,
  expoHost: Constants.expoConfig?.hostUri,
});
