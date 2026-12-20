# CIVOLTEN 1.2 — Premium
Base estável: 1.1 (952d41769a6f347ef8fc5ba3686fb3a02f09b36c). Referência: segundo conceito visual aprovado, com fundo azul-marinho/preto, cartões em camadas e dourado metálico. 

## Implementação
- Estilos premium independentes em src/premium.css, anexados à folha de estilos existente durante o build e restritos a @media screen para preservar impressão.
- Cabeçalho compacto, logo original preservado, ícones, navegação inferior, login, cartões, formulários, modais, financeiro e listas revisados.
- Início reorganizado com valores reais e atalhos existentes; barra de avanço físico em obras calculada a partir dos registros existentes; nenhuma foto ou série financeira fictícia.
- Sem login Google/telefone, fotos de capa genéricas, novos backups ou funções apenas ilustradas no conceito. Nenhuma alteração em regras de negócio, SQL, autenticação, PDF, pacote ou chave de assinatura.
- Código Android 19 / versão 1.2. Branch isolada, sem promoção antes dos testes. Tema de cores existente preservado; modo claro não faz parte do segundo conceito aprovado e deverá ser validado separadamente caso solicitado.

## Validação
- Suite automatizada existente, banco descartável, navegador simulado com capturas de tela, larguras 320/360/412px.
- Comparação visual e homologação física ainda pendentes. A referência é uma composição gerada, não especificação pixel a pixel; ajustes respeitam tamanhos de tela e dados existentes.

## Revisão visual 2
Capturas reais da execução 50624958905 (login, início, módulos, contas a receber e orçamento) inspecionadas. Identificado sino duplicado e modo de utilização antes dos módulos; revisão centraliza os avisos no cabeçalho com contagem combinada, prioriza módulos e disponibiliza relatórios diretamente. Logo original mantido, sem valores/fotos decorativos inventados. Capturas novas sem toast inicial, teste de regressão do sino. A comparação visual não é identidade pixel a pixel com o pôster gerado; detalhes de impressão e regras de negócio continuam fora da mudança.
