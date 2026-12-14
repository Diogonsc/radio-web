import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Política de Privacidade' };

/**
 * Texto-base LGPD. Os dados do controlador NÃO foram inventados:
 * preencher os placeholders e validar juridicamente antes do lançamento.
 */
export default function PrivacyPage() {
  return (
    <article className="max-w-3xl mx-auto px-4 py-10 space-y-6 text-muted-foreground">
      <h1 className="font-display text-4xl font-semibold text-foreground">Política de Privacidade</h1>
      <p>
        Esta política descreve como a TMG Rádio trata dados pessoais neste site,
        em conformidade com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018 — LGPD).
      </p>

      <section className="space-y-2">
        <h2 className="font-display text-2xl font-semibold text-foreground">Controlador dos dados</h2>
        <p>
          [PREENCHER: razão social do controlador], CNPJ [PREENCHER: CNPJ],
          e-mail de contato do controlador/encarregado (DPO): [PREENCHER: e-mail do controlador].
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-display text-2xl font-semibold text-foreground">Quais dados coletamos</h2>
        <ul className="list-disc pl-5 space-y-1">
          <li>
            <strong className="text-foreground">Ouvintes:</strong> ouvir a rádio não exige cadastro.
            O servidor de transmissão registra dados técnicos de conexão (como endereço IP e
            horário) para operar o stream e medir audiência de forma agregada.
          </li>
          <li>
            <strong className="text-foreground">Equipe (painel administrativo):</strong> nome,
            e-mail e senha (armazenada de forma protegida) das contas criadas pela administração
            da rádio, para autenticação e controle de acesso.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="font-display text-2xl font-semibold text-foreground">Cookies e armazenamento local</h2>
        <p>
          Este site usa apenas armazenamento local essencial no seu navegador: a sessão do
          painel administrativo, a preferência de volume do player e o registro de que você viu
          o aviso de cookies. Não utilizamos cookies de rastreamento, publicidade ou análise
          de terceiros neste momento. Se isso mudar, esta política será atualizada e, quando
          exigido, seu consentimento será solicitado.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-display text-2xl font-semibold text-foreground">Finalidades e bases legais</h2>
        <p>
          Os dados são tratados para operar a transmissão e o site (execução do serviço e
          legítimo interesse), autenticar a equipe no painel e cumprir obrigações legais.
          Não vendemos dados pessoais.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-display text-2xl font-semibold text-foreground">Compartilhamento e retenção</h2>
        <p>
          Dados podem ser processados por provedores de infraestrutura (hospedagem e servidor
          de streaming) apenas para viabilizar o serviço. Mantemos os dados somente pelo tempo
          necessário às finalidades acima ou por obrigação legal. [PREENCHER: prazos de retenção
          adotados, se definidos.]
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-display text-2xl font-semibold text-foreground">Seus direitos</h2>
        <p>
          Nos termos do art. 18 da LGPD, você pode solicitar confirmação de tratamento, acesso,
          correção, anonimização, portabilidade e eliminação dos seus dados, entre outros
          direitos, pelo e-mail [PREENCHER: e-mail do controlador]. Você também pode peticionar
          à Autoridade Nacional de Proteção de Dados (ANPD).
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-display text-2xl font-semibold text-foreground">Alterações</h2>
        <p>
          Esta política pode ser atualizada; a versão vigente estará sempre nesta página.
          Veja também os <Link href="/termos" className="text-primary underline underline-offset-4">Termos de Uso</Link>.
        </p>
      </section>
    </article>
  );
}
