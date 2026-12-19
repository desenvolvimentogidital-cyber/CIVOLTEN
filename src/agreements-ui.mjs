import {icon,e} from './views.mjs';
import {brl} from './calc.mjs';
import {agreementCents} from './agreements.mjs';
import {productionCard} from './production-ui.mjs';
const n=x=>Number(x).toLocaleString('pt-BR',{maximumFractionDigits:3});
const field=(label,name,attrs='')=>'<label class="modal-field"><span>'+e(label)+'</span><input name="'+name+'" '+attrs+'></label>';
export function agreementsView(rows,loading=false,err='',production=[],ledger=[],orders=[]){
 const total=rows.filter(r=>!r.cancelled_at).reduce((s,r)=>s+Number(r.total_cents),0);
 return '<section class="fin-screen company-screen"><div class="page-heading"><button type="button" data-go="more" class="small-square" aria-label="Voltar">'+icon('back',23)+'</button><h1>Subempreitadas</h1><span class="small-square is-empty"></span></div>'+
 '<p class="fin-intro">Registre contratos negociados com equipes após emitir a ordem de serviço. O registro é interno e não constitui assinatura eletrônica.</p>'+
 '<div class="fin-kpi-grid"><div class="fin-kpi"><span>Contratos registrados</span><strong>'+rows.length+'</strong></div><div class="fin-kpi"><span>Valor contratado ativo</span><strong>'+brl(total)+'</strong></div></div>'+
 '<button type="button" class="outlined-button" data-go="sub-orders">Aceites e ordens de serviço</button>'+
 '<button type="button" class="gold-button" data-action="agreement-new"'+(loading||err?' disabled':'')+'>Registrar subempreitada</button>'+
 '<button type="button" class="outlined-button" data-action="agreement-refresh"'+(loading?' disabled':'')+'>Atualizar</button>'+
 (loading?'<p>Carregando contratos...</p>':err?'<p class="form-error" role="alert">'+e(err)+'</p>':rows.length?rows.map(r=>'<article class="budget-item"><h3>'+e(r.project)+' · '+e(r.contractor_name)+'</h3><p>'+e(r.service_description)+'</p><p>'+n(r.quantity)+' '+e(r.unit)+' × '+brl(Math.round(Number(r.unit_rate)*100))+' = '+brl(Number(r.total_cents))+'</p><p>Período: '+e(r.start_on)+' a '+e(r.end_on)+'</p><p>Aceite: '+e(r.acceptance_ref)+'</p><p>'+e(r.scope)+'</p>'+(r.cancelled_at?'<p><b>Cancelado</b> · '+e(r.cancellation_reason)+'</p>':orders.some(o=>o.budget_id===r.budget_id&&o.status==='in_progress')?productionCard(r,production,ledger):'<p class="fin-helper">Inicie a ordem de serviço para registrar ou aprovar produção. '+(orders.some(o=>o.budget_id===r.budget_id&&o.status==='completed')?'Obra concluída.':'')+'</p>')+(!r.cancelled_at&&orders.some(o=>o.budget_id===r.budget_id&&['issued','in_progress'].includes(o.status))&&!production.some(x=>x.contract_id===r.id&&x.status!=='rejected')?'<button type="button" class="outlined-button" data-action="sub-contract-cancel" data-id="'+e(r.id)+'">Cancelar subempreitada sem produção</button>':'')+'</article>').join(''):'<p class="fin-empty">Nenhuma subempreitada registrada.</p>')+
 '<p class="fin-helper">Valores e escopo ficam congelados. Medições aprovadas geram contas a pagar; a baixa confirma pagamento já efetuado. Cancelamento somente sem medições aprovadas ou pendentes, após acordo real. Não apaga histórico. Use somente registros de teste até homologação. Contratos não representam disponibilidade da equipe.</p></section>';
}
export function agreementDialog(items,teams){
 return '<div class="modal-inner"><div class="modal-heading"><h2>Registrar subempreitada</h2><button type="button" class="small-square" data-action="close-modal">×</button></div>'+
 '<form id="agreement-form"><div class="modal-fields"><label class="modal-field"><span>Obra / serviço do orçamento salvo</span><select name="itemKey" required><option value="">Selecione</option>'+
 items.map(x=>'<option value="'+e(x.key)+'">'+e(x.project+' · '+x.description+' · saldo '+n(x.remaining)+' '+x.unit)+'</option>').join('')+'</select></label>'+
 '<label class="modal-field"><span>Equipe ativa</span><select name="teamId" required><option value="">Selecione</option>'+teams.map(t=>'<option value="'+e(t.id)+'">'+e(t.name+' · '+t.unit)+'</option>').join('')+'</select></label>'+
 field('Quantidade contratada','quantity','type="number" min="0.001" max="100000" step="0.001" required')+
 field('Preço negociado por unidade (R$)','rate','type="number" min="0.01" max="999999999" step="0.01" required')+
 field('Início previsto','start','type="date" required')+field('Término previsto','end','type="date" required')+
 field('Referência do aceite real da equipe','acceptance','maxlength="240" required')+
 '<label class="modal-field"><span>Escopo, condições e responsabilidades acordadas</span><textarea name="scope" maxlength="1000" required></textarea></label></div>'+
 '<div id="agreement-preview" aria-live="polite"></div><p class="fin-helper">O registro congela a proposta e reserva a quantidade. Não poderá ser excluído ou editado nesta versão. Não gera pagamento antes da medição aprovada. Use dados de teste.</p>'+
 '<p id="agreement-error" class="form-error" hidden role="alert"></p><div class="modal-buttons"><button type="button" class="outlined-button" data-action="close-modal">Cancelar</button><button type="submit" class="gold-button">Registrar contrato</button></div></form></div>';
}
export function agreementPreview(form,editor){
 if(editor?.kind!=='agreement')return;
 const box=form.querySelector('#agreement-preview');if(!box)return;
 const f=Object.fromEntries(new FormData(form)),item=editor.items.find(x=>x.key===f.itemKey),team=editor.teams.find(x=>x.id===f.teamId);
 let msg=item?'Saldo: '+n(item.remaining)+' '+item.unit+' · custo orçado por unidade '+brl(Math.round(Number(item.plannedRate)*100)):'Selecione o serviço.';
 if(item&&team&&item.unit!==team.unit)msg+=' · Unidades incompatíveis.';
 try{msg+=' · Total negociado: '+brl(agreementCents(f.quantity,f.rate));}catch{}
 if(item&&Number(f.rate)>Number(item.plannedRate))msg+=' · Atenção: custo negociado acima da previsão.';
 box.textContent=msg;
}
