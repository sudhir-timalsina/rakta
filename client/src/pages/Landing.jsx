import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import { api } from '../lib/api.js';
import { Logo, Stamp } from '../components/Bits.jsx';
import Explorer from '../components/Explorer.jsx';
import Icon from '../components/Icon.jsx';
import { BLOOD_GROUPS } from '../lib/blood.js';

function Stats() {
  const [stats, setStats] = useState(null);
  useEffect(() => {
    api('/stats')
      .then(setStats)
      .catch(() => setStats(null));
  }, []);
  if (!stats) return null;

  const total = Object.values(stats.donorsByGroup).reduce((s, n) => s + n, 0);
  const max = Math.max(1, ...Object.values(stats.donorsByGroup));

  return (
    <section className="stats" aria-label="Rakta right now">
      <dl className="stats__nums">
        <div>
          <dt>Registered donors</dt>
          <dd>{total.toLocaleString()}</dd>
        </div>
        <div>
          <dt>Ready to give today</dt>
          <dd>{stats.readyNow.toLocaleString()}</dd>
        </div>
        <div>
          <dt>Open requests</dt>
          <dd>{stats.openRequests.toLocaleString()}</dd>
        </div>
        <div>
          <dt>Donations made through Rakta</dt>
          <dd>{stats.donations.toLocaleString()}</dd>
        </div>
      </dl>
      <ul className="stats__groups" aria-label="Donors by blood group">
        {BLOOD_GROUPS.map((g) => (
          <li key={g}>
            <span className="stats__bar" style={{ '--h': `${(stats.donorsByGroup[g] / max) * 100}%` }} />
            <Stamp group={g} size="xs" tone="ink" />
            <span className="stats__n">{stats.donorsByGroup[g]}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Landing() {
  const { user } = useAuth();
  const start = user ? '/app' : '/signup';

  return (
    <div className="landing">
      <header className="lnav">
        <Logo />
        <nav className="lnav__links">
          {user ? (
            <Link to="/app" className="btn btn--plum">
              Open Rakta
            </Link>
          ) : (
            <>
              <Link to="/login" className="btn btn--ghost">
                Log in
              </Link>
              <Link to="/signup" className="btn btn--plum">
                Join as a donor
              </Link>
            </>
          )}
        </nav>
      </header>

      <section className="hero">
        <div className="hero__copy">
          <h1 className="hero__title">The right blood, from someone nearby.</h1>
          <p className="hero__lede">
            Post a request from the hospital. Rakta shows it to donors whose blood group matches and who are fit to give again. They offer,
            you call, and nobody has to forward Facebook posts at 2 AM.
          </p>
          <div className="hero__cta">
            <Link to={user ? '/app/new' : '/signup?next=%2Fapp%2Fnew'} className="btn btn--crimson btn--lg">
              Request blood
            </Link>
            <Link to={start} className="btn btn--ghost btn--lg">
              Become a donor
            </Link>
          </div>
        </div>
        <Explorer />
      </section>

      <Stats />

      <section className="tracks">
        <div className="track">
          <h2 className="track__title">When you need blood</h2>
          <ol className="steps">
            <li>
              <h3>Post the request</h3>
              <p>Blood group, units, hospital, district and when it's needed. It takes a minute from your phone.</p>
            </li>
            <li>
              <h3>Matching donors see it</h3>
              <p>Only people whose blood can go to your patient, and who haven't donated in the last three months, can offer.</p>
            </li>
            <li>
              <h3>Call the donors who offer</h3>
              <p>Their numbers appear on your request. Mark each donation when it happens and close the request when you have enough.</p>
            </li>
          </ol>
        </div>
        <div className="track track--give">
          <h2 className="track__title">When you can give</h2>
          <ol className="steps">
            <li>
              <h3>Make a donor profile</h3>
              <p>Your blood group, district and the date you last donated. You can pause whenever you're not available.</p>
            </li>
            <li>
              <h3>See who you can help</h3>
              <p>One switch filters the request list to patients your blood is compatible with, sorted by urgency.</p>
            </li>
            <li>
              <h3>Offer and go</h3>
              <p>The family gets your number and calls to arrange it. Rakta keeps count and tells you when you can give again.</p>
            </li>
          </ol>
        </div>
      </section>

      <section className="facts">
        <div className="facts__block">
          <h2 className="section-title">Who can donate</h2>
          <p className="facts__src">Following Nepal Red Cross Society guidance. The blood bank always does the final check.</p>
        </div>
        <ul className="facts__list">
          <li>
            <span className="facts__big">18–60</span>
            <span>years old</span>
          </li>
          <li>
            <span className="facts__big">45 kg+</span>
            <span>body weight</span>
          </li>
          <li>
            <span className="facts__big">3 months</span>
            <span>since your last donation</span>
          </li>
        </ul>
      </section>

      <section className="privacy">
        <Icon name="phone" size={28} />
        <div>
          <h2>Your number isn't on a public list</h2>
          <p>
            There's no donor directory to scrape. A family only sees your phone number after you offer to help with their request, and
            you can pause your profile any time.
          </p>
        </div>
      </section>

      <section className="closing">
        <h2>One donation can help a family through its worst day.</h2>
        <Link to={start} className="btn btn--light btn--lg">
          Join as a donor
        </Link>
      </section>

      <footer className="lfoot">
        <Logo />
        <p>Rakta connects people. Hospitals and blood banks handle all screening, testing and transfusion.</p>
      </footer>
    </div>
  );
}
