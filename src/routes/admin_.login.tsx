import {
  createFileRoute,
  Link,
  redirect,
  useNavigate,
} from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { type FormEvent, useState } from "react";
import { Logo } from "@/components/Navigation";
import { adminLogin, getAdminSession } from "@/server/functions";

export const Route = createFileRoute("/admin_/login")({
  beforeLoad: async () => {
    const { isAdmin } = await getAdminSession();
    if (isAdmin) throw redirect({ to: "/admin" });
  },
  head: () => ({
    meta: [
      { title: "Prijava | Zlatarna Popović" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminLogin,
});

function AdminLogin() {
  const navigate = useNavigate();
  const [token, setToken] = useState("");
  const [error, setError] = useState(false);
  const [pending, setPending] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setPending(true);
    setError(false);
    try {
      const { ok } = await adminLogin({ data: token.trim() });
      if (ok) {
        await navigate({ to: "/admin" });
        return;
      }
      setError(true);
    } catch {
      setError(true);
    }
    setPending(false);
  };

  return (
    <main className="flex min-h-dvh flex-col bg-forest px-5 text-cream">
      <div className="flex items-center justify-between py-6">
        <Link to="/">
          <Logo accent="gold" />
        </Link>
        <span className="eyebrow text-gold">ADMIN</span>
      </div>

      <div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center gap-8 pb-24">
        <h1 className="font-serif text-[3.5rem] leading-[0.95] font-normal tracking-[-0.02em]">
          Prijava u <i className="text-gold">admin</i>
        </h1>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-2">
            <span className="eyebrow text-cream/60">Pristupni token</span>
            <input
              type="password"
              value={token}
              onChange={(event) => setToken(event.target.value)}
              autoComplete="current-password"
              required
              className="rounded-full border border-cream/25 bg-transparent px-5 py-3.5 text-[0.9375rem] text-cream outline-none placeholder:text-cream/40 focus:border-gold"
            />
          </label>
          {error && (
            <p role="alert" className="text-sm text-[#e8a591]">
              Neispravan token.
            </p>
          )}
          <button
            type="submit"
            disabled={pending || !token.trim()}
            className="press inline-flex items-center justify-center gap-2 rounded-full bg-gold px-6 py-4 text-[0.9375rem] font-medium text-forest hover:opacity-85 disabled:opacity-50"
          >
            {pending ? (
              "Prijava…"
            ) : (
              <>
                Prijavi se
                <ArrowRight className="size-4" aria-hidden="true" />
              </>
            )}
          </button>
        </form>
      </div>
    </main>
  );
}
