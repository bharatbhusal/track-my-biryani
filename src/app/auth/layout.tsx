export default function AuthLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-[var(--color-bg)] px-4 py-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-[var(--color-primary-muted)] opacity-40 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -right-24 h-80 w-80 rounded-full bg-[var(--color-primary-muted)] opacity-30 blur-3xl"
      />
      <div className="relative w-full">{children}</div>
    </main>
  );
}
