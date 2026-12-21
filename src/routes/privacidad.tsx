import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/privacidad")({
  head: () => ({
    meta: [
      { title: "Política de Privacidad · AlmaDiaria" },
      { name: "description", content: "Cómo protegemos tu información y tus hábitos en AlmaDiaria." },
    ],
  }),
  component: Privacy,
});

function Privacy() {
  return (
    <main className="mx-auto max-w-md px-6 pb-28 pt-6">
      <Button asChild variant="ghost" size="icon">
        <Link to="/" aria-label="Volver a inicio">
          <ArrowLeft />
        </Link>
      </Button>

      <h1 className="mt-4 font-display text-3xl">Política de Privacidad</h1>
      <p className="mt-1 text-sm text-muted-foreground">Última actualización: diciembre 2026</p>

      <div className="mt-6 space-y-5 text-sm leading-relaxed text-foreground/90">
        <section>
          <h2 className="font-display text-lg">1. Qué información guardamos</h2>
          <p className="mt-1 text-muted-foreground">
            Si usas AlmaDiaria sin cuenta, tus hábitos, estados de ánimo y preferencias se guardan únicamente en tu dispositivo.
            Si creas una cuenta (con correo o con Google), guardamos tu correo electrónico, el nombre que elijas y el progreso
            de tus hábitos en una base de datos privada protegida por usuario (Supabase) para sincronizar tus dispositivos.
          </p>
        </section>

        <section>
          <h2 className="font-display text-lg">2. Cómo usamos tu información</h2>
          <p className="mt-1 text-muted-foreground">
            Usamos tus datos únicamente para que AlmaDiaria funcione, mostrarte tus avances y sincronizar tu cuenta.
            No vendemos, alquilamos ni compartimos tus hábitos o datos personales con terceros para publicidad.
          </p>
        </section>

        <section>
          <h2 className="font-display text-lg">3. Estadísticas anónimas</h2>
          <p className="mt-1 text-muted-foreground">
            AlmaDiaria puede registrar métricas anónimas de uso (como visitas a pantallas o instalaciones de la app) para
            mejorar la experiencia, sin incluir nombres de hábitos ni información personal.
          </p>
        </section>

        <section>
          <h2 className="font-display text-lg">4. Tus derechos</h2>
          <p className="mt-1 text-muted-foreground">
            Puedes editar o eliminar tus hábitos en cualquier momento desde la app, y cerrar sesión cuando quieras.
            Para solicitar la eliminación de tu cuenta o dudas sobre privacidad, puedes escribirnos al correo de contacto
            mostrado en la pantalla de inicio de sesión de Google.
          </p>
        </section>
      </div>
    </main>
  );
}
