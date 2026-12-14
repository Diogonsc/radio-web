'use client';

import { useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, Lock, Mail } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { LogoMark } from '@/components/brand/Logo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Card, CardContent } from '@/components/ui/card';

function WavePanel() {
  return (
    <div className="relative hidden lg:flex flex-col justify-end overflow-hidden bg-[#07070f] p-12">
      <svg className="absolute inset-0 w-full h-full opacity-80" viewBox="0 0 800 900" preserveAspectRatio="none">
        <defs>
          <linearGradient id="wave" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#0EADE9" stopOpacity="0.15" />
            <stop offset="50%" stopColor="#5360F1" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#A850F7" stopOpacity="0.2" />
          </linearGradient>
        </defs>
        {[0, 70, 140].map((y, i) => (
          <path
            key={y}
            d={`M-20 ${220 + y} C 120 ${140 + y}, 240 ${300 + y}, 400 ${220 + y} S 680 ${140 + y}, 820 ${230 + y}`}
            fill="none"
            stroke="url(#wave)"
            strokeWidth={i === 1 ? 2.4 : 1.4}
            opacity={1 - i * 0.18}
          />
        ))}
      </svg>
      <div className="relative z-10 max-w-md">
        <h2 className="font-display text-5xl font-semibold leading-tight mb-4">Sintonize o futuro</h2>
        <p className="text-muted-foreground text-lg">
          A plataforma definitiva para gerenciar, transmitir e monetizar sua rádio online.
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      router.push('/admin');
    } catch (err: any) {
      setError(err?.response?.data?.message || 'E-mail ou senha inválidos');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-6xl min-h-[720px] overflow-hidden">
        <CardContent className="p-0 grid lg:grid-cols-2 min-h-[720px]">
          <WavePanel />
          <div className="flex flex-col justify-center px-8 sm:px-14 py-12">
            <div className="flex items-center gap-3 mb-10">
              <LogoMark />
              <span className="font-display text-2xl font-semibold">TMG Rádio</span>
            </div>
            <p className="text-muted-foreground mb-8">Acesse seu painel de controle</p>

            <form onSubmit={handleSubmit} className="space-y-5 max-w-md">
              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <div className="space-y-2">
                <Label htmlFor="email">E-mail corporativo</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                    placeholder="nome@empresa.com"
                    className="pl-10"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Senha</Label>
                  <Button type="button" variant="link" className="h-auto p-0 text-xs">
                    Esqueci minha senha
                  </Button>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    autoComplete="current-password"
                    placeholder="••••••••"
                    className="pl-10"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Checkbox id="remember" checked={remember} onCheckedChange={(v) => setRemember(!!v)} />
                <Label htmlFor="remember" className="font-normal text-muted-foreground">Lembrar de mim</Label>
              </div>

              <Button type="submit" disabled={loading} className="w-full">
                {loading ? 'Entrando...' : 'Entrar'}
                <ArrowRight />
              </Button>
            </form>

            <p className="mt-8 text-sm text-muted-foreground">
              Não tem uma conta?{' '}
              <Button asChild variant="link" className="h-auto p-0">
                <Link href="/criar">Criar conta</Link>
              </Button>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
