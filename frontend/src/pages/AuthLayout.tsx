import type { ReactNode } from "react";

/** Split-screen layout shared by the login and register pages. */
export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="grid min-h-[calc(100vh-56px)] lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-indigo-700 via-violet-700 to-fuchsia-600 p-12 text-white lg:flex lg:flex-col lg:justify-end">
        <div aria-hidden className="absolute -right-20 -top-20 h-80 w-80 rounded-full bg-fuchsia-400/30 blur-3xl" />
        <div aria-hidden className="absolute -bottom-24 left-10 h-72 w-72 rounded-full bg-indigo-400/30 blur-3xl" />
        <p className="relative text-5xl font-black leading-tight">
          Concerts, conferences,
          <br />
          matches & more.
        </p>
        <p className="relative mt-4 max-w-md text-lg text-indigo-100">
          Discover what's on, grab your seats in seconds and manage every booking in one place.
        </p>
      </div>
      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <h1 className="text-3xl font-black text-slate-900">{title}</h1>
          <p className="mt-2 text-sm text-slate-600">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </div>
  );
}
