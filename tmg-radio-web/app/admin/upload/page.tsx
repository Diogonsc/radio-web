'use client';

import { useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import AdminLayout from '@/components/admin/AdminLayout';
import api from '@/lib/api';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';

type UploadItem = {
  id: string;
  name: string;
  progress: number;
  status: 'uploading' | 'done' | 'error';
  title: string;
  artist: string;
  album: string;
  genre: string;
};

export default function UploadPage() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<UploadItem[]>([]);
  const [error, setError] = useState('');

  const handleFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setError('');
    for (const file of Array.from(files)) {
      const id = `${file.name}-${Date.now()}`;
      const item: UploadItem = {
        id, name: file.name, progress: 12, status: 'uploading',
        title: file.name.replace(/\.[^/.]+$/, '').replace(/[_-]/g, ' '),
        artist: '', album: '', genre: '',
      };
      setItems((prev) => [item, ...prev]);
      const fd = new FormData();
      fd.append('file', file);
      fd.append('title', item.title);
      fd.append('artist', 'Artista');
      try {
        await api.post('/api/tracks/upload', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
          onUploadProgress: (ev) => {
            const pct = ev.total ? Math.round((ev.loaded / ev.total) * 100) : 45;
            setItems((prev) => prev.map((it) => it.id === id ? { ...it, progress: pct } : it));
          },
        });
        setItems((prev) => prev.map((it) => it.id === id ? { ...it, progress: 100, status: 'done' } : it));
      } catch (err: any) {
        setError(err?.response?.data?.message || 'Erro no upload');
        setItems((prev) => prev.map((it) => it.id === id ? { ...it, status: 'error' } : it));
      }
    }
  };

  return (
    <AdminLayout title="Upload" subtitle="Arraste arquivos de áudio para adicioná-los à biblioteca.">
      <div className="p-8 space-y-6">
        {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}

        <Card
          className="min-h-[280px] border-dashed cursor-pointer"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); handleFiles(e.dataTransfer.files); }}
          onClick={() => fileRef.current?.click()}
        >
          <CardContent className="min-h-[280px] flex flex-col items-center justify-center text-center">
            <Upload className="h-10 w-10 text-muted-foreground mb-4" />
            <p className="font-display text-xl mb-2">Arraste os arquivos aqui</p>
            <p className="text-sm text-muted-foreground mb-6">WAV, MP3, FLAC e AIFF até 500 MB por arquivo.</p>
            <Button type="button">Selecionar arquivos</Button>
            <input ref={fileRef} type="file" accept="audio/*" multiple className="hidden" onChange={(e) => handleFiles(e.target.files)} />
          </CardContent>
        </Card>

        {items.length > 0 && (
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle className="text-sm text-muted-foreground">Uploads atuais</CardTitle>
              <Badge variant="secondary">{items.length}</Badge>
            </CardHeader>
            <CardContent className="space-y-4">
              {items.map((item) => (
                <Card key={item.id}>
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <p className="font-medium">{item.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {item.status === 'done' ? 'Concluído' : item.status === 'error' ? 'Falhou' : `Enviando ${item.progress}%`}
                        </p>
                      </div>
                      <Badge variant="outline">{item.status === 'done' ? 'Metadados' : 'Uploading'}</Badge>
                    </div>
                    <Progress value={item.progress} />
                    {item.status === 'done' && (
                      <div className="grid sm:grid-cols-2 gap-3">
                        <Input value={item.title} onChange={(e) => setItems((p) => p.map((it) => it.id === item.id ? { ...it, title: e.target.value } : it))} placeholder="Título" />
                        <Input value={item.artist} onChange={(e) => setItems((p) => p.map((it) => it.id === item.id ? { ...it, artist: e.target.value } : it))} placeholder="Artista" />
                        <Input value={item.album} onChange={(e) => setItems((p) => p.map((it) => it.id === item.id ? { ...it, album: e.target.value } : it))} placeholder="Álbum" />
                        <Input value={item.genre} onChange={(e) => setItems((p) => p.map((it) => it.id === item.id ? { ...it, genre: e.target.value } : it))} placeholder="Categoria" />
                        <div className="sm:col-span-2 flex justify-end gap-2">
                          <Button variant="ghost" onClick={() => setItems((p) => p.filter((it) => it.id !== item.id))}>Descartar</Button>
                          <Button onClick={() => setItems((p) => p.filter((it) => it.id !== item.id))}>Salvar na biblioteca</Button>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </CardContent>
          </Card>
        )}
      </div>
    </AdminLayout>
  );
}
