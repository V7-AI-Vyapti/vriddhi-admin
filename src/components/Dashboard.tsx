"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { ApiError, clientApi, vulcanPath } from "@/lib/client-api";
import { MODULE_GROUPS, MODULES, moduleApiKey, modulesInGroup, type ModuleDef } from "@/lib/modules";

type CountState = {
  total: number | null;
  error: string | null;
};

export function Dashboard() {
  const { user } = useAuth();
  const [counts, setCounts] = useState<Record<string, CountState>>({});

  useEffect(() => {
    let cancelled = false;
    Promise.all(
      MODULES.map(async (module) => {
        try {
          const body = await clientApi<{ meta?: { total?: number } | null }>(
            vulcanPath(moduleApiKey(module), undefined, "page=1&limit=1"),
          );
          return [module.key, { total: body.meta?.total ?? 0, error: null }] as const;
        } catch (cause) {
          const message = cause instanceof ApiError ? cause.message : "Could not load";
          return [module.key, { total: null, error: message }] as const;
        }
      }),
    ).then((entries) => {
      if (!cancelled) setCounts(Object.fromEntries(entries));
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Dashboard</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            {user?.email ? `Signed in as ${user.email}. ` : ""}
            Dependents, career goals, and assessments can be created and edited. Pathways can be
            updated. The other modules are list and view.
          </p>
        </div>
        <p className="text-sm text-muted">Home</p>
      </header>

      {MODULE_GROUPS.map((group) => (
        <section key={group.id}>
          <h2 className="mb-3 text-xs font-medium tracking-wide text-muted uppercase">{group.label}</h2>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {modulesInGroup(group.id).map((item) => (
              <ModuleCard key={item.key} module={item} count={counts[item.key]} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function ModuleCard({ module, count }: { module: ModuleDef; count?: CountState }) {
  const total = count?.total;
  return (
    <Link
      href={`/${module.slug}`}
      className="rounded-2xl border border-border bg-white px-5 py-5 shadow-[var(--card-shadow)] transition-colors hover:border-primary/30"
    >
      <p className="text-sm font-medium text-muted">{module.label}</p>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-foreground">
        {total == null ? "—" : total}
      </p>
      <p className="mt-3 line-clamp-2 text-sm leading-5 text-muted">{module.description}</p>
      {count?.error ? <p className="mt-2 text-xs text-danger">{count.error}</p> : null}
    </Link>
  );
}
