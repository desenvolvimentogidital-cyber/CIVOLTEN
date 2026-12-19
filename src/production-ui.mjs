import {e} from './views.mjs';
import {brl} from './calc.mjs';
import {localToday} from './finance.mjs';
import {productionSummary} from './production.mjs';
const n=x=>Number(x).toLocaleString('pt-BR',{maximumFractionDigits:3});
const button=(action,id,label)=>'<button type="button" class="outlined-button" data-action="'+action+'" data-id="'+e(id)+'">'+label+'</button>';
export function productionCard(contract,rows,ledger){
 const p=productionSummary(contract,rows,ledger),unit=e(contract.unit);
 return '<div class="budget-item-totals"><p>Produção aprovada: <b>'+n(p.approved)+' / '+n(contract.quantity)+' '+unit+'</b></p><p>Saldo para medir: '+n(p.remaining)+' '+unit+'</p><p>Aprovado: '+brl(p.due)+' · Pago: '+brl(p.paid)+' · A pagar: <b>'+brl(p.open)+'</b></p></div>'+
 (p.remaining>0?button('production-new',contract.id,'Registrar produção'):'')+
 (p.open>0?'<button type="button" class="outlined-button" data-go="finance">Abrir Financeiro / registrar pagamento</button>':'')+
 p.items.map(x=>'<div class="budget-item"><p>'+e(x.work_date)+' · '+n(x.quantity)+' '+unit+' · '+(x.status==='draft'?'A conferir':x.status==='approved'?'Aprovada':'Rejeitada')+'</p><p>'+e(x.evidence)+'</p>'+
 (x.status==='draft'?button('production-approve',x.id,'Aprovar medição')+button('production-reject',x.id,'Rejeitar'):x.status==='approved'?'<p>Valor: '+brl(Number(x.amount_cents))+' · '+(Number(x.amount_cents)===0?'Sem valor adicional por arredondamento':ledger.some(l=>l.id===x.id&&l.reference==='SUBMED:'+x.id&&l.paidDate)?'Pago':'Em aberto')+'</p>':'<p>Motivo: '+e(x.rejection_reason)+'</p>')+'</div>').join('');
}
const wrap=(title,body,submit)=>'<div class="modal-inner"><div class="modal-heading"><h2>'+title+'</h2><button type="button" class="small-square" data-action="close-modal">×</button></div><form id="production-form"><div class="modal-fields">'+body+'</div><p id="production-error" class="form-error" hidden role="alert"></p><div class="modal-buttons"><button type="button" class="outlined-button" data-action="close-modal">Cancelar</button><button type="submit" class="gold-button">'+submit+'</button></div></form></div>';
export function productionDialog(c,rows){
 const p=productionSummary(c,rows);
 return wrap('Registrar produção','<p>'+e(c.contractor_name)+' · '+e(c.service_description)+' · Saldo '+n(p.remaining)+' '+e(c.unit)+'</p><label class="modal-field"><span>Quantidade executada</span><input name="quantity" type="number" min="0.001" max="'+p.remaining+'" step="0.001" required></label><label class="modal-field"><span>Data da execução</span><input name="workDate" type="date" value="'+localToday()+'" max="'+localToday()+'" required></label><label class="modal-field"><span>Descrição / referência da conferência</span><textarea name="evidence" required maxlength="1000"></textarea></label><p>Não gera despesa até a aprovação.</p>','Salvar medição');
}
export function productionDecisionDialog(r,c,decision){
 return wrap(decision==='approved'?'Aprovar medição':'Rejeitar medição','<p>'+e(c.contractor_name)+' · '+n(r.quantity)+' '+e(c.unit)+'</p>'+(decision==='approved'?'<label class="modal-field"><span>Vencimento da conta a pagar</span><input name="dueDate" type="date" required value="'+localToday()+'"></label><p>Confirme somente após conferir o serviço. O valor será calculado pelo contrato; não movimenta dinheiro.</p>':'<label class="modal-field"><span>Motivo</span><textarea name="reason" required maxlength="500"></textarea></label><p>A rejeição libera a quantidade para nova medição.</p>'),decision==='approved'?'Confirmar aprovação':'Confirmar rejeição');
}
