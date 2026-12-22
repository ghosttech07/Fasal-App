import { CloudRain, Sun } from 'lucide-react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { IconRow } from '@/components/icon-row';
import { StepBoard } from '@/components/step-board';
import { TabBar } from '@/components/tab-bar';
import { getT } from '@/i18n/server';
import { rupees, type Policy } from '@/lib/format';
import { serverGet } from '@/lib/server-api';

/** The Covers tab: the farmer's covers, or straight to buying when there are none. */
export default async function Covers() {
  const policies = await serverGet<Policy[]>('/policies');
  if (!policies.length) redirect('/cover/crop');
  const { t } = await getT();
  return (
    <main className="screen">
      <StepBoard back={{ href: '/', label: t('c.home') }} title={t('acc.covers')} />
      <div className="work">
        <div className="rows">
          {policies.map((p) => (
            <IconRow
              key={p.id}
              icon={p.peril === 'FLOOD' ? <CloudRain size={21} /> : <Sun size={21} />}
              title={`${t(`prod.${p.peril}`)} · ${t(`crop.${p.cropCode}` as never)}`}
              detail={`${p.policyNumber ?? ''} · ${rupees(p.sumInsuredPaise)}`}
              href={`/policy/${p.id}`}
            />
          ))}
        </div>
        <Link className="btn btn-line" href="/cover/crop">
          {t('home.buyAnother')}
        </Link>
      </div>
      <TabBar active="covers" />
    </main>
  );
}
