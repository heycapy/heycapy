import { useState } from "react";
import { PANEL_ROWS } from "@/components/ui/constants";
import { cn } from "@/lib/utils";
import { SwitchRow } from "./SwitchRow";
import { OptionGroup } from "@/components/ui/OptionGroup";
import { TextButton } from "@/components/ui/TextButton";
import { AIStatusBox } from "./AIStatusBox";
import { CharCount } from "./CharCount";
import { KeyField } from "./KeyField";
import {
  GROUP_LABEL,
  INPUT,
  AI_SOURCE_OPTIONS,
  PROVIDER_OPTIONS,
  PROVIDER_DEFAULT_MODELS,
  TRANSCRIPTION_PROVIDER_OPTIONS,
  TRANSCRIPTION_DEFAULT_MODELS,
  HINT,
} from "./settings-constants";
import type { AISource, TranscriptionProvider } from "./settings-constants";
import type { AISettings } from "./useAISettings";
import {
  OLLAMA_DEFAULT_URL,
  SETTINGS_URL_MAX_LENGTH,
  AI_MODEL_MAX_LENGTH,
  AI_COMPACT_THRESHOLD_MIN,
  AI_COMPACT_THRESHOLD_MAX,
} from "@/constants";
import { Tab } from "@/components/ui/Tab";

type AITabProps = {
  ai: AISettings;
  pending: boolean;
};

export function AITab({ ai, pending }: AITabProps) {
  const [aiSubTab, setAiSubTab] = useState<"chat" | "voice">("chat");

  const general = (
    <>
      <div className="flex flex-col gap-1.5">
        <label className={GROUP_LABEL}>autocompact after</label>
        <input
          type="number"
          value={ai.compactThreshold}
          onChange={(e) =>
            ai.setCompactThreshold(
              Math.max(AI_COMPACT_THRESHOLD_MIN, parseInt(e.target.value) || 40)
            )
          }
          placeholder="40"
          min={AI_COMPACT_THRESHOLD_MIN}
          max={AI_COMPACT_THRESHOLD_MAX}
          disabled={pending}
          className={INPUT}
        />
        <span className={HINT}>
          messages before compacting chat history — increase for more powerful models
        </span>
      </div>
      <div className="flex flex-col gap-1.5">
        <div className={cn(PANEL_ROWS, "mb-0")}>
          <SwitchRow
            label="ai notification messages"
            on={ai.notifyMessages}
            onChange={ai.setNotifyMessages}
            disabled={pending}
          />
        </div>
        <span className={HINT}>
          generate notification text with AI — may add delay depending on your model and provider
        </span>
      </div>
    </>
  );

  return (
    <>
      {ai.hosted && (
        <div className="flex flex-col gap-1.5">
          <label className={GROUP_LABEL}>who answers</label>
          <OptionGroup<AISource>
            segmented
            options={AI_SOURCE_OPTIONS}
            value={ai.useOwnKey ? "own" : "heycapy"}
            onChange={(v) => ai.setUseOwnKey(v === "own")}
            disabled={pending}
          />
        </div>
      )}
      <AIStatusBox ownKeyPicked={ai.useOwnKey} />

      {!ai.useOwnKey && general}

      {ai.useOwnKey && (
        <>
          <div className="flex gap-0">
            {(["chat", "voice"] as const).map((t) => (
              <Tab
                key={t}
                active={aiSubTab === t}
                tone="muted"
                onClick={() => setAiSubTab(t)}
                className="py-0.5"
              >
                {t}
              </Tab>
            ))}
          </div>

          {aiSubTab === "chat" && (
            <>
              <div className="flex flex-col gap-1.5">
                <label className={GROUP_LABEL}>provider</label>
                <OptionGroup
                  options={PROVIDER_OPTIONS}
                  value={ai.provider}
                  onChange={ai.setProvider}
                  disabled={pending}
                />
              </div>
              {ai.provider === "ollama" ? (
                <div className="flex flex-col gap-1.5">
                  <label className={GROUP_LABEL}>ollama url</label>
                  <input
                    type="text"
                    value={ai.ollamaUrl}
                    onChange={(e) => ai.setOllamaUrl(e.target.value)}
                    placeholder={OLLAMA_DEFAULT_URL}
                    maxLength={SETTINGS_URL_MAX_LENGTH}
                    disabled={pending}
                    className={INPUT}
                  />
                  <CharCount length={ai.ollamaUrl.length} max={SETTINGS_URL_MAX_LENGTH} />
                </div>
              ) : (
                <KeyField
                  label="api key"
                  inputLabel="api key"
                  {...ai.apiKeyField}
                  onChange={ai.setApiKey}
                  onEdit={ai.editApiKey}
                  onCancel={ai.cancelApiKeyEdit}
                  disabled={pending}
                />
              )}
              <div className="flex flex-col gap-1.5">
                <label className={GROUP_LABEL}>model</label>
                <input
                  type="text"
                  value={ai.model}
                  onChange={(e) => ai.setModel(e.target.value)}
                  placeholder={PROVIDER_DEFAULT_MODELS[ai.provider]}
                  maxLength={AI_MODEL_MAX_LENGTH}
                  disabled={pending}
                  className={INPUT}
                />
                <CharCount length={ai.model.length} max={AI_MODEL_MAX_LENGTH} />
              </div>
              {ai.canClear && (
                <TextButton
                  type="button"
                  onClick={ai.clearProvider}
                  disabled={pending}
                  className="w-fit"
                >
                  clear {ai.provider} {ai.provider === "ollama" ? "url" : "key"} and model
                </TextButton>
              )}
              {general}
            </>
          )}

          {aiSubTab === "voice" && (
            <>
              <div className="flex flex-col gap-1.5">
                <label className={GROUP_LABEL}>provider</label>
                <OptionGroup
                  options={[{ value: "none", label: "off" }, ...TRANSCRIPTION_PROVIDER_OPTIONS]}
                  value={ai.transcriptionProvider ?? "none"}
                  onChange={(v) =>
                    ai.setTranscriptionProvider(v === "none" ? null : (v as TranscriptionProvider))
                  }
                  disabled={pending}
                />
              </div>
              {ai.transcriptionProvider && (
                <>
                  <div className="flex flex-col gap-1.5">
                    <KeyField
                      label={
                        <>
                          api key
                          {ai.hasKeyFor(ai.transcriptionProvider) &&
                            !ai.transcriptionKeyField.saved && (
                              <span className="text-muted-foreground ml-1">
                                (leave blank to reuse your chat key)
                              </span>
                            )}
                        </>
                      }
                      inputLabel="voice api key"
                      {...ai.transcriptionKeyField}
                      onChange={ai.setTranscriptionApiKey}
                      onEdit={ai.editTranscriptionKey}
                      onCancel={ai.cancelTranscriptionKeyEdit}
                      disabled={pending}
                    />
                    {ai.canClearTranscriptionKey && (
                      <TextButton
                        type="button"
                        onClick={ai.clearTranscriptionKey}
                        disabled={pending}
                        className="w-fit"
                      >
                        clear voice key
                      </TextButton>
                    )}
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className={GROUP_LABEL}>model</label>
                    <input
                      type="text"
                      value={ai.transcriptionModel}
                      onChange={(e) => ai.setTranscriptionModel(e.target.value)}
                      placeholder={TRANSCRIPTION_DEFAULT_MODELS[ai.transcriptionProvider]}
                      maxLength={AI_MODEL_MAX_LENGTH}
                      disabled={pending}
                      className={INPUT}
                    />
                    <CharCount length={ai.transcriptionModel.length} max={AI_MODEL_MAX_LENGTH} />
                  </div>
                </>
              )}
            </>
          )}
        </>
      )}
    </>
  );
}
