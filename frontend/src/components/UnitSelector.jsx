import { label as labelStyle, tabActive, tabInactive, tabList } from "./styles.js";

// kg / lb segmented control with radio semantics. Used by SetForm and the Account page.
export default function UnitSelector({ value, onChange, legend = "Unit", legendClassName = labelStyle }) {
  return (
    <fieldset>
      <legend className={legendClassName}>{legend}</legend>
      <div role="radiogroup" className={tabList}>
        {["kg", "lb"].map((option) => (
          <button key={option} type="button" role="radio" aria-checked={value === option}
            onClick={() => onChange(option)} className={value === option ? tabActive : tabInactive}>
            {option}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
