import {calculateSubcontract} from './subcontract.mjs';
import {brl} from './calc.mjs';
import {icon,e} from './views.mjs';
const field=(label,name,value,step='0.01',extra='')=>'<label class="modal-field"><span>'+e(label)+'</span><input name="'+name+'" type="number" min="0" step="'+step+'" inputmode="decimal" value="'+e(value)+'" '+extra+'></label>';
const metric=(label,value)=>'<div class="fin-kpi"><span>'+e(label)+'</span><strong>'+e(value)+'</strong></div>';
const n=v=>v.toLocaleString('pt-BR',{maximumFractionDigits:3});
const row=(label,value)=>'<div><span>'+e(label)+'</span><b>'+e(brl(value))+'</b></div>';
export function subcontractResult(fields){
 try{
  const r=calculateSubcontract(fields);
  return '<div class="fin-kpi-grid">'+metric('Produção mensal prevista',n(r.projected)+' un.')+
   metric('Quantidade precificada',n(r.quantity)+' un.')+metric('Preço sugerido por unidade',brl(r.suggested))+
   metric('Preço mínimo sem prejuízo estimado',brl(r.breakEven))+'</div>'+
   '<div class="pricing-quote"><h3>Resultado da simulação</h3><strong>'+e(brl(r.profit))+'</strong>'+
   '<div class="fin-report-lines">'+row('Preço aplicado por unidade',r.unitSelling)+row('Faturamento',r.sales)+row('Equipe terceirizada',r.crew)+
   row('Tributos estimados',r.taxes)+row('Margem de contribuição',r.contribution)+
   row('Outras despesas deste período/contrato',r.extras)+row('Resultado estimado',r.profit)+'</div>'+
   '<p class="fin-helper">Margem estimada: '+e(r.effectiveMargin.toFixed(2).replace('.',','))+'% da venda.</p>'+
   (r.loss?'<p class="form-error" role="alert">Preço negociado abaixo do custo total: prejuízo estimado.</p>':
    r.belowTarget?'<p class="cost-pending-note" role="status">O preço aplicado não atinge a margem desejada.</p>':'')+'</div>';
 }catch(err){return '<p class="form-error" role="status">'+e(err.message)+'</p>';}
}
export function subcontractView(company){
 const defaults={teamRate:'40',teams:'2',days:'22',daily:'21.5',quantity:'',extras:'0',tax:company?.reviewed?String(company.taxPct):'6',margin:company?.reviewed?String(company.marginPct):'30',offered:''};
 return '<section class="fin-screen company-screen"><div class="page-heading"><button type="button" class="small-square" data-go="more" aria-label="Voltar">'+icon('back',23)+'</button><h1>Empreitadas</h1><span class="small-square is-empty"></span></div>'+
 '<p class="fin-intro">Formação de preço por produção terceirizada, independente dos custos da equipe própria. Use a mesma unidade para custo, quantidade e venda (m², m, unidade etc.).</p>'+
 '<p class="fin-helper">Valores iniciais ilustrativos; impostos e margem usam a configuração revisada da empresa quando disponível. Revise todos os campos antes de negociar. Nenhum valor é gravado ou vira contrato nesta tela.</p>'+
 '<form id="subcontract-form" class="company-form"><h2>Equipe e produtividade</h2>'+
 field('Custo contratado da equipe por unidade (R$)','teamRate',defaults.teamRate)+field('Equipes terceirizadas','teams',defaults.teams,'1','max="100"')+
 field('Dias produtivos por mês','days',defaults.days,'1','max="31"')+field('Produção por equipe / dia','daily',defaults.daily,'0.001')+
 field('Quantidade específica da obra (opcional)','quantity','','0.001','placeholder="Vazio = produção mensal"')+
 '<h2>Margem e custos da empresa</h2>'+field('Outras despesas totais da obra ou do mês (R$)','extras',defaults.extras)+
 field('Alíquota efetiva estimada (%)','tax',defaults.tax,'0.01','max="80"')+field('Margem sobre venda (%)','margin',defaults.margin,'0.01','max="80"')+
 field('Preço negociado por unidade (opcional)','offered','','0.01','placeholder="Vazio = preço sugerido"')+
 '<button class="gold-button" type="submit">Calcular empreitada</button></form>'+
 '<div id="subcontract-result" aria-live="polite">'+subcontractResult(defaults)+'</div>'+
 '<p class="fin-helper">Não inclua salários da equipe própria quando não existirem. Inclua apenas despesas reais aplicáveis, como fiscalização, transporte e administração. Resultado estimado não representa dinheiro recebido nem imposto apurado.</p></section>';
}
export function refreshSubcontract(root){
 const form=root.querySelector('#subcontract-form'),result=root.querySelector('#subcontract-result');
 if(form&&result)result.innerHTML=subcontractResult(Object.fromEntries(new FormData(form)));
}
