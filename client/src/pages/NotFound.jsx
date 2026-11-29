import { Link } from 'react-router-dom';
import { Drop, Logo } from '../components/Bits.jsx';

export default function NotFound() {
  return (
    <div className="notfound">
      <Logo />
      <Drop size={56} />
      <h1>This page doesn't exist</h1>
      <p>The link may be old, or the request was removed.</p>
      <Link to="/" className="btn btn--plum">
        Go to the home page
      </Link>
    </div>
  );
}
