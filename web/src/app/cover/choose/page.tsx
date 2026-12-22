'use client';

import { ArrowRight, CloudRain, LoaderCircle, Sun } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Fragment, Suspense, useEffect, useState } from 'react';
import { FormError } from '@/components/form-error';
import { StepBoard } from '@/components/step-board';
import { get, messageFor, post } from '@/lib/client';
import { phaseName, rupees } from '@/lib/format';
import { mmAt, seasonName, type Quote, type Season } from '@/lib/quote';
import { useT } from '@/i18n/client';
import type { Key } from '@/i18n';

function Choose() {
  const router = useRouter();
  const { t, lang } = useT();
  const q = useSearchParams();
  const [quotes, setQuotes] = useState<Quote[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [place, setPlace] = useState('');
  const crop = q.get('crop') ?? '';

  // Season and village for the line under the title; the covers do not wait for it.
  useEffect(() => {
    Promise.all([
      get<Season[]>('/api/fs/catalog/seasons'),
      get<{ village: string | null }>('/api/fs/me'),
    ])
      .then(([seasons, me]) => {
        const s = seasons.find((x) => x.code === q.get('season'));
        setPlace([s && seasonName(s.namesI18n, lang), me.village].filter(Boolean).join(' · '));
      })
      .catch(() => undefined);
  }, [q, lang]);

  useEffect(() => {
    post<Quote[]>('/api/fs/quotes', {
      plotId: q.get('plot'),
      cropCode: crop,
      seasonCode: q.get('season'),
    })
      .then((r) =>
        setQuotes(
          [...r].sort((a, b) => Number(a.peril !== 'DROUGHT') - Number(b.peril !== 'DROUGHT')),
        ),
      )
      .catch((e) => setError(messageFor(e, t)));
  }, [q, crop]);

  async function choose(v: Quote) {
    setBusy(v.productVersionId);
    setError(null);
    try {
      const policy = await post<{ id: string }>('/api/fs/policies', {
        productVersionId: v.productVersionId,
        plotId: q.get('plot'),
        cropCode: crop,
      });
      router.push(`/cover/pay/${policy.id}`);
    } catch (e) {
      setError(messageFor(e, t));
      setBusy(null);
    }
  }

  const acres = quotes?.[0]?.areaAcres;
  return (
    <main className="screen">
      <StepBoard
        back={{ href: '/cover/crop', label: t('c.crop') }}
        step={2}
        stepName={t('home.cover')}
        title={t('choose.title')}
        sub={`${t(`crop.${crop}` as Key)}${acres ? ` · ${acres.toFixed(1)} ${t('field.acres')}` : ''}${place ? ` · ${place}` : ''}`}
      />
      <div className="work">
        {error ? <FormError>{error}</FormError> : null}
        {quotes === null && !error ? <p className="small">{t('choose.loading')}</p> : null}
        {quotes?.length === 0 ? <p className="small">{t('choose.none')}</p> : null}
        {quotes?.map((v) => (
          <Fragment key={v.productVersionId}>
            {v.peril === 'DROUGHT' ? <DryCard q={v} /> : <WetCard q={v} />}
            <button
              className={`btn${v.peril === 'DROUGHT' ? '' : ' btn-line'}`}
              type="button"
              disabled={!!busy}
              onClick={() => choose(v)}
            >
              {busy === v.productVersionId ? (
                <LoaderCircle className="spin" size={20} aria-hidden="true" />
              ) : null}
              {t('choose.choose', { name: t(`prod.${v.peril}`) })}
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          </Fragment>
        ))}
        <Link className="go center" href="/help">
          {t('choose.ask')} <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </main>
  );
}

/** Dry Spell Cover on the board: what it pays in total, phase by phase, and the marks for the first phase. */
function DryCard({ q }: { q: Quote }) {
  const { t } = useT();
  const ph = (id: string) => t(`phase.${id}` as Key) || phaseName(id);
  const first = q.phases[0]!;
  return (
    <article className="card dark" aria-labelledby={`n-${q.productVersionId}`}>
      <div className="cv-head">
        <Sun size={26} aria-hidden="true" color="var(--marigold)" />
        <h2 id={`n-${q.productVersionId}`}>{t('prod.DROUGHT')}</h2>
        <span className="badge">{t('choose.most')}</span>
      </div>
      <p>{t('choose.low')}</p>
      <div>
        <span className="cv-sum">
          {t('choose.upTo')} {rupees(q.sumInsuredPaise)}
        </span>
        <p>= {q.phases.map((x) => `${ph(x.id)} ${rupees(x.amountPaise)}`).join(' + ')}</p>
      </div>
      <hr />
      <span className="eyebrow" style={{ textTransform: 'none' }}>
        {t('choose.normal', { phase: ph(first.id), mm: q.firstPhaseNormalMm })}
      </span>
      {q.examplePayouts.map((e) => (
        <div className="kv" key={e.threshold}>
          {t('choose.mmBelow', { mm: mmAt(q.firstPhaseNormalMm, e.threshold), pct: e.threshold })}
          <b>{rupees(e.amountPaise)}</b>
        </div>
      ))}
      <p>
        {t('choose.total', { amt: rupees(q.premiumPaise) })}
        {q.subsidyPaise ? ` · ${t('choose.sponsor', { amt: rupees(q.subsidyPaise) })}` : ''}
      </p>
      <span className="cv-pay">
        {t('choose.youPay')} {rupees(q.netPaise)}
      </span>
    </article>
  );
}

function WetCard({ q }: { q: Quote }) {
  const { t } = useT();
  return (
    <article className="card" aria-labelledby={`n-${q.productVersionId}`}>
      <div className="cv-head">
        <CloudRain size={26} aria-hidden="true" color="var(--board)" />
        <h2 id={`n-${q.productVersionId}`}>{t('prod.FLOOD')}</h2>
      </div>
      <p>{t('choose.high')}</p>
      <span className="cv-sum">
        {t('choose.upTo')} {rupees(q.sumInsuredPaise)}
      </span>
      <p>
        {q.examplePayouts.map((e) => (
          <Fragment key={e.threshold}>
            {t('choose.mmDays', {
              mm: e.threshold,
              n: /MM_IN_(\d+)_DAYS/.exec(e.unit)?.[1] ?? '3',
            })}{' '}
            → {rupees(e.amountPaise)}
            <br />
          </Fragment>
        ))}
      </p>
      <b style={{ fontSize: 13 }}>
        {t('choose.total', { amt: rupees(q.premiumPaise) })}
        {q.subsidyPaise ? ` · ${t('choose.sponsor', { amt: rupees(q.subsidyPaise) })}` : ''} ·{' '}
        {t('choose.youPay')} {rupees(q.netPaise)}
      </b>
    </article>
  );
}

export default function ChoosePage() {
  return (
    <Suspense fallback={<main className="screen" />}>
      <Choose />
    </Suspense>
  );
}
