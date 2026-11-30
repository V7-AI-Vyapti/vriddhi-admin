"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "@/components/AuthProvider";
import { FullPageStatus } from "@/components/FullPageStatus";
import { ApiError } from "@/lib/client-api";
import { safeNext } from "@/lib/safe-next";

export function LoginScreen() {
  const nextPath = safeNext(useSearchParams().get("next") ?? undefined);
  const { status, login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (status === "in") router.replace(nextPath);
  }, [nextPath, router, status]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setPending(true);
    try {
      await login(email, password);
      router.replace(nextPath);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Login failed.");
      setPending(false);
    }
  }

  if (status === "loading" || status === "in") {
    return <FullPageStatus text={status === "in" ? "Opening admin" : "Checking session"} />;
  }

  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <section
        className="flex min-h-[70vh] flex-col px-6 py-8 text-white sm:px-10 sm:py-10 lg:min-h-dvh lg:px-14 lg:py-12"
        style={{ background: "linear-gradient(165deg, #1d4ed8 0%, #0f766e 100%)" }}
      >
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/15 text-base font-bold">
            V
          </span>
          <span className="font-display text-lg font-bold tracking-tight">Vridhi</span>
        </div>
        <div className="mt-10 max-w-xl lg:mt-14">
          <p className="text-sm font-medium text-white/80">Admin</p>
          <h1 className="mt-3 font-display text-4xl font-bold tracking-tight text-balance sm:text-5xl">
            Skills, pathways, and work in one place.
          </h1>
          <p className="mt-4 max-w-lg text-base leading-7 text-white/80">
            Sign in to manage workers, qualifications, assessments, and the opportunities matched
            to them.
          </p>
        </div>
        <div className="mt-8 flex min-h-0 flex-1 items-end">
          <img
            src="/login-hero.svg"
            alt="Skill passport, a training pathway, and open opportunities"
            className="max-h-full w-full rounded-3xl object-contain object-left-bottom shadow-[0_24px_50px_-28px_rgba(15,23,42,0.65)]"
          />
        </div>
      </section>

      <section className="flex items-center justify-center bg-background px-6 py-12 lg:min-h-dvh">
        <form onSubmit={submit} className="w-full max-w-md">
          <h2 className="font-display text-3xl font-bold tracking-tight">Sign in</h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            Use the Vridhi admin email and password.
          </p>
          <label className="mt-8 grid gap-1.5 text-sm">
            <span className="font-medium">Email</span>
            <input
              type="email"
              name="email"
              autoComplete="username"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="h-11 rounded-lg border border-border bg-surface px-3 outline-none focus:border-primary"
              placeholder="admin@example.com"
            />
          </label>
          <label className="mt-4 grid gap-1.5 text-sm">
            <span className="font-medium">Password</span>
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="h-11 rounded-lg border border-border bg-surface px-3 outline-none focus:border-primary"
            />
          </label>
          {error ? <p className="mt-4 text-sm text-danger">{error}</p> : null}
          <button
            type="submit"
            disabled={pending}
            className="mt-6 h-11 w-full rounded-xl text-sm font-semibold text-white shadow-[var(--cta-shadow)] disabled:opacity-60"
            style={{ background: "var(--brand-gradient)" }}
          >
            {pending ? "Signing in" : "Sign in"}
          </button>
        </form>
      </section>
    </div>
  );
}
