import {icon,e} from './views.mjs';
import {brl} from './calc.mjs';
import {priceBudget} from './budget.mjs';
import {localToday} from './finance.mjs';
import {orderProgress} from './subcontract-orders.mjs';
import {isOrderReceipt,receiptOverviewHtml} from './subcontract-installments.mjs';
import {workMaterialsPanel} from './materials-ui.mjs';
const n=x=>Number(x).toLocaleString('pt-BR',{maximumFractionDigits:3});
const button=(action,id,label)=>'<button type="button" class="outlined-button" data-action="'+action+'" data-id="'+e(id)+'">'+label+'</button>';
export function subcontractOrdersView(budgets,orders,agreements,production,loading=false,error='',ledger=[],links=[],inventory={}){
 const head='<section class="fin-screen company-screen"><div class="page-heading"><button type="button" class="small-square" data-go="more" aria-label="Voltar">'+icon('back',23)+'</button><h1>Ordens de serviço terceirizadas</h1><span class="small-square is-empty"></span></div><button type="button" class="outlined-button" data-action="agreement-refresh"'+(loading?' disabled':'')+'>Atualizar</button>';
 if(loading||error)return head+'<p role="status">'+e(error||'Carregando...')+'</p></section>';
 const rows=budgets.filter(b=>b.demo===false&&b.pricing?.mode==='subcontract'&&b.commercial?.laborOnly===true);
 return head+'<p class="fin-intro">Registre o aceite comercial já obtido, emita a ordem interna, distribua equipes e inicie a obra. Conclusão física não é quitação financeira.</p>'+
 (rows.length?rows.map(b=>{
 let p;try{p=priceBudget(b);}catch(err){return '<article class="budget-item"><h3>'+e(b.project||b.title)+'</h3><p class="form-error">'+e(err.message)+'</p></article>';}
 if(!p)return '';
 const o=orders.find(x=>x.budget_id===b.id),progress=orderProgress(b,agreements,production);
 const receipts=ledger.filter(x=>isOrderReceipt(x,b.id)),manual=links.some(l=>l.budget_id===b.id&&ledger.some(x=>x.id===l.ledger_id&&x.kind==='income'));
 return '<article class="budget-item"><h3>'+e(b.project||b.title)+'</h3><p>'+e(b.customer)+' · '+brl(p.totalSale)+'</p>'+
 (o?'<p><b>'+({issued:'Emitida · aguardando início',in_progress:'Em execução',completed:'Concluída fisicamente',cancelled:'Cancelada'}[o.status]||'Situação desconhecida')+'</b></p><p>Aceite: '+e(o.accepted_on)+' · '+e(o.acceptance_ref)+'</p><p>Prazo: '+e(o.planned_start)+' a '+e(o.planned_end)+'</p>'+
 (o.status==='cancelled'?'<p>Motivo: '+e(o.cancellation_reason)+'</p>':'')+(receipts.length?'<h4>Contas a receber</h4>'+receiptOverviewHtml(receipts)+receipts.sort((a,z)=>a.dueDate.localeCompare(z.dueDate)).map(x=>'<p>'+e(x.title)+' · '+brl(Math.round(Number(x.amount)*100))+' · '+e(x.dueDate)+' · '+(x.paidDate?'Recebida em '+e(x.paidDate):x.dueDate<localToday()?'Atrasada':'Em aberto')+'</p>'+(!x.paidDate?button('mark-paid',x.id,'Registrar recebimento'):'')+button('settlement-reversal',x.id,x.paidDate?'Corrigir baixa / histórico':'Histórico de correções')).join(''):o.status!=='cancelled'?(manual?'<p>Receitas manuais vinculadas: nova cobrança bloqueada.</p>':button('sub-receivable-new',b.id,'Gerar conta integral')+button('sub-installments-new',b.id,'Programar parcelas mensais')):'')+(o.started_at?'<p>Início registrado: '+e(o.started_at.slice(0,10))+'</p>':'')+(o.completed_at?'<p>Conclusão registrada: '+e(o.completed_at.slice(0,10))+'</p>':'')+
 workMaterialsPanel(inventory,b.id,'subcontract',o.status==='in_progress')+
 progress.items.map(i=>'<p>'+e(i.description)+': '+n(i.assigned)+' distribuído / '+n(i.approved)+' aprovado / '+n(i.target)+' '+e(i.unit)+'</p>').join('')+
 (o.status==='issued'?button('sub-order-start',b.id,'Iniciar obra'):o.status==='in_progress'?progress.complete?button('sub-order-finish',b.id,'Concluir obra'):'<p>Conclusão depende da distribuição e aprovação de todos os serviços.</p>':'')+
 (['issued','in_progress'].includes(o.status)&&!agreements.some(a=>a.budget_id===b.id&&!a.cancelled_at)?button('sub-order-cancel',b.id,'Cancelar ordem sem contratos ativos'):'')+'<button type="button" class="outlined-button" data-go="agreements">Contratos e medições</button>':button('sub-order-new',b.id,'Registrar aceite e emitir OS'))+'</article>';
 }).join(''):'<p class="fin-empty">Crie e salve um orçamento terceirizado primeiro.</p>')+
 '<p class="fin-helper">Registro interno do aceite informado pelo gestor, não assinatura eletrônica do cliente. Permite gerar uma conta integral ou programação de parcelas após conferência do gestor. Alterações comerciais exigem revisão formal; cancelamento limitado a ordens sem contratos ativos nem lançamentos vinculados; correções de baixa disponíveis no Financeiro.</p></section>';
}
export function orderDialog(b){
 const today=localToday();
 return '<div class="modal-inner"><div class="modal-heading"><h2>Aceite e ordem de serviço</h2><button type="button" class="small-square" data-action="close-modal">×</button></div><form id="sub-order-form"><p>'+e(b.project||b.title)+' · '+e(b.customer)+'</p><label class="modal-field"><span>Data do aceite real</span><input name="acceptedDate" type="date" value="'+today+'" max="'+today+'" required></label><label class="modal-field"><span>Referência do comprovante (mensagem, contrato ou documento)</span><textarea name="reference" maxlength="500" required></textarea></label><label class="modal-field"><span>Início previsto</span><input name="startDate" type="date" required></label><label class="modal-field"><span>Término previsto</span><input name="endDate" type="date" required></label><label><input type="checkbox" name="confirmed" required> Confirmo que o cliente realmente aceitou a proposta e que guardei o comprovante.</label><p class="fin-helper">A proposta ficará congelada. Não é assinatura digital; a conta a receber é gerada separadamente.</p><p id="order-error" class="form-error" hidden role="alert"></p><div class="modal-buttons"><button type="button" class="outlined-button" data-action="close-modal">Cancelar</button><button type="submit" class="gold-button">Emitir ordem</button></div></form></div>';
}
