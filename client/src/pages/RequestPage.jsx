import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import { api } from '../lib/api.js';
import { useApi } from '../lib/useApi.js';
import { ErrorState, Spinner, Stamp, UrgencyTag } from '../components/Bits.jsx';
import Icon from '../components/Icon.jsx';
import { useToast } from '../components/Toast.jsx';
import { COMPONENTS, longDate, neededLabel, prettyGroup, telHref, timeAgo } from '../lib/format.js';

function CallButton({ phone, label = 'Call' }) {
  return (
    <a className="btn btn--teal" href={telHref(phone)}>
      <Icon name="phone" size={18} /> {label}
    </a>
  );
}

function OfferBox({ r, user, onOffer, onWithdraw, busy }) {
  const [message, setMessage] = useState('');

  if (r.myOffer === 'donated') {
    return (
      <div className="offerbox offerbox--done">
        <p className="offerbox__title">Thank you for donating.</p>
        <p>Your donation is recorded on your profile. You can give again in about three months.</p>
      </div>
    );
  }
  if (r.myOffer === 'offered') {
    return (
      <div className="offerbox offerbox--offered">
        <p className="offerbox__title">You offered to donate.</p>
        <p>
          {r.contactName} can now see your number and may call you. You can also call them directly to arrange a time at {r.hospital}.
        </p>
        <div className="offerbox__actions">
          <CallButton phone={r.contactPhone} label={`Call ${r.contactName.split(' ')[0]}`} />
          <button type="button" className="btn btn--ghost" onClick={onWithdraw} disabled={busy}>
            Withdraw my offer
          </button>
        </div>
      </div>
    );
  }

  let reason = null;
  if (r.status !== 'open') reason = 'This request is closed.';
  else if (!user.isDonor) reason = <>You're not signed up to donate. <Link to="/app/profile">Turn it on in your profile</Link>.</>;
  else if (!r.canIDonate)
    reason = `${prettyGroup(user.bloodGroup)} blood can't be given to a ${prettyGroup(r.bloodGroup)} patient. Sharing the request still helps.`;
  else if (!user.available) reason = <>Your donor profile is paused. <Link to="/app/profile">Resume it</Link> to offer.</>;
  else if (!r.myEligibility.eligible)
    reason = `You donated less than three months ago. You can give again from ${longDate(r.myEligibility.nextDate)}.`;

  if (reason) {
    return (
      <div className="offerbox offerbox--blocked">
        <p>{reason}</p>
      </div>
    );
  }

  return (
    <form
      className="offerbox"
      onSubmit={(e) => {
        e.preventDefault();
        onOffer(message);
      }}
    >
      <p className="offerbox__title">Your {prettyGroup(user.bloodGroup)} blood can help.</p>
      <p>When you offer, {r.contactName} sees your name and phone number so they can call you.</p>
      <label htmlFor="o-msg" className="sr-only">
        Message (optional)
      </label>
      <textarea
        id="o-msg"
        rows={2}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder="Optional: when you can reach the hospital"
        maxLength={300}
      />
      <button className="btn btn--crimson btn--lg btn--block" disabled={busy}>
        <Icon name="drop" size={20} /> I can donate
      </button>
    </form>
  );
}

function Offers({ r, onDonated, busy }) {
  if (!r.offers?.length) {
    return (
      <p className="muted">
        No offers yet. {r.matchingDonors.inDistrict > 0 ? 'Matching donors in your district can see this request now.' : 'Share the link to reach more people.'}
      </p>
    );
  }
  return (
    <ul className="offers">
      {r.offers.map((o) => (
        <li key={o.id} className={`offer ${o.status === 'donated' ? 'is-donated' : ''}`}>
          <Stamp group={o.donor?.bloodGroup ?? '?'} size="sm" tone="teal" />
          <div className="offer__body">
            <p className="offer__name">{o.donor?.name ?? 'Deleted account'}</p>
            <p className="offer__meta">
              {o.donor?.district}
              {o.donor?.donations ? `, ${o.donor.donations} past ${o.donor.donations === 1 ? 'donation' : 'donations'}` : ', first-time donor'}
              {', offered '}
              {timeAgo(o.createdAt)}
            </p>
            {o.message && <p className="offer__msg">“{o.message}”</p>}
            {o.donor?.phone && (
              <a className="offer__phone" href={telHref(o.donor.phone)}>
                {o.donor.phone}
              </a>
            )}
          </div>
          <div className="offer__actions">
            {o.donor?.phone && <CallButton phone={o.donor.phone} />}
            {o.status === 'donated' ? (
              <span className="pill pill--teal">
                <Icon name="check" size={16} /> Donated
              </span>
            ) : (
              <button type="button" className="btn btn--ghost" onClick={() => onDonated(o)} disabled={busy}>
                Mark donated
              </button>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function RequestPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const { data: r, error, loading, reload, setData } = useApi(`/requests/${id}`);
  const [busy, setBusy] = useState(false);

  if (loading && !r) return <Spinner />;
  if (error && !r) {
    return (
      <div className="page">
        <ErrorState error={error} onRetry={reload} />
      </div>
    );
  }
  if (!r) return null;

  async function act(path, options, message) {
    setBusy(true);
    try {
      const d = await api(`/requests/${r.id}${path}`, options);
      setData(d);
      if (message) toast(message);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  async function share() {
    const url = window.location.href;
    const text = `${prettyGroup(r.bloodGroup)} blood needed at ${r.hospital}, ${r.district}. Can you help?`;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Blood needed', text, url });
      } catch {
        /* closed */
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(`${text} ${url}`);
      toast('Link copied');
    } catch {
      toast('Copy the address from your browser bar', 'info');
    }
  }

  const closed = r.status !== 'open';
  const donated = r.offers ? r.offers.filter((o) => o.status === 'donated').length : r.donatedCount;

  return (
    <div className="page">
      <Link to={r.isMine ? '/app/activity' : '/app'} className="back-link">
        <Icon name="back" size={18} /> {r.isMine ? 'My activity' : 'Requests'}
      </Link>

      <div className="req">
        <section className={`req__hero req__hero--${closed ? 'closed' : r.urgency}`}>
          <Stamp group={r.bloodGroup} size="xl" tone={closed ? 'muted' : 'crimson'} />
          <div className="req__head">
            <div className="req__tags">
              {closed ? (
                <span className={`status status--${r.status}`}>{r.status === 'fulfilled' ? 'Fulfilled' : 'Cancelled'}</span>
              ) : (
                <UrgencyTag urgency={r.urgency} />
              )}
              <span className="req__posted">posted {timeAgo(r.createdAt)}</span>
            </div>
            <h1 className="req__title">
              {r.units} {r.units === 1 ? 'unit' : 'units'} of {COMPONENTS[r.component].toLowerCase()}
              {r.patientName && <span className="req__patient"> for {r.patientName}</span>}
            </h1>
            <ul className="req__facts">
              <li>
                <Icon name="hospital" size={18} /> <span>{r.hospital}</span>
              </li>
              <li>
                <Icon name="pin" size={18} /> <span>{r.district}</span>
              </li>
              <li>
                <Icon name="clock" size={18} />
                <span>
                  Needed {neededLabel(r.neededBy)} <span className="muted">({longDate(r.neededBy)})</span>
                </span>
              </li>
            </ul>
            <div className="req__progress" aria-label={`${donated} of ${r.units} units donated`}>
              {Array.from({ length: r.units }).map((_, i) => (
                <span key={i} className={i < donated ? 'is-filled' : ''} />
              ))}
              <span className="req__progress-label">
                {donated} of {r.units} donated
              </span>
            </div>
          </div>
        </section>

        <div className="req__grid">
          <div className="req__main">
            {r.note && (
              <section className="panel">
                <h2 className="panel__title">From the family</h2>
                <p className="req__note">{r.note}</p>
              </section>
            )}

            {r.isMine ? (
              <section className="panel">
                <h2 className="panel__title">Donors who offered</h2>
                <Offers r={r} busy={busy} onDonated={(o) => act(`/offers/${o.id}/donated`, { method: 'POST' }, `${o.donor?.name ?? 'Donation'} marked as donated`)} />
              </section>
            ) : (
              <section className="panel">
                <h2 className="panel__title">Can you give?</h2>
                <OfferBox
                  r={r}
                  user={user}
                  busy={busy}
                  onOffer={(message) => act('/offer', { method: 'POST', body: { message } }, 'Offer sent. Keep your phone close.')}
                  onWithdraw={() => act('/offer', { method: 'DELETE' }, 'Offer withdrawn')}
                />
              </section>
            )}
          </div>

          <aside className="req__side">
            {!r.isMine && (
              <section className="panel">
                <h2 className="panel__title">Contact</h2>
                <p className="contact__name">{r.contactName}</p>
                <a className="contact__phone" href={telHref(r.contactPhone)}>
                  {r.contactPhone}
                </a>
                <CallButton phone={r.contactPhone} label="Call now" />
              </section>
            )}

            <section className="panel">
              <h2 className="panel__title">Who can give</h2>
              <div className="compat">
                {r.compatibleGroups.map((g) => (
                  <Stamp key={g} group={g} size="xs" tone="teal" />
                ))}
              </div>
              <p className="muted compat__note">
                <strong>{r.matchingDonors.inDistrict}</strong> matching {r.matchingDonors.inDistrict === 1 ? 'donor is' : 'donors are'} ready to give in {r.district}, and{' '}
                <strong>{r.matchingDonors.nationwide}</strong> across Nepal.
              </p>
              <button type="button" className="btn btn--ghost btn--block" onClick={share}>
                <Icon name="share" size={18} /> Share this request
              </button>
            </section>

            {r.isMine && (
              <section className="panel">
                <h2 className="panel__title">Manage</h2>
                <div className="manage">
                  {r.status === 'open' ? (
                    <>
                      <button type="button" className="btn btn--teal btn--block" disabled={busy} onClick={() => act('', { method: 'PATCH', body: { status: 'fulfilled' } }, 'Marked as fulfilled')}>
                        <Icon name="check" size={18} /> We have enough blood
                      </button>
                      <button
                        type="button"
                        className="btn btn--danger-ghost btn--block"
                        disabled={busy}
                        onClick={() => window.confirm('Cancel this request? Donors will no longer see it.') && act('', { method: 'PATCH', body: { status: 'cancelled' } }, 'Request cancelled')}
                      >
                        Cancel request
                      </button>
                    </>
                  ) : (
                    <button type="button" className="btn btn--ghost btn--block" disabled={busy} onClick={() => act('', { method: 'PATCH', body: { status: 'open' } }, 'Request reopened')}>
                      Reopen request
                    </button>
                  )}
                </div>
              </section>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
