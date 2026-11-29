import { Link } from 'react-router-dom';
import { Stamp, UrgencyTag } from './Bits.jsx';
import Icon from './Icon.jsx';
import { COMPONENTS, neededLabel, timeAgo } from '../lib/format.js';

export default function RequestCard({ r }) {
  const closed = r.status !== 'open';
  return (
    <li>
      <Link to={`/app/requests/${r.id}`} className={`rcard rcard--${r.urgency} ${closed ? 'is-closed' : ''}`}>
        <Stamp group={r.bloodGroup} size="md" tone={closed ? 'muted' : 'crimson'} />
        <span className="rcard__body">
          <span className="rcard__top">
            {closed ? <span className={`status status--${r.status}`}>{r.status === 'fulfilled' ? 'Fulfilled' : 'Cancelled'}</span> : <UrgencyTag urgency={r.urgency} />}
            <span className="rcard__units">
              {r.units} {r.units === 1 ? 'unit' : 'units'} of {COMPONENTS[r.component].toLowerCase()}
            </span>
          </span>
          <span className="rcard__hospital">{r.hospital}</span>
          <span className="rcard__meta">
            <span>
              <Icon name="pin" size={15} /> {r.district}
            </span>
            {!closed && (
              <span className={new Date(r.neededBy) - Date.now() < 6 * 3600000 ? 'is-soon' : ''}>
                <Icon name="clock" size={15} /> {neededLabel(r.neededBy)}
              </span>
            )}
          </span>
        </span>
        <span className="rcard__side">
          {r.isMine ? (
            <span className="pill pill--plum">Your request</span>
          ) : r.myOffer === 'offered' ? (
            <span className="pill pill--teal">You offered</span>
          ) : r.myOffer === 'donated' ? (
            <span className="pill pill--teal">You donated</span>
          ) : r.canIDonate && !closed ? (
            <span className="pill pill--match">You can give</span>
          ) : null}
          <span className="rcard__offers">
            {r.offerCount} {r.offerCount === 1 ? 'donor' : 'donors'} offered
          </span>
          <span className="rcard__ago">posted {timeAgo(r.createdAt)}</span>
        </span>
      </Link>
    </li>
  );
}
