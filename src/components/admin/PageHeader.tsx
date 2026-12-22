import type { ReactNode } from "react";

interface PageHeaderProps {
  title: string;
  lead?: string;
  children?: ReactNode;
}

/** Page title with an optional lead line and actions on the right. */
export function PageHeader({ title, lead, children }: PageHeaderProps) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="space-y-1">
        <h1 className="text-[26px] font-bold leading-tight tracking-tight sm:text-[32px]">
          {title}
        </h1>
        {lead ? <p className="max-w-[640px] text-[15px] text-muted-foreground">{lead}</p> : null}
      </div>
      {children}
    </header>
  );
}
