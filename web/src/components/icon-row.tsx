import { ChevronRight } from 'lucide-react';
import Link from 'next/link';

/** White card row: round icon, title, one line under it, and either an action word or a chevron. */
export function IconRow({
  icon,
  title,
  detail,
  href,
  end,
}: {
  icon: React.ReactNode;
  title: string;
  detail: React.ReactNode;
  href?: string;
  end?: React.ReactNode;
}) {
  const inner = (
    <>
      <span className="acc-ic" aria-hidden="true">
        {icon}
      </span>
      <span className="acc-txt">
        <span className="acc-l">{title}</span>
        <span className="acc-d">{detail}</span>
      </span>
      {end}
      {href ? <ChevronRight size={22} aria-hidden="true" color="var(--board)" /> : null}
    </>
  );
  return href ? (
    <Link href={href} className="acc-row">
      {inner}
    </Link>
  ) : (
    <div className="acc-row">{inner}</div>
  );
}
