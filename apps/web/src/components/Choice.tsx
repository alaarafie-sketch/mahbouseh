import type { ReactNode } from 'react';

interface ChoiceProps<T extends string | number> {
  name: string;
  label: string;
  help?: string;
  options: readonly (readonly [T, ReactNode])[];
  value: T;
  onChange: (value: T) => void;
}

/** One question with a few answers side by side. */
export function Choice<T extends string | number>({ name, label, help, options, value, onChange }: ChoiceProps<T>) {
  return (
    <fieldset className="choice">
      <legend>{label}</legend>
      <div className="choice-options">
        {options.map(([option, text]) => (
          <label key={option}>
            <input type="radio" name={name} value={option} checked={option === value} onChange={() => onChange(option)} />
            <span>{text}</span>
          </label>
        ))}
      </div>
      {help && <p>{help}</p>}
    </fieldset>
  );
}
