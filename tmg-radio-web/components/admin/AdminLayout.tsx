'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Radio } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { AppSidebar } from '@/components/app-sidebar';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from '@/components/ui/sidebar';

const LABELS: Record<string, string> = {
  admin: 'Admin',
  musicas: 'Biblioteca',
  upload: 'Upload',
  playlists: 'Playlists',
  programacao: 'Programação',
  novo: 'Novo programa',
  transmissao: 'Transmissão',
  analytics: 'Estatísticas',
  identidade: 'Identidade',
  configuracoes: 'Configurações',
  assinatura: 'Assinatura',
  spots: 'Spots',
  podcasts: 'Podcasts',
  djs: 'DJs',
};

function AdminBreadcrumb({ title }: { title?: string }) {
  const pathname = usePathname();
  const parts = pathname.split('/').filter(Boolean);
  const crumbs = parts.map((part, index) => ({
    href: `/${parts.slice(0, index + 1).join('/')}`,
    label: LABELS[part] || title || part,
  }));

  return (
    <Breadcrumb>
      <BreadcrumbList>
        {crumbs.map((crumb, index) => {
          const last = index === crumbs.length - 1;
          return (
            <span key={crumb.href} className="contents">
              {index > 0 && <BreadcrumbSeparator className="hidden md:block" />}
              <BreadcrumbItem className={index === 0 ? 'hidden md:block' : undefined}>
                {last ? (
                  <BreadcrumbPage>{crumb.label}</BreadcrumbPage>
                ) : (
                  <BreadcrumbLink asChild>
                    <Link href={crumb.href}>{crumb.label}</Link>
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
            </span>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}

export default function AdminLayout({
  children,
  title,
  subtitle,
}: {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
}) {
  const { user, isLoading, logout } = useAuth();
  const router = useRouter();
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!isLoading && !user) router.push('/admin/login');
  }, [user, isLoading, router]);

  if (isLoading) {
    return (
      <div className="min-h-svh flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) return null;

  return (
    <SidebarProvider>
      <AppSidebar user={user} onLogout={logout} />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4 transition-[width,height] ease-linear group-has-[[data-collapsible=icon]]/sidebar-wrapper:h-12">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-2 h-4" />
          <AdminBreadcrumb title={title} />
          <div className="ml-auto flex items-center gap-2">
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar recursos..."
              className="hidden sm:block h-8 w-56"
            />
            <Button asChild size="sm">
              <Link href="/ouvir"><Radio /> Ao vivo</Link>
            </Button>
          </div>
        </header>
        <div className="flex flex-1 flex-col">
          {(title || subtitle) && (
            <div className="px-8 pt-8">
              {title && <h1 className="font-display text-3xl font-semibold">{title}</h1>}
              {subtitle && <p className="text-muted-foreground mt-1">{subtitle}</p>}
            </div>
          )}
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
