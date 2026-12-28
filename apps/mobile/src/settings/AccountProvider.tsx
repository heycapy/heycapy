import { createContext, use, type PropsWithChildren } from "react";
import { useAccount } from "./useAccount";

type LoadedAccount = ReturnType<typeof useAccount>;
const Context = createContext<LoadedAccount | null>(null);

export function useLoadedAccount(): LoadedAccount {
  const value = use(Context);
  if (!value) throw new Error("useLoadedAccount needs an AccountProvider above it");
  return value;
}

// Kept while going between the account's pages
export function AccountProvider({ children }: PropsWithChildren) {
  return <Context value={useAccount()}>{children}</Context>;
}
