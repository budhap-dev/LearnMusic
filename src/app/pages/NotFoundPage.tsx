import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <main className="p-4">
      <h1 className="text-2xl font-bold">Page not found</h1>
      <Link to="/" className="inline-flex min-h-11 items-center underline">
        Go to the home page
      </Link>
    </main>
  );
}
