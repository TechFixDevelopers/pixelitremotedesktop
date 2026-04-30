"use client";

import {
  Monitor,
  Users,
  Clock,
  History,
  Settings,
  Headset,
  Plus,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";

const mainNav = [
  { title: "Dashboard", icon: Monitor, href: "/" },
  { title: "Clientes", icon: Users, href: "/clientes" },
  { title: "Sesiones", icon: Clock, href: "/sesiones" },
  { title: "Historial", icon: History, href: "/historial" },
  { title: "Configuración", icon: Settings, href: "/configuracion" },
];

export function AppSidebar() {
  const pathname = usePathname();

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(href + "/");

  return (
    <aside className="flex h-full w-56 flex-col border-r border-border bg-background">
      {/* ── Logo ── */}
      <div className="px-4 pt-5 pb-4">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex size-8 items-center justify-center rounded-lg bg-brand-cyan font-bold text-sm text-gray-950">
            pi
          </div>
          <span className="font-semibold text-sm tracking-tight">
            Pixel IT Connect
          </span>
        </Link>
      </div>

      {/* ── Navigation ── */}
      <nav className="flex-1 px-3 space-y-0.5">
        {mainNav.map((item) => {
          const active = isActive(item.href);
          return (
            <Link
              key={item.title}
              href={item.href}
              className={`
                flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all
                ${active
                  ? "bg-brand-cyan/10 text-brand-cyan"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }
              `}
            >
              <item.icon className="size-[18px] shrink-0" />
              <span>{item.title}</span>
            </Link>
          );
        })}

        <div className="my-3 border-t border-border/40" />

        <Link
          href="/sesiones/nueva"
          className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-brand-lime hover:bg-brand-lime/5 transition-all"
        >
          <Plus className="size-[18px] shrink-0" />
          <span>Nueva sesión</span>
        </Link>
      </nav>

      {/* ── Footer ── */}
      <div className="px-3 pb-4 space-y-0.5">
        <Link
          href="/ayuda"
          className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground transition-all"
        >
          <Headset className="size-[18px] shrink-0" />
          <span>Centro de ayuda</span>
        </Link>

        <Link
          href="/perfil"
          className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground transition-all"
        >
          <Avatar className="size-[18px] shrink-0">
            <AvatarFallback className="text-[9px] bg-brand-navy text-white font-medium">
              CA
            </AvatarFallback>
          </Avatar>
          <span>Carlos Carabajal</span>
        </Link>
      </div>
    </aside>
  );
}