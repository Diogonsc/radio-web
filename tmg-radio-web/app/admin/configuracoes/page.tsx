'use client';

import ComingSoon from '@/components/admin/ComingSoon';
import { SITE_NAME } from '@/lib/config';

/**
 * Sem API de configurações da estação: nada de salvar só no navegador
 * fingindo persistência (FE-06). O painel é a fonte da verdade.
 */
export default function SettingsPage() {
  return (
    <ComingSoon
      title="Configurações"
      subtitle="Preferências e perfil público da estação."
      description={`Nome atual da estação (configuração do site): ${SITE_NAME}. Editar nome, slogan e contato pelo painel ainda não está disponível — não há API para persistir essas informações, então nenhum campo editável é exibido para não descartar alterações em silêncio.`}
    />
  );
}
