import { BLOOD_GROUPS } from '../lib/blood.js';
import { prettyGroup } from '../lib/format.js';

/** Blood group chooser as a grid of stamps (a radio group). */
export default function GroupPicker({ value, onChange, label = 'Blood group', name = 'bloodGroup', hint }) {
  return (
    <fieldset className="field">
      <legend>{label}</legend>
      {hint && <p className="hint">{hint}</p>}
      <div className="gpick" role="radiogroup" aria-label={label}>
        {BLOOD_GROUPS.map((g) => (
          <label key={g} className={`gpick__opt ${value === g ? 'is-on' : ''}`}>
            <input type="radio" name={name} value={g} checked={value === g} onChange={() => onChange(g)} className="sr-only" />
            <span>{prettyGroup(g)}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function DistrictSelect({ id, value, onChange, districts, allowAll = false, required = false }) {
  return (
    <select id={id} value={value} onChange={(e) => onChange(e.target.value)} required={required}>
      {allowAll ? <option value="">All districts</option> : <option value="">Choose a district</option>}
      {districts.map((d) => (
        <option key={d} value={d}>
          {d}
        </option>
      ))}
    </select>
  );
}
