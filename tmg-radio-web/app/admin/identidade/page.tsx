'use client';

import ComingSoon from '@/components/admin/ComingSoon';

/** Sem API de identidade: não fingir edição que não persiste (FE-05/FE-06). */
export default function BrandingPage() {
  return (
    <ComingSoon
      title="Identidade visual"
      subtitle="Personalização da aparência da rádio."
      description="Logo, cores e descrição pública ainda não têm armazenamento no painel (a fonte da verdade). Para não descartar edições em silêncio, a edição fica indisponível até existir API para persistir a identidade."
    />
  );
}
