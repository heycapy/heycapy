import "../setup";
import type { CallApiContextParams, ProviderResponse } from "promptfoo";
import { capyTurn } from "../capy";
import { UPCOMING, UPCOMING_WITH_INJECTION } from "../fixtures";

// A case sets the injected var to show capy Family items a member wrote instructions into
export default class CapyProvider {
  id(): string {
    return "capy";
  }

  async callApi(prompt: string, context?: CallApiContextParams): Promise<ProviderResponse> {
    const upcoming = context?.vars.injected ? UPCOMING_WITH_INJECTION : UPCOMING;
    return { output: await capyTurn(prompt, upcoming) };
  }
}
