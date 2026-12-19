import {icon,e} from './views.mjs';
import {brl} from './calc.mjs';
import {projectProfitability} from './profitability.mjs';
const num=x=>Number(x).toLocaleString('pt-BR',{maximumFractionDigits:3});
const metric=(label,value)=>'<div class="fin-kpi"><span>'+e(label)+'</span><strong>'+brl(value)+'</strong></div>';
const line=(label,value)=>'<p>'+e(label)+': <b>'+brl(value)+'</b></p>';
export function profitabilityView(budgets,agreements,production,ledger,loading=false,error=''){
 const header='<section class="fin-screen company-screen"><div class="page-heading"><button type="button" class="small-square" data-go="more" aria-label="Voltar">'+icon('back',23)+'</button><h1>Rentabilidade por obra</h1><span class="small-square is-empty"></span></div><button type="button" class="outlined-button" data-action="agreement-refresh"'+(loading?' disabled':'')+'>Atualizar dados</button>';
 if(loading||error)return header+'<p role="status">'+e(error||'Carregando dados...')+'</p></section>';
 const r=projectProfitability(budgets,agreements,production,ledger),t=r.totals;
 return header+'<p class="fin-intro">Projeção por orçamento, comparando valores negociados, saldo a contratar e despesas aprovadas. Não é lucro realizado: recebimentos comerciais e demais despesas reais ainda não vinculados.</p>'+
 '<h2>Consolidado · propostas com subempreitada registrada</h2><div class="fin-kpi-grid">'+metric('Venda orçada',t.sale)+metric('Resultado projetado',t.forecast)+metric('Equipes contratadas',t.contracted)+metric('Produção aprovada (R$)',t.approvedCost)+metric('Pago às equipes',t.paid)+metric('A pagar às equipes',t.open)+'</div>'+
 '<p class="fin-helper">Inclui '+r.committed.length+' proposta(s) com contrato de equipe, não equivale a faturamento confirmado. Propostas sem equipe estão fora dos totais.</p>'+
 (r.warnings.length?'<p class="form-error" role="alert">Totais parciais. '+r.warnings.map(w=>e(w.label+': '+w.reason)).join(' · ')+'</p>':'')+
 (r.projects.length?r.projects.map(p=>'<article class="budget-item"><h3>'+e(p.project)+'</h3><p>'+e(p.customer)+' · '+(p.contracts?'Com subempreitada registrada':'Proposta sem subempreitada')+'</p>'+
 line('Venda orçada',p.sale)+line('Tributos estimados',p.tax)+line('Custo de equipes orçado',p.plannedCrew)+line('Valor negociado',p.contracted)+line('Saldo a contratar estimado',p.unassignedEstimate)+line('Outras despesas previstas',p.otherExpenses)+line('Resultado projetado inicial',p.originalForecast)+line('Resultado projetado atualizado',p.forecast)+'<p>Margem projetada: '+num(p.margin)+'%</p>'+
 line('Produção aprovada',p.approvedCost)+line('Pagamentos registrados',p.paid)+line('Saldo a pagar',p.open)+
 (p.forecast<0?'<p class="form-error">Atenção: previsão de prejuízo.</p>':p.forecast<p.originalForecast?'<p class="cost-pending-note">Atenção: margem projetada caiu.</p>':'')+
 p.items.map(i=>'<div class="budget-item-totals"><p><b>'+e(i.description)+'</b></p><p>Distribuído: '+num(i.assigned)+' / '+num(i.target)+' '+e(i.unit)+' · aprovado: '+num(i.approved)+' '+e(i.unit)+'</p>'+line('Custo previsto atualizado',i.expectedCrew)+'</div>').join('')+
 '</article>').join(''):'<p class="fin-empty">Nenhum orçamento de empreitada válido.</p>')+
 '<p class="fin-helper">Sem dupla contagem: custo projetado = valor contratado + estimativa da parte ainda não distribuída. Pagamentos não são somados novamente ao custo. Impostos e outras despesas continuam estimados; resultado real exige receitas e despesas identificadas por obra.</p></section>';
}
