import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-3 p-6 text-center">
      <p className="num text-5xl font-semibold text-dim">404</p>
      <p className="text-sm text-muted">Esta página no existe.</p>
      <Link href="/" className="btn btn-primary">
        Volver al Centro de Mando
      </Link>
    </div>
  );
}
