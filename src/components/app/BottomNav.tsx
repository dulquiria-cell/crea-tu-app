import { Link } from "@tanstack/react-router";
import { Home, CalendarDays, Users, Settings } from "lucide-react";

const items = [
  { to: "/", icon: Home, label: "Inicio" },
  { to: "/stats", icon: CalendarDays, label: "Estadísticas" },
  { to: "/social", icon: Users, label: "Amigos" },
  { to: "/settings", icon: Settings, label: "Ajustes" },
] as const;

export function BottomNav() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 flex justify-center pb-[env(safe-area-inset-bottom)]">
      <div className="glass mx-3 mb-3 flex w-full max-w-md justify-around rounded-3xl border px-2 py-2 shadow-fab/0">
        {items.map(({ to, icon: Icon, label }) => (
          <Link key={to} to={to} className="flex flex-1 flex-col items-center gap-0.5 rounded-2xl py-1.5 text-[11px] font-semibold text-muted-foreground transition-colors" activeProps={{ className: "text-primary" }} activeOptions={{ exact: true }}>
            <Icon className="h-6 w-6" strokeWidth={2.2} />
            {label}
          </Link>
        ))}
      </div>
    </nav>
  );
}

export function Screen({ title, subtitle, children, action }: { title: string; subtitle?: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <main className="mx-auto min-h-screen max-w-md px-5 pb-32 pt-8">
      <header className="mb-5 flex items-end justify-between">
        <div>
          {subtitle && <p className="text-sm font-semibold text-muted-foreground">{subtitle}</p>}
          <h1 className="text-3xl font-semibold">{title}</h1>
        </div>
        {action}
      </header>
      {children}
    </main>
  );
}
