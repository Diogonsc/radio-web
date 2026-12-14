'use client';

import { useState, useEffect } from 'react';
import { Ban, KeyRound, Plus, Trash2, X } from 'lucide-react';
import AdminLayout from '@/components/admin/AdminLayout';
import api from '@/lib/api';
import { User } from '@/types';
import { formatDate } from '@/lib/utils';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export default function DJsPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [credentials, setCredentials] = useState<any>(null);

  const [form, setForm] = useState({
    name: '', email: '', password: '', role: 'DJ' as 'DJ' | 'ADMIN', bio: '',
  });

  const load = async () => {
    try {
      const { data } = await api.get('/api/users');
      setUsers(Array.isArray(data) ? data : []);
    } catch { setError('Erro ao carregar usuários'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true); setError(''); setSuccess('');
    try {
      await api.post('/api/users', form);
      setSuccess('Usuário criado com sucesso!');
      setForm({ name: '', email: '', password: '', role: 'DJ', bio: '' });
      setShowForm(false);
      load();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Erro ao criar usuário');
    } finally { setSubmitting(false); }
  };

  const handleDeactivate = async (id: string, name: string) => {
    if (!confirm(`Desativar "${name}"?`)) return;
    try {
      await api.patch(`/api/users/${id}/deactivate`);
      load();
    } catch { setError('Erro ao desativar usuário'); }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Remover permanentemente "${name}"? Esta ação não pode ser desfeita.`)) return;
    try {
      await api.delete(`/api/users/${id}`);
      setUsers((prev) => prev.filter((u) => u.id !== id));
    } catch { setError('Erro ao remover usuário'); }
  };

  const handleShowCredentials = async (id: string) => {
    try {
      const { data } = await api.get(`/api/users/${id}/stream-credentials`);
      setCredentials(data);
    } catch { setError('Não foi possível carregar credenciais'); }
  };

  return (
    <AdminLayout>
      <div className="p-8 space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">DJs & Usuários</h1>
          <Button onClick={() => setShowForm(!showForm)}><Plus /> Novo usuário</Button>
        </div>

        {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
        {success && <Alert><AlertDescription>{success}</AlertDescription></Alert>}

        {credentials && (
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle className="text-sm">Credenciais de Stream (OBS)</CardTitle>
              <Button size="icon" variant="ghost" onClick={() => setCredentials(null)}><X /></Button>
            </CardHeader>
            <CardContent className="grid sm:grid-cols-2 gap-3 text-sm font-mono">
              {[
                ['Servidor', credentials.server],
                ['Mount Point', credentials.mountPoint],
                ['Usuário', credentials.streamUsername],
                ['Senha', credentials.streamPassword],
                ['Porta', credentials.port],
              ].map(([label, value]) => (
                <div key={label as string} className="flex flex-col gap-0.5">
                  <span className="text-xs text-muted-foreground font-sans">{label}</span>
                  <span className="bg-muted px-2 py-1 rounded text-xs break-all">{value}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {showForm && (
          <Card>
            <CardHeader><CardTitle>Novo Usuário</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={handleCreate} className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  {[
                    { label: 'Nome *', key: 'name', type: 'text', placeholder: 'DJ Silva' },
                    { label: 'E-mail *', key: 'email', type: 'email', placeholder: 'dj@email.com' },
                    { label: 'Senha *', key: 'password', type: 'password', placeholder: 'Mínimo 8 caracteres' },
                    { label: 'Bio', key: 'bio', type: 'text', placeholder: 'Descrição do DJ (opcional)' },
                  ].map(({ label, key, type, placeholder }) => (
                    <div key={key} className="space-y-2">
                      <Label>{label}</Label>
                      <Input
                        type={type}
                        value={(form as any)[key]}
                        placeholder={placeholder}
                        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                        required={label.endsWith('*')}
                      />
                    </div>
                  ))}
                  <div className="space-y-2">
                    <Label>Papel</Label>
                    <Select value={form.role} onValueChange={(value) => setForm({ ...form, role: value as 'DJ' | 'ADMIN' })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="DJ">DJ</SelectItem>
                        <SelectItem value="ADMIN">Administrador</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="flex gap-3">
                  <Button type="submit" disabled={submitting}>{submitting ? 'Criando...' : 'Criar usuário'}</Button>
                  <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancelar</Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {loading ? (
          <div className="space-y-3">{[...Array(4)].map((_, i) => <div key={i} className="h-16 rounded-xl bg-muted animate-pulse" />)}</div>
        ) : (
          <div className="space-y-3">
            {users.map((user) => (
              <Card key={user.id}>
                <CardContent className="flex items-center gap-4 p-4">
                  <Avatar>
                    <AvatarFallback>{user.name.slice(0, 2).toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-sm">{user.name}</p>
                      <Badge variant={user.role === 'ADMIN' ? 'default' : 'secondary'}>{user.role}</Badge>
                      {!user.isActive && <Badge variant="outline">Inativo</Badge>}
                    </div>
                    <p className="text-xs text-muted-foreground">{user.email} · Desde {formatDate(user.createdAt)}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button size="icon" variant="ghost" onClick={() => handleShowCredentials(user.id)} title="Ver credenciais de stream">
                      <KeyRound />
                    </Button>
                    {user.isActive && (
                      <Button size="icon" variant="ghost" onClick={() => handleDeactivate(user.id, user.name)} title="Desativar">
                        <Ban />
                      </Button>
                    )}
                    <Button size="icon" variant="ghost" onClick={() => handleDelete(user.id, user.name)} title="Remover">
                      <Trash2 />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
