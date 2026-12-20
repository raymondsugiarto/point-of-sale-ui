"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronsUpDownIcon, KeyRoundIcon, LogOutIcon, MenuIcon } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { KasirBijakLogo } from "@/components/brand/kasirbijak-logo";
import { ChangePasswordDialog } from "@/components/console/change-password-dialog";
import { ForbiddenState } from "@/components/console/forbidden-state";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { initialsOf } from "@/lib/auth-api";
import type { NavItem } from "@/lib/nav";
import { canOpen } from "@/lib/permissions";
import { cn } from "@/lib/utils";

interface ConsoleShellProps {
  /** Sidebar entries; the ones the signed-in user may not open are hidden. */
  nav: NavItem[];
  /** Where sign-out and an expired session go. */
  loginPath: string;
  /** Console name next to the logo, e.g. "Platform". */
  subBrand?: string;
  /** Home link of the logo. */
  homeHref: string;
  children: React.ReactNode;
}

function NavLinks({ items, onNavigate }: { items: NavItem[]; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-1 px-3 py-4" aria-label="Menu utama">
      {items.map(({ title, href, icon: Icon, exact }) => {
        const active = exact
          ? pathname === href
          : pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
              active && "bg-accent font-semibold text-accent-foreground",
            )}
          >
            <Icon className="size-5" aria-hidden />
            {title}
          </Link>
        );
      })}
    </nav>
  );
}

/** Sidebar + top bar shared by the Admin Console and the Platform Console. */
export function ConsoleShell({ nav, loginPath, subBrand, homeHref, children }: ConsoleShellProps) {
  const { user, signOut } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [passwordOpen, setPasswordOpen] = React.useState(false);

  const visible = user ? nav.filter((n) => canOpen(user, n.href)) : [];
  // Pages the user's roles do not cover show a 403 state instead.
  const forbidden = user !== null && !canOpen(user, pathname);
  const orgName = user?.organization_name || undefined;

  function logout() {
    signOut();
    router.replace(loginPath);
  }

  return (
    <div className="flex min-h-screen w-full bg-background">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r bg-card md:flex">
        <div className="flex h-16 items-center px-4">
          <Link href={homeHref} aria-label="Ke beranda" className="min-w-0">
            <KasirBijakLogo name={orgName} subBrand={orgName ? undefined : subBrand} />
          </Link>
        </div>
        <NavLinks items={visible} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-16 items-center gap-3 border-b bg-card px-4 md:px-6">
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger
              className="inline-flex size-11 items-center justify-center rounded-md hover:bg-muted md:hidden"
              aria-label="Buka menu"
            >
              <MenuIcon className="size-6" aria-hidden />
            </SheetTrigger>
            <SheetContent side="left" className="w-72 border-r bg-card p-0">
              <SheetTitle className="sr-only">Menu navigasi</SheetTitle>
              <div className="flex h-16 items-center px-4">
                <KasirBijakLogo name={orgName} subBrand={orgName ? undefined : subBrand} />
              </div>
              <NavLinks items={visible} onNavigate={() => setMenuOpen(false)} />
            </SheetContent>
          </Sheet>

          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="ghost"
                  className="ml-auto h-11 gap-2 px-2"
                  aria-label="Menu akun"
                />
              }
            >
              <span
                aria-hidden
                className="flex size-8 items-center justify-center rounded-full bg-accent text-xs font-semibold text-accent-foreground"
              >
                {initialsOf(user?.full_name ?? "")}
              </span>
              <span className="hidden max-w-40 truncate text-sm sm:inline">
                {user?.full_name ?? "…"}
              </span>
              <ChevronsUpDownIcon className="size-4 text-muted-foreground" aria-hidden />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuItem onClick={() => setPasswordOpen(true)}>
                <KeyRoundIcon className="size-4" aria-hidden />
                Ubah password
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-destructive" onClick={logout}>
                <LogOutIcon className="size-4" aria-hidden />
                Keluar
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>

        <main className="min-w-0 flex-1 p-4 md:p-6 lg:p-8">
          {forbidden ? <ForbiddenState className="mx-auto max-w-xl" /> : children}
        </main>
      </div>

      <ChangePasswordDialog open={passwordOpen} onOpenChange={setPasswordOpen} />
    </div>
  );
}
