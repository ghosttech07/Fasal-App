import { ArrowRight, FileText, Phone, Shield, UserRound, Wallet, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { findDistrict } from '@fasalshield/shared/geo';
import { IconRow } from '@/components/icon-row';
import { LanguageSelect } from '@/components/language-select';
import { Money } from '@/components/money';
import { SignOut } from '@/components/sign-out';
import { StepBoard } from '@/components/step-board';
import { TabBar } from '@/components/tab-bar';
import { getT } from '@/i18n/server';
import type { Me, Policy } from '@/lib/format';
import type { Plot } from '@/lib/quote';
import { serverGet } from '@/lib/server-api';

export default async function AccountPage() {
  const [me, plots, policies] = await Promise.all([
    serverGet<Me & { kycStatus: string }>('/me'),
    serverGet<Plot[]>('/me/plots'),
    serverGet<Policy[]>('/policies'),
  ]);
  const { t } = await getT();
  const state = me.districtCode ? findDistrict(me.districtCode)?.state.name : null;
  const plot = plots[0];

  const live = policies.filter((p) => p.status === 'ACTIVE' || p.status === 'IN_WAITING');
  const cover = live.reduce((s, p) => s + p.sumInsuredPaise, 0);
  const paid = policies.reduce((s, p) => s + p.paidOutPaise, 0);
  const coming = policies
    .flatMap((p) => p.triggerEvents)
    .filter((e) => e.payoutStatus && e.payoutStatus !== 'SUCCESS')
    .reduce((s, e) => s + e.payoutAmountPaise, 0);

  // Mobile, UPI, identity, land record.
  const checks = [true, me.wallet?.status === 'VERIFIED', me.kycStatus === 'FULL', false];
  const done = checks.filter(Boolean).length;
  const doneText = t('acc.done', { n: done, total: checks.length });

  return (
    <main className="screen">
      <StepBoard
        dark
        back={{ href: '/', label: t('c.home') }}
        title={<span className="sr-only">{t('acc.title')}</span>}
      >
        <div className="who">
          <span className="avatar" aria-hidden="true">
            {(me.name ?? '?')[0]!.toUpperCase()}
          </span>
          <div style={{ minWidth: 0 }}>
            <div className="who-name">{me.name}</div>
            <div className="board-sub" style={{ fontSize: 12.5 }}>
              {[me.village, state].filter(Boolean).join(', ')} ·{' '}
              {t('acc.id', { id: me.farmerCode })}
            </div>
          </div>
        </div>
        <dl className="tally">
          {(
            [
              ['acc.cover', cover],
              ['acc.onWay', coming],
              ['acc.paid', paid],
            ] as const
          ).map(([k, paise]) => (
            <div key={k}>
              <dt>{t(k)}</dt>
              <dd>
                <Money paise={paise} />
              </dd>
            </div>
          ))}
        </dl>
      </StepBoard>

      <div className="work">
        <h2 className="h2" style={{ fontSize: 16.5 }}>
          {t('acc.checks')} · {doneText}
        </h2>
        <div className="acc-prog" aria-hidden="true">
          {checks.map((c, i) => (
            <i key={i} className={c ? 'on' : ''} />
          ))}
        </div>
        <div className="rows">
          <IconRow
            icon={<Phone size={21} />}
            title={t('acc.mobile')}
            detail={t('acc.smsVerified')}
            end={<span className="acc-end">{t('c.done')}</span>}
          />
          <IconRow
            icon={<Wallet size={21} />}
            title={t('acc.upi')}
            detail={
              me.wallet ? (
                <>
                  <span dir="ltr">{me.wallet.handleMasked}</span>
                  {me.wallet.verifiedName ? ` · ${me.wallet.verifiedName}` : ''}
                </>
              ) : (
                t('acc.notLinked')
              )
            }
            end={
              <Link className="acc-end" href="/setup/upi">
                {t('c.change')}
              </Link>
            }
          />
          <IconRow
            icon={<UserRound size={21} />}
            title={t('acc.identity')}
            detail={t('acc.idDetail')}
            end={
              me.kycStatus === 'FULL' ? (
                <span className="acc-end">{t('c.done')}</span>
              ) : (
                <Link className="acc-end soon" href="/help">
                  {t('acc.notify')}
                </Link>
              )
            }
          />
          <IconRow
            icon={<FileText size={21} />}
            title={t('acc.land')}
            detail={t('acc.landSoon')}
            end={
              <Link className="acc-end soon" href="/help">
                {t('acc.notify')}
              </Link>
            }
          />
        </div>

        <section className="card" style={{ gap: 2, marginTop: 4 }}>
          <div className="how-top">
            <h2 style={{ fontSize: 15 }}>{t('acc.fields')}</h2>
            <Link className="go" href="/setup/field">
              {t('acc.edit')} <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
          {plot ? (
            <p>
              {t('acc.field', { n: 1 })}
              {plot.areaAcres ? ` · ${plot.areaAcres.toFixed(1)} ${t('field.acres')}` : ''}
              {me.village ? ` · ${me.village}` : ''}
              <br />
              {plot.captureMethod === 'GPS_PIN' && plot.gpsAccuracyM
                ? t('acc.pin', { m: Math.round(plot.gpsAccuracyM) })
                : t('acc.placed')}
            </p>
          ) : null}
        </section>

        <Link
          className="note"
          href="/account/help"
          style={{ color: 'var(--ink)', textDecoration: 'none' }}
        >
          <Shield size={23} aria-hidden="true" />
          <span style={{ flex: 1, fontSize: 15 }}>
            {t('acc.help')}
            <small>{t('acc.helpD')}</small>
          </span>
          <ChevronRight size={22} aria-hidden="true" />
        </Link>

        <div className="acc-foot">
          <LanguageSelect />
          <span aria-hidden="true">·</span>
          <SignOut />
        </div>
      </div>
      <TabBar active="account" />
    </main>
  );
}
