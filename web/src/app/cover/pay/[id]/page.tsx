import { ArrowRight, Sun, CloudRain } from 'lucide-react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { PayButton } from '@/components/pay-button';
import { StepBoard } from '@/components/step-board';
import { day, rupees, type Me, type Policy } from '@/lib/format';
import { getT } from '@/i18n/server';
import { serverGet } from '@/lib/server-api';
import { mmAt, seasonName } from '@/lib/quote';

export default async function PayPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [p, me] = await Promise.all([serverGet<Policy>(`/policies/${id}`), serverGet<Me>('/me')]);
  if (p.status !== 'PENDING_PAYMENT') redirect(`/cover/done/${id}`);
  const net = p.premiumPaise - p.subsidyPaise;
  const end = p.phasePlan.at(-1)?.to;
  const { t, lang } = await getT();

  const flood = p.peril === 'FLOOD';
  const first = p.phasePlan[0]!;
  const ph = (x: string) => t(`phase.${x}` as never);
  const crop = t(`crop.${p.cropCode}` as never);
  const Icon = flood ? CloudRain : Sun;

  return (
    <main className="screen">
      <StepBoard
        back={{ href: '/cover/crop', label: t('c.covers') }}
        step={3}
        stepName={t('c.payment')}
        title={t('pay.title')}
      />
      <div className="work">
        <section className="card">
          <div className="cv-head">
            <Icon size={26} aria-hidden="true" color="var(--board)" />
            <h2 style={{ fontSize: 16 }}>
              {t(`prod.${p.peril}`)} · {crop}
              <p style={{ fontWeight: 500, fontSize: 12.5 }}>
                {t('choose.upTo')} {rupees(p.sumInsuredPaise)}
                {p.plot.areaAcres ? ` · ${p.plot.areaAcres.toFixed(1)} ${t('field.acres')}` : ''}
                {me.village ? ` · ${me.village}` : ''}
              </p>
            </h2>
          </div>
          <hr />
          <div className="kv">
            {t('crop.season')}
            <b>{seasonName(p.seasonNames, lang)}</b>
          </div>
          {p.phasePlan.map((x) => (
            <div className="kv" key={x.id}>
              {/^P[12]_(SOWING|GROWTH)$/.test(x.id) ? t('c.phase', { phase: ph(x.id) }) : ph(x.id)}
              <b>
                {day(x.from, false, lang)} – {day(x.to, true, lang)}
              </b>
            </div>
          ))}
          {end ? (
            <div className="kv">
              {t('pay.ends')}
              <b>{day(end, true, lang)}</b>
            </div>
          ) : null}
          <div className="kv">
            {t('pay.insurerK')}
            <b>{p.insurer}*</b>
          </div>
          <p style={{ fontSize: 12 }}>
            {flood
              ? p.slabs
                  .map((s) => t('choose.mmDays', { mm: s.threshold, n: p.rollingDays ?? 3 }))
                  .join(' / ')
              : `${t('pay.marks', { marks: p.slabs.map((s) => `${s.threshold}%`).join(' / ') })} ${t(
                  'pay.egMarks',
                  {
                    phase: ph(first.id),
                    mm: p.slabs.map((s) => mmAt(p.firstPhaseNormalMm, s.threshold)).join(' / '),
                  },
                )}`}
          </p>
        </section>

        <section className="card">
          <div className="kv">
            {t('pay.full')}
            <b>{rupees(p.premiumPaise)}</b>
          </div>
          {p.subsidyPaise > 0 ? (
            <div className="kv">
              {t('pay.sponsor')}
              <b>− {rupees(p.subsidyPaise)}</b>
            </div>
          ) : null}
          <hr />
          <div className="kv total">
            <span>{t('choose.youPay')}</span>
            <b>{rupees(net)}</b>
          </div>
          <p style={{ fontSize: 12.5 }}>
            {t('pay.from')}: UPI <span dir="ltr">{me.wallet?.handleMasked}</span> ·{' '}
            <Link href="/setup/upi">{t('c.change')}</Link>
            <br />
            {t('pay.to')}
          </p>
        </section>
        <p className="small">
          {t('pay.cancel')}
          <br />
          {t('pay.demo')}
        </p>
      </div>
      <div className="action">
        <PayButton
          id={id}
          label={t('pay.btn', { amt: rupees(net) })}
          waiting={t('pay.waiting')}
          note={t('pay.starts')}
        />
        <Link className="go center" href="/legal/terms">
          {t('acc.pay')} <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </main>
  );
}
