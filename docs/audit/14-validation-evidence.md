# 14 — Evidências e resultados das verificações

> Auditoria realizada em 2026-12-13 sobre o commit `1dc9179` (único commit do repositório). Nenhum código foi alterado; apenas esta documentação foi criada. Segredos encontrados são citados somente por localização/tipo, nunca por valor.

## Método
Leitura integral do código dos dois projetos (api/src: 42 arquivos; web: app/components/hooks/lib/types/configs), schema/migration/seed do Prisma, Dockerfile/compose/nginx/workflow, `package.json` e lockfiles. Conclusões fundamentadas em `arquivo:linha` nos documentos de domínio. Fatos, hipóteses e não-validados estão diferenciados; estimativas de banda são hipóteses explícitas, não teste de carga.

## Comandos executados (somente leitura)
| Comando | Resultado |
|---|---|
| `git log --oneline -5` | 1 commit: `1dc9179` |
| `git ls-files \| wc -l` | 143 arquivos (60 api, 83 web) |
| `wc -l` TS/TSX (api/src, web app/components/hooks/lib) | ~9.000 linhas |
| `grep -rniE 'todo\|fixme\|mock\|placeholder...'` | Sem TODO/FIXME reais; placeholders só de formulário; mock é estrutural (telas sem API), não comentário |
| `git ls-files \| grep -iE 'spec\|test\|e2e'` | **Nenhum teste** |
| `node --version` / `npm --version` | v24.22.1 / 10.9.4 |
| `npm audit` (api) | **Bloqueado**: registry retornou 403 — sem resultado de CVEs; análise de dependências foi por versões declaradas |
| Verificação de `node_modules` | Ausente nos dois projetos |

## O que NÃO foi executado (e por quê)
- **Build, lint, typecheck, testes:** sem `node_modules`; `npm install` não foi executado para não alterar o ambiente/repositório nesta etapa de auditoria. Logo, **nenhuma funcionalidade é dada como validada em execução** — o teto da matriz é "implementado, mas não validado".
- **Subida de containers/AzuraCast, testes de stream, carga, segurança invasiva:** fora do escopo seguro desta etapa; nenhum serviço externo ou de produção foi acessado, nenhum deploy realizado, nenhuma credencial utilizada.
- **Procedimento para validar depois:** `npm ci && npm run build` nos dois projetos; subir compose em ambiente isolado com secrets próprios; smoke test de login/upload/grade/spot/podcast/player; derrubar e religar o AzuraCast observando reconexão; restore de backup em ambiente limpo.

## Limitações e confiança
Confiança **média-alta** no inventário e nos achados de código (leitura integral); **média** nas notas de prontidão (sem execução); comportamento real do AzuraCast configurado fora do repo (estação, mounts, bitrate, fallback) **não pôde ser validado** porque não está versionado.
