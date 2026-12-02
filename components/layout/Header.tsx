// components/layout/Header.tsx
"use client";

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut, LayoutDashboard, Settings, Shield, UserCircle, Menu, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Sheet, SheetContent, SheetTrigger, SheetClose } from '@/components/ui/sheet';
import { useAuth } from '@/hooks/useAuth';
import { Logo } from '@/components/shared/Logo';
import { NotificationBell } from '@/components/shared/NotificationBell';
import { DefaultAvatar } from '@/components/shared/DefaultAvatar';

// Mirrors the live main-app header (keep in sync): primary links + "More" menu.
const primaryLinks = [
  { label: 'Articles', href: '/blog' },
  { label: 'Providers', href: '/find-providers' },
  { label: 'NDT Jobs', href: '/jobs' },
  { label: 'Free Tools', href: '/free-tools', badge: 'FREE' as const },
  { label: 'Resources', href: '/resources' },
];
const moreLinks = [
  { label: 'Free NDT Reporting', href: '/free-tools/digital-ndt-reporting' },
  { label: 'Calculators', href: '/tools' },
  { label: 'Practical Guides', href: '/learn' },
  { label: 'Services', href: '/services' },
  { label: 'Country Guides', href: '/ndt-services#country-guides' },
  { label: 'Methods', href: '/methods' },
  { label: 'In-Depth Guides', href: '/pillars' },
  { label: 'Industries', href: '/industries' },
  { label: 'About', href: '/about' },
  { label: 'Contact', href: '/contact' },
];
const navLinks = [...primaryLinks, ...moreLinks];
const navItemCls = 'inline-flex min-h-11 items-center whitespace-nowrap rounded-lg px-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-brand/5 hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand';

function PrimaryNav({ className }: { className: string }) {
  return (
    <nav aria-label="Primary navigation" className={className}>
      {primaryLinks.map((l) => (
        <Link key={l.href} href={l.href} className={navItemCls}>{l.label}</Link>
      ))}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-9 min-h-11 gap-1 rounded-lg px-2.5 text-slate-700 hover:bg-brand/5 hover:text-brand" aria-label="More site sections">
            More <ChevronDown className="h-4 w-4" aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56 rounded-xl border-brand/10 shadow-xl">
          {moreLinks.map((l) => (
            <DropdownMenuItem key={l.href} asChild className="rounded-lg">
              <Link href={l.href}>{l.label}</Link>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </nav>
  );
}

export function Header() {
  const { user, logout, loading } = useAuth();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    router.push('/');
  };

  return (
    <header className="sticky top-0 z-50 w-full glass-strong shadow-sm">
      <div className="layout-wrapper">
      <div className="flex min-h-16 items-center justify-between gap-3 py-3 sm:min-h-20 lg:gap-5">
        <Link href="/" className="group flex shrink-0 items-center [&_img]:h-8 [&_img]:w-auto sm:[&_img]:h-12" aria-label="NDT Connect Home">
          <Logo size="sm" />
        </Link>

        <PrimaryNav className="hidden min-w-0 items-center justify-center gap-0.5 lg:flex" />

        {/* Right Side Actions */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          {loading ? (
            <div className="h-8 w-20 animate-pulse rounded-lg bg-brand/10"></div>
          ) : user ? (
            <>
              <NotificationBell />
              <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-9 w-9 rounded-full ring-2 ring-brand/20 hover:ring-brand/40 transition-all p-0" aria-label="User menu">
                  {user.profileImageUrl ? (
                    <Avatar className="h-9 w-9">
                      <AvatarImage src={user.profileImageUrl} alt={user.name ?? 'User'} data-ai-hint="user avatar" />
                      <AvatarFallback className="bg-brand/10 text-brand">
                        <UserCircle className="h-6 w-6" />
                      </AvatarFallback>
                    </Avatar>
                  ) : (
                    <DefaultAvatar name={user.name} size={36} />
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56 rounded-xl border-brand/10 shadow-xl" align="end" forceMount>
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-semibold leading-none">{user.name ?? user.email}</p>
                    <p className="text-xs leading-none text-muted-foreground">
                      {user.email} ({user.role})
                    </p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {user.role === 'admin' ? (
                  <DropdownMenuItem onClick={() => router.push('/admin/dashboard')} className="rounded-lg">
                    <Shield className="mr-2 h-4 w-4 text-brand" />
                    <span>Admin Dashboard</span>
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem onClick={() => router.push('/dashboard')} className="rounded-lg">
                    <LayoutDashboard className="mr-2 h-4 w-4 text-brand" />
                    <span>Dashboard</span>
                  </DropdownMenuItem>
                )}
                {user.role === 'provider' && (
                  <DropdownMenuItem onClick={() => router.push('/provider-profile')} className="rounded-lg">
                    <UserCircle className="mr-2 h-4 w-4 text-brand" />
                    <span>My Profile</span>
                  </DropdownMenuItem>
                )}
                {user.role === 'client' && (
                  <>
                    <DropdownMenuItem onClick={() => router.push('/recommendations')} className="rounded-lg">
                      <LayoutDashboard className="mr-2 h-4 w-4 text-brand" />
                      <span>Recommendations</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => router.push('/my-requests')} className="rounded-lg">
                      <LayoutDashboard className="mr-2 h-4 w-4 text-brand" />
                      <span>My Requests</span>
                    </DropdownMenuItem>
                  </>
                )}
                {user.role !== 'admin' && (
                  <DropdownMenuItem onClick={() => router.push('/settings')} className="rounded-lg">
                    <Settings className="mr-2 h-4 w-4 text-brand" />
                    <span>Settings</span>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="rounded-lg">
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Log out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            </>
          ) : (
            <>
              <Button variant="ghost" size="sm" asChild className="hidden sm:inline-flex rounded-lg hover:text-brand hover:bg-brand/5">
                <Link href="/login">Login</Link>
              </Button>
              <Button size="sm" asChild className="hidden sm:inline-flex rounded-lg bg-brand hover:bg-brand-dark text-white shadow-md shadow-brand/20">
                <Link href="/register">Get Started</Link>
              </Button>
            </>
          )}

          {/* Mobile hamburger menu */}
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="sm" className="md:hidden h-11 w-11 p-0" aria-label="Open menu">
                <Menu className="h-6 w-6" />
                <span className="sr-only">Open menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[280px] sm:w-[320px] p-0">
              <div className="flex flex-col h-full">
                <div className="p-6 border-b border-slate-200 [&_img]:h-12 [&_img]:w-auto">
                  <Logo size="sm" />
                </div>
                <nav className="flex-1 overflow-y-auto px-4 py-6 space-y-1">
                  {navLinks.map((link) => (
                    <SheetClose asChild key={link.href}>
                      <Link
                        href={link.href}
                        className="flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-brand transition-colors"
                      >
                        <span>{link.label}</span>
                        {'badge' in link && link.badge && (
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 tracking-wide">
                            {link.badge}
                          </span>
                        )}
                      </Link>
                    </SheetClose>
                  ))}
                </nav>
                {!user && (
                  <div className="p-4 border-t border-slate-200 space-y-2">
                    <SheetClose asChild>
                      <Button asChild className="w-full bg-brand hover:bg-brand-dark text-white">
                        <Link href="/register">Get Started</Link>
                      </Button>
                    </SheetClose>
                    <SheetClose asChild>
                      <Button variant="outline" asChild className="w-full">
                        <Link href="/login">Login</Link>
                      </Button>
                    </SheetClose>
                  </div>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
      <PrimaryNav className="hidden items-center justify-center gap-1 border-t border-slate-200/70 py-1 md:flex lg:hidden" />
      </div>
    </header>
  );
}
