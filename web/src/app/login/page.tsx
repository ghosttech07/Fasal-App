'use client';

import { AlertCircle, ArrowRight, ChevronLeft, LoaderCircle, LockKeyhole } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Shield } from '@/components/mark';
import { LANG_LIST, type Lang } from '@/i18n';
import { handoff, messageFor, post } from '@/lib/client';
import { useT } from '@/i18n/client';

// shortcut: mirrors the seeded Dry Spell Cover (FS-DRT-MH-RB, ₹15,000, sowing phase); serve it from a public catalog endpoint before launch.
const POSTED_RATES = [
  { pct: 40, amount: '₹1,500' },
  { pct: 60, amount: '₹3,600' },
  { pct: 80, amount: '₹6,000' },
];

const VALID = /^[6-9]\d{9}$/;

export default function LoginPage() {
  const router = useRouter();
  const { t, lang, setLang } = useT();
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const valid = VALID.test(phone);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid) {
      setError(t('login.invalid'));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await post<{ requestId: string; expiresIn?: number; devOtp?: string }>(
        '/api/session/request',
        {
          phone,
        },
      );
      handoff.set(
        'fs_otp',
        JSON.stringify({
          phone,
          requestId: res.requestId,
          devOtp: res.devOtp ?? null,
          expiresIn: res.expiresIn ?? 300,
          sentAt: Date.now(),
        }),
      );
      router.push('/otp');
    } catch (err) {
      setError(messageFor(err, t));
      setBusy(false);
    }
  }

  return (
    <main className="screen">
      <section className="board" aria-labelledby="pitch">
        <div className="login-top">
          <Link className="back" href="/welcome">
            <ChevronLeft size={20} aria-hidden="true" />
            {t('c.back')}
          </Link>
          <select
            className="lang-mini"
            value={lang}
            onChange={(e) => setLang(e.target.value as Lang)}
            aria-label={t('c.language')}
          >
            {LANG_LIST.map((l) => (
              <option key={l.code} value={l.code} lang={l.code}>
                {l.nativeName}
              </option>
            ))}
          </select>
        </div>
        <div className="pitch">
          <Shield size={40} />
          <h1 id="pitch">{t('c.tagline')}</h1>
        </div>
        <div className="posted">
          <span className="eyebrow">
            {t('c.example')} · {t('crop.GRAM')} · {t('ag.acres', { n: 2 })} ·{' '}
            {t('c.phase', { phase: t('phase.P1_SOWING') })}
          </span>
          {POSTED_RATES.map((r) => (
            <div className="kv" key={r.pct}>
              {t('login.belowNormal', { pct: r.pct })}
              <b>{r.amount}</b>
            </div>
          ))}
        </div>
      </section>

      <form className="contents" onSubmit={submit} noValidate>
        <div className="work">
          <div>
            <label className="label" htmlFor="phone">
              {t('login.phone')}
            </label>
            <p className="head-sub" style={{ margin: '-4px 0 12px' }}>
              {t('login.hint')}
            </p>
            <div className="field" data-invalid={!!error}>
              <span className="prefix" aria-hidden="true">
                +91
              </span>
              <input
                id="phone"
                name="phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                placeholder={t('login.digits')}
                maxLength={10}
                value={phone}
                aria-invalid={!!error}
                aria-describedby={error ? 'phone-error' : 'phone-hint'}
                onChange={(e) => {
                  setPhone(e.target.value.replace(/\D/g, '').slice(0, 10));
                  setError(null);
                }}
              />
            </div>
            {error ? (
              <p id="phone-error" className="error" role="alert">
                <AlertCircle size={20} aria-hidden="true" style={{ flex: 'none', marginTop: 2 }} />
                {error}
              </p>
            ) : (
              <p id="phone-hint" className="small" style={{ marginTop: 12 }}>
                {t('login.invalid')}
              </p>
            )}
          </div>
          <p className="note" style={{ margin: 0 }}>
            <LockKeyhole size={20} aria-hidden="true" />
            {t('login.privacy')}
          </p>
          <Link className="go center" href="/legal/grievance">
            {t('login.support')} <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>

        <div className="action">
          <button className="btn" type="submit" disabled={busy || !valid}>
            {busy ? <LoaderCircle className="spin" size={22} aria-hidden="true" /> : null}
            {busy ? t('login.sending') : t('login.send')}
            {busy ? null : <ArrowRight size={18} aria-hidden="true" />}
          </button>
          <p className="hint">{t('c.demo')}</p>
        </div>
      </form>
    </main>
  );
}
