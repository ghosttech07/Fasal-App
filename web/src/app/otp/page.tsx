'use client';

import { AlertCircle, ArrowRight, LoaderCircle, LockKeyhole } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Mark } from '@/components/mark';
import { formatPhone, handoff, messageFor, post } from '@/lib/client';
import { useT } from '@/i18n/client';

type Pending = {
  phone: string;
  requestId: string;
  devOtp: string | null;
  expiresIn: number; // seconds
  sentAt: number;
};
const RESEND_AFTER = 30;

export default function OtpPage() {
  const router = useRouter();
  const { t } = useT();
  const [pending, setPending] = useState<Pending | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const submitted = useRef('');

  useEffect(() => {
    const raw = handoff.get('fs_otp');
    if (!raw) {
      router.replace('/login');
      return;
    }
    setPending(JSON.parse(raw) as Pending);
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [router]);

  async function verify(otp: string) {
    if (!pending || busy || submitted.current === otp) return;
    submitted.current = otp;
    setBusy(true);
    setError(null);
    try {
      const r = await post<{ user?: { role?: string } }>('/api/session/verify', {
        requestId: pending.requestId,
        otp,
      });
      handoff.set('fs_otp', '');
      // Field agents have their own home; farmers go to theirs.
      window.location.replace(r.user?.role === 'AGENT' ? '/agent' : '/'); // full load: the new session cookie and a fresh server render, no client cache
    } catch (err) {
      setError(messageFor(err, t));
      setBusy(false);
      submitted.current = '';
    }
  }

  async function resend() {
    if (!pending) return;
    setBusy(true);
    setError(null);
    try {
      const res = await post<{ requestId: string; expiresIn?: number; devOtp?: string }>(
        '/api/session/request',
        {
          phone: pending.phone,
        },
      );
      const next = {
        phone: pending.phone,
        requestId: res.requestId,
        devOtp: res.devOtp ?? null,
        expiresIn: res.expiresIn ?? 300,
        sentAt: Date.now(),
      };
      handoff.set('fs_otp', JSON.stringify(next));
      setPending(next);
      setCode('');
    } catch (err) {
      setError(messageFor(err, t));
    } finally {
      setBusy(false);
    }
  }

  if (!pending) return <main className="screen" />;
  const wait = Math.max(0, RESEND_AFTER - Math.floor((now - pending.sentAt) / 1000));

  return (
    <main className="screen">
      <section className="board" aria-labelledby="title">
        <Mark />
        <h1 id="title" className="board-title">
          {t('otp.title')}
        </h1>
        <p className="board-sub">
          {t('otp.sentTo')} <span dir="ltr">{formatPhone(pending.phone)}</span>
          <br />
          <span className="gold">
            {t('otp.expires', { n: Math.round((pending.expiresIn ?? 300) / 60) })}
          </span>
        </p>
      </section>

      <form
        className="contents"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (code.length === 6) void verify(code);
        }}
      >
        <div className="work">
          <div>
            <label className="label" htmlFor="otp">
              {t('otp.label')}
            </label>
            <div className="otp" dir="ltr">
              {[0, 1, 2, 3, 4, 5].map((n) => (
                <span
                  key={n}
                  aria-hidden="true"
                  data-first={n === 0}
                  data-now={n === Math.min(code.length, 5)}
                >
                  {code[n] ?? ''}
                </span>
              ))}
              <input
                id="otp"
                name="otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                autoFocus
                maxLength={6}
                value={code}
                aria-invalid={!!error}
                aria-describedby={error ? 'otp-error' : undefined}
                onChange={(e) => {
                  const v = e.target.value.replace(/\D/g, '').slice(0, 6);
                  setCode(v);
                  setError(null);
                  if (v.length === 6) void verify(v); // verifies on its own at 6 digits
                }}
              />
            </div>
            {error ? (
              <p id="otp-error" className="error" role="alert">
                <AlertCircle size={20} aria-hidden="true" style={{ flex: 'none', marginTop: 2 }} />
                {error}
              </p>
            ) : (
              <p className="small" style={{ marginTop: 14 }}>
                {t('otp.paste')}
              </p>
            )}
          </div>

          <p className="note warn" style={{ margin: 0 }}>
            <LockKeyhole size={20} aria-hidden="true" />
            {t('otp.never')}
          </p>

          {pending.devOtp ? (
            <p>
              <span className="tag tag-dev">
                {t('otp.test')}{' '}
                <span className="fig" style={{ fontSize: 17, letterSpacing: '0.08em' }}>
                  {pending.devOtp}
                </span>
              </span>
            </p>
          ) : null}

          <div className="resend">
            <button
              className="btn btn-quiet"
              type="button"
              disabled={wait > 0 || busy}
              onClick={resend}
            >
              {wait > 0 ? t('otp.wait', { n: wait }) : t('otp.again')}
            </button>
            <button
              className="btn btn-quiet"
              type="button"
              onClick={() => router.replace('/login')}
            >
              {t('otp.change')}
            </button>
          </div>
          <Link className="go center" href="/legal/grievance">
            {t('otp.notGot')} <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>

        <div className="action">
          <button className="btn" type="submit" disabled={busy || code.length !== 6}>
            {busy ? <LoaderCircle className="spin" size={22} aria-hidden="true" /> : null}
            {busy ? t('otp.checking') : t('otp.verify')}
          </button>
          <p className="hint">{t('otp.all6')}</p>
        </div>
      </form>
    </main>
  );
}
