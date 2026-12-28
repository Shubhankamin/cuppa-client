import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Container({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("mx-auto w-full max-w-6xl px-5 sm:px-8", className)}>{children}</div>;
}

export function SectionHeading({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-xl">
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2>
        {children && <p className="mt-3 text-muted-foreground">{children}</p>}
      </div>
      {action}
    </div>
  );
}

export function PageHeading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="max-w-2xl pt-12 pb-10 sm:pt-20 sm:pb-14">
      <h1 className="text-4xl font-extrabold tracking-tight sm:text-6xl">{title}</h1>
      {children && <p className="mt-5 text-lg text-muted-foreground">{children}</p>}
    </div>
  );
}
