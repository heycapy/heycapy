import { useState } from "react";
import type { FieldDef } from "@heycapy/core/rules/schemas";
import { ChoiceList } from "@/components/ChoiceList";
import { ChoiceRow } from "@/components/ChoiceRow";
import { Segments } from "@/components/Segments";
import { TextField } from "@/components/TextField";
import { DateField } from "./DateField";
import { parseNumber } from "./draft";

type FieldInputProps = {
  field: FieldDef;
  value: unknown;
  onChange: (value: unknown) => void;
};

const YES_NO = [
  { value: true, label: "yes" },
  { value: false, label: "no" },
];

export function FieldInput({ field, value, onChange }: FieldInputProps) {
  const text = typeof value === "string" ? value : "";
  switch (field.type) {
    case "text":
    case "textarea":
      return (
        <TextField
          label={field.label}
          value={text}
          onChangeText={onChange}
          multiline={field.type === "textarea"}
          maxLength={field.validation?.maxLength}
        />
      );
    case "url":
      return (
        <TextField
          label={field.label}
          value={text}
          onChangeText={onChange}
          placeholder="https://"
          keyboardType="url"
          autoCapitalize="none"
          autoCorrect={false}
        />
      );
    case "number":
    case "currency":
      return <NumberInput field={field} value={value} onChange={onChange} />;
    case "date":
    case "datetime":
      return (
        <DateField
          label={field.label}
          value={text}
          time={field.type === "date" ? "never" : "required"}
          onChange={onChange}
        />
      );
    case "boolean":
      return (
        <Segments
          label={field.label}
          options={YES_NO}
          isSelected={(answer) => value === answer}
          onPress={(answer) => onChange(value === answer ? undefined : answer)}
        />
      );
    case "select":
    case "multiselect":
      return <OptionsInput field={field} value={value} onChange={onChange} />;
  }
}

function NumberInput({ field, value, onChange }: FieldInputProps) {
  const [text, setText] = useState(typeof value === "number" ? String(value) : "");
  const { min } = field.validation ?? {};
  // The iPhone's decimal keyboard has no minus sign
  const positive = field.type === "currency" || (min !== undefined && min >= 0);
  return (
    <TextField
      label={field.label}
      value={text}
      onChangeText={(next) => {
        setText(next);
        onChange(parseNumber(next));
      }}
      placeholder={field.type === "currency" ? "0.00" : "0"}
      keyboardType={positive ? "decimal-pad" : "numbers-and-punctuation"}
    />
  );
}

function OptionsInput({ field, value, onChange }: FieldInputProps) {
  const many = field.type === "multiselect";
  const picked: unknown[] = Array.isArray(value) ? value : [value];

  function toggle(option: string) {
    if (!many) return onChange(value === option ? undefined : option);
    // In the bucket's own order, whichever was tapped first
    onChange(
      field.options?.filter((o) => (o === option ? !picked.includes(o) : picked.includes(o)))
    );
  }

  return (
    <ChoiceList label={field.label}>
      {field.options?.map((option) => (
        <ChoiceRow
          key={option}
          role={many ? "checkbox" : "radio"}
          label={option}
          selected={picked.includes(option)}
          onPress={() => toggle(option)}
        />
      ))}
    </ChoiceList>
  );
}
