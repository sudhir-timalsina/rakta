import { useState } from 'react';
import { useAuth } from '../lib/auth.jsx';
import { api } from '../lib/api.js';
import { Stamp } from '../components/Bits.jsx';
import GroupPicker, { DistrictSelect } from '../components/GroupPicker.jsx';
import { useToast } from '../components/Toast.jsx';
import { DISTRICTS, DONATION_GAP_DAYS, recipientsFor } from '../lib/blood.js';
import { dateInput, longDate, prettyGroup } from '../lib/format.js';

function Countdown({ user }) {
  const el = user.eligibility;
  if (!user.isDonor) return <p className="dcard__status">Not donating right now</p>;
  if (!user.available) return <p className="dcard__status">Paused</p>;
  if (el.eligible) return <p className="dcard__status dcard__status--ready">Ready to donate</p>;
  const pct = Math.max(0, Math.min(100, ((DONATION_GAP_DAYS - el.daysLeft) / DONATION_GAP_DAYS) * 100));
  return (
    <div className="dcard__wait">
      <p className="dcard__status">
        Ready again in {el.daysLeft} {el.daysLeft === 1 ? 'day' : 'days'}
      </p>
      <span className="dcard__track" aria-hidden="true">
        <span style={{ width: `${pct}%` }} />
      </span>
      <p className="dcard__small">From {longDate(el.nextDate)}</p>
    </div>
  );
}

export default function Profile() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [f, setF] = useState({
    name: user.name,
    phone: user.phone,
    district: user.district,
    bloodGroup: user.bloodGroup,
    lastDonation: user.lastDonation ? dateInput(user.lastDonation) : '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));

  async function save(body, message) {
    setBusy(true);
    setError('');
    try {
      const d = await api('/auth/me', { method: 'PATCH', body });
      setUser(d.user);
      toast(message);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page">
      <header className="page__head">
        <div>
          <h1 className="page__title">Donor profile</h1>
          <p className="page__sub">What requesters see when you offer, and what decides which requests you can help.</p>
        </div>
      </header>

      <div className="profile">
        <section className="dcard" aria-label="Your donor card">
          <Stamp group={user.bloodGroup} size="xl" tone="light" />
          <div className="dcard__info">
            <p className="dcard__name">{user.name}</p>
            <p className="dcard__meta">{user.district}</p>
            <Countdown user={user} />
          </div>
          <dl className="dcard__stats">
            <div>
              <dt>Donations through Rakta</dt>
              <dd>{user.donations}</dd>
            </div>
            <div>
              <dt>Your blood can go to</dt>
              <dd className="dcard__groups">{recipientsFor(user.bloodGroup).map(prettyGroup).join('  ')}</dd>
            </div>
          </dl>
        </section>

        <div className="profile__forms">
          <section className="panel">
            <h2 className="panel__title">Donating</h2>
            <label className="switch">
              <input
                type="checkbox"
                checked={user.isDonor}
                disabled={busy}
                onChange={(e) => save({ isDonor: e.target.checked }, e.target.checked ? "You're signed up to donate" : 'Donating turned off')}
              />
              <span className="switch__track" aria-hidden="true" />
              <span>I want to donate when someone nearby needs my blood group</span>
            </label>
            {user.isDonor && (
              <label className="switch">
                <input
                  type="checkbox"
                  checked={user.available}
                  disabled={busy}
                  onChange={(e) => save({ available: e.target.checked }, e.target.checked ? 'Profile resumed' : 'Profile paused')}
                />
                <span className="switch__track" aria-hidden="true" />
                <span>Available now. Turn this off when you're travelling, unwell or on medication.</span>
              </label>
            )}
            <p className="hint">
              To donate you need to be 18 to 60, weigh more than 45 kg, and wait three months between donations. The blood bank does the final check.
            </p>
          </section>

          <form
            className="panel form"
            onSubmit={(e) => {
              e.preventDefault();
              save({ ...f, lastDonation: f.lastDonation || null }, 'Profile saved');
            }}
          >
            <h2 className="panel__title">Details</h2>
            <div className="field-row">
              <div className="field">
                <label htmlFor="p-name">Full name</label>
                <input id="p-name" value={f.name} onChange={(e) => set('name')(e.target.value)} required maxLength={60} />
              </div>
              <div className="field">
                <label htmlFor="p-phone">Mobile number</label>
                <input id="p-phone" type="tel" value={f.phone} onChange={(e) => set('phone')(e.target.value)} required />
              </div>
            </div>
            <div className="field-row">
              <div className="field">
                <label htmlFor="p-district">District</label>
                <DistrictSelect id="p-district" value={f.district} onChange={set('district')} districts={DISTRICTS} required />
              </div>
              <div className="field">
                <label htmlFor="p-last">Last donation (leave empty if never)</label>
                <input id="p-last" type="date" value={f.lastDonation} max={dateInput()} onChange={(e) => set('lastDonation')(e.target.value)} />
              </div>
            </div>
            <GroupPicker value={f.bloodGroup} onChange={set('bloodGroup')} label="Blood group" name="p-group" />
            {error && <p className="form__error" role="alert">{error}</p>}
            <div className="form__actions">
              <button className="btn btn--plum" disabled={busy}>
                {busy ? 'Saving…' : 'Save changes'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
