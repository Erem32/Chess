import { useId } from "react";

// A labelled on/off switch backed by a native checkbox.
export function Switch({ label, description, checked, onChange, className = "" }) {
  const id = useId();
  return <div className={`setting-row ${className}`.trim()}>
    <label htmlFor={id} className="setting-copy">
      <strong>{label}</strong>
      {description && <span id={`${id}-description`}>{description}</span>}
    </label>
    <input id={id} type="checkbox" role="switch" className="switch-input" checked={checked}
      aria-describedby={description ? `${id}-description` : undefined} onChange={(event) => onChange(event.target.checked)} />
  </div>;
}

// Mutually exclusive options shown as a single segmented button group.
export function SegmentedControl({ label, value, options, onChange, className = "" }) {
  return <div className={`segmented-control ${className}`.trim()} role="radiogroup" aria-label={label}>
    {options.map(([optionValue, optionLabel]) => <button key={optionValue} type="button" role="radio"
      aria-checked={value === optionValue} tabIndex={value === optionValue ? 0 : -1}
      onClick={() => onChange(optionValue)}
      onKeyDown={(event) => {
        if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
        event.preventDefault();
        const index = options.findIndex(([item]) => item === value);
        const step = event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 1;
        const next = options[(index + step + options.length) % options.length][0];
        onChange(next);
        const buttons = event.currentTarget.parentElement.querySelectorAll("[role=radio]");
        buttons[(index + step + options.length) % options.length]?.focus();
      }}>{optionLabel}</button>)}
  </div>;
}
