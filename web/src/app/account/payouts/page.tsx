import { applyBasisPoints } from '@fasalshield/shared';
import Link from 'next/link';
import { StepBoard } from '@/components/step-board';
import type { Key } from '@/i18n';
import { getT } from '@/i18n/server';
import { phaseName, rupees, type Policy } from '@/lib/format';
import { mmAt, type Plot, type Season } from '@/lib/quote';
import { exampleQuote, serverGet } from '@/lib/server-api';

/** Payout rules worked out on the farmer's own cover, or on the cover open for their field before they buy. */
export default async function PayoutRules() {
  const [policies, plots, seasons] = await Promise.all([
    serverGet<Policy[]>('/policies'),
    serverGet<Plot[]>('/me/plots'),
    serverGet<Season[]>('/catalog/seasons'),
  ]);
  const { t } = await getT();
  const p = policies.find((x) => x.peril === 'DROUGHT') ?? policies[0];
  const ex = p ? null : await exampleQuote(plots[0], seasons[0]);
  const c = p
    ? { ...p, crop: p.cropCode, acres: p.plot.areaAcres ?? 1, phases: p.phasePlan }
    : ex
      ? { ...ex.quote, crop: ex.crop, acres: ex.quote.areaAcres, rollingDays: null }
      : null;

  const first = c?.phases[0];
  const slab = c?.slabs[Math.min(1, c.slabs.length - 1)];
  const flood = c?.peril === 'FLOOD';
  const ph = (id: string) => t(`phase.${id}` as Key) || phaseName(id);

  return (
    <main className="screen">
      <StepBoard
        back={{ href: '/account/help', label: t('acc.help') }}
        title={t('acc.rules')}
        sub={
          c ? (
            <>
              {t('rules.sub')}
              <br />
              {t(`crop.${c.crop}` as Key)} · {c.acres.toFixed(1)} {t('field.acres')} ·{' '}
              {t(`prod.${c.peril}`)}
            </>
          ) : (
            t('rules.formula')
          )
        }
      />
      <div className="work">
        {c && first && slab ? (
          <>
            <section className="card dark">
              <span className="eyebrow">{t('rules.yourCover')}</span>
              <span className="big-white">{rupees(c.sumInsuredPaise)}</span>
              <p>{t('rules.perAcre', { amt: rupees(c.sumInsuredPaise / c.acres), n: c.acres })}</p>
              <hr />
              {c.phases.map((x) => (
                <div className="kv" key={x.id}>
                  {t('rules.of', { phase: ph(x.id), pct: x.weightPct })}
                  <b>{t('rules.upTo', { amt: rupees(x.amountPaise) })}</b>
                </div>
              ))}
            </section>
            <h2 className="h2" style={{ fontSize: 16 }}>
              {flood
                ? t('rules.exWet', { mm: slab.threshold, n: c.rollingDays ?? 3 })
                : t('rules.exDry', {
                    phase: ph(first.id),
                    mm: mmAt(c.firstPhaseNormalMm, slab.threshold),
                  })}
            </h2>
            <section className="card">
              {flood ? null : (
                <>
                  <div className="kv">
                    {t('home.normal')}
                    <b>{t('c.mm', { n: c.firstPhaseNormalMm })}</b>
                  </div>
                  <div className="kv">
                    {t('rules.measured')}
                    <b className="red">
                      {t('c.mm', { n: mmAt(c.firstPhaseNormalMm, slab.threshold) })}
                    </b>
                  </div>
                  <div className="kv">
                    {t('rules.thatIs')}
                    <b>{t('login.belowNormal', { pct: slab.threshold })}</b>
                  </div>
                  <hr />
                </>
              )}
              <div className="kv">
                <b>{t('rules.receive')}</b>
                <b style={{ color: 'var(--board)' }}>
                  {rupees(
                    applyBasisPoints(first.amountPaise, Math.round(slab.payoutPctOfPhase * 100)),
                  )}
                </b>
              </div>
            </section>
          </>
        ) : null}
        <p className="small">
          {t('rules.3')} {t('rules.4')}
        </p>
        <p className="small">{t('rules.5')}</p>
      </div>
      <div className="action">
        <Link className="btn" href="/cover/crop">
          {policies.length ? t('home.buyAnother') : t('home.buy')}
        </Link>
      </div>
    </main>
  );
}
