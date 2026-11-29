import { Link } from 'react-router-dom';
import { useApi } from '../lib/useApi.js';
import { EmptyState, ErrorState, Spinner } from '../components/Bits.jsx';
import RequestCard from '../components/RequestCard.jsx';
import Icon from '../components/Icon.jsx';

export default function Activity() {
  const { data, error, loading, reload } = useApi('/me/activity');

  return (
    <div className="page">
      <header className="page__head">
        <div>
          <h1 className="page__title">My activity</h1>
          <p className="page__sub">Requests you posted and the people you offered to help.</p>
        </div>
      </header>

      {loading && !data && <Spinner />}
      {error && <ErrorState error={error} onRetry={reload} />}

      {data && (
        <div className="activity">
          <section>
            <h2 className="section-label">Requests you posted</h2>
            {data.requests.length === 0 ? (
              <EmptyState
                title="You haven't requested blood"
                body="If someone you know needs blood, post a request and matching donors will see it."
                action={
                  <Link to="/app/new" className="btn btn--crimson">
                    <Icon name="plus" /> Request blood
                  </Link>
                }
              />
            ) : (
              <ul className="rlist">
                {data.requests.map((r) => (
                  <RequestCard key={r.id} r={r} />
                ))}
              </ul>
            )}
          </section>

          <section>
            <h2 className="section-label">Your offers to donate</h2>
            {data.offers.length === 0 ? (
              <EmptyState
                title="No offers yet"
                body="When you offer on a request it appears here, along with the family's contact."
                action={
                  <Link to="/app" className="btn btn--ghost">
                    See open requests
                  </Link>
                }
              />
            ) : (
              <ul className="rlist">
                {data.offers.map((o) => (
                  <RequestCard key={o.id} r={o.request} />
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
