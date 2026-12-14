import type { Metadata } from 'next';
import Link from 'next/link';
import Logo from '@/components/brand/Logo';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export const metadata: Metadata = { title: 'Cadastro indisponível' };

/**
 * Rádio única (não é SaaS): não existe cadastro público de novas rádios.
 * Esta página apenas informa isso — nenhum formulário simulado (FE-01).
 */
export default function CreateRadioPage() {
  return (
    <div className="min-h-screen bg-background px-4 py-8">
      <div className="max-w-2xl mx-auto">
        <div className="mb-8">
          <Logo />
        </div>
        <Card>
          <CardHeader>
            <CardTitle className="font-display text-3xl">Cadastro de novas rádios indisponível</CardTitle>
            <CardDescription>
              A TMG Rádio é uma estação única e não oferece criação de rádios ou
              contas públicas neste momento. Nenhum cadastro é realizado por esta página.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Button asChild>
              <Link href="/ouvir">Ouvir a rádio ao vivo</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/">Voltar para o início</Link>
            </Button>
            <Button asChild variant="ghost">
              <Link href="/entrar">Acesso da equipe</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
