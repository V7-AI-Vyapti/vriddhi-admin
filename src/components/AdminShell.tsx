"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useAuth } from "@/components/AuthProvider";
import { MODULES, MODULE_GROUPS, modulesInGroup } from "@/lib/modules";

const SIDEBAR_WIDTH = "md:pl-[290px]";

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [leaving, setLeaving] = useState(false);
  const [desktopOpen, setDesktopOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);

  async function signOut() {
    setLeaving(true);
    await logout();
    router.replace("/login");
  }

  function toggleSidebar() {
    if (window.matchMedia("(min-width: 768px)").matches) {
      setDesktopOpen((open) => !open);
      return;
    }
    setMobileOpen((open) => !open);
  }

  function closeMobile() {
    setMobileOpen(false);
  }

  return (
    <div className="min-h-full bg-background">
      {mobileOpen ? (
        <button
          type="button"
          aria-label="Close menu"
          className="fixed inset-0 z-30 bg-slate-900/40 md:hidden"
          onClick={closeMobile}
        />
      ) : null}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[290px] flex-col border-r border-border bg-white transition-transform duration-200 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        } ${desktopOpen ? "md:translate-x-0" : "md:-translate-x-full"}`}
      >
        <Link href="/" onClick={closeMobile} className="flex items-center gap-3 px-6 pt-6 pb-6">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary text-white">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M4 19V9M10 19V5M16 19v-7M22 19H2" strokeLinecap="round" />
            </svg>
          </span>
          <span className="text-xl font-semibold tracking-tight text-foreground">Vridhi</span>
        </Link>

        <nav className="sidebar-scroll flex flex-1 flex-col gap-6 overflow-y-auto px-5 pb-6">
          <div className="flex flex-col gap-1">
            <p className="mb-2 px-3 text-xs font-medium tracking-wide text-muted uppercase">Menu</p>
            <NavLink href="/" label="Dashboard" icon="dashboard" active={pathname === "/"} onNavigate={closeMobile} />
          </div>
          {MODULE_GROUPS.map((group) => (
            <div key={group.id} className="flex flex-col gap-1">
              <p className="mb-2 px-3 text-xs font-medium tracking-wide text-muted uppercase">{group.label}</p>
              {modulesInGroup(group.id).map((item) => (
                <NavLink
                  key={item.key}
                  href={`/${item.slug}`}
                  label={item.label}
                  icon={item.key}
                  active={pathname === `/${item.slug}`}
                  onNavigate={closeMobile}
                />
              ))}
            </div>
          ))}
        </nav>
      </aside>

      <div className={desktopOpen ? SIDEBAR_WIDTH : ""}>
        <header className="sticky top-0 z-20 flex h-[72px] items-center gap-4 border-b border-border bg-white px-4 md:px-6">
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label={desktopOpen || mobileOpen ? "Hide sidebar" : "Show sidebar"}
            className="grid h-10 w-10 place-items-center rounded-lg text-nav-text hover:bg-surface-muted"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
            </svg>
          </button>
          <ModuleSearch />
          <UserMenu
            email={user?.email}
            name={user?.displayName}
            pending={leaving}
            onLogout={signOut}
          />
        </header>
        <main className="px-4 py-6 md:px-6 md:py-6">{children}</main>
      </div>
    </div>
  );
}

function NavLink({
  href,
  label,
  icon,
  active,
  onNavigate,
}: {
  href: string;
  label: string;
  icon: string;
  active: boolean;
  onNavigate: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
        active ? "bg-nav-active text-primary" : "text-nav-text hover:bg-surface-muted"
      }`}
    >
      <NavIcon name={icon} />
      <span className="truncate">{label}</span>
    </Link>
  );
}

function ModuleSearch() {
  const router = useRouter();
  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);

  const items = useMemo(
    () => [
      { href: "/", label: "Dashboard" },
      ...MODULES.map((item) => ({ href: `/${item.slug}`, label: item.label })),
    ],
    [],
  );
  const matches = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const pool = needle ? items.filter((item) => item.label.toLowerCase().includes(needle)) : items;
    return pool.slice(0, 8);
  }, [items, query]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    }
    function onPointer(event: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(event.target as Node)) setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onPointer);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onPointer);
    };
  }, []);

  function go(href: string) {
    setQuery("");
    setOpen(false);
    inputRef.current?.blur();
    router.push(href);
  }

  return (
    <div ref={boxRef} className="relative hidden min-w-0 flex-1 sm:block sm:max-w-md">
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-muted"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      >
        <circle cx="11" cy="11" r="6.5" />
        <path d="M16 16.5 20 20.5" strokeLinecap="round" />
      </svg>
      <input
        ref={inputRef}
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && matches[0]) go(matches[0].href);
          if (event.key === "Escape") setOpen(false);
        }}
        placeholder="Search or type command..."
        aria-label="Search modules"
        className="h-11 w-full rounded-lg border border-border bg-white pr-16 pl-11 text-sm text-foreground outline-none placeholder:text-muted focus:border-primary"
      />
      <kbd className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded-md border border-border bg-surface-muted px-1.5 py-0.5 text-[11px] font-medium text-muted md:inline">
        ⌘K
      </kbd>
      {open && matches.length > 0 ? (
        <ul className="absolute top-full z-30 mt-2 w-full overflow-hidden rounded-xl border border-border bg-white py-1.5 shadow-[0_12px_24px_-12px_rgba(16,24,40,0.25)]">
          {matches.map((item) => (
            <li key={item.href}>
              <button
                type="button"
                onClick={() => go(item.href)}
                className="flex w-full px-4 py-2.5 text-left text-sm text-nav-text hover:bg-nav-active hover:text-primary"
              >
                {item.label}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function UserMenu({
  email,
  name,
  pending,
  onLogout,
}: {
  email?: string;
  name?: string | null;
  pending: boolean;
  onLogout: () => void;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const label = name || email || "Admin";

  useEffect(() => {
    function onPointer(event: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onPointer);
    return () => document.removeEventListener("mousedown", onPointer);
  }, []);

  return (
    <div ref={boxRef} className="relative ml-auto">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="flex items-center gap-3 rounded-lg py-1 pr-1 pl-1 hover:bg-surface-muted"
        aria-expanded={open}
        aria-haspopup="menu"
      >
        <span className="grid h-10 w-10 place-items-center rounded-full bg-primary text-sm font-semibold text-white">
          {initials(label)}
        </span>
        <span className="hidden text-left sm:block">
          <span className="block max-w-[140px] truncate text-sm font-medium text-foreground">{label}</span>
        </span>
        <svg viewBox="0 0 24 24" className="hidden h-4 w-4 text-muted sm:block" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open ? (
        <div className="absolute right-0 z-30 mt-2 w-56 overflow-hidden rounded-xl border border-border bg-white py-1 shadow-[0_12px_24px_-12px_rgba(16,24,40,0.25)]">
          <div className="border-b border-border px-4 py-3">
            <p className="truncate text-sm font-medium text-foreground">{label}</p>
            {email ? <p className="truncate text-xs text-muted">{email}</p> : null}
          </div>
          <button
            type="button"
            onClick={onLogout}
            disabled={pending}
            className="flex w-full px-4 py-2.5 text-left text-sm text-nav-text hover:bg-surface-muted disabled:opacity-60"
          >
            {pending ? "Signing out" : "Log out"}
          </button>
        </div>
      ) : null}
    </div>
  );
}

function initials(value: string) {
  const parts = value.split(/[\s@._-]+/).filter(Boolean);
  const letters = parts.length > 1 ? `${parts[0][0]}${parts[1][0]}` : value.slice(0, 2);
  return letters.toUpperCase();
}

function NavIcon({ name }: { name: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="h-5 w-5 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {ICON_PATHS[name] ?? ICON_PATHS.dashboard}
    </svg>
  );
}

const ICON_PATHS: Record<string, ReactNode> = {
  dashboard: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </>
  ),
  worker: (
    <>
      <circle cx="12" cy="8" r="3.2" />
      <path d="M5 19.2c1.4-3.2 3.8-4.7 7-4.7s5.6 1.5 7 4.7" />
    </>
  ),
  dependent: (
    <>
      <circle cx="9" cy="8" r="2.6" />
      <circle cx="16" cy="9" r="2.2" />
      <path d="M3.8 18.5c1-2.6 2.8-3.9 5.2-3.9s4.2 1.3 5.2 3.9" />
      <path d="M13.5 14.8c1.6-.2 3 .6 4 2.7" />
    </>
  ),
  counsellor: (
    <>
      <circle cx="12" cy="8" r="3" />
      <path d="M6 19c1.2-2.8 3.2-4.2 6-4.2s4.8 1.4 6 4.2" />
      <path d="M16.2 6.2 17.6 7.6 20.4 4.8" />
    </>
  ),
  skill: (
    <>
      <path d="M12 3.5 14.2 8l5 .6-3.7 3.4.9 5-4.4-2.4L7.6 17l.9-5L4.8 8.6 9.8 8z" />
    </>
  ),
  skill_passport: (
    <>
      <rect x="5" y="3.5" width="14" height="17" rx="2" />
      <path d="M9 8h6M9 12h6M9 16h3" />
    </>
  ),
  skill_gap: (
    <>
      <path d="M4 16c2.2-4 4.2-6 8-6s5.8 2 8 6" />
      <path d="M4 8c2.2 4 4.2 6 8 6s5.8-2 8-6" />
    </>
  ),
  qualification: (
    <>
      <path d="M3 9.5 12 5l9 4.5-9 4.5z" />
      <path d="M7 12.2v4.2c1.6 1.4 3.2 2.1 5 2.1s3.4-.7 5-2.1v-4.2" />
    </>
  ),
  nsqf_qualification: (
    <>
      <circle cx="12" cy="9" r="4.5" />
      <path d="M8.5 13.2 7.2 20l4.8-2.4L16.8 20l-1.3-6.8" />
    </>
  ),
  experience: (
    <>
      <rect x="3.5" y="7" width="17" height="12.5" rx="2" />
      <path d="M9 7V5.8A1.8 1.8 0 0 1 10.8 4h2.4A1.8 1.8 0 0 1 15 5.8V7" />
    </>
  ),
  career_goal: (
    <>
      <circle cx="12" cy="12" r="7.5" />
      <circle cx="12" cy="12" r="3.5" />
      <circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  assessment: (
    <>
      <rect x="6" y="3.5" width="12" height="17" rx="2" />
      <path d="M9 8h6M9 12h6M9 16h3" />
    </>
  ),
  assessment_result: (
    <>
      <path d="M4 19h16" />
      <path d="M7 16V10" />
      <path d="M12 16V6" />
      <path d="M17 16v-4" />
    </>
  ),
  pathway: (
    <>
      <circle cx="6" cy="6" r="2" />
      <circle cx="18" cy="18" r="2" />
      <path d="M8 7.2c4 .4 5.2 2.4 6 5.2S15 16.2 16 16.8" />
    </>
  ),
  pathway_step: (
    <>
      <path d="M9 6h11M9 12h11M9 18h11" />
      <circle cx="5" cy="6" r="1" fill="currentColor" stroke="none" />
      <circle cx="5" cy="12" r="1" fill="currentColor" stroke="none" />
      <circle cx="5" cy="18" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  opportunity: (
    <>
      <path d="M4 10h16v8.5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" />
      <path d="M8 10V7.5A4 4 0 0 1 12 3.5 4 4 0 0 1 16 7.5V10" />
    </>
  ),
};
