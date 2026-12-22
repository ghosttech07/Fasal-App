'use client';

import { LoaderCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { messageFor, post } from '@/lib/client';
import { FormError } from './form-error';
import { useT } from '@/i18n/client';

export function PayButton({
  id,
  label,
  waiting,
  note,
}: {
  id: string;
  label: string;
  waiting: string;
  note: string;
}) {
  const router = useRouter();
  const { t } = useT();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <>
      {error ? <FormError>{error}</FormError> : null}
      <button
        className="btn"
        type="button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError(null);
          try {
            await post(`/api/fs/policies/${id}/pay`);
            router.replace(`/cover/done/${id}`);
          } catch (e) {
            setError(messageFor(e, t));
            setBusy(false);
          }
        }}
      >
        {busy ? <LoaderCircle className="spin" size={22} aria-hidden="true" /> : null}
        {busy ? waiting : label}
      </button>
      <p className="hint">{note}</p>
    </>
  );
}
