import { CircleHelp, Eye, FileText, LockKeyhole, MessageSquare, Phone, Wallet } from 'lucide-react';
import Link from 'next/link';
import { IconRow } from '@/components/icon-row';
import { StepBoard } from '@/components/step-board';
import { TabBar } from '@/components/tab-bar';
import { getT } from '@/i18n/server';
import { rupees, type Policy } from '@/lib/format';
import { seasonName, type Season } from '@/lib/quote';
import { serverGet } from '@/lib/server-api';
import { SUPPORT_EMAIL, SUPPORT_PHONE } from '@/lib/support';

const ROWS = [
  [Eye, 'acc.rules', 'acc.rulesD', '/account/payouts'],
  [FileText, 'acc.terms', 'acc.termsD', '/legal/terms'],
  [Wallet, 'acc.pay', 'acc.payD', '/legal/terms'],
  [LockKeyhole, 'acc.data', 'acc.dataD', '/legal/privacy'],
  [CircleHelp, 'acc.compl', 'acc.complD', '/legal/grievance'],
  [MessageSquare, 'acc.problem', 'acc.problemD', '/help'],
] as const;

export default async function PoliciesAndHelp() {
  const [policies, seasons] = await Promise.all([
    serverGet<Policy[]>('/policies'),
    serverGet<Season[]>('/catalog/seasons'),
  ]);
  const { t, lang } = await getT();
  const live = policies.filter((p) => p.status === 'ACTIVE' || p.status === 'IN_WAITING');
  return (
    <main className="screen">
      <StepBoard back={{ href: '/account', label: t('c.account') }} title={t('acc.help')} />
      <div className="work">
        <section className="card dark how-top" style={{ display: 'flex' }}>
          <div>
            <h2 style={{ fontSize: 15 }}>{t('acc.covers')}</h2>
            <p>
              {live.length
                ? t('hub.live', {
                    n: live.length,
                    amt: rupees(live.reduce((s, p) => s + p.sumInsuredPaise, 0)),
                  })
                : t('hub.none', { season: seasonName(seasons[0]?.namesI18n ?? null, lang) })}
            </p>
          </div>
          <Link
            className="btn"
            href={live.length ? '/covers' : '/cover/crop'}
            style={{
              width: 'auto',
              minHeight: 44,
              fontSize: 13.5,
              padding: '0 12px',
              flex: '0 1 auto',
              maxWidth: '42%',
            }}
          >
            {live.length ? t('acc.covers') : t('home.buyShort')}
          </Link>
        </section>
        <div className="rows">
          {ROWS.map(([Icon, title, detail, href]) => (
            <IconRow
              key={title}
              icon={<Icon size={21} />}
              title={t(title)}
              detail={t(detail)}
              href={href}
            />
          ))}
        </div>
        <p className="note" style={{ margin: 0 }}>
          <Phone size={21} aria-hidden="true" />
          <span>
            {t('sup.call', { no: SUPPORT_PHONE })}
            <small>{SUPPORT_EMAIL}</small>
          </span>
        </p>
      </div>
      <TabBar active="account" />
    </main>
  );
}
