import {
  ArrowRight,
  Bell,
  Banknote,
  Check,
  ChevronRight,
  CloudRain,
  Satellite,
  Sun,
} from 'lucide-react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Shield } from '@/components/mark';
import { TabBar } from '@/components/tab-bar';
import { RainMeter } from '@/components/rain-meter';
import {
  daysBetween,
  day,
  nextSetupStep,
  phaseName,
  rupees,
  type Me,
  type Policy,
} from '@/lib/format';
import { seasonName, type Plot, type Season } from '@/lib/quote';
import { exampleQuote, serverGet } from '@/lib/server-api';
import { findDistrict } from '@fasalshield/shared/geo';
import { Money } from '@/components/money';
import { getT } from '@/i18n/server';
import type { T } from '@/i18n';

type Rain = {
  phaseId: string;
  from: string;
  to: string;
  normalMm: number;
  measuredMm: number | null;
  demo: boolean;
} | null;

export default async function Home() {
  const me = await serverGet<Me>('/me');
  const step = nextSetupStep(me);
  if (step) redirect(step);

  const [policies, plots, seasons] = await Promise.all([
    serverGet<Policy[]>('/policies'),
    serverGet<Plot[]>('/me/plots'),
    serverGet<Season[]>('/catalog/seasons'),
  ]);
  const { t, lang } = await getT();
  const hello = <Hello me={me} season={seasons[0]} t={t} lang={lang} />;
  const live = policies.filter((p) => p.status === 'ACTIVE' || p.status === 'IN_WAITING');
  if (live.length) return <RainBoard hello={hello} policies={live} t={t} lang={lang} />;
  const [rain, example] = await Promise.all([
    serverGet<Rain>('/catalog/rain'),
    exampleQuote(plots[0], seasons[0]),
  ]);
  return (
    <BeforeBuying
      hello={hello}
      me={me}
      plot={plots[0]}
      rain={rain}
      example={example}
      t={t}
      lang={lang}
    />
  );
}

/** Greeting on the board: name, place, season, and the way to messages. */
function Hello({ me, season, t, lang }: { me: Me; season?: Season; t: T; lang: string }) {
  const state = me.districtCode ? findDistrict(me.districtCode)?.state.name : null;
  return (
    <div className="hello">
      <Shield size={36} />
      <div>
        <h1 id="who">{t('home.hello', { name: me.name?.split(' ')[0] ?? '' })}</h1>
        <p>
          {[me.village, state].filter(Boolean).join(', ')}
          {season ? ` · ${seasonName(season.namesI18n, lang)}` : ''}
        </p>
      </div>
      <Link href="/inbox" className="acc-btn" aria-label={t('home.messages')}>
        <Bell size={21} aria-hidden="true" />
      </Link>
    </div>
  );
}

function BeforeBuying({
  hello,
  me,
  plot,
  rain,
  example,
  t,
  lang,
}: {
  hello: React.ReactNode;
  me: Me;
  plot?: Plot;
  rain: Rain;
  example: Awaited<ReturnType<typeof exampleQuote>>;
  t: T;
  lang: string;
}) {
  const acres = plot?.areaAcres;
  return (
    <main className="screen">
      <section className="board" aria-labelledby="who">
        {hello}
        <div className="ready">
          <Check size={22} aria-hidden="true" color="var(--marigold)" />
          <div>
            {t('home.ready')}
            <small>
              {t('acc.field', { n: 1 })}
              {acres ? ` · ${acres.toFixed(1)} ${t('field.acres')}` : ''} · UPI{' '}
              <span dir="ltr">{me.wallet?.handleMasked}</span>
            </small>
          </div>
          <Link href="/account">{t('c.change')}</Link>
        </div>
      </section>
      <div className="work">
        {rain ? (
          <section className="card" aria-labelledby="rain-h">
            <span className="eyebrow" id="rain-h">
              {t('home.rain')}
              {rain.demo ? ` · ${t('c.demoTag')}` : ''}
            </span>
            <b style={{ fontSize: 14 }}>
              {t('c.phase', { phase: t(`phase.${rain.phaseId}` as never) })} ·{' '}
              {day(rain.from, false, lang)} – {day(rain.to, false, lang)}
            </b>
            <div className="kv">
              {t('home.measured')}
              <b>
                {rain.measuredMm === null ? t('meter.wait') : t('c.mm', { n: rain.measuredMm })}
              </b>
            </div>
            <div className="kv">
              {t('home.normal')}
              <b>{t('c.mm', { n: rain.normalMm })}</b>
            </div>
            <div className="rainbar" aria-hidden="true">
              <i
                style={{
                  width: `${Math.min(100, ((rain.measuredMm ?? 0) / Math.max(1, rain.normalMm)) * 100)}%`,
                }}
              />
            </div>
          </section>
        ) : null}

        <section className="card dark" aria-labelledby="cover-h">
          <h2 id="cover-h">{t('home.season')}</h2>
          <span className="gold-big">{t('acc.noCover')}</span>
          {example ? (
            <>
              <p>
                {t('prod.DROUGHT')} · {t(`crop.${example.crop}` as never)} ·{' '}
                {t('ag.acres', { n: example.quote.areaAcres })}
                <br />
                {t('choose.upTo')} {rupees(example.quote.sumInsuredPaise)}
              </p>
              <div className="price">
                <b>{rupees(example.quote.netPaise)}</b>
                <span>
                  {t('home.youPay')}
                  {example.quote.subsidyPaise ? (
                    <>
                      <br />
                      {t('home.sponsorPays', { amt: rupees(example.quote.subsidyPaise) })}
                    </>
                  ) : null}
                </span>
              </div>
            </>
          ) : null}
        </section>

        <Link className="btn" href="/cover/crop">
          {t('home.buyShort')} <ArrowRight size={18} aria-hidden="true" />
        </Link>

        <section className="card" style={{ gap: 4 }}>
          <div className="how-top">
            <h2>{t('home.how')}</h2>
            <Link className="go" href="/account/help">
              {t('c.help')} <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
          <p>
            1&ensp;{t('home.h1')}&ensp;2&ensp;{t('home.h2')}
            <br />
            3&ensp;{t('home.h3')}
          </p>
        </section>
      </div>
      <TabBar active="home" />
    </main>
  );
}

/** The phase a farmer cares about today: the one in progress, else the latest finished, else the first. */
function currentPhase(p: Policy) {
  return (
    p.phases.find((s) => s.state === 'IN_PROGRESS') ??
    [...p.phases].reverse().find((s) => s.state === 'COMPLETE') ??
    p.phases[0]
  );
}

function RainBoard({
  hello,
  policies,
  t,
  lang,
}: {
  hello: React.ReactNode;
  policies: Policy[];
  t: T;
  lang: string;
}) {
  const p = policies[0]!;
  const phase = currentPhase(p);
  const plan = p.phasePlan.find((x) => x.id === phase?.phaseId);
  const flood = p.indexType === 'FLOOD_EXCESS_RAIN';
  const coming = p.triggerEvents.filter((e) => e.payoutStatus && e.payoutStatus !== 'SUCCESS');
  const comingPaise = coming.reduce((s, e) => s + e.payoutAmountPaise, 0);
  const due = coming
    .map((e) => e.slaDueAt)
    .filter(Boolean)
    .sort()[0];

  return (
    <main className="screen">
      <section className="board" aria-label="Rain on your field">
        {hello}
        {phase && plan ? (
          <span className="board-sub" style={{ fontSize: 15, marginTop: -6 }}>
            {t(`phase.${phase.phaseId}` as never) || phaseName(phase.phaseId)}
            {' · '}
            {phase.state === 'IN_PROGRESS'
              ? t('home.dayOf', { d: phase.daysElapsed, n: daysBetween(plan.from, plan.to) })
              : phase.state === 'UPCOMING'
                ? t('home.starts', { date: day(plan.from, false, lang) })
                : t('home.ended')}
          </span>
        ) : null}
        {phase && plan && phase.state !== 'UPCOMING' ? (
          <RainMeter
            phase={phase}
            slabs={p.slabs}
            phaseAmountPaise={plan.amountPaise}
            flood={flood}
            rollingDays={p.rollingDays ?? 3}
            t={t}
          />
        ) : (
          <p className="board-title" style={{ fontSize: 26 }}>
            {t('home.notYet', { date: plan ? day(plan.from, false, lang) : '' })}
          </p>
        )}
      </section>

      <div className="work" style={{ gap: 12 }}>
        {comingPaise > 0 ? (
          <div className="money">
            <Banknote size={30} aria-hidden="true" color="var(--board)" />
            <div style={{ display: 'grid', gap: 3 }}>
              <span className="amt">
                <Money paise={comingPaise} suffix={t('home.onWay')} />
              </span>
              <span className="s">
                {t('home.approved', {
                  when: due
                    ? `${day(due, false, lang)}, ${new Date(due).toLocaleTimeString(`${lang}-IN`, {
                        numberingSystem: 'latn',
                        hour: 'numeric',
                        minute: '2-digit',
                        timeZone: 'Asia/Kolkata',
                      })}`
                    : t('home.tomorrow'),
                })}
              </span>
            </div>
          </div>
        ) : null}

        <div className="ruled carded">
          <div>
            <span className="k" style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              {flood ? (
                <CloudRain size={18} aria-hidden="true" color="var(--flood)" />
              ) : (
                <Sun size={18} aria-hidden="true" color="var(--drought)" />
              )}
              {t(`prod.${p.peril}` as never)}, {t(`crop.${p.cropCode}` as never)}
            </span>
            <span className="tag">
              <Check size={14} aria-hidden="true" />{' '}
              {p.status === 'ACTIVE' ? t('home.active') : t('home.startsSoon')}
            </span>
          </div>
          <div>
            <span className="k">{t('home.cover')}</span>
            <span className="v">{rupees(p.sumInsuredPaise)}</span>
          </div>
          <div>
            <span className="k">{t('home.paidSoFar')}</span>
            <span className="v">{rupees(p.paidOutPaise)}</span>
          </div>
        </div>
        <Link className="link" href={`/policy/${p.id}`}>
          {t('home.details')}
        </Link>

        {policies.length > 1 ? (
          <div style={{ display: 'grid', gap: 8 }}>
            <h2 className="h2" style={{ fontSize: 19 }}>
              {t('home.others')}
            </h2>
            {policies.slice(1).map((o) => (
              <Link
                key={o.id}
                href={`/policy/${o.id}`}
                className="money quiet"
                style={{ textDecoration: 'none', color: 'inherit' }}
              >
                {o.peril === 'FLOOD' ? (
                  <CloudRain size={22} aria-hidden="true" color="var(--flood)" />
                ) : (
                  <Sun size={22} aria-hidden="true" color="var(--drought)" />
                )}
                <span style={{ flex: 1 }}>
                  {t(`prod.${o.peril}` as never)} · {rupees(o.sumInsuredPaise)}
                </span>
                <ChevronRight size={20} aria-hidden="true" />
              </Link>
            ))}
          </div>
        ) : null}

        <p className="small" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <Satellite size={18} aria-hidden="true" /> {t('home.checked')}
        </p>
        <Link className="btn btn-line" href="/cover/crop">
          {t('home.buyAnother')}
        </Link>
      </div>
      <TabBar active="home" />
    </main>
  );
}
