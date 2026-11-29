import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import { Logo } from '../components/Bits.jsx';
import GroupPicker, { DistrictSelect } from '../components/GroupPicker.jsx';
import { DISTRICTS } from '../lib/blood.js';

export default function AuthPage({ mode }) {
  const isSignup = mode === 'signup';
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const next = new URLSearchParams(location.search).get('next');
  const dest = next && next.startsWith('/') ? next : '/app';
  const suffix = next ? `?next=${encodeURIComponent(next)}` : '';

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    bloodGroup: '',
    district: '',
    isDonor: true,
    neverDonated: true,
    lastDonation: '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (isSignup && !form.bloodGroup) {
      setError('Choose your blood group. If you don\'t know it, a blood bank can test it for free when you donate.');
      return;
    }
    setBusy(true);
    try {
      if (isSignup) {
        await register({
          name: form.name,
          email: form.email,
          password: form.password,
          phone: form.phone,
          bloodGroup: form.bloodGroup,
          district: form.district,
          isDonor: form.isDonor,
          lastDonation: form.neverDonated ? null : form.lastDonation || null,
        });
      } else {
        await login(form.email, form.password);
      }
      navigate(dest, { replace: true });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className={`auth ${isSignup ? 'auth--signup' : ''}`}>
      <aside className="auth__side" aria-hidden="true">
        <Logo light />
        <p className="auth__line">
          Post a request at <span>11:40 PM</span> and every matching donor nearby can see it straight away.
        </p>
        <div className="auth__stamps">
          {['O−', 'A+', 'B+', 'AB−'].map((g) => (
            <span key={g}>{g}</span>
          ))}
        </div>
      </aside>

      <main className="auth__main">
        <div className="auth__mobile-logo">
          <Logo />
        </div>
        <form className="auth__form form" onSubmit={handleSubmit}>
          <h1>{isSignup ? 'Join Rakta' : 'Welcome back'}</h1>
          <p className="auth__sub">
            {isSignup
              ? 'Requesters and donors use the same account. Your phone number is only shared with families whose request you offer to help.'
              : 'Log in to see blood requests near you.'}
          </p>

          {isSignup && (
            <div className="field">
              <label htmlFor="a-name">Full name</label>
              <input id="a-name" value={form.name} onChange={(e) => set('name')(e.target.value)} autoComplete="name" required maxLength={60} />
            </div>
          )}
          <div className="field">
            <label htmlFor="a-email">Email</label>
            <input id="a-email" type="email" value={form.email} onChange={(e) => set('email')(e.target.value)} autoComplete="email" required />
          </div>
          <div className="field">
            <label htmlFor="a-pass">Password</label>
            <input
              id="a-pass"
              type="password"
              value={form.password}
              onChange={(e) => set('password')(e.target.value)}
              autoComplete={isSignup ? 'new-password' : 'current-password'}
              minLength={isSignup ? 8 : undefined}
              required
            />
            {isSignup && <p className="hint">At least 8 characters.</p>}
          </div>

          {isSignup && (
            <>
              <div className="field-row">
                <div className="field">
                  <label htmlFor="a-phone">Mobile number</label>
                  <input
                    id="a-phone"
                    type="tel"
                    inputMode="tel"
                    placeholder="98XXXXXXXX"
                    value={form.phone}
                    onChange={(e) => set('phone')(e.target.value)}
                    autoComplete="tel"
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor="a-district">District</label>
                  <DistrictSelect id="a-district" value={form.district} onChange={set('district')} districts={DISTRICTS} required />
                </div>
              </div>

              <GroupPicker value={form.bloodGroup} onChange={set('bloodGroup')} label="Your blood group" />

              <label className="switch">
                <input type="checkbox" checked={form.isDonor} onChange={(e) => set('isDonor')(e.target.checked)} />
                <span className="switch__track" aria-hidden="true" />
                <span>I want to donate when someone nearby needs my blood group</span>
              </label>

              {form.isDonor && (
                <fieldset className="field">
                  <legend>Have you donated before?</legend>
                  <div className="radio-row">
                    <label className={`radio-chip ${form.neverDonated ? 'is-on' : ''}`}>
                      <input type="radio" name="donated" checked={form.neverDonated} onChange={() => set('neverDonated')(true)} />
                      Not yet, or over 3 months ago
                    </label>
                    <label className={`radio-chip ${!form.neverDonated ? 'is-on' : ''}`}>
                      <input type="radio" name="donated" checked={!form.neverDonated} onChange={() => set('neverDonated')(false)} />
                      In the last 3 months
                    </label>
                  </div>
                  {!form.neverDonated && (
                    <div className="field">
                      <label htmlFor="a-last">Date of your last donation</label>
                      <input id="a-last" type="date" value={form.lastDonation} onChange={(e) => set('lastDonation')(e.target.value)} required />
                    </div>
                  )}
                </fieldset>
              )}
            </>
          )}

          {error && <p className="form__error" role="alert">{error}</p>}
          <button className="btn btn--plum btn--lg btn--block" disabled={busy}>
            {busy ? 'One moment…' : isSignup ? 'Create account' : 'Log in'}
          </button>

          <p className="auth__switch">
            {isSignup ? 'Already have an account? ' : 'New to Rakta? '}
            <Link to={`${isSignup ? '/login' : '/signup'}${suffix}`}>{isSignup ? 'Log in' : 'Create an account'}</Link>
          </p>
        </form>
      </main>
    </div>
  );
}
