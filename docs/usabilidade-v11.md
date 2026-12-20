# CIVOLTEN 1.1 — simplificação de uso
Base estável: 1.0, commit 4c518f3f2470cbce94a550cee2d6ef61f7f2104a. Desenvolvimento separado em feature/usabilidade-v11; não compilar APK intermediário.

## Primeiro bloco
- Início essencial com caixa do mês, obrigações abertas e obras próprias em execução; nenhum número ilustrativo. Não tratar caixa como saldo bancário.
- Cinco destinos principais, menus setoriais, modo Essencial padrão/Completo com preferência local por conta, ferramentas antigas disponíveis em Mais → Todas as ferramentas.
- Financeiro separado em receitas, despesas e agenda; resumo gerencial preservado. Orçamentos com menos atalhos no essencial.
- Nenhuma migração ou alteração de regras de negócio; mesma assinatura/pacote; Android 18/1.1.

## Restante
- Separar detalhes de obra, incluindo terceirizadas, e formulários extensos em telas/abas por tarefa.
- Revisar caminhos de retorno, legibilidade e consistência dos temas; adaptar e executar testes de navegador (roteiro antigo assume quatro atalhos).
- Validação consolidada e homologação no aparelho antes de promover 1.1. Não excluir recursos nem contratar serviços pagos.

## Segundo bloco
- Obras próprias: resumo, serviços, produção, materiais, medições, equipe/horas, financeiro e documentos em seções selecionáveis.
- Obras terceirizadas: lista de obras e detalhes individuais; produção, materiais e contas separadas.
- Orçamentos: dados, serviços, condições, cronograma, preço e documentos. Campos mantidos no mesmo formulário; rascunho preservado ao trocar seções, sem alterações nas regras de preço e aceite.
- Tema e indicação de seleção ajustados. Próxima validação inclui navegador local com backend simulado; não substitui homologação Android.

## Terceiro bloco
Primeira validação das seções: 244 aprovados e 1 falha em teste legado que esperava o botão de aceite na lista. Teste atualizado para exigir a lista simplificada e conferir o aceite e a quitação dentro da obra selecionada, mantendo escape HTML. Ajustados retorno da lista de obras, legibilidade, toque e teste de largura 320/360/412 px. A versão instalada permanece 1.0; validação consolidada deve passar antes da promoção Android.
