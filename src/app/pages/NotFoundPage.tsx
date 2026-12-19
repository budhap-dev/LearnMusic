import { Link } from 'react-router';
import { Page } from '../components/Page.tsx';

export function NotFoundPage() {
  return (
    <Page title="Page not found">
      <Link to="/" className="inline-flex min-h-11 items-center font-semibold text-accent underline">
        Go to the home page
      </Link>
    </Page>
  );
}
