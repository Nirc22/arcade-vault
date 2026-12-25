"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { signOut, useUser } from "@/lib/session";

export default function Nav() {
  const pathname = usePathname();
  const user = useUser();
  const [open, setOpen] = useState(false);

  const homeActive = pathname === "/";
  const libraryActive = pathname === "/biblioteca" || pathname.startsWith("/juegos/");
  const salonActive = pathname === "/salon";
  const authActive = pathname === "/auth";
  const close = () => setOpen(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const link = (href: string, label: string, active: boolean) => (
    <Link
      href={href}
      className={active ? "active" : undefined}
      aria-current={pathname === href ? "page" : undefined}
      onClick={close}
    >
      {label}
    </Link>
  );

  // La pantalla aún no existe: sin href no navega ni recibe foco.
  const about = (
    <a role="link" aria-disabled="true">
      Acerca de
    </a>
  );

  return (
    <>
      <nav className="av-nav">
        <Link href="/" className="logo" onClick={close}>
          <div className="logo-mark" aria-hidden="true"></div>
          <div className="logo-text neon-cyan">
            ARCADE <span className="neon-magenta">VAULT</span>
          </div>
        </Link>
        <div className="links">
          {link("/", "Inicio", homeActive)}
          {link("/biblioteca", "Biblioteca", libraryActive)}
          {link("/salon", "Salón de la Fama", salonActive)}
          {about}
        </div>
        <div className="spacer"></div>
        <div className="coin-counter">
          <span className="coin" aria-hidden="true"></span>
          <span>CRÉDITOS · 03</span>
        </div>
        {user ? (
          <button type="button" className="btn ghost auth-btn" onClick={() => void signOut()} title="Cerrar sesión">
            {user.name} ▾
          </button>
        ) : (
          <Link href="/auth" className="btn auth-btn" onClick={close}>
            Iniciar Sesión
          </Link>
        )}
        <button
          type="button"
          className="btn ghost hamburger"
          onClick={() => setOpen(true)}
          aria-label="Menú"
          aria-expanded={open}
          aria-controls="av-mobile-panel"
        >
          ≡
        </button>
      </nav>

      <div className={`av-mobile-backdrop${open ? " open" : ""}`} onClick={close}></div>
      {/* inert: cerrado, el panel queda fuera de la pantalla y no debe recibir foco. */}
      <aside id="av-mobile-panel" className={`av-mobile-panel${open ? " open" : ""}`} inert={!open}>
        <div className="pixel neon-cyan" style={{ fontSize: 11, marginBottom: 16 }}>MENÚ</div>
        {link("/", "Inicio", homeActive)}
        {link("/biblioteca", "Biblioteca", libraryActive)}
        {link("/salon", "Salón de la Fama", salonActive)}
        {about}
        {link("/auth", user ? "Cuenta" : "Iniciar Sesión", authActive)}
        <div style={{ flex: 1 }}></div>
        <div className="pixel" style={{ fontSize: 9, color: "var(--ink-faint)", letterSpacing: "0.16em" }}>
          CRÉDITOS · 03
        </div>
      </aside>
    </>
  );
}
