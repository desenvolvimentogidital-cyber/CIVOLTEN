// CIVOLTEN: todos os cadastros são isolados por auth.uid() via RLS no Supabase.
// Este módulo não usa chave de administrador nem ignora políticas do banco.
import {fresh} from './calc.mjs';
import {payrollConfig} from './payroll.mjs';
import {companyConfig} from './pricing.mjs';
export const TABLES={
 fixed:'cv_fixed_costs_v1',
 variable:'cv_variable_costs_v1',
 employees:'cv_employees_v1',
 ledger:'cv_financial_entries_v1',
 budgets:'cv_budget_drafts_v1',
 catalog:'cv_service_catalog_v1',
 works:'cv_work_orders_v1',
 workLogs:'cv_work_logs_v1',
 measurements:'cv_measurements_v1',
 invites:'cv_proposal_invites_v1',
 reads:'cv_proposal_receipt_reads_v1',
 fieldProgress:'cv_field_progress_v1',
 materials:'cv_materials_v1',suppliers:'cv_suppliers_v1',materialMovements:'cv_material_movements_v1'
};
const normalize=(k,row)=>{
 if(k==='materials')return {id:row.id,name:row.name,category:row.category||'',unit:row.unit,minStock:Number(row.min_stock||0),stock:Number(row.stock||0),averageCost:Number(row.average_cost||0),active:row.active!==false,createdAt:row.created_at};
 if(k==='suppliers')return {id:row.id,name:row.name,document:row.document||'',phone:row.phone||'',email:row.email||'',notes:row.notes||'',createdAt:row.created_at};
 if(k==='materialMovements')return {id:row.id,materialId:row.material_id,supplierId:row.supplier_id||null,type:row.movement_type,quantity:Number(row.quantity),unitCost:row.unit_cost===null?null:Number(row.unit_cost),workOrderId:row.work_order_id||null,workOrderKind:row.work_order_kind||null,workCostTotal:row.work_cost_total==null?null:String(row.work_cost_total),reference:row.reference||'',notes:row.notes||'',createdAt:row.created_at};
 if(k==='fieldProgress')return {id:row.id,workOrderId:row.work_order_id,itemId:row.item_id,
  status:row.status,executedQuantity:Number(row.executed_quantity),
  employeeId:row.employee_id||null,observedOn:row.observed_on,
  notes:row.notes||'',photoPaths:row.photo_paths||[],
  updatedAt:row.updated_at,createdAt:row.created_at};
 if(k==='reads')return {id:row.id,inviteId:row.invite_id,seenAt:row.seen_at};
 if(k==='invites')return {id:row.id,budgetId:row.budget_id||row.budget_snapshot?.id||null,token:row.token,
  budgetSnapshot:row.budget_snapshot,totalCents:Number(row.total_cents),
  validUntil:row.valid_until,status:row.status,
  respondentName:row.respondent_name||'',respondentEmail:row.respondent_email||'',
  declineReason:row.decline_reason||'',respondedAt:row.responded_at||null,
  createdAt:row.created_at};
 if(k==='works')return {id:row.id,budgetId:row.budget_id||row.budget_snapshot?.id||null,customer:row.customer,
  project:row.project,contractRef:row.contract_ref,acceptanceRef:row.acceptance_ref,
  budgetSnapshot:row.budget_snapshot,pricedRows:row.priced_rows,
  contractValue:Number(row.contract_value),status:row.status,
  approvedOn:row.approved_on,startOn:row.start_on,finishOn:row.finish_on,
  createdAt:row.created_at};
 if(k==='workLogs')return {id:row.id,workOrderId:row.work_order_id,
  employeeId:row.employee_id,itemId:row.item_id,workDate:row.work_date,
  hours:Number(row.hours),qualificationConfirmed:row.qualification_confirmed,
  notes:row.notes||'',createdAt:row.created_at};
 if(k==='measurements')return {id:row.id,workOrderId:row.work_order_id,
  itemId:row.item_id,measuredOn:row.measured_on,quantity:Number(row.quantity),
  amount:Number(row.amount),status:row.status,approvedAt:row.approved_at,
  notes:row.notes||'',createdAt:row.created_at};
 if(k==='catalog')return {id:row.id,code:row.code,category:row.category,
  description:row.description,unit:row.unit,source:row.source,
  roles:Array.isArray(row.roles)?row.roles:[],directCost:row.direct_cost===null?null:Number(row.direct_cost),
  sinapiCode:row.sinapi_code||'',referenceMonth:row.reference_month||''};
 if(k==='fixed')return {id:row.id,name:row.name,category:row.category||'',
  amount:Number(row.amount),frequency:row.frequency};
 if(k==='variable')return {id:row.id,name:row.name,category:row.category||'',
  unit:row.unit,unitCost:Number(row.unit_cost),
  monthQty:row.month_qty===null?null:Number(row.month_qty)};
 if(k==='budgets')return {id:row.id,title:row.title,customer:row.customer,
  customerRef:row.customer_ref||null,
  project:row.project||'',location:row.location||'',notes:row.notes||'',
  expiresOn:row.expires_on||null,items:row.items||[],pricing:row.pricing||null,
  commercial:row.commercial||{},
  status:'draft',demo:row.demo!==false,createdAt:row.created_at||null};
 if(k==='ledger')return {id:row.id,kind:row.kind,title:row.title,
  party:row.party||'',project:row.project||'',category:row.category||'',
  amount:Number(row.amount),dueDate:row.due_date,paidDate:row.paid_date,
  reference:row.reference||'',notes:row.notes||''};
 return {id:row.id,name:row.name,role:row.role,contractType:row.contract_type,
  active:row.active,salary:row.salary===null?null:Number(row.salary),
  hours:row.hours===null?null:Number(row.hours),
  fgtsPct:row.fgts_pct===null?null:Number(row.fgts_pct),
  employerPct:row.employer_pct===null?null:Number(row.employer_pct),
  benefits:Number(row.benefits||0),extras:Number(row.extras||0),
  rate:row.rate===null?null:Number(row.rate),rateUnit:row.rate_unit,
  quantity:row.quantity===null?null:Number(row.quantity)};
};
const payload=(k,item,userId)=>{
 if(k==='materials')return {id:item.id,user_id:userId,name:item.name,category:item.category||'',unit:item.unit||'un',min_stock:item.minStock||0,active:item.active!==false,updated_at:new Date().toISOString()};
 if(k==='suppliers')return {id:item.id,user_id:userId,name:item.name,document:item.document||'',phone:item.phone||'',email:item.email||'',notes:item.notes||'',updated_at:new Date().toISOString()};
 if(k==='materialMovements')throw Error('Movimentações devem ser registradas pela operação atômica de estoque.');
 if(k==='reads')throw Error('Marcações de leitura só podem ser criadas pelo fluxo de resposta.');
 if(k==='fieldProgress')return {id:item.id,user_id:userId,work_order_id:item.workOrderId,
  item_id:item.itemId,status:item.status,executed_quantity:item.executedQuantity,
  employee_id:item.employeeId||null,observed_on:item.observedOn,
  notes:item.notes||'',photo_paths:item.photoPaths||[]};
 const base={id:item.id,user_id:userId,updated_at:new Date().toISOString()};
 if(k==='invites')return {...base,budget_id:item.budgetId,token:item.token,
  budget_snapshot:item.budgetSnapshot,total_cents:item.totalCents,
  valid_until:item.validUntil,status:'pending'};
 if(k==='works')return {...base,budget_id:item.budgetId,customer:item.customer,
  project:item.project,contract_ref:item.contractRef,acceptance_ref:item.acceptanceRef,
  budget_snapshot:item.budgetSnapshot,priced_rows:item.pricedRows,
  contract_value:item.contractValue,status:item.status,approved_on:item.approvedOn,
  start_on:item.startOn||null,finish_on:item.finishOn||null};
 if(k==='workLogs')return {...base,work_order_id:item.workOrderId,
  item_id:item.itemId,employee_id:item.employeeId,work_date:item.workDate,
  hours:item.hours,qualification_confirmed:item.qualificationConfirmed===true,
  notes:item.notes||''};
 if(k==='measurements')return {...base,work_order_id:item.workOrderId,
  item_id:item.itemId,measured_on:item.measuredOn,
  quantity:item.quantity,amount:item.amount,status:item.status,
  approved_at:item.approvedAt||null,notes:item.notes||''};
 if(k==='catalog')return {...base,code:item.code,category:item.category,
  description:item.description,unit:item.unit,source:item.source,
  roles:item.roles||[],direct_cost:item.directCost,
  sinapi_code:item.sinapiCode||'',reference_month:item.referenceMonth||''};
 if(k==='fixed')return {...base,name:item.name,category:item.category,
  amount:item.amount,frequency:item.frequency};
 if(k==='variable')return {...base,name:item.name,category:item.category,
  unit:item.unit,unit_cost:item.unitCost,month_qty:item.monthQty};
 if(k==='budgets')return {...base,title:item.title,customer:item.customer,
  customer_ref:item.customerRef||null,
  project:item.project||'',location:item.location||'',notes:item.notes||'',
  expires_on:item.expiresOn||null,items:item.items,pricing:item.pricing||null,
  commercial:item.commercial||{},
  status:'draft',demo:item.demo!==false};
 if(k==='ledger')return {...base,kind:item.kind,title:item.title,
  party:item.party||'',project:item.project||'',category:item.category||'',
  amount:item.amount,due_date:item.dueDate,paid_date:item.paidDate||null,
  reference:item.reference||'',notes:item.notes||''};
 if(k==='employees')return {...base,name:item.name,role:item.role,
  contract_type:item.contractType,active:item.active,salary:item.salary??null,
  hours:item.hours??null,fgts_pct:item.fgtsPct??null,
  employer_pct:item.employerPct??null,benefits:item.benefits??0,
  extras:item.extras??0,rate:item.rate??null,rate_unit:item.rateUnit??null,
  quantity:item.quantity??null};
 throw new Error('Cadastro inválido');
};
const checkId=userId=>{
 if(!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(userId||''))
  throw Error('Sessão inválida: identificador do usuário ausente.');
};
// Buscas em lotes por usuário, com ordenação estável e sem truncar 1000 registros.
async function fetchKind(client,userId,kind){
 const all=[],limit=500,maxRows=100000;
 for(let from=0;from<maxRows;from+=limit){
  const {data,error}=await client.from(TABLES[kind])
   .select('*').eq('user_id',userId)
   .order('created_at',{ascending:true}).order('id',{ascending:true})
   .range(from,from+limit-1);
  if(error)throw Error('Falha ao consultar '+kind+': '+error.message);
  const page=data||[];all.push(...page);
  if(page.length<limit)break;
  if(from+limit>=maxRows)throw Error('O cadastro de '+kind+' ultrapassa o limite de sincronização.');
 }
 return all.map(row=>normalize(kind,row));
}
// Após apontar HH, aprovar medição ou gerar recebível, não recarregar as 2617
// composições do catálogo nem as tabelas de custo para atualizar a tela.
export async function fetchBudgetsRemote(client,userId){checkId(userId);return fetchKind(client,userId,'budgets');}
export async function fetchOperationsRemote(client,userId,current){
 checkId(userId);
 const out={...current};
 await Promise.all(['works','workLogs','measurements','fieldProgress','ledger','invites','reads'].map(async kind=>{
  out[kind]=await fetchKind(client,userId,kind);
 }));
 return out;
}
export async function fetchProposalRepliesRemote(client,userId){
 checkId(userId);
 const [invites,reads]=await Promise.all([
  fetchKind(client,userId,'invites'),fetchKind(client,userId,'reads')]);
 return {invites,reads};
}
export async function markResponseReadRemote(client,userId,inviteId){
 checkId(userId);
 const {data,error}=await client.rpc('cv_proposal_mark_read_v1',{p_invite_id:inviteId});
 if(error)throw Error('Não foi possível marcar a resposta como lida: '+error.message);
 if(data!==true)throw Error('O banco não confirmou a leitura.');
 return true;
}
export async function fetchInvitesRemote(client,userId){
 checkId(userId);
 return fetchKind(client,userId,'invites');
}
export async function revokeProposalRemote(client,userId,budgetId){
 checkId(userId);
 const {data,error}=await client.rpc('cv_proposal_revoke_v1',{p_budget_id:budgetId});
 if(error)throw Error('Não foi possível revogar o link: '+error.message);
 if(data!==true)throw Error('O banco não confirmou a revogação.');
 return true;
}
export async function fetchRemote(client,userId){
 checkId(userId);
 const out=fresh();
 await Promise.all(Object.keys(TABLES).map(async kind=>{
  out[kind]=await fetchKind(client,userId,kind);
 }));
 const {data:rates,error:ratesError}=await client.from('cv_payroll_settings_v1')
  .select('*').eq('user_id',userId).order('created_at',{ascending:true});
 if(ratesError)throw Error('Falha ao carregar encargos da empresa: '+ratesError.message);
 const one=rates?.[0];
 out.payroll=payrollConfig(one?{
  regime:one.regime,fgtsPct:Number(one.fgts_pct),
  employerPct:Number(one.employer_pct),ratPct:Number(one.rat_pct),
  terceirosPct:Number(one.terceiros_pct),reviewed:one.reviewed
 }:null);
 const {data:org,error:orgError}=await client.from('cv_company_settings_v1')
  .select('*').eq('user_id',userId).order('created_at',{ascending:true});
 if(orgError)throw Error('Falha ao carregar configurações da empresa: '+orgError.message);
 const a=org?.[0];
 out.company=companyConfig(a?{
  companyName:a.company_name,taxRegime:a.tax_regime,annex:a.annex,
  taxPct:Number(a.tax_pct),marginPct:Number(a.margin_pct),
  productiveDays:a.productive_days,hoursPerDay:Number(a.hours_per_day),
  productivePeople:a.productive_people,theme:a.theme,reviewed:a.reviewed
 }:null);
 return out;
}
export async function createMaterialMovementRemote(client,userId,movement){
 checkId(userId);
 const session=await client.auth.getUser();
 if(session.error||session.data?.user?.id!==userId)throw Error('Sessão inválida para movimentar o estoque.');
 const {data,error}=await client.rpc(movement.workOrderId?'cv_material_work_create_v2':'cv_material_movement_create_v1',{
  ...(movement.workOrderId?{p_request_id:movement.requestId,p_work_order_kind:movement.workOrderKind}:{}),
  p_material_id:movement.materialId,p_type:movement.type,p_quantity:movement.inputQuantity??movement.quantity,
  p_unit_cost:movement.unitCost,p_supplier_id:movement.supplierId,
  p_work_order_id:movement.workOrderId,p_reference:movement.reference,p_notes:movement.notes
 });
 if(error)throw Error('Falha ao registrar movimentação: '+error.message);
 if(typeof data!=='string'||!data)throw Error('Banco não confirmou a movimentação.');
 return data;
}
export async function fetchInventoryRemote(client,userId){
 checkId(userId);
 const [materials,suppliers,materialMovements]=await Promise.all(['materials','suppliers','materialMovements'].map(k=>fetchKind(client,userId,k)));
 return {materials,suppliers,materialMovements};
}
export async function putMaterialRemote(client,userId,item){
 checkId(userId);
 const row=payload('materials',item,userId);
 const existing=await fetchKind(client,userId,'materials');
 const query=existing.some(x=>x.id===item.id)?client.from(TABLES.materials).update({name:row.name,category:row.category,unit:row.unit,min_stock:row.min_stock,active:row.active,updated_at:row.updated_at}).eq('id',item.id).eq('user_id',userId):client.from(TABLES.materials).insert(row);
 const {data,error}=await query.select('id').single();
 if(error)throw Error('Falha ao salvar material: '+error.message);
 if(data?.id!==item.id)throw Error('Banco não confirmou o material.');
 return item;
}
export async function putRemote(client,userId,kind,item){
 checkId(userId);
 if(!TABLES[kind])throw Error('Tipo de cadastro inválido.');
 const row=payload(kind,item,userId);
 // Convites são apenas INSERT: impedir reaproveitamento do mesmo segredo ou edição de resposta.
 // Uma ordem de serviço nova é INSERT, nunca UPSERT. O gatilho de INSERT
 // exige status "approved"; atualizações de status usam UPDATE específico abaixo.
 const query=['invites','works'].includes(kind)?client.from(TABLES[kind]).insert(row):
  client.from(TABLES[kind]).upsert(row,{onConflict:'id'});
 const {data,error}=await query.select('id').single();
 if(error)throw Error('Falha ao salvar no banco: '+error.message);
 if(!data?.id||data.id!==item.id)throw Error('Banco não confirmou o salvamento.');
 return item;
}
// Aprovada -> Em execução / Cancelada; Em execução -> Concluída.
// Nunca usar UPSERT aqui: PostgreSQL executa gatilhos BEFORE INSERT mesmo
// quando ON CONFLICT segue para UPDATE, o que bloqueava o botão "Iniciar".
export async function transitionWorkStatusRemote(client,userId,work,status,fields={}){
 checkId(userId);
 const allowed={approved:['in_progress','cancelled'],in_progress:['completed']};
 if(!work?.id||!allowed[work.status]?.includes(status))
  throw Error('Mudança de estado inválida. Atualize a obra antes de continuar.');
 const changes={status};
 if(status==='in_progress'){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(fields.startOn||''))
   throw Error('Data de início da obra inválida.');
  changes.start_on=fields.startOn;
 }
 if(status==='completed'){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(fields.finishOn||''))
   throw Error('Data de conclusão inválida.');
  changes.finish_on=fields.finishOn;
 }
 // Atualização pontual, condicionada ao estado anterior e ao dono da obra.
 // O gatilho do Supabase confere valor/escopo imutáveis e conclusão medidos.
 const {data,error}=await client.from(TABLES.works).update(changes)
  .eq('id',work.id).eq('user_id',userId).eq('status',work.status)
  .select('id,status,start_on,finish_on').single();
 if(error){
  if(error.code==='PGRST116')throw Error('A situação da obra mudou. Atualize a tela e tente novamente.');
  throw Error('Falha ao atualizar no banco: '+error.message);
 }
 if(data?.id!==work.id||data.status!==status)
  throw Error('O banco não confirmou a mudança de estado da obra.');
 return {...work,status,startOn:data.start_on||null,finishOn:data.finish_on||null};
}
// Operação de medição -> contas a receber em transação atômica no Supabase.
// Nunca duplica receita ao tocar duas vezes em emitir cobrança.
export async function billMeasurementRemote(client,userId,measurementId,dueDate){
 checkId(userId);
 const {data,error}=await client.rpc('cv_bill_measurement_v1',{
  p_measurement_id:measurementId,p_due_date:dueDate
 });
 if(error)throw Error('Não foi possível gerar recebível: '+error.message);
 if(!data||typeof data!=='string')throw Error('Banco não confirmou o recebível.');
 return data;
}
// Importação em lote, sob a identidade autenticada do usuário (RLS).
// A lista é limitada aos custos; não altera funcionário, orçamento ou Financeiro.
export async function putCostPresetsRemote(client,userId,kind,items){
 checkId(userId);
 if(!['fixed','variable'].includes(kind))throw Error('Só custos podem ser importados.');
 if(!Array.isArray(items)||items.length>100)throw Error('Lote de custos inválido.');
 if(!items.length)return [];
 const rows=items.map(item=>payload(kind,item,userId));
 const {data,error}=await client.from(TABLES[kind]).upsert(rows,{onConflict:'id'}).select('id');
 if(error)throw Error('Não foi possível importar '+kind+': '+error.message);
 const written=new Set((data||[]).map(row=>row.id));
 if(written.size!==items.length||items.some(item=>!written.has(item.id)))
  throw Error('O Supabase não confirmou todos os custos importados.');
 return items;
}
// Persistencia em lotes por RLS: nao altera funcionarios, custos ou orcamentos.
export async function putCatalogBatchRemote(client,userId,items){
 checkId(userId);
 if(!Array.isArray(items)||items.length>100)throw Error('Lote do catalogo invalido.');
 if(!items.length)return [];
 const rows=items.map(item=>payload('catalog',item,userId));
 const {data,error}=await client.from(TABLES.catalog).upsert(rows,{onConflict:'id'}).select('id');
 if(error)throw Error('Falha na importacao do catalogo: '+error.message);
 const saved=new Set((data||[]).map(x=>x.id));
 if(saved.size!==items.length||items.some(item=>!saved.has(item.id)))
  throw Error('Supabase nao confirmou todos os servicos da importacao.');
 return items;
}
export async function deleteRemote(client,userId,kind,id){
 checkId(userId);
 if(!TABLES[kind])throw Error('Tipo de cadastro inválido.');
 const {data,error}=await client.from(TABLES[kind]).delete()
  .eq('id',id).eq('user_id',userId).select('id');
 if(error)throw Error('Falha ao excluir no banco: '+error.message);
 if(!Array.isArray(data)||data.length!==1)throw Error('Banco não confirmou a exclusão.');
 return true;
}

export async function putCompanyRemote(client,userId,config){
 checkId(userId);
 const c=companyConfig(config);
 const row={user_id:userId,company_name:c.companyName,tax_regime:c.taxRegime,
  annex:c.annex,tax_pct:c.taxPct,margin_pct:c.marginPct,
  productive_days:c.productiveDays,hours_per_day:c.hoursPerDay,
  productive_people:c.productivePeople,theme:c.theme,reviewed:c.reviewed,
  updated_at:new Date().toISOString()};
 const {data,error}=await client.from('cv_company_settings_v1')
  .upsert(row,{onConflict:'user_id'}).select('user_id').single();
 if(error)throw Error('Não foi possível salvar as configurações da empresa: '+error.message);
 if(data?.user_id!==userId)throw Error('O banco não confirmou as configurações da empresa.');
 return true;
}
export async function putPayrollRemote(client,userId,config){
 checkId(userId);
 const row={user_id:userId,regime:config.regime,
  fgts_pct:config.fgtsPct,employer_pct:config.employerPct,
  rat_pct:config.ratPct,terceiros_pct:config.terceirosPct,
  reviewed:true,updated_at:new Date().toISOString()};
 const {data,error}=await client.from('cv_payroll_settings_v1')
  .upsert(row,{onConflict:'user_id'}).select('user_id').single();
 if(error)throw Error('Não foi possível salvar os encargos: '+error.message);
 if(data?.user_id!==userId)throw Error('O banco não confirmou a configuração dos encargos.');
 return true;
}
