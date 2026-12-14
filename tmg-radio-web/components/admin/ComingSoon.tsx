'use client';

import AdminLayout from '@/components/admin/AdminLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

/** Estado honesto para áreas sem API correspondente (nada de mock como real). */
export default function ComingSoon({
  title,
  subtitle,
  description,
}: {
  title: string;
  subtitle?: string;
  description: string;
}) {
  return (
    <AdminLayout title={title} subtitle={subtitle}>
      <div className="p-8">
        <Card>
          <CardHeader>
            <CardTitle>Em breve</CardTitle>
            <CardDescription>{description}</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Nenhum dado é exibido ou salvo nesta tela por enquanto — quando a
              funcionalidade estiver ligada ao painel, ela aparecerá aqui.
            </p>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
