# Empreitadas por produção — 18/12/2026
Incremento 1: Mais → Empreitadas por produção. Simulação independente da folha, custo unitário, equipes, produtividade, quantidade de obra opcional, despesas, imposto, margem, preço-alvo, piso, preço negociado e alerta de prejuízo. Valores iniciais ilustrativos, não persistidos. Cenário: 946 m² a R$ 62,50, custo R$ 40/m², imposto 6%, resultado R$ 17.737,50 antes de outras despesas.
## Pendências antes de liberar operação completa
1. Integrar modo de execução por item ao orçamento persistido, preservando snapshots antigos.
2. Cadastro persistente de empreiteiros e alocação de equipes por obra.
3. Contratos de subempreitada com escopo, unidade, preço congelado e evidência de aceite.
4. Medição da equipe separada da medição comercial; aprovação e contas a pagar idempotentes, com RLS e controle de concorrência.
5. Conclusão por quantidades sem exigência de HH em empreitada; preservar horas para equipe própria. Modelo híbrido sem dupla contagem.
6. Comparar previsto, medido, faturado, recebido, devido e pago por obra/equipe.
7. Homologação em ambiente isolado, Android e duas contas.
Não registrar custo terceirizado como material nem simular funcionários para contornar regra anterior. Nenhuma migração ou publicação de produção neste incremento.
