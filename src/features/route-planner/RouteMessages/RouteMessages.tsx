import { useState } from 'react';
import { ALERT, NOTICE } from '~/features/ui-classes';

/** One place for a route screen's feedback: fleet actions return an error string or null. */
export function useRouteMessages() {
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  return {
    error, notice,
    /** Run a fleet action's result: show its error, or the success message if given. */
    run: (problem: string | null, success = '') => { setError(problem ?? ''); setNotice(problem ? '' : success); },
    say: (message: string) => { setError(''); setNotice(message); },
  };
}

export function RouteMessages({ error, notice }: { error: string; notice: string }) {
  if (error) return <p role="alert" className={ALERT}>{error}</p>;
  if (notice) return <p role="status" className={NOTICE}>{notice}</p>;
  return null;
}
