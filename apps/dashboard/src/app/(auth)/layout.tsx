export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div
      className="flex min-h-screen items-center justify-center px-4 py-12"
      style={{
        background:
          'radial-gradient(ellipse 60% 50% at 50% 0%, color-mix(in srgb, var(--jobinn-color-brand) 35%, transparent), transparent), var(--jobinn-color-bg)',
      }}
    >
      {children}
    </div>
  );
}
