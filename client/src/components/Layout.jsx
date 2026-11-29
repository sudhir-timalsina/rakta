import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import { Logo, Stamp } from './Bits.jsx';
import Icon from './Icon.jsx';

export default function Layout() {
  const { user, logout } = useAuth();

  return (
    <div className="shell">
      <header className="header">
        <div className="header__inner">
          <Logo to="/app" light />
          <nav className="header__nav" aria-label="Main">
            <NavLink to="/app" end className="header__link">
              Requests
            </NavLink>
            <NavLink to="/app/activity" className="header__link">
              My activity
            </NavLink>
            <NavLink to="/app/profile" className="header__link">
              Donor profile
            </NavLink>
          </nav>
          <div className="header__right">
            <Link to="/app/new" className="btn btn--crimson header__cta">
              <Icon name="plus" /> Request blood
            </Link>
            <Link to="/app/profile" className="header__me" aria-label="Your donor profile">
              <Stamp group={user.bloodGroup} size="xs" tone="light" />
            </Link>
            <button type="button" className="icon-btn icon-btn--light" onClick={logout} aria-label="Log out" title="Log out">
              <Icon name="logout" />
            </button>
          </div>
        </div>
      </header>

      <main className="main" id="main">
        <Outlet />
      </main>

      <nav className="tabbar" aria-label="Main">
        <NavLink to="/app" end className="tabbar__link">
          <Icon name="list" />
          <span>Requests</span>
        </NavLink>
        <NavLink to="/app/activity" className="tabbar__link">
          <Icon name="heart" />
          <span>Activity</span>
        </NavLink>
        <NavLink to="/app/new" className="tabbar__new" aria-label="Request blood">
          <Icon name="plus" size={26} strokeWidth={2.2} />
        </NavLink>
        <NavLink to="/app/profile" className="tabbar__link">
          <Icon name="user" />
          <span>Profile</span>
        </NavLink>
        <button type="button" className="tabbar__link" onClick={logout}>
          <Icon name="logout" />
          <span>Log out</span>
        </button>
      </nav>
    </div>
  );
}
