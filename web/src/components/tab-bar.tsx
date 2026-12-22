import { House, Mail, Shield, UserRound } from 'lucide-react';
import Link from 'next/link';
import { getT } from '@/i18n/server';

const TABS = [
  { id: 'home', href: '/', key: 'c.home', Icon: House },
  { id: 'covers', href: '/covers', key: 'c.covers', Icon: Shield },
  { id: 'messages', href: '/inbox', key: 'home.messages', Icon: Mail },
  { id: 'account', href: '/account', key: 'c.account', Icon: UserRound },
] as const;

export async function TabBar({ active }: { active: (typeof TABS)[number]['id'] }) {
  const { t } = await getT();
  return (
    <nav className="tabs">
      {TABS.map(({ id, href, key, Icon }) => (
        <Link key={id} href={href} aria-current={id === active ? 'page' : undefined}>
          <span>
            <Icon size={21} aria-hidden="true" />
          </span>
          {t(key)}
        </Link>
      ))}
    </nav>
  );
}
