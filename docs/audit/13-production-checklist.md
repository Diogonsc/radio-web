# 13 — Checklist de lançamento

> Auditoria realizada em 2026-12-13 sobre o commit `1dc9179` (único commit do repositório). Nenhum código foi alterado; apenas esta documentação foi criada. Segredos encontrados são citados somente por localização/tipo, nunca por valor.

Todos os itens da seção "Obrigatório" precisam estar marcados para mudar o parecer de NO-GO.

## Obrigatório (bloqueadores)
- [ ] Nenhuma senha padrão/fallback no repo, seed ou compose (SEC-01/SEC-02)
- [ ] Portas de Postgres/API/painel AzuraCast fechadas ao público; só 80/443 (INF-02)
- [ ] HTTPS válido no site, API e stream, com renovação automática (INF-03)
- [ ] Deploy reproduzível de web + API a partir da raiz do repo, com rollback (INF-01/INF-06)
- [ ] Grade e spots veiculam de fato via AzuraCast (ST-01) — ou escopo reduzido explicitamente sem prometer automação
- [ ] Áudio de podcast servido e RSS válido (ST-02)
- [ ] Player global, com reconexão e retry (FE-02/FE-03)
- [ ] Nenhuma tela simulada acessível (cadastro, analytics, assinatura) (FE-01/FE-05)
- [ ] Upload seguro com limites e validação real de tipo (SEC-03/SEC-04)
- [ ] Rate limit no login; logout/revogação funcionais (SEC-05/SEC-06)
- [ ] Backup automatizado com restore testado (INF-04)
- [ ] Healthcheck + alerta de stream fora do ar (INF-05)
- [ ] Termos de uso e política de privacidade publicados; LGPD endereçada (LEG-01)
- [ ] Situação ECAD/licenciamento musical definida com validação jurídica (LEG-02)
- [ ] Testes dos fluxos críticos rodando no CI (QA-01)

## Recomendado antes de divulgar/vender
- [ ] Métricas reais de audiência no painel (ST-08)
- [ ] Configuração da estação AzuraCast versionada/documentada (mounts, bitrate, fallback anti-silêncio)
- [ ] Teste de estabilidade de 72h e plano de contingência de silêncio
- [ ] Estimativa de banda contratada compatível com audiência alvo (ver `06-streaming-review.md`)
- [ ] README de operação (subir, atualizar, restaurar, trocar senhas)

## Pós-lançamento
- [ ] Media Session, PWA completa, SEO, acessibilidade, paginação, CDN/HLS conforme crescimento
