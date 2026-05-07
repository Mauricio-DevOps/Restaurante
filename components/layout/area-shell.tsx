import Link from "next/link";

import { signOutAction } from "@/lib/auth/actions";

type AreaShellProps = {
  areaLabel: string;
  areaDescription: string;
  accentClassName: string;
  navItems: Array<{ href: string; label: string }>;
  asideChildren?: React.ReactNode;
  children: React.ReactNode;
};

export function AreaShell({
  areaLabel,
  areaDescription,
  accentClassName,
  navItems,
  asideChildren,
  children,
}: AreaShellProps) {
  return (
    <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
      <aside className="glass-card h-fit rounded-[1.75rem] p-5">
        <div className={`h-2 rounded-full bg-gradient-to-r ${accentClassName}`} />
        <div className="mt-5 space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[var(--brand-deep)]">
            {areaLabel}
          </p>
          <p className="text-sm leading-6 text-stone-600">{areaDescription}</p>
        </div>

        <nav className="mt-6 space-y-2">
          {navItems.map((item) => (
            <Link
              key={item.href + item.label}
              href={item.href}
              className="block rounded-2xl border border-transparent bg-white/65 px-4 py-3 text-sm font-medium text-stone-800 transition hover:border-[var(--border)] hover:bg-white"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {asideChildren ? <div className="mt-3">{asideChildren}</div> : null}

        <form action={signOutAction} className="mt-6">
          <button
            type="submit"
            className="w-full rounded-2xl border border-[var(--border)] bg-stone-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-stone-800"
          >
            Sair
          </button>
        </form>
      </aside>

      <div>{children}</div>
    </div>
  );
}
