import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Termos de Uso' };

/**
 * Texto-base de termos. Dados do responsável NÃO inventados:
 * preencher os placeholders e validar juridicamente antes do lançamento
 * (incl. licenciamento musical/ECAD, fora do escopo deste texto).
 */
export default function TermsPage() {
  return (
    <article className="max-w-3xl mx-auto px-4 py-10 space-y-6 text-muted-foreground">
      <h1 className="font-display text-4xl font-semibold text-foreground">Termos de Uso</h1>
      <p>
        Ao acessar e ouvir a TMG Rádio neste site, você concorda com estes termos.
        O serviço é operado por [PREENCHER: razão social], CNPJ [PREENCHER: CNPJ],
        contato: [PREENCHER: e-mail do controlador].
      </p>

      <section className="space-y-2">
        <h2 className="font-display text-2xl font-semibold text-foreground">O serviço</h2>
        <p>
          A TMG Rádio oferece transmissão de áudio ao vivo, grade de programação e podcasts
          para escuta pessoal e não comercial. Não há cadastro público de ouvintes nem venda
          de assinaturas neste site neste momento.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-display text-2xl font-semibold text-foreground">Uso permitido</h2>
        <ul className="list-disc pl-5 space-y-1">
          <li>Ouvir a transmissão e os podcasts para uso pessoal;</li>
          <li>Compartilhar links públicos do site e do feed RSS de podcasts;</li>
          <li>Não redistribuir, retransmitir ou explorar comercialmente o áudio sem autorização;</li>
          <li>Não tentar acessar áreas restritas (painel da equipe) sem credenciais próprias;</li>
          <li>Não interferir na operação do site ou do stream (sobrecarga, automação abusiva etc.).</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="font-display text-2xl font-semibold text-foreground">Conteúdo e direitos autorais</h2>
        <p>
          Músicas, programas e demais conteúdos pertencem aos seus respectivos titulares.
          A reprodução é destinada à escuta no âmbito deste serviço. [PREENCHER: situação de
          licenciamento musical/ECAD, após validação jurídica.]
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-display text-2xl font-semibold text-foreground">Disponibilidade</h2>
        <p>
          Buscamos manter a transmissão contínua, mas o serviço pode sofrer interrupções por
          manutenção ou fatores técnicos, sem garantia de disponibilidade ininterrupta.
          A programação pode mudar sem aviso prévio.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-display text-2xl font-semibold text-foreground">Privacidade</h2>
        <p>
          O tratamento de dados pessoais segue a nossa{' '}
          <Link href="/privacidade" className="text-primary underline underline-offset-4">
            Política de Privacidade
          </Link>
          .
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-display text-2xl font-semibold text-foreground">Alterações e foro</h2>
        <p>
          Estes termos podem ser atualizados; a versão vigente estará nesta página.
          [PREENCHER: foro/comarca aplicável, após validação jurídica.]
        </p>
      </section>
    </article>
  );
}
