import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import { api } from '../lib/api.js';
import GroupPicker, { DistrictSelect } from '../components/GroupPicker.jsx';
import Icon from '../components/Icon.jsx';
import { useToast } from '../components/Toast.jsx';
import { DISTRICTS } from '../lib/blood.js';
import { COMPONENTS, URGENCY, dateTimeInput } from '../lib/format.js';

export default function NewRequest() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [f, setF] = useState({
    bloodGroup: '',
    component: 'whole',
    units: 1,
    urgency: 'urgent',
    neededBy: dateTimeInput(new Date(Date.now() + 12 * 3600000)),
    hospital: '',
    district: user.district,
    patientName: '',
    contactName: user.name,
    contactPhone: user.phone,
    note: '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!f.bloodGroup) {
      setError("Choose the patient's blood group.");
      return;
    }
    setBusy(true);
    try {
      const d = await api('/requests', {
        method: 'POST',
        body: { ...f, units: Number(f.units), neededBy: new Date(f.neededBy).toISOString() },
      });
      toast('Request posted');
      navigate(`/app/requests/${d.id}`, { replace: true });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="page page--form">
      <Link to="/app" className="back-link">
        <Icon name="back" size={18} /> Requests
      </Link>
      <h1 className="page__title">Request blood</h1>
      <p className="page__sub">
        Donors who match see this straight away. Ask the hospital blood bank for the exact group and component before posting.
      </p>

      <form className="form form--card" onSubmit={handleSubmit}>
        <GroupPicker value={f.bloodGroup} onChange={set('bloodGroup')} label="Patient's blood group" />

        <div className="field-row">
          <div className="field">
            <label htmlFor="n-comp">What's needed</label>
            <select id="n-comp" value={f.component} onChange={(e) => set('component')(e.target.value)}>
              {Object.entries(COMPONENTS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="n-units">Units (pints)</label>
            <input id="n-units" type="number" min={1} max={20} value={f.units} onChange={(e) => set('units')(e.target.value)} required />
          </div>
        </div>

        <fieldset className="field">
          <legend>How soon?</legend>
          <div className="urgency-pick">
            {Object.entries(URGENCY).map(([k, v]) => (
              <label key={k} className={`urgency-opt urgency-opt--${k} ${f.urgency === k ? 'is-on' : ''}`}>
                <input type="radio" name="urgency" value={k} checked={f.urgency === k} onChange={() => set('urgency')(k)} className="sr-only" />
                <span className="urgency-opt__label">{v.label}</span>
                <span className="urgency-opt__hint">{v.hint}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="field">
          <label htmlFor="n-when">Needed by</label>
          <input id="n-when" type="datetime-local" value={f.neededBy} onChange={(e) => set('neededBy')(e.target.value)} required />
        </div>

        <div className="field-row">
          <div className="field">
            <label htmlFor="n-hosp">Hospital</label>
            <input
              id="n-hosp"
              value={f.hospital}
              onChange={(e) => set('hospital')(e.target.value)}
              placeholder="Bir Hospital, ward 4"
              maxLength={120}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="n-dist">District</label>
            <DistrictSelect id="n-dist" value={f.district} onChange={set('district')} districts={DISTRICTS} required />
          </div>
        </div>

        <div className="field">
          <label htmlFor="n-patient">Patient name (optional)</label>
          <input
            id="n-patient"
            value={f.patientName}
            onChange={(e) => set('patientName')(e.target.value)}
            placeholder="Initials are fine, e.g. Hari B."
            maxLength={60}
          />
        </div>

        <div className="field-row">
          <div className="field">
            <label htmlFor="n-cname">Contact person</label>
            <input id="n-cname" value={f.contactName} onChange={(e) => set('contactName')(e.target.value)} maxLength={60} required />
          </div>
          <div className="field">
            <label htmlFor="n-cphone">Contact phone</label>
            <input id="n-cphone" type="tel" inputMode="tel" value={f.contactPhone} onChange={(e) => set('contactPhone')(e.target.value)} required />
          </div>
        </div>
        <p className="hint">Signed-in Rakta users can see the contact phone so donors can call you directly.</p>

        <div className="field">
          <label htmlFor="n-note">Anything donors should know? (optional)</label>
          <textarea
            id="n-note"
            rows={3}
            value={f.note}
            onChange={(e) => set('note')(e.target.value)}
            placeholder="Where to go in the hospital, best time to call, replacement donor needed, etc."
            maxLength={500}
          />
        </div>

        {error && <p className="form__error" role="alert">{error}</p>}
        <div className="form__actions">
          <Link to="/app" className="btn btn--ghost">
            Cancel
          </Link>
          <button className="btn btn--crimson btn--lg" disabled={busy}>
            {busy ? 'Posting…' : 'Post request'}
          </button>
        </div>
      </form>
    </div>
  );
}
