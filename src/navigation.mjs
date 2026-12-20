// Organização de navegação, sem alterações de permissão ou de dados.
export const defaultMode='essential';
export function displayMode(value){return value==='complete'?'complete':'essential';}
export function modeKey(owner){return 'civolten:interface:v11:'+String(owner||'');}
export function readMode(storage,owner){if(!owner)return defaultMode;try{return displayMode(storage.getItem(modeKey(owner)));}catch{return defaultMode;}}
export function writeMode(storage,owner,mode){const next=displayMode(mode);if(owner){try{storage.setItem(modeKey(owner),next);}catch{}}return next;}
export const navItems=[['home','Início','home'],['budgets','Orçamentos','clipboard'],['work-hub','Obras','hardhat'],['finance-hub','Financeiro','coins'],['more','Mais','more']];
export const sectors={
 commercial:{title:'Comercial',description:'Clientes e propostas em um só lugar.',icon:'clipboard',basic:[['clients','Clientes','users','Cadastros e contatos'],['budgets','Orçamentos','clipboard','Criar e consultar propostas'],['inbox','Respostas dos clientes','mail','Aceites e recusas'],['site-leads','Solicitações do site','mail','Pedidos de orçamento']],advanced:[['catalog','Catálogo de serviços','file','Composições e preços']]},
 'work-hub':{title:'Obras',description:'Acompanhe os serviços e a execução.',icon:'hardhat',basic:[['works','Minhas obras','building','Ordens de serviço e execução'],['sub-orders','Obras terceirizadas','hardhat','Execução por empreitada'],['materials','Materiais e estoque','briefcase','Entradas, saídas e devoluções']],advanced:[['agreements','Contratos de equipe','file','Contratos e medições terceirizadas'],['contractors','Equipes terceirizadas','users','Prestadores e equipes'],['subcontracts','Precificação por empreitada','coins','Parâmetros de produção']]},
 'finance-hub':{title:'Financeiro',description:'Controle do dinheiro, separado por tarefa.',icon:'coins',basic:[['finance-income','Contas a receber','arrowup','Receitas e recebimentos'],['finance-expense','Contas a pagar','coins','Despesas e pagamentos'],['finance-agenda','Agenda de vencimentos','calendar','Contas em aberto']],advanced:[['finance','Resumo financeiro','chart','Visão consolidada e lançamentos'],['profitability','Rentabilidade por obra','chart','Custos, margem e caixa vinculado'],['reports','Relatórios','file','Resultados por período'],['nfse','Rascunhos fiscais','file','Sem emissão oficial de NFS-e']]},
 admin:{title:'Administrativo',description:'Pessoas e estrutura da empresa.',icon:'building',basic:[['team','Funcionários','users','Equipe e cadastros'],['contractors','Equipes terceirizadas','users','Prestadores de serviço']],advanced:[['materials','Estoque e fornecedores','briefcase','Cadastros e movimentações'],['agreements','Contratos de subempreitada','file','Acordos registrados']]},
 settings:{title:'Configurações',description:'Ajuste a interface e os parâmetros da empresa.',icon:'settings',basic:[['company','Empresa e precificação','building','Dados, margem e impostos'],['costs','Custos da empresa','coins','Fixos e variáveis'],['appearance','Aparência','settings','Cores do aplicativo']],advanced:[['subcontracts','Empreitada por produção','coins','Parâmetros de contratação']]}
};
export function activeNav(view){
 if(['budget-edit','budgets','catalog'].includes(view))return 'budgets';
 if(['work-hub','works','work-detail','field-progress','sub-orders','agreements','materials'].includes(view))return 'work-hub';
 if(['finance-hub','finance','finance-income','finance-expense','finance-agenda','reports','profitability','nfse'].includes(view))return 'finance-hub';
 return view==='home'?'home':'more';
}
export const newRoutes=['commercial','work-hub','finance-hub','admin','settings','tools-all','finance-income','finance-expense','finance-agenda'];
