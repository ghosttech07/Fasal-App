'use client';

import Link from 'next/link';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  CircleHelp,
  CloudRain,
  MapPin,
  UserRound,
  Wallet,
} from 'lucide-react';
import { IconRow } from '@/components/icon-row';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Mark } from '@/components/mark';
import { LANG_LIST, type Key } from '@/i18n';
import { useT } from '@/i18n/client';

/** Saved on this phone once the farmer agrees, so the story is not shown again. */
const DONE_KEY = 'fs_onboarded';

const STORY: [Key, Key][] = [
  ['start.s1.title', 'start.s1.body'],
  ['start.s2.title', 'start.s2.body'],
  ['start.s3.title', 'start.s3.body'],
];

// shortcut: mirrors the seeded Dry Spell Cover (FS-DRT-MH-RB, 2 acres, sowing phase), like the sign-in board; serve from a public catalog before launch.
const RATES = [
  { pct: 40, amount: '₹1,500' },
  { pct: 60, amount: '₹3,600' },
  { pct: 80, amount: '₹6,000' },
];

const USES: [React.ReactNode, Key, Key][] = [
  [<UserRound key="i" size={22} />, 'about.title', 'bys.you'],
  [<MapPin key="i" size={22} />, 'home.yourField', 'bys.field'],
  [<Wallet key="i" size={22} />, 'bys.payH', 'bys.pay'],
  [<CloudRain key="i" size={22} />, 'bys.rainH', 'bys.rain'],
];

type Perm = 'idle' | 'allowed' | 'blocked' | 'later';

export default function StartPage() {
  const router = useRouter();
  const { t, lang, chosen, setLang } = useT();
  // -1 language, 0-2 story, 3 "Before you start". The language step shows until this phone has chosen one.
  const [step, setStep] = useState(chosen ? 0 : -1);
  const [agreed, setAgreed] = useState(false);
  const [notif, setNotif] = useState<Perm>('idle');
  const [loc, setLoc] = useState<Perm>('idle');
  const touchX = useRef<number | null>(null);

  // Seen it already on this phone: straight to sign-in.
  useEffect(() => {
    try {
      if (localStorage.getItem(DONE_KEY)) router.replace('/login');
    } catch {
      /* storage blocked: show the story every time, harmless */
    }
  }, [router]);

  const next = () => setStep((s) => Math.min(3, s + 1));
  const back = () => setStep((s) => Math.max(0, s - 1));

  async function askNotif() {
    if (!('Notification' in window)) return setNotif('blocked');
    const r = await Notification.requestPermission();
    setNotif(r === 'granted' ? 'allowed' : 'blocked');
  }
  function askLoc() {
    if (!('geolocation' in navigator)) return setLoc('blocked');
    navigator.geolocation.getCurrentPosition(
      () => setLoc('allowed'),
      (e) => setLoc(e.code === e.PERMISSION_DENIED ? 'blocked' : 'allowed'),
      { timeout: 10_000, maximumAge: 600_000 },
    );
  }

  function finish() {
    try {
      // shortcut: consent is recorded on this phone only; store it with the farmer's account (version + time) once the API has a consent endpoint.
      localStorage.setItem(
        DONE_KEY,
        JSON.stringify({ terms: 'v1', lang, at: new Date().toISOString() }),
      );
    } catch {
      /* still continue to sign-in */
    }
    router.push('/login');
  }

  /** Reads the title and hint aloud in the chosen language, where the phone has a voice for it. */
  function listen() {
    if (!('speechSynthesis' in window)) return;
    const u = new SpeechSynthesisUtterance(`${t('lang.title')}. ${t('lang.tap')}`);
    u.lang = `${lang}-IN`;
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  }

  if (step === -1) {
    const current = LANG_LIST.find((l) => l.code === lang)!;
    return (
      <main className="screen">
        <section className="head" aria-labelledby="lang-h">
          <Mark light />
          <h1 id="lang-h">{t('lang.title')}</h1>
          <p className="head-sub">
            {lang === 'hi' ? null : (
              <>
                <span lang="hi">अपनी भाषा चुनें</span> ·{' '}
              </>
            )}
            {t('lang.sub')}
          </p>
        </section>
        <div className="work">
          <div className="lang-grid">
            {LANG_LIST.map((l) => (
              <button
                key={l.code}
                type="button"
                lang={l.code}
                className="lang-btn"
                data-on={l.code === lang}
                aria-pressed={l.code === lang}
                onClick={() => setLang(l.code)}
              >
                <b>{l.nativeName}</b>
                <small>{l.englishName}</small>
                {l.code === lang ? (
                  <span className="ok">
                    <Check size={15} aria-hidden="true" />
                  </span>
                ) : null}
              </button>
            ))}
            <button type="button" className="lang-btn" onClick={listen}>
              <b>{t('lang.listen')}</b>
              <small>{t('lang.hear')}</small>
              <CircleHelp size={22} aria-hidden="true" />
            </button>
          </div>
          <p className="small center">{t('lang.tap')}</p>
        </div>
        <div className="action">
          <button
            className="btn"
            type="button"
            onClick={() => {
              setLang(lang); // also records the default when it was never tapped
              setStep(0);
            }}
          >
            {t('lang.continue', { lang: current.nativeName })}
            <ArrowRight size={18} aria-hidden="true" />
          </button>
          <p className="hint">{t('lang.count', { n: LANG_LIST.length })}</p>
        </div>
      </main>
    );
  }

  if (step === 3) {
    return (
      <main className="screen">
        <section className="head" aria-labelledby="bys">
          <button type="button" className="ob-back" onClick={back}>
            <ChevronLeft size={20} aria-hidden="true" />
            {t('c.back')}
          </button>
          <h1 id="bys">{t('bys.title')}</h1>
          <p className="head-sub">{t('bys.sub')}</p>
        </section>

        <div className="work">
          <div className="rows">
            {USES.map(([icon, title, detail]) => (
              <IconRow key={title} icon={icon} title={t(title)} detail={t(detail)} />
            ))}
          </div>
          <b style={{ fontSize: 14 }}>{t('bys.optional')}</b>
          <PermRow
            title={t('bys.loc')}
            sub={t('bys.locSub')}
            state={loc}
            onAllow={askLoc}
            onLater={() => setLoc('later')}
          />
          <PermRow
            title={t('home.messages')}
            sub={t('bys.notifSub')}
            state={notif}
            onAllow={askNotif}
            onLater={() => setNotif('later')}
          />
          <label className="note agree">
            <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
            {t('bys.agree')}
          </label>
          <Link className="go center" href="/legal/terms">
            {t('bys.read')} <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>

        <div className="action">
          <button className="btn" type="button" disabled={!agreed} onClick={finish}>
            {t('bys.continue')}
            <ArrowRight size={18} aria-hidden="true" />
          </button>
        </div>
      </main>
    );
  }

  const [title, body] = STORY[step]!;
  return (
    <main
      className="screen"
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (dx < -50) next();
        else if (dx > 50) back();
      }}
    >
      <section className="board ob-board" aria-label="FasalShield">
        <div className="ob-top">
          <Mark />
          <button type="button" className="ob-skip" onClick={() => setStep(3)}>
            {t('c.skip')}
          </button>
        </div>

        <div className="ob-art" key={step} aria-hidden="true">
          {step === 0 ? (
            <div className="ob-rates">
              <p className="ob-cap">{t('start.cap')}</p>
              {RATES.map((r) => (
                <div className="ob-rate" key={r.pct}>
                  <span>{t('start.rate', { pct: r.pct })}</span>
                  <b className="fig">{r.amount}</b>
                </div>
              ))}
            </div>
          ) : step === 1 ? (
            <div className="ob-meter">
              <p>
                <b className="fig ob-pct">64%</b> {t('start.less')}
              </p>
              <div className="ob-bar">
                <i style={{ width: '64%' }} />
                {RATES.map((r) => (
                  <span
                    key={r.pct}
                    className={r.pct > 64 ? 'ahead' : ''}
                    style={{ left: `${r.pct}%` }}
                  >
                    <em className="fig">{r.amount}</em>
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <div className="ob-paid">
              <span className="ob-stamp">
                <Check size={20} strokeWidth={2.6} aria-hidden="true" />
                {t('start.paid')}
              </span>
              <b className="fig">₹3,600</b>
              <p>{t('start.paidSub')}</p>
            </div>
          )}
        </div>
      </section>

      <div className="work ob-work">
        <div className="ob-dots" role="img" aria-label={t('start.step', { n: step + 1 })}>
          {[0, 1, 2].map((i) => (
            <span key={i} className={i === step ? 'on' : ''} />
          ))}
        </div>
        <div key={step} className="ob-copy" aria-live="polite">
          <h1 className="h1">{t(title)}</h1>
          <p className="lead">{t(body)}</p>
        </div>
      </div>

      <div className="action ob-nav">
        {step > 0 ? (
          <button type="button" className="btn btn-line ob-prev" onClick={back}>
            {t('c.back')}
          </button>
        ) : null}
        <button type="button" className="btn" onClick={next}>
          {step === 2 ? t('start.getStarted') : t('c.next')}
          <ArrowRight size={22} aria-hidden="true" />
        </button>
      </div>
    </main>
  );
}

function PermRow({
  title,
  sub,
  state,
  onAllow,
  onLater,
}: {
  title: string;
  sub: string;
  state: Perm;
  onAllow: () => void;
  onLater: () => void;
}) {
  const { t } = useT();
  const allowed = state === 'allowed';
  const later = state === 'later' || state === 'blocked';
  return (
    <div className="perm" role="group" aria-label={title}>
      <div>
        {title}
        <small>{state === 'blocked' ? t('bys.off') : sub}</small>
      </div>
      <button type="button" className="pill" aria-pressed={allowed} onClick={onAllow}>
        {allowed ? <Check size={15} aria-hidden="true" /> : null}
        {t('bys.allowBtn')}
      </button>
      <button type="button" className="pill" aria-pressed={later} onClick={onLater}>
        {later ? <Check size={15} aria-hidden="true" /> : null}
        {t('bys.notNow')}
      </button>
    </div>
  );
}
