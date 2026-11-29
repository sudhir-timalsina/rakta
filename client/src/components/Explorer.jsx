import { useState } from 'react';
import { BLOOD_GROUPS, donorsFor, recipientsFor } from '../lib/blood.js';
import { prettyGroup } from '../lib/format.js';

/** Pick a blood group, see who you can give to and receive from. Used on the landing page. */
export default function Explorer({ initial = 'O+' }) {
  const [group, setGroup] = useState(initial);
  const [mode, setMode] = useState('give'); // 'give' | 'receive'

  const lit = mode === 'give' ? recipientsFor(group) : donorsFor(group);
  const count = lit.length;

  return (
    <div className="explorer">
      <div className="explorer__top">
        <p className="explorer__q" id="explorer-label">
          Your blood group
        </p>
        <div className="explorer__mode" role="radiogroup" aria-label="Show">
          <button type="button" role="radio" aria-checked={mode === 'give'} className={mode === 'give' ? 'is-on' : ''} onClick={() => setMode('give')}>
            Can give to
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={mode === 'receive'}
            className={mode === 'receive' ? 'is-on' : ''}
            onClick={() => setMode('receive')}
          >
            Can receive from
          </button>
        </div>
      </div>

      <div className="explorer__grid" role="radiogroup" aria-labelledby="explorer-label">
        {BLOOD_GROUPS.map((g) => {
          const selected = g === group;
          const on = lit.includes(g);
          return (
            <button
              key={g}
              type="button"
              role="radio"
              aria-checked={selected}
              className={`xcell ${selected ? 'is-selected' : ''} ${on ? `is-lit is-lit--${mode}` : ''}`}
              onClick={() => setGroup(g)}
            >
              <span className="xcell__g">{prettyGroup(g)}</span>
              <span className="xcell__tick" aria-hidden="true">
                {on ? (mode === 'give' ? 'can receive' : 'can give') : ''}
              </span>
            </button>
          );
        })}
      </div>

      <p className="explorer__answer" aria-live="polite">
        {mode === 'give' ? (
          <>
            <strong>{prettyGroup(group)}</strong> blood can go to {count === 8 ? 'every' : count} {count === 1 ? 'group' : 'groups'}
            {group === 'O-' && ', which is why O− donors are called universal donors'}.
          </>
        ) : (
          <>
            A <strong>{prettyGroup(group)}</strong> patient can take blood from {count === 8 ? 'every' : count} {count === 1 ? 'group' : 'groups'}
            {group === 'AB+' && ', the universal recipient'}.
          </>
        )}
      </p>
    </div>
  );
}
