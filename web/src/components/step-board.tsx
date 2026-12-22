'use client';

import { ChevronLeft } from 'lucide-react';
import Link from 'next/link';
import { useT } from '@/i18n/client';
import { Mark } from './mark';

/** Page header: back link or mark, optional 3-step progress, title and one line under it. `dark` puts it on the board. */
export function StepBoard({
  back,
  step,
  stepName,
  title,
  sub,
  dark = false,
  children,
}: {
  back?: { href: string; label: string };
  step?: 1 | 2 | 3;
  stepName?: string;
  title: React.ReactNode;
  sub?: React.ReactNode;
  dark?: boolean;
  children?: React.ReactNode;
}) {
  const { t } = useT();
  return (
    <section className={dark ? 'board' : 'head'} aria-labelledby="screen-title">
      {back ? (
        <Link className="back" href={back.href}>
          <ChevronLeft size={20} aria-hidden="true" />
          {back.label}
        </Link>
      ) : (
        <Mark light={!dark} />
      )}
      {step ? (
        <div>
          <span className="step-label">
            {t('start.step', { n: step })}
            {stepName ? ` · ${stepName}` : ''}
          </span>
          <div className="step-bars" aria-hidden="true">
            {[1, 2, 3].map((n) => (
              <i key={n} className={n <= step ? 'on' : ''} />
            ))}
          </div>
        </div>
      ) : null}
      <h1 id="screen-title" className={dark ? 'board-title' : undefined}>
        {title}
      </h1>
      {sub ? <p className={dark ? 'board-sub' : 'head-sub'}>{sub}</p> : null}
      {children}
    </section>
  );
}
