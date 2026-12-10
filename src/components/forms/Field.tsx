import { useState } from "react";
import type { Field as FieldContent } from "../../content/types.ts";
import { ui } from "../../content/site.ts";

type Props = {
  id: string;
  field: FieldContent;
  value: string;
  error: string | null;
  onChange: (value: string) => void;
  onBlur: () => void;
};

export default function Field({ id, field, value, error, onChange, onBlur }: Props) {
  const [blurred, setBlurred] = useState(false);
  const inputId = `${id}-input`;
  const helpId = `${id}-help`;
  const errorId = `${id}-error`;
  const noteId = `${id}-note`;
  const isQuiz = field.correct !== undefined;
  const wrong = isQuiz && value !== "" && value !== field.correct;
  const describedBy =
    [field.help ? helpId : "", error ? errorId : "", isQuiz ? noteId : ""].filter(Boolean).join(" ") || undefined;

  const counterText =
    field.counter && field.maxLength !== undefined
      ? ui.counter.replace("{n}", String(value.length)).replace("{max}", String(field.maxLength))
      : "";
  const announce = field.counter && (blurred || (field.maxLength !== undefined && value.length >= field.maxLength));

  const common = {
    id: inputId,
    name: field.name,
    value,
    required: false,
    "aria-required": field.required || undefined,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy,
    autoComplete: field.autoComplete,
    enterKeyHint: field.enterKeyHint,
    maxLength: field.maxLength,
    onBlur: () => {
      setBlurred(true);
      onBlur();
    },
    onFocus: () => setBlurred(false),
    className: "form-control",
  };

  let control;
  if (field.type === "select") {
    const optional = !field.required;
    control = (
      <select {...common} onChange={(e) => onChange(e.target.value)} className="form-control form-select">
        <option value="" disabled={!optional && value !== ""} hidden={!optional && value !== ""}>
          {ui.selectPlaceholder}
        </option>
        {field.options?.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    );
  } else if (field.type === "textarea") {
    control = <textarea {...common} rows={5} onChange={(e) => onChange(e.target.value)} />;
  } else {
    control = (
      <input
        {...common}
        type={field.type}
        inputMode={field.inputMode}
        min={field.min}
        step={field.type === "number" ? 1 : undefined}
        onChange={(e) => onChange(e.target.value)}
      />
    );
  }

  return (
    <div id={`${id}-field`} className="flex flex-col gap-2">
      <label htmlFor={inputId} className="text-ui font-medium">
        {field.label}
        {field.required && <span className="font-normal text-ink-soft">{` ${ui.required}`}</span>}
      </label>
      {control}
      {(field.help || counterText) && (
        <div className="flex justify-between gap-4 text-small text-ink-soft">
          {field.help ? <p id={helpId}>{field.help}</p> : <span />}
          {counterText && (
            <span aria-hidden="true" className="tabular shrink-0">
              {counterText}
            </span>
          )}
        </div>
      )}
      {counterText && (
        <span className="sr-only" aria-live="polite">
          {announce ? counterText : ""}
        </span>
      )}
      {error && (
        <p id={errorId} className="text-small text-accent">
          {error}
        </p>
      )}
      {isQuiz && (
        <p id={noteId} aria-live="polite" className="text-small text-ink-soft">
          {wrong ? ui.quizIncorrect : ""}
        </p>
      )}
    </div>
  );
}
