import { Link } from 'react-router';
import { Page } from '../components/Page.tsx';

export function NotFoundPage() {
  return (
    <Page title="Page not found">
      <Link to="/" className="btn btn-primary">
        Go to Learn
      </Link>
    </Page>
  );
}
