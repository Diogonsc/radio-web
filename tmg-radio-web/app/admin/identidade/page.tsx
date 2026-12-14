'use client';

import { useState } from 'react';
import { Play, Upload } from 'lucide-react';
import AdminLayout from '@/components/admin/AdminLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

export default function BrandingPage() {
  const [primary, setPrimary] = useState('#5360F1');
  const [secondary, setSecondary] = useState('#A850F7');
  const [description, setDescription] = useState('');

  return (
    <AdminLayout title="Identidade visual" subtitle="Personalize a aparência da rádio para os ouvintes.">
      <div className="p-8 grid xl:grid-cols-[1.2fr_0.8fr] gap-6">
        <div className="space-y-4">
          <Card>
            <CardHeader><CardTitle>Ativos gráficos</CardTitle></CardHeader>
            <CardContent className="grid sm:grid-cols-2 gap-4">
              {['Logo principal', 'Favicon'].map((label) => (
                <Card key={label} className="border-dashed h-36 flex items-center justify-center">
                  <CardContent className="text-center text-sm text-muted-foreground pt-6">
                    <Upload className="mx-auto mb-2" />
                    {label}
                  </CardContent>
                </Card>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Paleta de cores</CardTitle></CardHeader>
            <CardContent className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Cor primária</Label>
                <div className="flex items-center gap-3">
                  <Input type="color" value={primary} onChange={(e) => setPrimary(e.target.value)} className="w-12 p-1" />
                  <Input value={primary} onChange={(e) => setPrimary(e.target.value)} />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Cor secundária</Label>
                <div className="flex items-center gap-3">
                  <Input type="color" value={secondary} onChange={(e) => setSecondary(e.target.value)} className="w-12 p-1" />
                  <Input value={secondary} onChange={(e) => setSecondary(e.target.value)} />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Informações públicas</CardTitle></CardHeader>
            <CardContent>
              <Textarea maxLength={250} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Esta descrição aparecerá para o público..." />
              <p className="text-right text-xs text-muted-foreground mt-2">{description.length}/250</p>
            </CardContent>
          </Card>
        </div>
        <Card className="min-h-[520px] flex flex-col items-center justify-center">
          <CardHeader><CardTitle>Prévia em tempo real</CardTitle></CardHeader>
          <CardContent className="flex flex-col items-center">
            <div className="w-40 h-40 rounded-3xl mb-8" style={{ background: `linear-gradient(135deg, ${primary}, ${secondary})` }} />
            <Button size="icon" className="h-16 w-16 rounded-full" style={{ background: primary }}><Play /></Button>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
