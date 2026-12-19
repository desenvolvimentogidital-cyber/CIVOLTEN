import {priceBudget} from './budget.mjs';
import {validDate,localToday} from './finance.mjs';
import {brl} from './calc.mjs';
import {e} from './views.mjs';
export function isOrderReceipt(x,id){return x?.kind==='income'&&(x.reference==='SUBREC:'+id||new RegExp('^SUBPAR:'+String(id).replace(/[.*+?^$(){}|[\]\\]/g,'\\$&')+':[1-9][0-9]*$').test(String(x.reference||'')));}
export function splitCents(total,count){
 if(!Number.isSafeInteger(total)||!Number.isInteger(count)||count<2||count>24||total<count)throw Error('Quantidade de parcelas inválida.');
 const base=Math.floor(total/count),remainder=total%count;
 return Array.from({length:count},(_,i)=>base+(i<remainder?1:0));
}
// Calcula a mesma regra mensal do PostgreSQL: sempre ancorada no primeiro vencimento.
export function installmentSchedule(total,count,firstDue){
 if(!validDate(firstDue))throw Error('Informe um vencimento válido.');
 const amounts=splitCents(total,count);
 const [year,month,day]=firstDue.split('-').map(Number);
 return amounts.map((cents,i)=>{
  const absolute=year*12+month-1+i,y=Math.floor(absolute/12),m=absolute%12+1;
  if(y>9999)throw Error('Vencimento fora do intervalo permitido.');
  const leap=y%4===0&&(y%100!==0||y%400===0);
  const last=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31][m-1];
  const dueDate=String(y).padStart(4,'0')+'-'+String(m).padStart(2,'0')+'-'+String(Math.min(day,last)).padStart(2,'0');
  return {number:i+1,cents,dueDate};
 });
}
export function receiptOverview(rows,today=localToday()){
 const result={total:0,received:0,open:0,overdue:0,paidCount:0,openCount:0,overdueCount:0,nextDue:null};
 for(const row of rows){
  const value=Math.round(Number(row.amount)*100);
  if(!Number.isSafeInteger(value)||value<=0||!validDate(row.dueDate))throw Error('Recebível inválido; revise o Financeiro.');
  result.total+=value;
  if(row.paidDate){result.received+=value;result.paidCount++;continue;}
  result.open+=value;result.openCount++;
  if(row.dueDate<today){result.overdue+=value;result.overdueCount++;}
  if(!result.nextDue||row.dueDate<result.nextDue)result.nextDue=row.dueDate;
 }
 return result;
}
const dateBR=d=>d.slice(8,10)+'/'+d.slice(5,7)+'/'+d.slice(0,4);
export function installmentPreview(form,b,o){
 const target=form.querySelector('[data-installment-preview]'),button=form.querySelector('[type=submit]');
 if(!target||!button)return;
 try{
  const p=priceBudget(b),raw=Object.fromEntries(new FormData(form));
  const plan=installmentInput(b,o,{...raw,confirmed:'on'});
  const rows=installmentSchedule(p.totalSale,plan.count,plan.firstDue);
  target.innerHTML='<p><b>Conferência antes de gerar</b> · '+rows.length+' parcelas · '+brl(p.totalSale)+'</p><div class="fin-entry-list">'+rows.map(r=>'<p>Parcela '+r.number+'/'+rows.length+' · '+dateBR(r.dueDate)+' · <b>'+brl(r.cents)+'</b></p>').join('')+'</div>';
  button.disabled=false;
 }catch(err){target.textContent=String(err.message||err);button.disabled=true;}
}
export function receiptOverviewHtml(rows,today=localToday()){
 try{
  const s=receiptOverview(rows,today);
  return '<div class="budget-item-totals"><p><b>Total programado: '+brl(s.total)+'</b></p><p>Recebido: '+brl(s.received)+' · '+s.paidCount+' baixa(s)</p><p>Em aberto: '+brl(s.open)+' · '+s.openCount+' lançamento(s)</p>'+(s.overdueCount?'<p class="form-error">Atrasado: '+brl(s.overdue)+' · '+s.overdueCount+' lançamento(s)</p>':'')+(s.nextDue?'<p>Vencimento em aberto mais antigo: '+dateBR(s.nextDue)+'</p>':'')+'</div>';
 }catch(err){return '<p class="form-error">'+e(String(err.message||err))+'</p>';}
}
export function installmentInput(b,o,raw){
 const p=priceBudget(b),count=Number(raw.count),date=String(raw.firstDue||'');
 if(!p||p.pricingMode!=='subcontract'||o.budget_id!==b.id||!['issued','in_progress','completed'].includes(o.status)||!validDate(date)||date<o.accepted_on||raw.confirmed!=='on')throw Error('Revise a ordem, vencimento e confirmação.');
 installmentSchedule(p.totalSale,count,date);
 return {userBudget:b.id,count,firstDue:date};
}
export async function registerInstallments(client,owner,row){
 const s=await client.auth.getUser();if(s.error||s.data?.user?.id!==owner)throw Error('Sessão inválida.');
 const {data,error}=await client.rpc('cv_subparcel_create_v1',{p_budget_id:row.userBudget,p_count:row.count,p_first_due:row.firstDue});
 if(error||Number(data)!==row.count)throw Error(error?.message||'Banco não confirmou todas as parcelas.');
}
export function installmentDialog(b,o){
 const p=priceBudget(b);
 return '<div class="modal-inner"><div class="modal-heading"><h2>Programar parcelas mensais</h2><button type="button" data-action="close-modal" class="small-square">×</button></div><form id="sub-receivable-form"><p>'+e(b.project||b.title)+' · Total '+brl(p.totalSale)+'</p><label class="modal-field"><span>Quantidade de parcelas (2–24)</span><input name="count" type="number" min="2" max="24" step="1" value="2" required></label><label class="modal-field"><span>Primeiro vencimento</span><input name="firstDue" type="date" min="'+e(o.accepted_on)+'" value="'+(localToday()<o.accepted_on?e(o.accepted_on):localToday())+'" required></label><div data-installment-preview aria-live="polite"></div><p>Parcelas mensais iguais em centavos, ajustando a diferença de arredondamento nas primeiras parcelas. Nos meses mais curtos, vence no último dia. Sem juros adicionais.</p><label><input type="checkbox" name="confirmed" required> Confirmo o parcelamento acordado pelo cliente, sem cobrança anterior deste contrato, inclusive fora do aplicativo.</label><p>Não envia cobrança nem movimenta dinheiro. Cada baixa é registrada separadamente.</p><p id="receivable-error" class="form-error" hidden role="alert"></p><div class="modal-buttons"><button type="button" class="outlined-button" data-action="close-modal">Voltar</button><button type="submit" class="gold-button">Gerar parcelas</button></div></form></div>';
}
