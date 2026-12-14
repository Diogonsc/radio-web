'use client';

import ComingSoon from '@/components/admin/ComingSoon';

/**
 * Assinatura/pagamento fora do lançamento (rádio única): nenhuma tela de
 * planos/cobrança no fluxo; rota mantida só com aviso honesto, sem links
 * de entrada no menu.
 */
export default function SubscriptionPage() {
  return (
    <ComingSoon
      title="Assinatura"
      subtitle="Fora do escopo do lançamento."
      description="A TMG Rádio é uma estação única e não vende planos ou assinaturas neste momento. Não há cobrança, método de pagamento ou upgrade a gerenciar aqui."
    />
  );
}
