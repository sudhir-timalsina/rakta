import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import { useApi } from '../lib/useApi.js';
import { EmptyState, ErrorState, Spinner } from '../components/Bits.jsx';
import RequestCard from '../components/RequestCard.jsx';
import { DistrictSelect } from '../components/GroupPicker.jsx';
import Icon from '../components/Icon.jsx';
import { BLOOD_GROUPS, DISTRICTS } from '../lib/blood.js';
import { firstName, longDate, prettyGroup } from '../lib/format.js';

function DonorBanner({ user }) {
  if (!user.isDonor) {
    return (
      <p className="banner">
        You're not signed up to donate. <Link to="/app/profile">Turn on donating</Link> to offer on requests.
      </p>
    );
  }
  if (!user.available) {
    return (
      <p className="banner">
        Your donor profile is paused, so you won't be able to offer. <Link to="/app/profile">Resume it</Link> when you're ready.
      </p>
    );
  }
  if (!user.eligibility.eligible) {
    return (
      <p className="banner banner--wait">
        Thanks for donating recently. You can give again from <strong>{longDate(user.eligibility.nextDate)}</strong>, in{' '}
        {user.eligibility.daysLeft} days.
      </p>
    );
  }
  return null;
}

export default function Feed() {
  const { user } = useAuth();
  const [status, setStatus] = useState('open');
  const [compatible, setCompatible] = useState(user.isDonor);
  const [district, setDistrict] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');

  const path = useMemo(() => {
    const q = new URLSearchParams({ status });
    if (compatible) q.set('compatible', '1');
    if (district) q.set('district', district);
    if (bloodGroup) q.set('bloodGroup', bloodGroup);
    return `/requests?${q}`;
  }, [status, compatible, district, bloodGroup]);

  const { data, error, loading, reload } = useApi(path);
  const filtered = compatible || district || bloodGroup;

  return (
    <div className="page">
      <header className="page__head">
        <div>
          <h1 className="page__title">Blood requests</h1>
          <p className="page__sub">
            Hi {firstName(user.name)}. You're <strong>{prettyGroup(user.bloodGroup)}</strong> in {user.district}.
          </p>
        </div>
        <div className="seg" role="tablist" aria-label="Request status">
          <button type="button" role="tab" aria-selected={status === 'open'} className={status === 'open' ? 'is-on' : ''} onClick={() => setStatus('open')}>
            Open
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={status === 'fulfilled'}
            className={status === 'fulfilled' ? 'is-on' : ''}
            onClick={() => setStatus('fulfilled')}
          >
            Fulfilled
          </button>
        </div>
      </header>

      <DonorBanner user={user} />

      <div className="filters" role="group" aria-label="Filter requests">
        <label className="switch switch--compact">
          <input type="checkbox" checked={compatible} onChange={(e) => setCompatible(e.target.checked)} />
          <span className="switch__track" aria-hidden="true" />
          <span>Only ones my {prettyGroup(user.bloodGroup)} blood can help</span>
        </label>
        <div className="filters__selects">
          <label className="sr-only" htmlFor="f-district">
            District
          </label>
          <DistrictSelect id="f-district" value={district} onChange={setDistrict} districts={DISTRICTS} allowAll />
          <label className="sr-only" htmlFor="f-group">
            Blood group needed
          </label>
          <select id="f-group" value={bloodGroup} onChange={(e) => setBloodGroup(e.target.value)}>
            <option value="">Any group</option>
            {BLOOD_GROUPS.map((g) => (
              <option key={g} value={g}>
                {prettyGroup(g)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading && !data && <Spinner />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {data && data.requests.length === 0 && (
        <EmptyState
          title={status === 'open' ? 'No open requests here' : 'No fulfilled requests yet'}
          body={
            filtered
              ? 'Try removing a filter to see requests from other districts or blood groups.'
              : 'When someone posts a request it will show up here, most urgent first.'
          }
          action={
            filtered ? (
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => {
                  setCompatible(false);
                  setDistrict('');
                  setBloodGroup('');
                }}
              >
                Clear filters
              </button>
            ) : (
              <Link to="/app/new" className="btn btn--crimson">
                <Icon name="plus" /> Request blood
              </Link>
            )
          }
        />
      )}
      {data && data.requests.length > 0 && (
        <ul className={`rlist ${loading ? 'is-loading' : ''}`}>
          {data.requests.map((r) => (
            <RequestCard key={r.id} r={r} />
          ))}
        </ul>
      )}
    </div>
  );
}
