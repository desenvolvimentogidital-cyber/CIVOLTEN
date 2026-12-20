import {installVoiceFields} from './voice-fields.mjs';
import {sectors,newRoutes,readMode,writeMode} from './navigation.mjs';
import {selectedSection} from './task-sections.mjs';
import {essentialHome,groupedMenu,sectorView} from './navigation-ui.mjs';
import {auditBudgetFinancials,auditWorkBilling,auditMonthlyCosts} from './financial-audit.mjs';
import {createClient} from '@supabase/supabase-js';
import {clientsView} from './clients-ui.mjs';
import {loadIndividualClients,saveIndividualClient,deleteIndividualClient} from './individual-clients.mjs';
import {validateMaterial,validateSupplier,validateMovement} from './materials.mjs';
import {materialsView,materialEditorDialog,supplierEditorDialog,movementDialog,workMaterialPicker} from './materials-ui.mjs';
import {fetchRemote,fetchOperationsRemote,putRemote,deleteRemote,putPayrollRemote,putCompanyRemote,putCostPresetsRemote,putCatalogBatchRemote,billMeasurementRemote,fetchInvitesRemote,revokeProposalRemote,fetchProposalRepliesRemote,markResponseReadRemote,transitionWorkStatusRemote,createMaterialMovementRemote,fetchInventoryRemote,putMaterialRemote} from './cloud.mjs';
import {prepareCostPresets} from './cost-presets.mjs';
import {payrollPreset,validatePayroll} from './payroll.mjs';
import {createE2EClient} from './e2e-client.mjs';
import {signupOutcome,authMessage,repeatedSignupMessage,pendingEmailMessage} from './auth-flow.mjs';
import {fresh,safeLoad,safeSave,validate,summary,employeeCost,variableMonthly,variableQuantity,brl} from './calc.mjs';
import {validateCompany,companyConfig,THEMES} from './pricing.mjs';
import {companyView,appearanceView,pricingPreview} from './settings-ui.mjs';
import {subcontractView,refreshSubcontract} from './subcontract-ui.mjs';
import {fetchContractors,saveContractor,validateContractor} from './contractors.mjs';
import {contractorsView,contractorDialog} from './contractors-ui.mjs';
import {fetchAgreements,registerAgreement,agreementInput,eligibleItems} from './agreements.mjs';
import {agreementsView,agreementDialog,agreementPreview} from './agreements-ui.mjs';
import {fetchProduction,productionInput,registerProduction,decideProduction} from './production.mjs';
import {productionDialog,productionDecisionDialog} from './production-ui.mjs';
import {profitabilityView,cashLinkDialog} from './profitability-ui.mjs';
import {fetchOrders,registerOrder,transitionOrder,orderInput} from './subcontract-orders.mjs';
import {cancelRecord,cancellationDialog} from './subcontract-cancellation.mjs';
import {reverseSettlement,settlementHistory,reversalDialog} from './settlement-reversal.mjs';
import {receivableInput,registerReceivable,receivableDialog} from './subcontract-receivable.mjs';
import {installmentInput,registerInstallments,installmentDialog,installmentPreview} from './subcontract-installments.mjs';
import {subcontractOrdersView,orderDialog} from './subcontract-orders-ui.mjs';
import {fetchCashLinks,linkCash,unlinkCash,availableCashEntries} from './project-cash.mjs';
import {fetchBudgetsRemote} from './cloud.mjs';
import {validateEntry,reportCsv,localToday,currentMonth} from './finance.mjs';
import {financeView,reportsView,ledgerEditorView} from './finance-ui.mjs';
import {createService,createPricingSnapshot,createSubcontractSnapshot,validateBudget,validateBudgetItem,budgetCsv,priceBudget} from './budget.mjs';
import {budgetsView,budgetEditorView,budgetPreview,budgetServiceDialog,budgetServiceEstimate,budgetCatalogResults,budgetSchedulePreview,getBudgetSchedule} from './budget-ui.mjs';
import {scheduleCsv,suggestExecutionTerm} from './budget-schedule.mjs';
import {workSchedulePlan,printableFieldSchedule} from './schedule-print.mjs';
import {assertSavedBudgetForPdf,laborOnlyScopeWarnings} from './budget-document-guard.mjs';
import {budgetDeletionContext,budgetDeletionPrompt} from './budget-deletion.mjs';
import {fieldProgressView,fieldListHtml,fieldEditDialog} from './field-progress-ui.mjs';
import {validateFieldUpdate,fieldRecord} from './field-progress.mjs';
import {uploadFieldPhotos,rollbackFieldPhotos,showFieldPhotos} from './field-evidence.mjs';
import {catalogByCode,catalogToBudgetItem,validateCatalogRecord} from './service-catalog.mjs';
import {readCatalogFile,suggestColumns,buildCatalogImport} from './catalog-import.mjs';
import {catalogView,catalogEditorDialog} from './catalog-ui.mjs';
import {createProposalToken,proposalResponseUrl,proposalValidUntil} from './proposal-link.mjs';
import {unreadReplies,responseSeen} from './proposal-inbox.mjs';
import {responseInboxView,responseDetailView,responseResultHtml} from './proposal-inbox-ui.mjs';
import {siteLeadsView} from './site-leads-ui.mjs';
import {newSiteLeadCount,newSiteLeadIds,activatePush,deactivatePush,pushStatus,updateDeviceBadge,playNewLeadTone,primeNewLeadTone} from './push-client.mjs';
import {createWorkOrder,createWorkLog,createMeasurement,
 workProgress,workCsv,canComplete} from './operations.mjs';
import {worksView,workDetailView,workApprovalDialog,workLogDialog,
 workMeasurementDialog,workBillingDialog,workPrintable} from './operations-ui.mjs';
import {authView,shell,homeView,costsView,teamView,moreView,editorView,payrollSettingsView,cltBreakdownHtml,e,icon} from './views.mjs';
import {nfseView,nfseNewDraft,nfseIssues,nfseFieldErrors,nfseStorageKey} from './nfse-ui.mjs';
import {lookupCnpj,lookupCep,clientToDraft,loadNfseRecords,saveNfseCloud,saveNfseClient,deleteNfseCloud,deleteNfseClient} from './nfse-data.mjs';
const SUPABASE_URL=__CIVOLTEN_SUPABASE_URL__;
const SUPABASE_PUBLIC_KEY=__CIVOLTEN_SUPABASE_PUBLISHABLE_KEY__;
const E2E=__CIVOLTEN_E2E__===true&&['127.0.0.1','localhost'].includes(location.hostname);
const auth=E2E?createE2EClient():
 (SUPABASE_URL&&SUPABASE_PUBLIC_KEY?
 createClient(SUPABASE_URL,SUPABASE_PUBLIC_KEY,{
  auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}
 }):null);
const NATIVE_ANDROID=location.origin==='https://appassets.androidplatform.net';
const AUTH_REDIRECT=NATIVE_ANDROID?'https://civolten.vercel.app/':location.origin+'/';
const recoveryToken=new URLSearchParams(location.search).get('token');
const deepLinkSite=new URLSearchParams(location.search).get('abrir')==='solicitacoes';
let deferredAppInstallPrompt=null;
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();deferredAppInstallPrompt=event;});
const mount=document.getElementById('app');
const modal=document.getElementById('editor-dialog');
const toastNode=document.getElementById('toast');
const state={
 user:null,data:fresh(),view:'home',displayMode:'essential',budgetSection:'details',workSection:'summary',subSection:'summary',subBudgetId:null,costTab:'fixed',finMonth:currentMonth(),finFilter:'all',quoteHours:'8',quoteExtra:'0',authMode:recoveryToken?'newpass':'login',
 cloudError:null,budgetDraft:null,budgetError:'',workId:null,replyId:null,replyFilter:'all',replySearch:'',siteLeads:[],siteLeadsInitialized:false,siteLeadsLoading:false,siteLeadsError:'',pushState:'inactive',pushBusy:false,fieldFilter:'all',fieldSearch:'',catalogCategory:'all',catalogBack:'budgets',catalogImport:null,catalogSearch:'',budgetCatalogSearch:'',
 authBusy:false,authError:'',busy:false,editor:null,toastTimer:null,
 individualClients:[],nfseDraft:null,nfseStep:1,nfseId:null,nfseDrafts:[],nfseClients:[],nfseLoaded:false,nfseLoading:false,nfseSaving:false,nfseLookup:false,nfseNotice:'',
 checkedSession:false,contractorsOwner:null,contractors:[],contractorsLoading:false,contractorsError:'',contractorsRequest:0,agreementsOwner:null,agreements:[],agreementTeams:[],agreementsLoading:false,agreementsError:'',agreementsRequest:0,production:[],profitBudgets:[],cashLinks:[],subOrders:[]
};
const delayToast=(text)=>{
 toastNode.textContent=text;toastNode.hidden=false;
 clearTimeout(state.toastTimer);state.toastTimer=setTimeout(()=>{toastNode.hidden=true},4300);
};
function render(){
 document.documentElement.dataset.civoltenTheme=state.user?(state.data.company?.theme||'gold'):'gold';
 if(!state.checkedSession){mount.innerHTML='<div class="loading-stage"><img src="/assets/civolten-simbolo.png" alt=""><span>Preparando CIVOLTEN...</span></div>';return;}
 if(!state.user||state.authMode==='newpass'){
  mount.innerHTML=authView(state.authMode,state.authError,state.authBusy);
  return;
 }
 let html='';
 if(state.view==='home')html=(state.displayMode==='complete'?homeView:essentialHome)(state.data,state.user,newSiteLeadCount(state.siteLeads));
 else if(sectors[state.view])html=sectorView(state.view,state.displayMode,state.data,newSiteLeadCount(state.siteLeads),state.pushState,state.pushBusy);
 else if(state.view==='more')html=groupedMenu(state.user,state.displayMode,newSiteLeadCount(state.siteLeads));
 else if(state.view==='tools-all')html=moreView(state.user,state.data,newSiteLeadCount(state.siteLeads),state.pushState,state.pushBusy);
 else if(['finance-income','finance-expense','finance-agenda'].includes(state.view))html=financeView(state.data,state.finMonth,state.finFilter,state.view);
 else if(state.view==='costs')html=costsView(state.data,state.costTab);
 else if(state.view==='team')html=teamView(state.data);
 else if(state.view==='materials')html=materialsView(state.data);
 else if(state.view==='finance')html=financeView(state.data,state.finMonth,state.finFilter);
 else if(state.view==='reports'){
  const audit=auditMonthlyCosts(state.data);
  html=reportsView(state.data,state.finMonth);
  if(!audit.ok)html='<section role="alert" class="notice">Auditoria financeira: '+audit.errors.map(e).join('; ')+'</section>'+html;
 }
 else if(state.view==='company')html=companyView(state.data,state.quoteHours,state.quoteExtra);
 else if(state.view==='appearance')html=appearanceView(state.data.company);
 else if(state.view==='subcontracts')html=subcontractView(state.data.company);
 else if(state.view==='contractors')html=contractorsView(state.contractorsOwner===state.user.id?state.contractors:[],state.contractorsLoading,state.contractorsError);
 else if(state.view==='profitability')html=profitabilityView(state.agreementsOwner===state.user.id?state.profitBudgets:[],state.agreementsOwner===state.user.id?state.agreements:[],state.agreementsOwner===state.user.id?state.production:[],state.data.ledger,state.agreementsLoading,state.agreementsError,state.agreementsOwner===state.user.id?state.cashLinks:[],state.agreementsOwner===state.user.id?state.subOrders:[],state.data);
 else if(state.view==='sub-orders')html=subcontractOrdersView(state.agreementsOwner===state.user.id?state.profitBudgets:[],state.agreementsOwner===state.user.id?state.subOrders:[],state.agreementsOwner===state.user.id?state.agreements:[],state.agreementsOwner===state.user.id?state.production:[],state.agreementsLoading,state.agreementsError,state.data.ledger,state.cashLinks,state.data,state.subBudgetId,state.subSection);
 else if(state.view==='agreements')html=agreementsView(state.agreementsOwner===state.user.id?state.agreements:[],state.agreementsLoading,state.agreementsError,state.agreementsOwner===state.user.id?state.production:[],state.data.ledger,state.agreementsOwner===state.user.id?state.subOrders:[]);
 else if(state.view==='budgets')html=budgetsView(state.data,state.displayMode);
 else if(state.view==='clients')html=clientsView([...state.nfseClients,...state.individualClients],state.nfseNotice);
 else if(state.view==='nfse')html=nfseView(state.nfseDraft||nfseNewDraft(state.data.company),state.nfseStep,(state.data.budgets||[]).filter(b=>b.demo===false),{drafts:state.nfseDrafts,clients:state.nfseClients,loaded:state.nfseLoaded,notice:state.nfseNotice});
 else if(state.view==='site-leads')html=siteLeadsView(state.siteLeads,state.siteLeadsLoading,state.siteLeadsError);
 else if(state.view==='inbox')html=responseInboxView(state.data,state.replyFilter,state.replySearch);
 else if(state.view==='inbox-detail')html=responseDetailView(state.data,state.replyId);
 else if(state.view==='works')html=worksView(state.data);
 else if(state.view==='work-detail')html=workDetailView(state.data,state.workId,state.workSection);
 else if(state.view==='field-progress')html=fieldProgressView(state.data,state.workId,state.fieldFilter,state.fieldSearch);
 else if(state.view==='catalog')html=catalogView(state.data,state.catalogCategory,state.catalogBack,state.catalogImport,state.catalogSearch);
 else if(state.view==='budget-edit')html=budgetEditorView(state.data,state.budgetDraft,state.budgetError,state.budgetCatalogSearch,[...state.nfseClients,...state.individualClients],state.budgetSection);
 else html=moreView(state.user,state.data,newSiteLeadCount(state.siteLeads),state.pushState,state.pushBusy);
 mount.innerHTML=shell(state.view,html,newSiteLeadCount(state.siteLeads),unreadReplies(state.data).length);
 // Orçamentos com link já enviado ou obra aprovada são somente leitura.
 // O PDF mantém o mesmo conteúdo que foi apresentado ao cliente.
 if(state.view==='budget-edit'&&state.budgetDraft?.id&&
  ((state.data.invites||[]).some(i=>i.budgetId===state.budgetDraft.id)||
   (state.data.works||[]).some(w=>w.budgetId===state.budgetDraft.id))){
  mount.querySelectorAll('#budget-form input,#budget-form textarea,#budget-form select,#budget-form button, '+
   '[data-action="budget-add-item"],[data-action="budget-remove-item"],'+
   '[data-action="budget-edit-item"],[data-action="budget-choose-service"],'+
   '[data-action="budget-refresh-pricing"],[data-action="budget-schedule-term"]')
   .forEach(el=>{el.disabled=true;});
 }
}
async function loadForUser(user){
 state.displayMode=readMode(localStorage,user.id);
 state.cloudError=null;
 try{
  state.data=await fetchRemote(auth,user.id);
  try{safeSave(localStorage,user.id,state.data)}catch{/* cache é opcional */}
 }catch(err){
  state.cloudError=String(err.message||'Banco de dados indisponível');
  state.data=safeLoad(localStorage,user.id);
  delayToast('Não foi possível sincronizar. Consulte o banco antes de editar: '+state.cloudError);
 }
}
async function session(){
 if(!auth){
  state.checkedSession=true;state.user=null;
  state.authError='Supabase Auth não configurado. Nenhum dado foi apagado.';
  render();return;
 }
 try{
  const saved=await auth.auth.getSession();
  if(saved.error)throw Error(saved.error.message||'Falha ao verificar sessão');
  const result=saved.data?.session?await auth.auth.getUser():{data:{user:null},error:null};
  if(result.error)throw Error(result.error.message||'Falha de sessão');
  state.user=result.data?.user||null;
  if(state.user){await loadForUser(state.user);if(deepLinkSite)state.view='site-leads';}
  else state.data=fresh();
 }catch(err){
  state.user=null;
  state.authError='Não foi possível verificar seu acesso: '+(err.message||'falha na conexão');
 }finally{state.checkedSession=true;render();if(state.user){void refreshSiteLeads();void refreshPushState();}}
}
async function submitLogin(form){
 const fields=Object.fromEntries(new FormData(form));
 state.authBusy=true;state.authError='';render();
 try{
  if(!auth)throw Error('Supabase Auth não configurado.');
  if(state.authMode==='newpass'){
   const result=await auth.auth.updateUser({password:fields.password});
   if(result.error)throw Error(result.error.message||'Falha ao alterar a senha');
   history.replaceState(null,'',location.pathname);
   state.authMode='login';
   await auth.auth.signOut();
   state.user=null;state.data=fresh();
   delayToast('Senha atualizada. Entre novamente com sua nova senha.');
  }else if(state.authMode==='reset'){
   const result=await auth.auth.resetPasswordForEmail(fields.email.trim(),{
    redirectTo:AUTH_REDIRECT});
   if(result.error)throw Error(authMessage(result.error,'reset'));
   state.authMode='login';
   state.authError='Se houver uma conta neste e-mail, você receberá instruções de recuperação. Confira também o spam.';
  }else{
   const creating=state.authMode==='signup';
   const email=fields.email.trim();
   const result=creating?
    await auth.auth.signUp({email,password:fields.password,
     options:{data:{name:fields.name},emailRedirectTo:AUTH_REDIRECT}}):
    await auth.auth.signInWithPassword({email,password:fields.password});
   if(result.error){
    // Quando o Supabase informa conta existente (Confirm Email desligado),
    // voltar ao login e permitir a recuperação da senha imediatamente.
    if(creating&&['user_already_exists','user_already_registered','email_exists']
       .includes(String(result.error.code||'').toLowerCase())){
     state.authMode='login';
    }
    throw Error(authMessage(result.error,creating?'signup':'login'));
   }
   if(creating){
    const outcome=signupOutcome(result);
    if(outcome==='repeated'){
     // O Supabase pode responder HTTP 200 para um cadastro repetido;
     // nenhuma identidade nova foi criada. Não declarar sucesso.
     state.authMode='login';
     state.authError=repeatedSignupMessage;
    }else if(outcome==='confirmation'){
     // Sem sessão: a pessoa precisa confirmar o e-mail antes de entrar.
     state.authMode='login';
     state.authError=pendingEmailMessage;
    }else if(outcome==='no-user'){
     throw Error('Não foi possível confirmar o cadastro. Tente novamente.');
    }else{
     const check=await auth.auth.getUser();
     if(check.error)throw Error(authMessage(check.error,'login'));
     const user=check.data?.user||null;
     if(!user)throw Error('A sessão não foi confirmada. Entre novamente.');
     state.user=user;await loadForUser(user);state.view=deepLinkSite?'site-leads':'home';state.authMode='login';
     delayToast('Bem-vindo ao CIVOLTEN!');
    }
   }else{
    const check=await auth.auth.getUser();
    if(check.error)throw Error(authMessage(check.error,'login'));
    const user=check.data?.user||null;
    if(!user)throw Error('Não foi possível confirmar sua sessão. Tente entrar novamente.');
    state.user=user;await loadForUser(user);state.view=deepLinkSite?'site-leads':'home';state.authMode='login';
    delayToast('Bem-vindo ao CIVOLTEN!');
   }
  }
 }catch(err){state.authError=String(err.message||'Falha de autenticação.');}
 finally{state.authBusy=false;render();if(state.user){void refreshSiteLeads();void refreshPushState();}}
}
async function signOut(){
 if(!auth)return;
 state.busy=true;delayToast('Saindo da sua conta...');
 try{
  const r=await auth.auth.signOut();if(r?.error)throw Error(r.error.message||'Falha ao sair');
  state.user=null;state.data=fresh();state.contractorsOwner=null;state.contractors=[];state.contractorsRequest++;state.agreementsOwner=null;state.subOrders=[];state.cashLinks=[];state.profitBudgets=[];state.production=[];state.agreements=[];state.agreementTeams=[];state.agreementsRequest++;state.agreementsLoading=false;state.agreementsError='';state.contractorsLoading=false;state.contractorsError='';state.cloudError=null;state.budgetDraft=null;state.budgetError='';state.view=deepLinkSite?'site-leads':'home';state.authMode='login';
  state.authError='';state.siteLeads=[];state.siteLeadsInitialized=false;state.pushState='inactive';
  state.individualClients=[];state.nfseDraft=null;state.nfseId=null;state.nfseStep=1;state.nfseDrafts=[];state.nfseClients=[];state.nfseLoaded=false;state.nfseNotice='';updateDeviceBadge(0);render();delayToast('Sessão encerrada. Seus dados locais foram preservados.');
 }catch(err){delayToast(err.message||'Não foi possível sair.');}
 finally{state.busy=false;}
}
function go(view){
 if(view==='soon'){delayToast('Este recurso será construído na próxima etapa.');return;}
 if(!['home','costs','team','more','finance','reports','company','appearance','subcontracts','contractors','agreements','profitability','sub-orders','budgets','budget-edit','catalog','works','work-detail','field-progress','inbox','inbox-detail','site-leads','nfse','materials','clients',...newRoutes].includes(view))return;
 if(['clients','budget-edit'].includes(view)){void refreshNfseRecords(true);}
 if(view==='nfse'&&!state.nfseDraft){
  state.nfseDraft=nfseNewDraft(state.data.company);state.nfseStep=1;
  try{const cached=JSON.parse(localStorage.getItem(nfseStorageKey(state.user?.id))||'null');
   if(cached&&typeof cached==='object'&&!Array.isArray(cached))state.nfseDraft={...state.nfseDraft,...cached};
   const savedId=localStorage.getItem(nfseStorageKey(state.user?.id)+':id');
   if(/^[a-f0-9-]{36}$/i.test(savedId||''))state.nfseId=savedId;
  }catch{/* armazenamento local opcional */}
 }
 if(view==='catalog')state.catalogBack=state.view==='budget-edit'?'budget-edit':'budgets';
 if(view==='budgets'){state.budgetDraft=null;state.budgetError='';}
 if(view==='works'){state.workId=null;state.workSection='summary';}
 if(view==='sub-orders'&&state.view!=='sub-orders'){state.subBudgetId=null;state.subSection='summary';}
 if(view==='inbox')state.replyId=null;
 state.view=view;render();
 if(view==='contractors')void refreshContractors();
 if(['agreements','profitability','sub-orders'].includes(view))void refreshAgreements();
 if(view==='site-leads')void refreshSiteLeads();
 if(view==='nfse'&&!state.nfseLoaded)void refreshNfseRecords();
 if(window.scrollY)window.scrollTo({top:0,behavior:'instant'});
}

async function refreshAgreements(){
 const owner=state.user?.id;if(!owner||!auth)return;
 const token=++state.agreementsRequest;
 if(state.agreementsOwner!==owner){state.subOrders=[];state.cashLinks=[];state.profitBudgets=[];state.production=[];state.agreements=[];state.agreementTeams=[];state.agreementsOwner=owner;}
 state.agreementsLoading=true;state.agreementsError='';if(['agreements','profitability','sub-orders'].includes(state.view))render();
 try{const [rows,teams,production,ops,budgets,links,orders,inventory]=await Promise.all([fetchAgreements(auth,owner),fetchContractors(auth,owner),fetchProduction(auth,owner),fetchOperationsRemote(auth,owner,state.data),fetchBudgetsRemote(auth,owner),fetchCashLinks(auth,owner),fetchOrders(auth,owner),fetchInventoryRemote(auth,owner)]);
  if(state.user?.id===owner&&token===state.agreementsRequest){state.agreements=rows;state.agreementTeams=teams;state.production=production;state.profitBudgets=budgets;state.cashLinks=links;state.subOrders=orders;state.data={...state.data,...inventory,ledger:ops.ledger,budgets};}}
 catch(err){if(state.user?.id===owner&&token===state.agreementsRequest)state.agreementsError=String(err.message||err);}
 finally{if(state.user?.id===owner&&token===state.agreementsRequest){state.agreementsLoading=false;if(['agreements','profitability','sub-orders'].includes(state.view))render();}}
}
function openCashLink(id){
 const owner=state.user?.id;
 if(!owner||state.agreementsOwner!==owner||state.agreementsLoading||state.agreementsError||state.busy)return;
 const budget=state.profitBudgets.find(b=>b.id===id&&b.demo===false&&b.pricing?.mode==='subcontract');
 if(!budget)return;
 const entries=availableCashEntries(state.data.ledger,state.cashLinks);
 if(!entries.length){delayToast('Cadastre um lançamento no Financeiro ou desvincule um existente.');return;}
 state.editor={kind:'cash-link',owner,budgetId:id,entries};
 modal.innerHTML=cashLinkDialog(budget,entries);modal.showModal();
}
async function saveCashLink(form){
 const ed=state.editor,owner=state.user?.id;
 if(ed?.kind!=='cash-link'||ed.owner!==owner||state.busy)return;
 const btn=form.querySelector('[type=submit]'),error=form.querySelector('#cash-link-error');
 state.busy=true;if(btn)btn.disabled=true;
 try{const id=new FormData(form).get('ledgerId');if(!ed.entries.some(x=>x.id===id))throw Error('Selecione um lançamento disponível.');
  await linkCash(auth,owner,ed.budgetId,id);
  if(state.user?.id!==owner)return;
  if(state.editor===ed)closeEditor();await refreshAgreements();delayToast('Lançamento vinculado à obra.');
 }catch(err){if(state.user?.id===owner&&error){error.textContent=String(err.message||err);error.hidden=false;}}
 finally{state.busy=false;if(btn)btn.disabled=false;}
}
async function removeCashLink(id){
 const owner=state.user?.id;
 if(!owner||state.agreementsOwner!==owner||state.agreementsLoading||state.agreementsError||state.busy||!state.cashLinks.some(x=>x.ledger_id===id))return;
 if(!confirm('Remover apenas o vínculo com a obra? O lançamento financeiro será preservado.'))return;
 state.busy=true;
 try{await unlinkCash(auth,owner,id);if(state.user?.id===owner){await refreshAgreements();delayToast('Vínculo removido; lançamento preservado.');}}
 catch(err){delayToast(String(err.message||err));}finally{state.busy=false;}
}
function openReceivable(id,installments=false){
 const owner=state.user?.id;if(!owner||state.agreementsOwner!==owner||state.agreementsLoading||state.agreementsError||state.busy)return;
 const b=state.profitBudgets.find(x=>x.id===id),o=state.subOrders.find(x=>x.budget_id===id&&x.status!=='cancelled');if(!b||!o)return;
 state.editor={kind:'sub-receivable',owner,budget:b,order:o,installments};modal.innerHTML=installments?installmentDialog(b,o):receivableDialog(b);if(installments)installmentPreview(modal.querySelector('#sub-receivable-form'),b,o);modal.showModal();
}
async function saveReceivable(form){
 const ed=state.editor,owner=state.user?.id;if(ed?.kind!=='sub-receivable'||ed.owner!==owner||state.busy)return;
 const button=form.querySelector('[type=submit]'),error=form.querySelector('#receivable-error');state.busy=true;if(button)button.disabled=true;
 try{const raw=Object.fromEntries(new FormData(form));if(ed.installments)await registerInstallments(auth,owner,installmentInput(ed.budget,ed.order,raw));else await registerReceivable(auth,owner,receivableInput(ed.budget,ed.order,raw));
 if(state.user?.id!==owner)return;if(state.editor===ed)closeEditor();await refreshAgreements();delayToast('Conta a receber registrada, sem movimentação bancária.');}
 catch(err){if(state.user?.id===owner&&error){error.textContent=String(err.message||err);error.hidden=false;}}
 finally{state.busy=false;if(button)button.disabled=false;}
}
function openSubOrder(id){
 const owner=state.user?.id;if(!owner||state.agreementsOwner!==owner||state.agreementsLoading||state.agreementsError||state.busy)return;
 const b=state.profitBudgets.find(x=>x.id===id&&x.demo===false&&x.pricing?.mode==='subcontract');
 if(!b||state.subOrders.some(x=>x.budget_id===id))return;
 state.editor={kind:'sub-order',owner,budget:b};modal.innerHTML=orderDialog(b);modal.showModal();
}
async function saveSubOrder(form){
 const ed=state.editor,owner=state.user?.id;if(ed?.kind!=='sub-order'||ed.owner!==owner||state.busy)return;
 const button=form.querySelector('[type=submit]'),error=form.querySelector('#order-error');
 state.busy=true;if(button)button.disabled=true;
 try{await registerOrder(auth,owner,orderInput(ed.budget,Object.fromEntries(new FormData(form))));
  if(state.user?.id!==owner)return;if(state.editor===ed)closeEditor();await refreshAgreements();delayToast('Aceite registrado e ordem de serviço emitida.');
 }catch(err){if(state.user?.id===owner&&error){error.textContent=String(err.message||err);error.hidden=false;}}
 finally{state.busy=false;if(button)button.disabled=false;}
}
async function changeSubOrder(id,next){
 const owner=state.user?.id;if(!owner||state.agreementsOwner!==owner||state.agreementsLoading||state.agreementsError||state.busy)return;
 const row=state.subOrders.find(x=>x.budget_id===id);if(!row)return;
 if(!confirm(next==='in_progress'?'Confirmar início real da obra?':'Confirmar conclusão física de todos os serviços? Isso não confirma recebimento nem quita pagamentos.'))return;
 state.busy=true;
 try{await transitionOrder(auth,owner,id,row.status,next);if(state.user?.id===owner){await refreshAgreements();delayToast('Situação da ordem atualizada.');}}
 catch(err){delayToast(String(err.message||err));}finally{state.busy=false;}
}
function openCancellation(id,type){
 const owner=state.user?.id;if(!owner||state.agreementsOwner!==owner||state.agreementsLoading||state.agreementsError||state.busy)return;
 const row=type==='contract'?state.agreements.find(x=>x.id===id&&!x.cancelled_at):state.subOrders.find(x=>x.budget_id===id&&['issued','in_progress'].includes(x.status));
 if(!row)return;
 state.editor={kind:'sub-cancel',owner,id,type};modal.innerHTML=cancellationDialog(type);modal.showModal();
}
async function saveCancellation(form){
 const ed=state.editor,owner=state.user?.id;if(ed?.kind!=='sub-cancel'||ed.owner!==owner||state.busy)return;
 const button=form.querySelector('[type=submit]'),error=form.querySelector('#cancel-error');state.busy=true;if(button)button.disabled=true;
 try{const input=Object.fromEntries(new FormData(form));if(input.confirmed!=='on')throw Error('Confirme o cancelamento acordado.');
  await cancelRecord(auth,owner,ed.type,ed.id,input.reason);
  if(state.user?.id!==owner)return;if(state.editor===ed)closeEditor();await refreshAgreements();delayToast('Cancelamento registrado; histórico preservado.');
 }catch(err){if(state.user?.id===owner&&error){error.textContent=String(err.message||err);error.hidden=false;}}
 finally{state.busy=false;if(button)button.disabled=false;}
}
function openProduction(id,decision=null){
 const owner=state.user?.id;
 if(!owner||state.agreementsOwner!==owner||state.agreementsLoading||state.agreementsError||state.busy)return;
 const row=decision?state.production.find(x=>x.id===id&&x.status==='draft'):state.agreements.find(x=>x.id===id);
 if(!row)return;
 const contract=decision?state.agreements.find(x=>x.id===row.contract_id):row;
 if(!contract)return;
 state.editor={kind:'production',owner,id:decision?id:crypto.randomUUID(),contract,decision,row};
 modal.innerHTML=decision?productionDecisionDialog(row,contract,decision):productionDialog(contract,state.production);
 modal.showModal();
}
async function saveProductionForm(form){
 const ed=state.editor,owner=state.user?.id;
 if(ed?.kind!=='production'||ed.owner!==owner||state.busy)return;
 const button=form.querySelector('[type=submit]'),error=form.querySelector('#production-error');
 state.busy=true;if(button)button.disabled=true;
 try{const input=Object.fromEntries(new FormData(form));
  if(ed.decision)await decideProduction(auth,owner,ed.id,ed.decision,input.dueDate,input.reason);
  else await registerProduction(auth,owner,productionInput(input,ed.contract,state.production,ed.id));
  if(state.user?.id!==owner)return;
  if(state.editor===ed)closeEditor();
  await refreshAgreements();
  delayToast(ed.decision==='approved'?'Medição aprovada; valor a pagar atualizado.':ed.decision==='rejected'?'Medição rejeitada.':'Produção registrada, aguardando aprovação.');
 }catch(err){if(state.user?.id===owner&&error){error.textContent=String(err.message||err);error.hidden=false;}}
 finally{state.busy=false;if(button)button.disabled=false;}
}
function openAgreement(){
 if(!state.user||state.agreementsOwner!==state.user.id||state.agreementsLoading||state.agreementsError||state.busy)return;
 const authorized=new Set(state.subOrders.filter(x=>x.status==='issued'||x.status==='in_progress').map(x=>x.budget_id));
 const items=eligibleItems(state.data.budgets.filter(x=>authorized.has(x.id)),state.agreements);
 const teams=state.agreementTeams.filter(x=>x.active);
 if(!items.length){delayToast('Salve um orçamento de empreitada com saldo de quantidade.');return;}
 if(!teams.length){delayToast('Cadastre uma equipe terceirizada ativa.');return;}
 state.editor={kind:'agreement',owner:state.user.id,id:crypto.randomUUID(),items,teams};
 modal.innerHTML=agreementDialog(items,teams);modal.showModal();
}
async function saveAgreementForm(form){
 const editor=state.editor,owner=state.user?.id;
 if(editor?.kind!=='agreement'||editor.owner!==owner||state.busy)return;
 const btn=form.querySelector('[type=submit]'),error=form.querySelector('#agreement-error');
 state.busy=true;if(btn)btn.disabled=true;
 try{const row=agreementInput(Object.fromEntries(new FormData(form)),editor.items,editor.teams,editor.id);
  await registerAgreement(auth,owner,row);
  if(state.user?.id!==owner)return;
  if(state.editor===editor)closeEditor();
  await refreshAgreements();delayToast('Subempreitada registrada. Nenhum pagamento foi lançado.');
 }catch(err){if(state.user?.id===owner&&error){error.textContent=String(err.message||err);error.hidden=false;}}
 finally{state.busy=false;if(btn)btn.disabled=false;}
}
async function refreshContractors(){
 const owner=state.user?.id;if(!owner||!auth)return;
 const token=++state.contractorsRequest;
 if(state.contractorsOwner!==owner){state.contractors=[];state.contractorsOwner=owner;}
 state.contractorsLoading=true;state.contractorsError='';if(state.view==='contractors')render();
 try{const rows=await fetchContractors(auth,owner);if(state.user?.id===owner&&token===state.contractorsRequest)state.contractors=rows;}
 catch(err){if(state.user?.id===owner&&token===state.contractorsRequest)state.contractorsError=String(err.message||err);}
 finally{if(state.user?.id===owner&&token===state.contractorsRequest){state.contractorsLoading=false;if(state.view==='contractors')render();}}
}
function openContractor(id=null){
 if(!state.user||state.contractorsOwner!==state.user.id||state.contractorsLoading||state.contractorsError||state.busy)return;
 const row=id?state.contractors.find(x=>x.id===id):{};if(!row)return;
 state.editor={kind:'contractor',id,owner:state.user.id};modal.innerHTML=contractorDialog(row);modal.showModal();
}
async function saveContractorForm(form){
 if(state.editor?.kind!=='contractor'||state.editor.owner!==state.user?.id||state.busy)return;
 const owner=state.user.id,editor=state.editor,button=form.querySelector('[type=submit]'),error=form.querySelector('#contractor-error');
 state.busy=true;if(button)button.disabled=true;
 try{
  const row=validateContractor({...Object.fromEntries(new FormData(form)),id:editor.id||crypto.randomUUID()});
  await saveContractor(auth,owner,row);
  if(state.user?.id!==owner)return;
  if(state.editor===editor)closeEditor();
  await refreshContractors();delayToast('Equipe terceirizada salva no banco.');
 }catch(err){if(state.user?.id===owner&&error){error.textContent=String(err.message||err);error.hidden=false;}}
 finally{state.busy=false;if(button)button.disabled=false;}
}
async function refreshPushState(){
 if(!state.user)return;
 const next=await pushStatus();
 if(state.user){state.pushState=next;if(state.checkedSession)render();}
}
async function togglePush(){
 if(state.pushBusy||!state.user)return;
 state.pushBusy=true;render();
 try{
  if(state.pushState==='active'){
   await deactivatePush(auth,state.user.id);
   state.pushState='inactive';
   delayToast('Notificações desativadas neste celular.');
  }else{
   await activatePush(auth,state.user.id);
   state.pushState='active';
   delayToast('Avisos ativados! Novos pedidos podem aparecer mesmo com o app fechado.');
  }
 }catch(err){
  delayToast(String(err.message||err));
  state.pushState=await pushStatus();
 }finally{state.pushBusy=false;render();}
}
async function installCivolten(){
 if(window.matchMedia('(display-mode: standalone)').matches||window.navigator.standalone===true){
  delayToast('O aplicativo CIVOLTEN já está instalado neste celular.');return;
 }
 if(deferredAppInstallPrompt){
  const current=deferredAppInstallPrompt;
  deferredAppInstallPrompt=null;
  await current.prompt();
  await current.userChoice;
 }else{
  delayToast('No Chrome, toque nos três pontos (⋮) e escolha Instalar app ou Adicionar à tela inicial.');
 }
}
async function refreshSiteLeads(){
 if(!state.user||state.siteLeadsLoading)return;
 state.siteLeadsLoading=true;state.siteLeadsError='';if(state.view==='site-leads')render();
 try{
  const {data,error}=await auth.from('cv_site_leads_v1').select('*')
   .eq('owner_user_id',state.user.id).order('created_at',{ascending:false}).limit(200);
  if(error)throw Error(error.message);
  const previous=state.siteLeads;
  const newIds=state.siteLeadsInitialized?newSiteLeadIds(previous,data||[]):[];
  state.siteLeads=data||[];state.siteLeadsInitialized=true;
  const count=newSiteLeadCount(state.siteLeads);
  updateDeviceBadge(count);
  if(newIds.length&&document.visibilityState==='visible'){
   playNewLeadTone();
   delayToast(newIds.length===1?'Novo pedido de orçamento recebido!':'Você recebeu '+newIds.length+' novos pedidos de orçamento.');
  }
 }catch(err){state.siteLeadsError='Não foi possível carregar os pedidos: '+String(err.message||err);}
 finally{state.siteLeadsLoading=false;if(state.user&&state.checkedSession&&['home','more','site-leads'].includes(state.view)&&!modal.open)render();}
}
async function setSiteLeadStatus(id,next){
 if(state.busy||!state.user||state.cloudError)return delayToast('Confira a conexão com o Supabase antes de alterar.');
 const allowed=['em_contato','orcamento_enviado','concluido','arquivado'];
 if(!allowed.includes(next)||!state.siteLeads.some(x=>x.id===id))return;
 state.busy=true;
 try{
  const {data,error}=await auth.from('cv_site_leads_v1').update({status:next})
   .eq('id',id).eq('owner_user_id',state.user.id).select('id,status').single();
  if(error||!data?.id)throw Error(error?.message||'Banco não confirmou a atualização.');
  state.siteLeads=state.siteLeads.map(x=>x.id===id?{...x,status:data.status}:x);
  updateDeviceBadge(newSiteLeadCount(state.siteLeads));render();delayToast('Situação da solicitação atualizada.');
 }catch(err){delayToast('Falha ao atualizar pedido: '+String(err.message||err));}
 finally{state.busy=false;}
}
async function openSiteLeadPhotos(id){
 const lead=state.siteLeads.find(x=>x.id===id);
 if(!lead||!state.user||!auth?.storage)return;
 if(modal.open)modal.close();
 state.editor={kind:'site-lead-photos'};
 modal.innerHTML='<div class="modal-inner"><div class="modal-heading"><h2>Fotos e anexos da obra</h2>'+
  '<button class="small-square" type="button" data-action="close-modal" aria-label="Fechar">×</button></div>'+
  '<p class="fin-helper">As fotos são privadas e podem ser abertas somente por sua conta.</p>'+
  '<div id="site-lead-photos-list" role="region" aria-label="Fotos recebidas"><p>Consultando fotos...</p></div></div>';
 modal.showModal();
 const region=modal.querySelector('#site-lead-photos-list');
 const prefix=lead.id+'/'+lead.upload_token;
 try{
  const {data,error}=await auth.storage.from('cv-site-lead-photos-v1').list(prefix,{limit:10});
  if(error)throw Error(error.message);
  if(!modal.open||state.editor?.kind!=='site-lead-photos')return;
  region.replaceChildren();
  const files=(data||[]).filter(x=>/^[a-f0-9-]{36}\.(jpg|png|webp|pdf)$/i.test(x.name||''));
  if(!files.length){region.textContent='Nenhum arquivo anexado a esta solicitação.';return;}
  region.classList.add('site-lead-photos-grid');
  for(let i=0;i<files.length;i++){
   const path=prefix+'/'+files[i].name;
   const response=await auth.storage.from('cv-site-lead-photos-v1').createSignedUrl(path,3600);
   if(response.error||!response.data?.signedUrl)continue;
   if(!modal.open||state.editor?.kind!=='site-lead-photos')return;
   let signed;
   try{signed=new URL(response.data.signedUrl,'https://rvhnuowqfdugcecgmxnv.supabase.co');}
   catch{continue;}
   if(signed.origin!=='https://rvhnuowqfdugcecgmxnv.supabase.co'||
      !signed.pathname.startsWith('/storage/v1/object/sign/cv-site-lead-photos-v1/'))continue;
   const isPhoto=/\.(jpg|png|webp)$/i.test(files[i].name);
   const link=document.createElement('a');
   link.className='site-lead-photo-tile';
   link.href=signed.href;
   link.target='_blank';
   link.rel='noopener noreferrer';
   link.setAttribute('aria-label',isPhoto?'Abrir foto '+(i+1):'Abrir documento '+(i+1));
   if(isPhoto){
    const photo=document.createElement('img');
    photo.src=signed.href;
    photo.alt='Foto '+(i+1)+' enviada pelo cliente';
    photo.loading='lazy';
    photo.decoding='async';
    photo.referrerPolicy='no-referrer';
    link.append(photo);
   }else{
    const fileIcon=document.createElement('span');
    fileIcon.className='site-lead-pdf-icon';
    fileIcon.textContent='PDF';
    link.append(fileIcon);
   }
   const caption=document.createElement('span');
   caption.textContent=isPhoto?'Foto '+(i+1)+' · tocar para ampliar':'Documento '+(i+1)+' · abrir PDF';
   link.append(caption);
   region.append(link);
  }
  if(!region.childElementCount)region.textContent='Não foi possível abrir os anexos. Atualize a solicitação e tente novamente.';
 }catch(err){if(region?.isConnected)region.textContent='Falha ao consultar fotos: '+String(err.message||err);}
}

function openEditor(kind,id=null,suggested='income'){
 if(!['fixed','variable','employees','payroll','ledger'].includes(kind))return;
 if(state.cloudError){delayToast('Banco indisponível: não é seguro editar antes de sincronizar.');return;}
 if(kind==='payroll'){
  state.editor={kind:'payroll'};
  modal.innerHTML=payrollSettingsView(state.data.payroll);
  modal.showModal();
  return;
 }
 const person=state.data[kind]?.find(x=>x.id===id)||{};
 state.editor={kind,id};
 modal.innerHTML=kind==='ledger'?ledgerEditorView(person,suggested):editorView(kind,person,state.data.payroll);
 modal.showModal();
 if(kind!=='ledger'){toggleContractFields();refreshCltPreview();refreshVariableCostPreview();}
}
function closeEditor(){
 modal.close();modal.innerHTML='';state.editor=null;
}
function refreshCltPreview(){
 const form=modal.querySelector('#record-form'),area=modal.querySelector('#clt-preview');
 if(!form||!area)return;
 const fields=Object.fromEntries(new FormData(form));
 area.innerHTML=cltBreakdownHtml({salary:fields.salary,quantity:fields.quantity,
  benefits:fields.benefits,extras:fields.extras},state.data.payroll);
}
function refreshVariableCostPreview(){
 const form=modal.querySelector('#record-form'),area=modal.querySelector('#variable-cost-preview');
 if(!form||!area)return;
 const item=Object.fromEntries(new FormData(form)),value=variableMonthly(item);
 const quantity=variableQuantity(item);
 if(value===null){
  area.textContent='Informe um preço para calcular o total mensal.';
  return;
 }
 area.textContent='Total variável no mês: '+brl(value)+
  (item.monthQty===''&&quantity===1?' (1 unidade/mês como padrão)':'');
}
async function savePayrollSettings(form){
 if(!state.user||state.cloudError)return;
 const btn=form.querySelector('[type="submit"]');
 if(btn)btn.disabled=true;
 try{
  const fields=Object.fromEntries(new FormData(form));
  const rules=validatePayroll(fields);
  await putPayrollRemote(auth,state.user.id,rules);
  state.data={...state.data,payroll:rules};
  try{safeSave(localStorage,state.user.id,state.data)}catch{/* cache opcional */}
  closeEditor();render();
  delayToast('Encargos da empresa atualizados. Custos CLT recalculados.');
 }catch(err){
  const node=form.querySelector('#form-error');
  if(node){node.textContent=String(err.message||'Falha ao salvar');node.hidden=false;}
 }finally{if(btn)btn.disabled=false;}
}
async function saveCompanySettings(form){
 if(!state.user||state.cloudError||state.busy){delayToast('Não é possível salvar sem sincronizar o banco.');return;}
 const button=form.querySelector('[type="submit"]');
 if(button)button.disabled=true;
 try{
  const input=Object.fromEntries(new FormData(form));
  const next=validateCompany(input,state.data.company);
  await putCompanyRemote(auth,state.user.id,next);
  state.data={...state.data,company:next};
  try{safeSave(localStorage,state.user.id,state.data)}catch{/* cache opcional */}
  render();delayToast('Empresa, tributos, margem e capacidade salvos no Supabase.');
 }catch(err){
  const node=form.querySelector('#company-error');
  if(node){node.textContent=String(err.message||err);node.hidden=false;}
 }finally{if(button)button.disabled=false;}
}
async function chooseTheme(theme){
 if(!THEMES.includes(theme)||!state.user||state.cloudError||state.busy)return;
 if(state.data.company?.theme===theme)return;
 state.busy=true;
 try{
  const next={...state.data.company,theme};
  await putCompanyRemote(auth,state.user.id,next);
  state.data={...state.data,company:next};
  try{safeSave(localStorage,state.user.id,state.data)}catch{/* cache opcional */}
  render();delayToast('Cores do aplicativo atualizadas.');
 }catch(err){delayToast('Falha ao salvar tema: '+String(err.message||err));}
 finally{state.busy=false;}
}
function refreshPricingPreview(){
 const area=mount.querySelector('#pricing-preview');
 if(area)area.innerHTML=pricingPreview(state.data,state.quoteHours,state.quoteExtra);
}
function toggleContractFields(){
 const form=modal.querySelector('#record-form');
 if(!form)return;
 const type=form.elements.contractType?.value||'clt';
 for(const wrap of form.querySelectorAll('[data-contract]')){
  const inactive=wrap.dataset.contract!==type;
  wrap.hidden=inactive;
  for(const control of wrap.querySelectorAll('input,select,textarea,button'))
   control.disabled=inactive;
 }
}
async function importCostPresets(){
 if(!state.user||state.cloudError||state.busy){
  delayToast('Entre na conta com o banco sincronizado para salvar os custos.');
  return;
 }
 const prepared=prepareCostPresets(state.data,()=>crypto.randomUUID());
 const count=prepared.fixed.length+prepared.variable.length;
 if(!count){delayToast('Todos os modelos já estão cadastrados.');return;}
 const button=mount.querySelector('[data-action="import-cost-presets"]');
 if(button){button.disabled=true;button.textContent='Salvando custos no Supabase...';}
 state.busy=true;
 try{
  await putCostPresetsRemote(auth,state.user.id,'fixed',prepared.fixed);
  await putCostPresetsRemote(auth,state.user.id,'variable',prepared.variable);
  // Confirma o conteúdo persistido; preserva os outros cadastros e orçamentos.
  state.data=await fetchRemote(auth,state.user.id);
  try{safeSave(localStorage,state.user.id,state.data)}catch{/* cache opcional */}
  render();
  delayToast(count+' custos sugeridos salvos. Edite os valores reais e exclua o que não utilizar.');
 }catch(err){
  // Uma das duas importações pode ter sido confirmada no banco. A nova leitura
  // preserva o que já foi salvo e permite retentar apenas o que faltou.
  try{
   state.data=await fetchRemote(auth,state.user.id);
   safeSave(localStorage,state.user.id,state.data);
  }catch(fetchError){
   state.cloudError=String(fetchError.message||fetchError);
  }
  render();
  delayToast('Importação parcial ou indisponível: '+String(err.message||err));
 }finally{
  state.busy=false;
  if(button?.isConnected)button.disabled=false;
 }
}
function openMaterialEditor(id=null){
 if(state.cloudError||!state.user)return delayToast('Sincronize o banco antes de editar materiais.');
 const item=state.data.materials.find(x=>x.id===id)||{};
 state.editor={kind:'material',id};
 modal.innerHTML=materialEditorDialog(item);modal.showModal();
}
function openSupplierEditor(id=null){
 if(state.cloudError||!state.user)return delayToast('Sincronize o banco antes de editar fornecedores.');
 const item=state.data.suppliers.find(x=>x.id===id)||{};
 state.editor={kind:'supplier',id};
 modal.innerHTML=supplierEditorDialog(item);modal.showModal();
}
function openMaterialMovement(id,work=null){
 if(state.cloudError||!state.user)return delayToast('Sincronize o banco antes de movimentar o estoque.');
 const item=state.data.materials.find(x=>x.id===id);
 if(!item)return delayToast('Material não encontrado.');
 state.editor={kind:'material-movement',id,work,requestId:crypto.randomUUID()};
 modal.innerHTML=movementDialog(item,state.data.suppliers,work);if(!modal.open)modal.showModal();
}
async function openWorkMaterialPicker(id,kind){
 const owner=state.user?.id;if(!owner||state.cloudError||state.busy)return;
 const order=kind==='standard'?state.data.works.find(x=>x.id===id&&x.status==='in_progress'):kind==='subcontract'&&state.agreementsOwner===owner&&!state.agreementsLoading&&!state.agreementsError?state.subOrders.find(x=>x.budget_id===id&&x.status==='in_progress'):null;
 if(!order)return delayToast('Somente obras em execução podem movimentar materiais.');
 const work={id,kind,label:order.project||order.snapshot?.project||order.snapshot?.title||'Ordem de serviço'};
 state.busy=true;
 try{
  const inventory=await fetchInventoryRemote(auth,owner);if(state.user?.id!==owner)return;
  state.data={...state.data,...inventory};
  state.editor={kind:'work-material-picker',work,owner};modal.innerHTML=workMaterialPicker(work,inventory.materials.filter(m=>m.active!==false));modal.showModal();
 }catch(err){delayToast(String(err.message||err));}finally{state.busy=false;}
}
async function saveMaterial(form){
 const button=form.querySelector('[type=submit]'),error=form.querySelector('#material-error');
 try{
  const input=validateMaterial(Object.fromEntries(new FormData(form)));
  const id=state.editor?.id||crypto.randomUUID(),old=state.data.materials.find(x=>x.id===id);
  const item={...old,...input,id};
  if(button)button.disabled=true;
  await putMaterialRemote(auth,state.user.id,item);
  const inventory=await fetchInventoryRemote(auth,state.user.id);
  state.data={...state.data,...inventory};
  try{safeSave(localStorage,state.user.id,state.data)}catch{}
  closeEditor();render();delayToast('Material salvo e sincronizado.');
 }catch(err){if(error){error.textContent=String(err.message||err);error.hidden=false;}else delayToast(String(err.message||err));}
 finally{if(button)button.disabled=false;}
}
async function saveSupplier(form){
 const button=form.querySelector('[type=submit]'),error=form.querySelector('#supplier-error');
 try{
  const input=validateSupplier(Object.fromEntries(new FormData(form)));
  const id=state.editor?.id||crypto.randomUUID(),item={...input,id};
  if(button)button.disabled=true;
  await putRemote(auth,state.user.id,'suppliers',item);
  const inventory=await fetchInventoryRemote(auth,state.user.id);
  state.data={...state.data,...inventory};
  try{safeSave(localStorage,state.user.id,state.data)}catch{}
  closeEditor();render();delayToast('Fornecedor salvo e sincronizado.');
 }catch(err){if(error){error.textContent=String(err.message||err);error.hidden=false;}else delayToast(String(err.message||err));}
 finally{if(button)button.disabled=false;}
}
async function saveMaterialMovement(form){
 const button=form.querySelector('[type=submit]'),error=form.querySelector('#movement-error');
 const ed=state.editor,owner=state.user?.id;if(!owner||ed?.kind!=='material-movement'||state.busy)return;
 state.busy=true;if(button)button.disabled=true;
 try{
  const material=state.data.materials.find(x=>x.id===form.dataset.materialId);
  const input=Object.fromEntries(new FormData(form));
  const movement=validateMovement({...input,workOrderId:ed.work?.id,workOrderKind:ed.work?.kind},material);
  if(ed.sent&&(!ed.work||JSON.stringify(ed.sent)!==JSON.stringify(input)))throw Error('Confira o histórico e atualize o estoque antes de reenviar uma solicitação anterior.');
  ed.sent=input;
  await createMaterialMovementRemote(auth,owner,{...movement,requestId:ed.requestId});
  const inventory=await fetchInventoryRemote(auth,owner);
  if(state.user?.id!==owner)return;
  state.data={...state.data,...inventory};
  try{safeSave(localStorage,state.user.id,state.data)}catch{}
  closeEditor();render();delayToast('Movimentação registrada. Estoque atualizado.');
 }catch(err){if(error){error.textContent=String(err.message||err);error.hidden=false;}else delayToast(String(err.message||err));}
 finally{state.busy=false;if(button)button.disabled=false;}
}
async function deleteInventoryRecord(kind,id){
 const collection=kind==='materials'?'materials':'suppliers';
 const item=state.data[collection].find(x=>x.id===id);if(!item)return;
 if(!confirm('Excluir "'+item.name+'"? Se houver movimentações vinculadas, o banco bloqueará a exclusão para preservar o histórico.'))return;
 try{
  await deleteRemote(auth,state.user.id,kind,id);
  const inventory=await fetchInventoryRemote(auth,state.user.id);
  state.data={...state.data,...inventory};
  try{safeSave(localStorage,state.user.id,state.data)}catch{}
  closeEditor();render();delayToast('Cadastro excluído.');
 }catch(err){delayToast('Não foi possível excluir: '+String(err.message||err));}
}
async function saveRecord(form){
 if(!state.editor||!state.user)return;
 const {kind,id}=state.editor,input=Object.fromEntries(new FormData(form));
 if(kind==='employees'&&input.contractType==='contractor')input.hours=input.contractHours;
 const submit=form.querySelector('[type=submit]');
 if(submit)submit.disabled=true;
 try{
  const nextRecord=kind==='ledger'?validateEntry(input):validate(kind,input);
  nextRecord.id=id||crypto.randomUUID();
  await putRemote(auth,state.user.id,kind,nextRecord);
  const copy=structuredClone(state.data);
  const ix=copy[kind].findIndex(item=>item.id===id);
  if(ix>=0)copy[kind][ix]=nextRecord;else copy[kind].push(nextRecord);
  state.data=copy;
  try{safeSave(localStorage,state.user.id,copy)}catch{/* cache opcional */}
  closeEditor();render();delayToast('Salvo no Supabase com sucesso.');
 }catch(err){
  const node=form.querySelector('#form-error');
  node.textContent=err.message||'Confira os campos.';node.hidden=false;
 }finally{if(submit)submit.disabled=false;}
}
async function removeRecord(){
 if(!state.editor||!state.user)return;
 const {kind,id}=state.editor,item=state.data[kind].find(x=>x.id===id);
 if(!item)return;
 if(!confirm('Excluir "'+(item.title||item.name)+'"? Esta ação não pode ser desfeita.'))return;
 try{
  await deleteRemote(auth,state.user.id,kind,id);
  const copy=structuredClone(state.data);
  copy[kind]=copy[kind].filter(x=>x.id!==id);
  state.data=copy;
  try{safeSave(localStorage,state.user.id,copy)}catch{/* cache opcional */}
  closeEditor();render();delayToast('Excluído do Supabase.');
 }catch(err){delayToast('Não foi possível excluir: '+err.message);}
}
async function openReversal(id){
 const owner=state.user?.id,item=state.data.ledger.find(x=>x.id===id);
 if(!owner||state.busy||state.cloudError||!item||! /^(SUBMED:|SUBREC:|SUBPAR:)/.test(String(item.reference||'')))return;
 state.busy=true;
 try{const history=await settlementHistory(auth,owner,id);if(state.user?.id!==owner)return;
 state.editor={kind:'settlement-reversal',owner,item};modal.innerHTML=reversalDialog(item,history);modal.showModal();}
 catch(err){delayToast(String(err.message||err));}finally{state.busy=false;}
}
async function saveReversal(form){
 const ed=state.editor,owner=state.user?.id;if(ed?.kind!=='settlement-reversal'||ed.owner!==owner||state.busy)return;
 const button=form.querySelector('[type=submit]'),error=form.querySelector('#reversal-error');state.busy=true;if(button)button.disabled=true;
 try{const raw=Object.fromEntries(new FormData(form));if(raw.confirmed!=='on')throw Error('Confirme a correção da baixa.');
 await reverseSettlement(auth,owner,ed.item,raw.reason);
 if(state.user?.id!==owner)return;
 if(state.editor===ed)closeEditor();
 await refreshAgreements();
 render();delayToast('Baixa corrigida. Conta reaberta e histórico preservado.');
 }catch(err){if(state.user?.id===owner&&error){error.textContent=String(err.message||err);error.hidden=false;}}
 finally{state.busy=false;if(button)button.disabled=false;}
}
async function markPaid(id){
 if(state.busy||state.cloudError||!state.user)return;
 const owner=state.user.id,item=state.data.ledger.find(x=>x.id===id);
 if(!item||item.paidDate)return;
 if(!confirm('Confirmar '+(item.kind==='income'?'recebimento':'pagamento')+' de '+item.title+' na data de hoje?'))return;
 state.busy=true;
 try{
  const next={...item,paidDate:localToday()};
  if(/^(SUBMED:|SUBREC:|SUBPAR:)/.test(String(item.reference||''))){
   const {data,error}=await auth.from('cv_financial_entries_v1').update({paid_date:next.paidDate}).eq('id',item.id).eq('user_id',owner).is('paid_date',null).select('id').single();
   if(error||data?.id!==item.id)throw Error(error?.message||'Banco não confirmou pagamento.');
  }else await putRemote(auth,owner,'ledger',next);
  if(state.user?.id!==owner)return;
  state.data={...state.data,ledger:state.data.ledger.map(e=>e.id===id?next:e)};
  try{safeSave(localStorage,state.user.id,state.data)}catch{/* cache opcional */}
  render();delayToast('Baixa financeira registrada no Supabase.');
 }catch(err){delayToast('Falha ao registrar baixa: '+String(err.message||err));}
 finally{state.busy=false;}
}

function newBudget(){
 state.budgetSection='details';state.budgetCatalogSearch='';
 if(state.cloudError){delayToast('Banco indisponível: não será criado rascunho offline.');return;}
 state.budgetDraft={id:null,title:'Proposta CIVOLTEN',customer:'',
  project:'',location:'',expiresOn:'',notes:'',items:[],
  commercial:{laborOnly:true,schedule:{goal:'crew',startDate:localToday(),pricingMode:'hours'}},
  pricing:createPricingSnapshot(state.data),status:'draft',demo:false,createdAt:null};
 state.budgetError='';go('budget-edit');
}
function cloneBudget(id){
 state.budgetSection='details';
 const original=state.data.budgets.find(x=>x.id===id);
 if(!original)return;
 const next=structuredClone(original);
 next.id=null;next.createdAt=null;next.title=('Nova proposta - '+original.title).slice(0,180);
 next.demo=false;next.status='draft';
 next.items=next.items.map(item=>({
  ...item,id:crypto.randomUUID(),source:item.source==='demo'?'manual':item.source,
  sourceCode:item.source==='demo'?'':item.sourceCode,
  directCost:0,
  laborHours:item.source==='demo'?'':item.laborHours
 }));
 next.commercial={...(next.commercial||{}),laborOnly:true};
 next.pricing=original.pricing?.mode==='subcontract'?structuredClone(original.pricing):createPricingSnapshot(state.data);
 state.budgetCatalogSearch='';state.budgetDraft=next;state.budgetError='';
 go('budget-edit');
 delayToast('Cópia de mão de obra criada. Confira HH, escopo e valores antes de salvar.');
}
function openBudget(id){
 state.budgetSection='details';state.budgetCatalogSearch='';
 const found=state.data.budgets.find(x=>x.id===id);
 if(!found)return;
 state.budgetDraft=structuredClone(found);
 // Rascunhos anteriores sem fotografia de custos recebem a base atual no formulario.
 // O registro salvo so muda quando o usuario clicar em Salvar.
 if(state.budgetDraft.demo===false&&!state.budgetDraft.pricing)
  state.budgetDraft.pricing=createPricingSnapshot(state.data);
 state.budgetError='';go('budget-edit');
}
function updateBudgetField(element){
 const draft=state.budgetDraft;
 if(!draft||state.view!=='budget-edit')return false;
 const scheduleKey=element.dataset.scheduleField;
 if(scheduleKey){
  draft.commercial={...(draft.commercial||{}),
   schedule:{...(draft.commercial?.schedule||{}),[scheduleKey]:element.value}};
  if(scheduleKey==='goal'&&element.value==='days'&&!draft.commercial.schedule.days)
   draft.commercial.schedule.days=companyConfig(state.data.company).productiveDays||22;
  if(scheduleKey==='goal'||scheduleKey==='pricingMode'){render();return true;}
  const timeline=mount.querySelector('#budget-schedule-preview');
  if(timeline)timeline.innerHTML=budgetSchedulePreview(state.data,draft);
  const price=mount.querySelector('#budget-price-preview');
  if(price)price.innerHTML=budgetPreview(draft);
  let ready=false;try{ready=!!priceBudget(draft)}catch{/* formulário incompleto */}
  for(const btn of mount.querySelectorAll('[data-action="budget-print"],[data-action="budget-export"]'))
   btn.disabled=!ready;
  return true;
 }
 const key=element.dataset.budgetField;
 if(!key)return false;
 if(key==='customerSelect'){
  const client=[...state.nfseClients,...state.individualClients].find(c=>c.id===element.value);
  draft.customerRef=client?{id:client.id,kind:client.kind==='cpf'?'cpf':'cnpj',document:client.cpf||client.cnpj,name:client.legal_name}:null;
  if(client)draft.customer=client.legal_name;
  const field=mount.querySelector('#budget-form [name="customer"]');
  if(field&&client)field.value=client.legal_name;
  return true;
 }
 if(key==='subcontractTax'||key==='subcontractMargin'){
  if(draft.pricing?.mode!=='subcontract')return true;
  draft.pricing={...draft.pricing,[key==='subcontractTax'?'taxPct':'marginPct']:element.value};
  const node=mount.querySelector('#budget-price-preview');if(node)node.innerHTML=budgetPreview(draft);return true;
 }
 if(key==='laborOnly'){
  const next=element.value==='true';
  if(draft.pricing?.mode==='subcontract'&&!next){element.value='true';delayToast('Empreitada disponível somente para mão de obra.');return true;}
  if(next&&draft.items.some(item=>Number(item.directCost||0)>0)){
   element.value='false';
   delayToast('Há materiais ou equipamentos informados nos serviços. Zere esses valores antes de mudar para somente mão de obra.');
   return true;
  }
  draft.commercial={...(draft.commercial||{}),laborOnly:next};
  render();return true;
 }
 const container=element.closest('[data-budget-item]');
 if(container){
  const item=draft.items.find(x=>x.id===container.dataset.budgetItem);
  if(item&&['description','unit','quantity','laborHours','directCost'].includes(key))
   item[key]=element.value;
 }else if(['paymentTerms','executionTerm','warrantyTerms','scopeNotes','companyContact','companyDocument','pricePresentation'].includes(key)){
  draft.commercial={...(draft.commercial||{}),[key]:element.value};
 }else if(['title','customer','project','location','expiresOn','notes'].includes(key)){
  draft[key]=element.value;
  if(key==='customer'){
   const matches=[...state.nfseClients,...state.individualClients].filter(c=>c.legal_name===element.value);
   draft.customerRef=matches.length===1?{id:matches[0].id,kind:matches[0].kind==='cpf'?'cpf':'cnpj',document:matches[0].cpf||matches[0].cnpj,name:matches[0].legal_name}:null;
  }
 }
 const node=mount.querySelector('#budget-price-preview');
 if(node)node.innerHTML=budgetPreview(draft);
 return true;
}
function openBudgetService(service,editing=false){
 if(!state.budgetDraft)return;
 state.editor={kind:'budget-service',id:editing?service.id:null,service:structuredClone(service)};
 modal.innerHTML=budgetServiceDialog(service,editing,
  state.budgetDraft.pricing||createPricingSnapshot(state.data),
  state.budgetDraft.commercial?.schedule?.pricingMode||'hours',
  state.budgetDraft.commercial?.laborOnly===true);
 modal.showModal();
 modal.querySelector('[name="description"]')?.focus();
}
function openCatalogItem(code){
 const template=catalogByCode(state.data.catalog,code);
 if(!template)return;
 const record=template;
 state.editor={kind:'catalog',code};
 modal.innerHTML=catalogEditorDialog(record);
 modal.showModal();
}
async function saveCatalogItem(form){
 if(state.editor?.kind!=='catalog'||!state.user||state.cloudError||state.busy)return;
 const error=form.querySelector('#catalog-form-error');
 const submit=form.querySelector('[type="submit"]');
 try{
  const base=catalogByCode(state.data.catalog,state.editor.code);
  const previous=(state.data.catalog||[]).find(x=>x.code===state.editor.code);
  const value=validateCatalogRecord({...Object.fromEntries(new FormData(form)),
   directCost:previous?.directCost??null},base,previous?.id);
  value.id=value.id||crypto.randomUUID();
  state.busy=true;if(submit)submit.disabled=true;
  await putRemote(auth,state.user.id,'catalog',value);
  const copy=structuredClone(state.data);
  copy.catalog=[...(copy.catalog||[]).filter(x=>x.code!==value.code),value];
  state.data=copy;
  try{safeSave(localStorage,state.user.id,copy)}catch{/* cache opcional */}
  closeEditor();render();delayToast('Serviço e produtividade salvos no Supabase.');
 }catch(err){
  if(error){error.textContent=String(err.message||err);error.hidden=false;}
  else delayToast(String(err.message||err));
 }finally{state.busy=false;if(submit?.isConnected)submit.disabled=false;}
}
function bestHeader(rows){
 let best=0,score=0;
 for(let i=0;i<Math.min(rows.length,25);i++){
  const row=(rows[i]||[]).join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const value=Number(/cod|codigo/.test(row))+Number(/descri|servico/.test(row))+Number(/unidade|unid/.test(row));
  if(value>score){best=i;score=value;}
 }
 return best;
}
function inferImportMonth(filename){
 const names={JAN:'01',FEV:'02',MAR:'03',ABR:'04',MAI:'05',JUN:'06',
  JUL:'07',AGO:'08',SET:'09',OUT:'10',NOV:'11',DEZ:'12'};
 const m=String(filename||'').toUpperCase().match(/(JAN|FEV|MAR|ABR|MAI|JUN|JUL|AGO|SET|OUT|NOV|DEZ)[_\s.-]*(20)?(\d{2})/);
 return m?(m[2]?'20':'20')+m[3]+'-'+names[m[1]]:'';
}
async function loadCatalogImportFile(file){
 if(!file||!state.user||state.cloudError||state.busy)return;
 try{
  const sheets=await readCatalogFile(file);
  const selectedSheet=Math.max(0,sheets.findIndex(x=>x.rows.length>2));
  const headerIndex=bestHeader(sheets[selectedSheet].rows);
  state.catalogImport={fileName:file.name,sheets,selectedSheet,headerIndex,
   mapping:suggestColumns(sheets[selectedSheet].rows,headerIndex),
   source:state.catalogImport?.source||'siurb',month:state.catalogImport?.month||inferImportMonth(file.name)};
  render();delayToast('Planilha aberta. Confira aba, colunas e competencia antes de importar.');
 }catch(err){delayToast('Erro ao abrir planilha: '+String(err.message||err));}
}
async function saveCatalogImport(){
 if(!state.user||state.cloudError||state.busy||!state.catalogImport){
  delayToast('Carregue a planilha com a conta sincronizada.');return;
 }
 const cfg=state.catalogImport;
 try{
  const sheet=cfg.sheets[cfg.selectedSheet];
  const result=buildCatalogImport(sheet.rows,{source:cfg.source,month:cfg.month,
   headerIndex:cfg.headerIndex,mapping:cfg.mapping,existing:state.data.catalog});
  if(result.items.length>20000)throw Error('Maximo de 20 mil servicos por importacao.');
  state.busy=true;
  const btn=mount.querySelector('[data-action="catalog-import-save"]');
  if(btn){btn.disabled=true;btn.textContent='Gravando servicos no Supabase...';}
  for(let i=0;i<result.items.length;i+=100){
   const part=result.items.slice(i,i+100).map(x=>({...x,id:x.id||crypto.randomUUID()}));
   await putCatalogBatchRemote(auth,state.user.id,part);
  }
  state.data=await fetchRemote(auth,state.user.id);
  try{safeSave(localStorage,state.user.id,state.data)}catch{}
  state.catalogImport=null;state.catalogCategory='all';render();
  delayToast(result.items.length+' servicos importados. '+result.loadedLabor+
    ' coeficientes HH lidos; '+result.skipped+' linhas ignoradas.');
 }catch(err){
  try{state.data=await fetchRemote(auth,state.user.id);
   safeSave(localStorage,state.user.id,state.data);}catch(loadErr){
    state.cloudError=String(loadErr.message||loadErr);
  }
  render();
  delayToast('Importacao interrompida: '+String(err.message||err));
 }finally{state.busy=false;}
}
function refreshBudgetCatalogResults(){
 const area=mount.querySelector('#budget-catalog-results');
 if(area)area.innerHTML=budgetCatalogResults(state.data.catalog,state.budgetCatalogSearch);
}
function addBudgetItem(code='manual'){
 if(!state.budgetDraft)return;
 if(state.budgetDraft.items.length>=100){delayToast('Máximo de 100 serviços por orçamento.');return;}
 try{
  const id=crypto.randomUUID();
  if(code==='manual'){openBudgetService(createService('manual',id));return;}
  const record=catalogByCode(state.data.catalog,code);
  if(!record)throw Error('Serviço não encontrado na sua conta. Sincronize o catálogo.');
  const item=catalogToBudgetItem(record,id);
  if(state.budgetDraft.commercial?.laborOnly===true)item.directCost=0;
  openBudgetService(item);
 }catch(err){delayToast(String(err.message||err));}
}
function editBudgetItem(id){
 const service=state.budgetDraft?.items.find(item=>item.id===id);
 if(service)openBudgetService(service,true);
}
function refreshBudgetServiceEstimate(){
 const form=modal.querySelector('#budget-service-form');
 const container=modal.querySelector('#budget-service-estimate');
 if(!form||!container||!state.budgetDraft)return;
 const fields=Object.fromEntries(new FormData(form));
 container.innerHTML=budgetServiceEstimate(fields,
  state.budgetDraft.pricing||createPricingSnapshot(state.data),
  state.budgetDraft.commercial?.schedule?.pricingMode||'hours',
  state.budgetDraft.commercial?.laborOnly===true);
}
function saveBudgetService(form){
 if(state.editor?.kind!=='budget-service'||!state.budgetDraft)return;
 if(!form.reportValidity())return;
 const errorNode=form.querySelector('#budget-service-error');
 try{
  const input=Object.fromEntries(new FormData(form));
  const service=validateBudgetItem({...state.editor.service,...input,
   ...(state.budgetDraft.commercial?.laborOnly===true?{directCost:0}:{})});
  if(state.budgetDraft.pricing?.mode==='subcontract'&&!(service.contractorRate>0))throw Error('Informe o custo terceirizado por unidade.');
  const index=state.budgetDraft.items.findIndex(item=>item.id===service.id);
  if(state.editor.id){
   if(index<0)throw Error('Serviço não encontrado no orçamento.');
   state.budgetDraft.items[index]=service;
  }else{
   if(index>=0)throw Error('Identificador de serviço duplicado.');
   if(state.budgetDraft.items.length>=100)throw Error('Máximo de 100 serviços por orçamento.');
   state.budgetDraft.items.push(service);
  }
  closeEditor();state.budgetError='';render();
  mount.querySelectorAll('[data-budget-item]').forEach(card=>{
   if(card.dataset.budgetItem===service.id)card.scrollIntoView({block:'center',behavior:'instant'});
  });
 }catch(err){
  if(errorNode){errorNode.textContent=String(err.message||err);errorNode.hidden=false;}
 }
}
function removeBudgetItem(id){
 if(!state.budgetDraft)return;
 state.budgetDraft.items=state.budgetDraft.items.filter(x=>x.id!==id);
 state.budgetError='';render();
}
function regularizeBudget(){
 const draft=state.budgetDraft;
 if(!draft||draft.demo===false&&!draft.items.some(item=>item.source==='demo'))return;
 if(!confirm('Os serviços e valores deste orçamento anterior precisam de revisão. Para uso comercial, confira cada item, informe as horas de trabalho e os custos reais e atualize a base de precificação. Continuar?'))return;
 draft.items=draft.items.map(item=>item.source==='demo'?{
  ...item,source:'manual',sourceCode:'',
  description:String(item.description||'').replace(/\s*\(exemplo\)\s*$/i,'').trim(),
  laborHours:'',directCost:''
 }:item);
 draft.demo=false;
 draft.pricing=createPricingSnapshot(state.data);
 state.budgetError='';
 render();
 delayToast('Revise cada serviço, preencha os custos e atualize a precificação antes de salvar ou emitir a proposta.');
}
function switchBudgetMode(){
 const d=state.budgetDraft;if(!d||d.items.length||d.id&&((state.data.works||[]).some(w=>w.budgetId===d.id)||(state.data.invites||[]).some(i=>i.budgetId===d.id)))return;
 if(d.pricing?.mode==='subcontract')d.pricing=createPricingSnapshot(state.data);
 else{
  const cfg=companyConfig(state.data.company);
  d.pricing={mode:'subcontract',taxPct:cfg.reviewed?cfg.taxPct:'',marginPct:cfg.reviewed?cfg.marginPct:'',companyName:cfg.companyName||'CIVOLTEN',capturedOn:localToday()};
  d.commercial={...d.commercial,laborOnly:true,schedule:{goal:'crew',pricingMode:'hours',startDate:localToday()}};
 }
 render();
}
function refreshBudgetPricing(){
 if(!state.budgetDraft||state.budgetDraft.pricing?.mode==='subcontract')return;
 const base=createPricingSnapshot(state.data);
 if(!base){state.budgetError='Complete os custos e a configuração da empresa antes de atualizar o preço.';render();return;}
 state.budgetDraft.pricing=base;state.budgetError='';render();
 delayToast('Base de custo atualizada neste rascunho. Salve para confirmar.');
}
async function saveBudget(form){
 if(!state.user||!state.budgetDraft||state.busy||state.cloudError)return;
 const button=form.querySelector('[type=submit]');
 if(button)button.disabled=true;state.busy=true;
 try{
  const f=Object.fromEntries(new FormData(form));
  const draft={...state.budgetDraft};
  if(draft.id&&(state.data.works?.some(w=>w.budgetId===draft.id)||
   state.data.invites?.some(i=>i.budgetId===draft.id)))
   throw Error('Proposta já enviada ou aprovada. Use Duplicar para criar uma nova versão.');
  for(const key of ['title','customer','project','location','notes','expiresOn'])
   if(key in f)draft[key]=f[key];
  draft.commercial={...(draft.commercial||{})};
  for(const key of ['paymentTerms','executionTerm','warrantyTerms','scopeNotes','companyContact','companyDocument','pricePresentation'])
   if(key in f)draft.commercial[key]=f[key];
  if('laborOnly' in f)draft.commercial.laborOnly=f.laborOnly==='true';
  if(draft.demo!==false||draft.items.some(item=>item.source==='demo'))
   throw Error('Revise os itens e custos do orçamento anterior antes de salvar como proposta comercial.');
  draft.pricing=draft.pricing||createPricingSnapshot(state.data);
  const valid=validateBudget(draft);
  const audit=auditBudgetFinancials(valid);
  if(!audit.ok)throw Error('Auditoria financeira: '+audit.errors.join('; '));
  valid.id=state.budgetDraft.id||crypto.randomUUID();
  valid.createdAt=state.budgetDraft.createdAt||new Date().toISOString();
  await putRemote(auth,state.user.id,'budgets',valid);
  const copy=structuredClone(state.data);
  const index=copy.budgets.findIndex(x=>x.id===valid.id);
  if(index>=0)copy.budgets[index]=valid;else copy.budgets.push(valid);
  state.data=copy;
  try{safeSave(localStorage,state.user.id,copy)}catch{/* cache opcional */}
  state.budgetDraft=null;state.budgetError='';go('budgets');
  delayToast('Orçamento CIVOLTEN salvo no Supabase.');
 }catch(err){
  state.budgetError=String(err.message||err);render();
 }finally{state.busy=false;if(button)button.disabled=false;}
}
async function removeBudget(id=state.budgetDraft?.id){
 if(!id||!state.user||state.busy||state.cloudError)return;
 const item=(state.data.budgets||[]).find(b=>b.id===id);
 if(!item){delayToast('Orçamento não encontrado. Sincronize a conta.');return;}
 // Destruição somente após a confirmação explícita do proprietário.
 if(!confirm(budgetDeletionPrompt(item,state.data)))return;
 const userId=state.user.id;
 const context=budgetDeletionContext(state.data,id);
 state.busy=true;
 try{
  await deleteRemote(auth,userId,'budgets',id);
  // O Supabase revoga links pendentes e mantém snapshots de histórico/obra.
  const copy=structuredClone(state.data);
  copy.budgets=copy.budgets.filter(b=>b.id!==id);
  if(context.pending)copy.invites=copy.invites.map(i=>
   i.budgetId===id&&i.status==='pending'?{...i,status:'revoked'}:i);
  if(state.user?.id!==userId)return;
  state.data=copy;
  try{safeSave(localStorage,userId,copy)}catch{/* cache opcional */}
  state.budgetDraft=null;state.budgetError='';
  go('budgets');
  delayToast('Orçamento excluído permanentemente. Histórico da obra e aceites preservado.');
  // Confere revogação e histórico no Supabase; o resultado já confirmado não reverte.
  try{
   const fresh=await fetchRemote(auth,userId);
   if(state.user?.id===userId){
    state.data=fresh;
    try{safeSave(localStorage,userId,fresh)}catch{}
    if(state.view==='budgets')render();
   }
  }catch{
   if(state.user?.id===userId)
    delayToast('Orçamento excluído. Atualize mais tarde para sincronizar o histórico.');
  }
 }catch(err){
  delayToast('Não foi possível excluir o orçamento: '+String(err.message||err));
 }finally{state.busy=false;}
}

function applyScheduleTerm(){
 if(!state.budgetDraft)return;
 let plan;try{plan=getBudgetSchedule(state.data,state.budgetDraft)}catch(err){
  delayToast(String(err.message||err));return;
 }
 const term=suggestExecutionTerm(plan);
 if(!term){delayToast('Adicione serviços e defina um cronograma antes de aplicar o prazo.');return;}
 const existing=state.budgetDraft.commercial?.executionTerm||'';
 if(existing.trim()&&existing.trim()!==term&&!confirm('Substituir o prazo comercial atual pelo prazo estimado do cronograma?'))return;
 state.budgetDraft.commercial={...state.budgetDraft.commercial,executionTerm:term};
 render();delayToast('Prazo estimado aplicado à proposta. Salve o orçamento para confirmar.');
}
function exportSchedule(){
 if(!state.budgetDraft)return;
 try{
  const plan=getBudgetSchedule(state.data,state.budgetDraft);
  if(!plan?.days||!plan.totalHours)throw Error('Adicione serviços com horas antes de exportar o cronograma.');
  const blob=new Blob([scheduleCsv(plan)],{type:'text/csv;charset=utf-8'});
  const url=URL.createObjectURL(blob),link=document.createElement('a');
  link.href=url;link.download='civolten-cronograma-preliminar.csv';
  document.body.appendChild(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
 }catch(err){delayToast(String(err.message||err));}
}
function confirmLaborOnlyScope(budget){
 const items=laborOnlyScopeWarnings(budget);
 if(!items.length)return true;
 return confirm('Atenção: esta proposta é SOMENTE DE MÃO DE OBRA, mas há serviço(s) que parecem incluir fornecimento, compra ou locação:\n\n'+
  items.slice(0,3).join('\n')+
  '\n\nConfirme o escopo, as HH e o que o cliente fornecerá. Deseja continuar gerando o documento?');
}
async function printScheduleForField(fromWork=false){
 const old=document.getElementById('field-schedule-print-root');
 if(old)old.remove();
 const div=document.createElement('div');
 div.id='field-schedule-print-root';
 try{
  let plan,context;
  if(fromWork){
   const work=workCurrent();
   if(!work)throw Error('Abra primeiro a obra para gerar seu cronograma.');
   plan=workSchedulePlan(work);
   context={ref:work.contractRef,customer:work.customer,project:work.project,
    items:work.budgetSnapshot.items};
  }else{
   const draft=state.budgetDraft;
   if(!draft)throw Error('Abra um orçamento para gerar seu cronograma.');
   const ref=assertSavedBudgetForPdf(draft,state.data.budgets.find(b=>b.id===draft.id));
   if(!confirmLaborOnlyScope(draft))return;
   plan=getBudgetSchedule(state.data,draft);
   context={ref,customer:draft.customer,project:draft.project||draft.title,
    title:draft.title,items:draft.items};
  }
  div.innerHTML=printableFieldSchedule(plan,context);
  document.body.appendChild(div);
  const photos=[...div.querySelectorAll('img')];
  await Promise.all(photos.map(img=>typeof img.decode==='function'?
   img.decode().catch(()=>{}):Promise.resolve()));
  if(photos.some(img=>!img.complete||!img.naturalWidth))
   throw Error('Não foi possível carregar o logotipo da CIVOLTEN. Confira a conexão.');
  if(document.fonts?.ready)await document.fonts.ready;
  window.addEventListener('afterprint',()=>div.remove(),{once:true});
  window.print();
 }catch(err){
  div.remove();
  delayToast('Cronograma PDF indisponível: '+String(err.message||err));
 }
}
function exportBudget(){
 if(!state.budgetDraft)return;
 try{
  const csv=budgetCsv(state.budgetDraft),blob=new Blob([csv],{type:'text/csv;charset=utf-8'});
  const url=URL.createObjectURL(blob),link=document.createElement('a');
  link.href=url;link.download='civolten-orcamento-civolten.csv';
  document.body.appendChild(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
 }catch(err){delayToast(String(err.message||err));}
}
async function printBudget(){
 try{
  assertSavedBudgetForPdf(state.budgetDraft,state.data.budgets.find(b=>b.id===state.budgetDraft?.id));
  if(!confirmLaborOnlyScope(state.budgetDraft))return;
  if(!state.budgetDraft||!priceBudget(state.budgetDraft))
   throw Error('Configure e calcule os valores antes de gerar o PDF.');
  render();
  if(!mount.querySelector('.budget-pdf-v5 .proposal-page'))
   throw Error('Proposta Signature indisponível. Atualize o aplicativo e tente novamente.');
  // A arte enviada para o GitHub deve estar decodificada ANTES da prévia Android.
  // Caso contrário o Chrome pode gerar a página sem o fundo fotográfico.
  const cover=mount.querySelector('.proposal-cover-background');
  if(!cover)throw Error('Imagem de fundo da proposta não encontrada.');
  if((!cover.complete||!cover.naturalWidth)&&typeof cover.decode==='function')
   await cover.decode();
  if(!cover.naturalWidth)
   throw Error('Não foi possível carregar a imagem da capa. Verifique a conexão e tente novamente.');
  window.print();
 }catch(err){delayToast(String(err.message||err));}
}


function openWork(id){
 const work=state.data.works?.find(w=>w.id===id);
 if(!work)return delayToast('Ordem de serviço não encontrada. Sincronize a conta.');
 state.workId=id;state.workSection='summary';go('work-detail');
}
function workCurrent(){
 return state.data.works?.find(w=>w.id===state.workId)||null;
}

async function createInviteForBudget(budgetId){
 if(state.busy||state.cloudError||!state.user)return;
 const budget=state.data.budgets.find(x=>x.id===budgetId);
 if(!budget)return delayToast('Salve primeiro a proposta no banco.');
 if(budget.pricing?.mode==='subcontract')return delayToast('Aceite online de empreitada ainda não liberado.');
 if(state.data.invites.some(x=>x.budgetId===budgetId))
  return delayToast('Esta proposta já possui um link. Use copiar link ou duplique a proposta.');
 if(state.data.works.some(x=>x.budgetId===budgetId))
  return delayToast('A obra já foi formalizada. Não é possível criar novo convite.');
 if(budget.demo!==false||budget.commercial?.laborOnly!==true)
  return delayToast('Somente propostas reais e exclusivas de mão de obra podem ser enviadas.');
 let priced,validUntil;
 try{
  priced=priceBudget(budget);
  validUntil=proposalValidUntil(budget);
  if(!priced?.totalSale||!priced.rows?.length)throw Error('Preço e serviços indisponíveis.');
 }catch(err){delayToast(String(err.message||err));return;}
 if(!confirm('Habilitar aceite/recusa online desta proposta? Valor, serviços e condições ficarão congelados. Depois, gere o PDF atualizado e envie ao cliente.'))return;
 state.busy=true;
 try{
  const invitation={
   id:crypto.randomUUID(),budgetId,token:createProposalToken(),
   budgetSnapshot:structuredClone(budget),totalCents:priced.totalSale,
   validUntil,status:'pending'
  };
  await putRemote(auth,state.user.id,'invites',invitation);
  const invitations=await fetchInvitesRemote(auth,state.user.id);
  state.data={...state.data,invites:invitations};
  try{safeSave(localStorage,state.user.id,state.data)}catch{}
  render();
  delayToast('Link de aceite ativado. Abra o orçamento, gere o PDF e envie ao cliente.');
 }catch(err){delayToast('Não foi possível ativar o link: '+String(err.message||err));}
 finally{state.busy=false;}
}
async function copyInviteForBudget(budgetId){
 const i=(state.data.invites||[]).find(x=>x.budgetId===budgetId);
 if(!i||i.status==='revoked')return delayToast('Link indisponível.');
 const url=proposalResponseUrl(i.token);
 try{
  if(!navigator.clipboard?.writeText)throw Error('Copiar manualmente');
  await navigator.clipboard.writeText(url);
  delayToast('Link copiado. Envie ao cliente com a proposta PDF.');
 }catch{
  window.prompt('Copie este link e envie ao cliente:',url);
 }
}
async function revokeInviteForBudget(budgetId){
 const i=(state.data.invites||[]).find(x=>x.budgetId===budgetId);
 if(!i||i.status!=='pending'||state.cloudError||state.busy)return;
 if(!confirm('Revogar o acesso do cliente a este link de proposta? Esta ação não apaga seu histórico.'))return;
 state.busy=true;
 try{
  await revokeProposalRemote(auth,state.user.id,budgetId);
  state.data={...state.data,invites:await fetchInvitesRemote(auth,state.user.id)};
  try{safeSave(localStorage,state.user.id,state.data)}catch{}
  render();delayToast('Link revogado. Para alterar a proposta, crie uma nova versão.');
 }catch(err){delayToast(String(err.message||err));}
 finally{state.busy=false;}
}
async function refreshInviteReplies(){
 if(!state.user||state.authBusy||state.busy||state.cloudError||document.hidden)return;
 try{
  const previous=state.data.invites||[];
  const {invites:current,reads}=await fetchProposalRepliesRemote(auth,state.user.id);
  const answered=current.filter(x=>['accepted','declined'].includes(x.status)&&
    previous.some(p=>p.id===x.id&&p.status==='pending'));
  const changed=JSON.stringify(current.map(x=>[x.id,x.status,x.respondedAt]))!==
   JSON.stringify(previous.map(x=>[x.id,x.status,x.respondedAt]))||
   JSON.stringify(reads.map(x=>x.inviteId))!==
   JSON.stringify((state.data.reads||[]).map(x=>x.inviteId));
  if(changed){
   state.data={...state.data,invites:current,reads};
   try{safeSave(localStorage,state.user.id,state.data)}catch{}
   if(['home','budgets','budget-edit','inbox','inbox-detail','more'].includes(state.view))
    render();
  }
  if(answered.length){
   const last=answered.at(-1);
   const budget=state.data.budgets.find(b=>b.id===last.budgetId);
   const name=budget?.customer||last.respondentName||'Cliente';
   delayToast((last.status==='accepted'?'ACEITE':'RECUSA')+' de '+name+
    ' recebido! Abra a Central de Respostas.');
  }
 }catch{/* A sincronização normal informa erros de conexão. */}
}
async function openInboxReply(id){
 const invite=(state.data.invites||[]).find(i=>i.id===id);
 if(!invite)return delayToast('Resposta não encontrada. Atualize a Central de Respostas.');
 state.replyId=id;go('inbox-detail');
 if((invite.status==='accepted'||invite.status==='declined')&&
   !responseSeen(state.data,invite)){
  if(state.cloudError)return delayToast('Não foi possível marcar a resposta como lida: sem conexão com o banco.');
  try{
   await markResponseReadRemote(auth,state.user.id,invite.id);
   if(!responseSeen(state.data,invite)){
    state.data={...state.data,reads:[...(state.data.reads||[]),
     {id:invite.id,inviteId:invite.id,seenAt:new Date().toISOString()}]};
    try{safeSave(localStorage,state.user.id,state.data)}catch{}
   }
   render();
  }catch(err){delayToast('Não foi possível guardar a leitura: '+String(err.message||err));}
 }
}
function openWorkApproval(budgetId){
 if(state.busy||state.cloudError)return;
 const b=state.data.budgets.find(x=>x.id===budgetId);
 if(!b)return delayToast('Salve o orçamento no Supabase antes de criar a obra.');
 if(b.pricing?.mode==='subcontract')return delayToast('Ordens de serviço por empreitada ainda não liberadas.');
 const invitation=state.data.invites.find(x=>x.budgetId===budgetId);
 if(invitation&&invitation.status!=='accepted')
  return delayToast(invitation.status==='pending'?'Aguarde a resposta do cliente ao PDF.':
   'A proposta foi recusada. Duplique e envie uma nova versão.');
 if(state.data.works.some(x=>x.budgetId===budgetId)){
  openWork(state.data.works.find(x=>x.budgetId===budgetId).id);return;
 }
 if(b.commercial?.laborOnly!==true){
  delayToast('Esta proposta é anterior ao escopo somente mão de obra. Crie uma nova proposta sem materiais antes de aprovar.');return;
 }
 try{
  if(!priceBudget(b))throw Error('Revise o custo e os serviços antes de aprovar.');
  state.editor={kind:'work-approve',budgetId};
  modal.innerHTML=workApprovalDialog(b,invitation?.status==='accepted'?invitation:null);
  modal.showModal();
 }catch(err){delayToast(String(err.message||err));}
}
function openWorkForm(kind,id=null){
 if(state.busy||state.cloudError)return;
 const work=workCurrent();
 if(!work)return;
 state.editor={kind,id,workId:work.id};
 if(kind==='work-log')modal.innerHTML=workLogDialog(work,state.data.employees);
 else if(kind==='work-measure')modal.innerHTML=workMeasurementDialog(work,state.data.measurements);
 else if(kind==='work-bill'){
  const measure=state.data.measurements.find(x=>x.id===id&&x.workOrderId===work.id);
  if(!measure||measure.status!=='approved')return delayToast('Aprove a medição antes de cobrar.');
  if(state.data.ledger.some(x=>x.reference==='MED:'+id))return delayToast('Medição já lançada no Financeiro.');
  const billingAudit=auditWorkBilling(work,state.data.measurements,state.data.ledger);
  if(!billingAudit.ok)return delayToast('Auditoria do faturamento: '+billingAudit.errors.join('; '));
  modal.innerHTML=workBillingDialog(measure);
 }else return;
 modal.showModal();
}
function openFieldTracking(){
 const work=workCurrent();
 if(!work)return delayToast('Abra uma obra para acompanhar o cronograma.');
 state.fieldFilter='all';state.fieldSearch='';
 go('field-progress');
}
function openFieldEdit(itemId){
 if(state.cloudError||state.busy)return delayToast('Sincronize o banco antes de editar o campo.');
 const work=workCurrent();
 if(!work||work.status!=='in_progress')
  return delayToast('É necessário iniciar a execução para atualizar o cronograma digital.');
 try{
  const old=fieldRecord(state.data,work.id,itemId);
  state.editor={kind:'field-progress',workId:work.id,itemId};
  modal.innerHTML=fieldEditDialog(work,state.data,itemId);
  modal.showModal();
  if(old?.photoPaths?.length){
   void showFieldPhotos(auth,old.photoPaths,modal.querySelector('#field-existing-photos'));
  }
 }catch(err){delayToast(String(err.message||err));}
}
async function saveFieldEdit(form){
 if(state.busy||state.cloudError||!state.user||state.editor?.kind!=='field-progress')return;
 const work=workCurrent(),itemId=state.editor.itemId;
 const previous=work?fieldRecord(state.data,work.id,itemId):null;
 const button=form.querySelector('[type="submit"]'),error=form.querySelector('#field-form-error');
 let uploaded=[];
 state.busy=true;if(button)button.disabled=true;
 try{
  const input=Object.fromEntries(new FormData(form));
  input.itemId=itemId;input.photoPaths=previous?.photoPaths||[];
  const row=validateFieldUpdate(work,state.data,input,previous?.id||crypto.randomUUID());
  const files=form.elements.photos?.files;
  if(files?.length){
   const result=await uploadFieldPhotos(auth,state.user.id,work.id,itemId,files,row.photoPaths);
   row.photoPaths=result.paths;uploaded=result.uploaded;
  }
  await putRemote(auth,state.user.id,'fieldProgress',row);
  closeEditor();
  await refreshWorkData();
  delayToast('Andamento do serviço salvo no banco. Nenhuma medição ou cobrança foi criada.');
 }catch(err){
  if(uploaded.length)await rollbackFieldPhotos(auth,uploaded);
  if(error?.isConnected){error.textContent=String(err.message||err);error.hidden=false;}
  else delayToast(String(err.message||err));
 }finally{state.busy=false;if(button?.isConnected)button.disabled=false;}
}
async function refreshWorkData(){
 const owner=state.user?.id;if(!owner)return;
 const [ops,inventory]=await Promise.all([fetchOperationsRemote(auth,owner,state.data),fetchInventoryRemote(auth,owner)]);
 if(state.user?.id!==owner)return;
 state.data={...state.data,works:ops.works,workLogs:ops.workLogs,measurements:ops.measurements,fieldProgress:ops.fieldProgress,ledger:ops.ledger,invites:ops.invites,reads:ops.reads,...inventory};
 try{safeSave(localStorage,owner,state.data)}catch{}
 render();
}
async function saveWorkForm(form){
 if(state.busy||state.cloudError||!state.user||!state.editor)return;
 const {kind,budgetId,workId,id}=state.editor;
 if(!['work-approve','work-log','work-measure','work-bill'].includes(kind))return;
 const submit=form.querySelector('[type="submit"]'),error=form.querySelector('#work-form-error');
 if(submit)submit.disabled=true;state.busy=true;
 try{
  const input=Object.fromEntries(new FormData(form));
  const work=state.data.works.find(x=>x.id===workId);
  if(kind==='work-approve'){
   if(input.acceptanceConfirmed!=='on')throw Error('Confirme o aceite efetivo do cliente.');
   const budget=state.data.budgets.find(x=>x.id===budgetId);
   if(!budget)throw Error('Orçamento original não encontrado.');
   const order=createWorkOrder(budget,input,crypto.randomUUID());
   await putRemote(auth,state.user.id,'works',order);
   state.workId=order.id;state.workSection='summary';state.view='work-detail';
  }else if(kind==='work-log'){
   if(!work)throw Error('Obra não encontrada.');
   const log=createWorkLog(work,input,state.data.employees,crypto.randomUUID());
   const already=(state.data.workLogs||[]).filter(x=>
    x.employeeId===log.employeeId&&x.workDate===log.workDate)
    .reduce((sum,x)=>sum+Number(x.hours),0);
   const standard=Number(state.data.company?.hoursPerDay)||8;
   if(already+log.hours>standard){
    if(!confirm('Este profissional terá '+(already+log.hours).toLocaleString('pt-BR')+
     ' HH registradas neste dia, acima da jornada da empresa ('+standard+
     'h), incluindo outras obras. Confirmar horas extras efetivamente realizadas?'))
     throw Error('Apontamento cancelado para conferir a equipe ou a jornada.');
    log.notes=(log.notes?'[Horas extras confirmadas] '+log.notes:
     '[Horas extras confirmadas]').slice(0,900);
   }
   await putRemote(auth,state.user.id,'workLogs',log);
  }else if(kind==='work-measure'){
   if(!work)throw Error('Obra não encontrada.');
   const measurement=createMeasurement(work,state.data.measurements,input,crypto.randomUUID());
   await putRemote(auth,state.user.id,'measurements',measurement);
  }else if(kind==='work-bill'){
   if(!work||!id)throw Error('Medição não encontrada.');
   if(!/^\d{4}-\d{2}-\d{2}$/.test(input.dueDate||''))throw Error('Vencimento inválido.');
   await billMeasurementRemote(auth,state.user.id,id,input.dueDate);
  }
  closeEditor();await refreshWorkData();
  delayToast(kind==='work-approve'?'Ordem de serviço criada a partir do aceite do cliente.':
   kind==='work-log'?'Horas reais salvas na obra.':
   kind==='work-measure'?'Medição salva para sua aprovação.':
   'Medição registrada no Financeiro. Ainda não foi marcada como recebida.');
 }catch(err){
  if(error){error.textContent=String(err.message||err);error.hidden=false;}
  else delayToast(String(err.message||err));
 }finally{state.busy=false;if(submit?.isConnected)submit.disabled=false;}
}
async function updateWorkStatus(status){
 const work=workCurrent();
 if(!work||state.busy||state.cloudError)return;
 if(status==='completed'&&!canComplete(work,state.data.workLogs,state.data.measurements)){
  delayToast('Registre horas e aprove a medição de todos os serviços antes de concluir.');return;
 }
 const question=status==='in_progress'?'Confirmar início da execução real desta obra?':
  status==='cancelled'?'Cancelar esta OS ainda não iniciada? O registro histórico será preservado.':
  'Concluir esta obra? Todas as medições devem estar aprovadas.';
 if(!confirm(question))return;
 state.busy=true;
 try{
  await transitionWorkStatusRemote(auth,state.user.id,work,status,
   status==='in_progress'?{startOn:work.startOn||localToday()}:
   status==='completed'?{finishOn:localToday()}:{});
  await refreshWorkData();
  delayToast(status==='in_progress'?'Obra iniciada: registre HH reais e medições.':
  status==='cancelled'?'OS cancelada. Histórico preservado.':'Obra concluída.');
 }catch(err){delayToast('Falha ao atualizar obra: '+String(err.message||err));}
 finally{state.busy=false;}
}
async function deleteCancelledWork(){
 const work=workCurrent();
 if(!work||work.status!=='cancelled'||!state.user||state.busy||state.cloudError)return;
 const linked=['workLogs','measurements','fieldProgress','materialMovements'];
 if(linked.some(kind=>(state.data[kind]||[]).some(x=>x.workOrderId===work.id))){
  delayToast('Esta OS tem registros de execução ou materiais. Histórico preservado.');return;
 }
 if((state.data.ledger||[]).some(x=>String(x.reference||'').includes(work.contractRef||'___'))){
  delayToast('Esta OS possui lançamento financeiro. Histórico preservado.');return;
 }
 if(!confirm('Excluir definitivamente esta OS cancelada? O orçamento e o aceite do cliente continuarão preservados.'))return;
 state.busy=true;
 try{
  await deleteRemote(auth,state.user.id,'works',work.id);
  await refreshWorkData();
  state.workId=null;go('works');
  delayToast('OS cancelada excluída. Orçamento e aceite preservados.');
 }catch(err){delayToast('O banco impediu a exclusão: '+String(err.message||err));}
 finally{state.busy=false;}
}
async function deleteWorkRecord(kind,id){
 const work=workCurrent();
 if(!work||work.status!=='in_progress'||state.cloudError||state.busy)return;
 const collection=kind==='measurements'?'measurements':'workLogs';
 const record=state.data[collection].find(x=>x.id===id&&x.workOrderId===work.id);
 if(!record)return;
 if(collection==='measurements'&&record.status!=='draft')
  return delayToast('Medição já aprovada não pode ser apagada.');
 if(!confirm('Excluir o registro incorreto? Esta ação não pode ser desfeita.'))return;
 state.busy=true;
 try{
  await deleteRemote(auth,state.user.id,collection,id);
  await refreshWorkData();
  delayToast('Registro removido. Você pode lançar o valor correto.');
 }catch(err){delayToast('Não foi possível excluir: '+String(err.message||err));}
 finally{state.busy=false;}
}
async function approveWorkMeasurement(id){
 const work=workCurrent(),m=state.data.measurements.find(x=>x.id===id&&x.workOrderId===work?.id);
 if(!m||m.status!=='draft'||state.busy||state.cloudError)return;
 if(!confirm('Aprovar esta medição? Quantidade e valor ficarão bloqueados para alterações.'))return;
 state.busy=true;
 try{
  await putRemote(auth,state.user.id,'measurements',{...m,status:'approved',approvedAt:new Date().toISOString()});
  await refreshWorkData();delayToast('Medição aprovada. Você já pode gerar o valor a receber.');
 }catch(err){delayToast('Não foi possível aprovar a medição: '+String(err.message||err));}
 finally{state.busy=false;}
}
function exportWork(){
 const work=workCurrent();if(!work)return;
 try{
  const csv=workCsv(work,state.data.workLogs,state.data.measurements,state.data.employees);
  const blob=new Blob([csv],{type:'text/csv;charset=utf-8'});
  const url=URL.createObjectURL(blob),link=document.createElement('a');
  link.href=url;link.download='civolten-obra-'+work.contractRef.replace(/[^a-z0-9-]/gi,'_')+'.csv';
  document.body.appendChild(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
 }catch(err){delayToast(String(err.message||err));}
}
async function printWorkOrder(){
 const work=workCurrent();if(!work)return;
 const old=document.getElementById('work-print-root');
 if(old)old.remove();
 const div=document.createElement('div');div.id='work-print-root';
 try{
  div.innerHTML=workPrintable(work);document.body.appendChild(div);
  // No Android o diálogo de PDF pode capturar a página antes das marcas carregarem.
  await Promise.all([...div.querySelectorAll('img')].map(img=>
   typeof img.decode==='function'?img.decode().catch(()=>{}):Promise.resolve()));
  if(document.fonts?.ready)await document.fonts.ready;
  window.addEventListener('afterprint',()=>div.remove(),{once:true});
  window.print();
 }catch(err){
  div.remove();delayToast('Não foi possível preparar a OS: '+String(err.message||err));
 }
}
function exportReport(){
 const csv=reportCsv(state.data,state.finMonth);
 const blob=new Blob([csv],{type:'text/csv;charset=utf-8'});
 const url=URL.createObjectURL(blob);
 const link=document.createElement('a');
 link.href=url;link.download='civolten-relatorio-'+state.finMonth+'.csv';
 document.body.appendChild(link);link.click();link.remove();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function captureNfse(){
 const form=mount.querySelector('#nfse-form');
 if(form)state.nfseDraft={...state.nfseDraft,...Object.fromEntries(new FormData(form))};
}
// Erros da NFS-e ficam no próprio campo. O usuário é levado até a primeira
// correção, com foco acessível e rolagem adequada ao navegador do celular.
function setNfseFieldError(field,message){
 const wrapper=field?.closest('.nfse-field');
 if(!wrapper)return;
 const old=wrapper.querySelector('.nfse-field-error');
 if(!message){
  wrapper.classList.remove('nfse-invalid');
  field.removeAttribute('aria-invalid');
  field.removeAttribute('aria-describedby');
  old?.remove();
  return;
 }
 wrapper.classList.add('nfse-invalid');
 field.setAttribute('aria-invalid','true');
 const id='nfse-error-'+field.name;
 field.setAttribute('aria-describedby',id);
 const line=old||document.createElement('small');
 line.id=id;line.className='nfse-field-error';
 line.textContent=message;
 if(!old)wrapper.appendChild(line);
}
function updateNfseFieldError(field,showUntouched=false){
 if(!field?.name||field.form?.id!=='nfse-form')return;
 if(!showUntouched&&field.getAttribute('aria-invalid')!=='true')return;
 captureNfse();
 setNfseFieldError(field,nfseFieldErrors(state.nfseDraft,state.nfseStep)[field.name]);
}
function focusNfseFirstError(){
 captureNfse();
 const errors=nfseFieldErrors(state.nfseDraft,state.nfseStep);
 const names=Object.keys(errors);
 if(!names.length)return true;
 let form=mount.querySelector('#nfse-form');
 if(!form)return false;
 // Um rascunho antigo pode conter um erro da etapa anterior.
 if(!Array.from(form.elements).some(field=>field.name===names[0])&&state.nfseStep>1){
  state.nfseStep=1;render();
  form=mount.querySelector('#nfse-form');
 }
 let first=null;
 for(const field of form.querySelectorAll('input[name],textarea[name],select[name]')){
  const message=errors[field.name];
  setNfseFieldError(field,message);
  if(message&&!first)first=field;
 }
 if(first){
  first.focus({preventScroll:true});
  first.scrollIntoView({behavior:'smooth',block:'center'});
 }
 return false;
}
async function saveClientForm(form){
 if(!state.user||state.busy)return;
 const values=Object.fromEntries(new FormData(form));
 const cnpj=String(values.clientCnpj||'').replace(/\D/g,'');
 if(values.clientKind!=='cpf'&&cnpj.length!==14){delayToast('Informe um CNPJ de 14 dígitos.');return;}
 const isCpf=values.clientKind==='cpf';
 const existing=(isCpf?state.individualClients:state.nfseClients).find(c=>c.id===values.clientId)||(isCpf?state.individualClients:state.nfseClients).find(c=>(c.cnpj||c.cpf)===cnpj);
 state.busy=true;
 try{
  if(isCpf)await saveIndividualClient(auth,state.user.id,{id:existing?.id,cpf:cnpj,legal_name:values.clientName,email:values.clientEmail});
  else await saveNfseClient(auth,state.user.id,{...values,clientCnpj:cnpj},existing?.id||null);
  state.nfseNotice='Cliente salvo no Supabase.';
  await refreshNfseRecords(true);render();
 }catch(err){delayToast(String(err.message||err));}
 finally{state.busy=false;}
}
function editClient(id){
 const c=[...state.nfseClients,...state.individualClients].find(x=>x.id===id);
 if(!c)return;
 const form=mount.querySelector('#client-form');
 if(!form)return;
 form.elements.clientId.value=c.id;
 form.elements.clientKind.value=c.kind==='cpf'?'cpf':'cnpj';
 form.elements.clientName.value=c.legal_name;
 form.elements.clientCnpj.value=c.cnpj||c.cpf;
 form.elements.clientEmail.value=c.email||'';
 form.scrollIntoView({behavior:'smooth',block:'start'});
}
async function removeClient(id){
 const c=[...state.nfseClients,...state.individualClients].find(x=>x.id===id);
 if(!c||!state.user||state.busy)return;
 if(!confirm('Excluir o cadastro de '+c.legal_name+'? Orçamentos e obras existentes serão preservados.'))return;
 state.busy=true;
 try{
  if(c.kind==='cpf')await deleteIndividualClient(auth,state.user.id,id);
  else await deleteNfseClient(auth,state.user.id,id);
  state.nfseNotice='Cliente excluído; histórico de obras e orçamentos preservado.';
  await refreshNfseRecords(true);render();
 }catch(err){delayToast(String(err.message||err));}
 finally{state.busy=false;}
}
async function refreshNfseRecords(force=false){
 if(!state.user||state.nfseLoading||(!force&&state.nfseLoaded))return;
 const forUser=state.user.id;
 state.nfseLoading=true;
 try{
  const result=await loadNfseRecords(auth,forUser);
  if(state.user?.id!==forUser)return;
  state.nfseDrafts=result.drafts;state.nfseClients=result.clients;
  state.individualClients=await loadIndividualClients(auth,forUser);
  state.nfseLoaded=true;
  if(state.nfseDrafts.length&&!state.nfseId){
   // Preservar o rascunho local; só abrir um rascunho salvo por escolha do usuário.
   state.nfseNotice='Rascunhos e clientes sincronizados com sua conta.';
  }
 }catch(err){
  if(state.user?.id!==forUser)return;
  state.nfseNotice='Não foi possível carregar a nuvem: '+String(err.message||err)+'. Você ainda pode editar localmente.';
 }finally{
  state.nfseLoading=false;
  if(state.user?.id===forUser&&['nfse','clients','budget-edit'].includes(state.view)){
   captureNfse();render();
  }
 }
}
function nfseSaveLocal(){
 try{
  localStorage.setItem(nfseStorageKey(state.user?.id),JSON.stringify(state.nfseDraft));
  if(state.nfseId)localStorage.setItem(nfseStorageKey(state.user?.id)+':id',state.nfseId);
  else localStorage.removeItem(nfseStorageKey(state.user?.id)+':id');
  return true;
 }catch{return false}
}
async function saveNfse(options={}){
 captureNfse();
 if(state.nfseSaving||!state.user)return false;
 const savedLocally=nfseSaveLocal();
 state.nfseSaving=true;
 let success=false;
 try{
  const result=await saveNfseCloud(auth,state.user.id,state.nfseId,state.nfseDraft);
  state.nfseId=result.id;
  nfseSaveLocal();
  let clientWarning='';
  try{await saveNfseClient(auth,state.user.id,state.nfseDraft,state.nfseClients.find(c=>c.cnpj===state.nfseDraft.clientCnpj.replace(/\D/g,''))?.id);}
  catch(err){clientWarning=' Cliente não atualizado: '+String(err.message||err);}
  state.nfseNotice='Rascunho salvo no Supabase, acessível pela sua conta. Nenhuma NFS-e foi emitida.'+clientWarning;
  success=true;
  if(!options.silent)delayToast('Rascunho salvo na sua conta. Nenhuma NFS-e foi emitida.');
  // Evitar recarregar dados antigos em outra conta ou uma tela diferente.
  const current=await loadNfseRecords(auth,state.user.id);
  state.nfseDrafts=current.drafts;state.nfseClients=current.clients;state.nfseLoaded=true;
 }catch(err){
  state.nfseNotice=(savedLocally?'Salvo apenas neste aparelho. ':'Não foi possível salvar. ')+
   'Nuvem indisponível: '+String(err.message||err);
  if(!options.silent)delayToast('Erro ao salvar na nuvem. Confira a mensagem na tela.');
 }finally{
  state.nfseSaving=false;
  if(state.view==='nfse'){
   // Preservar alterações feitas enquanto o salvamento assíncrono terminava.
   captureNfse();render();
  }
 }
 return success;
}
function newNfse(){
 if(state.nfseSaving)return;
 const last=state.nfseDraft||{};
 state.nfseDraft={...nfseNewDraft(state.data.company),
  issuerName:last.issuerName||state.data.company?.companyName||'',
  issuerCnpj:last.issuerCnpj||'',regime:last.regime||state.data.company?.taxRegime||'mei'};
 state.nfseId=null;state.nfseStep=1;
 state.nfseNotice='Nova nota em preparação. Nenhuma emissão realizada.';
 nfseSaveLocal();render();window.scrollTo({top:0,behavior:'instant'});
}
function openNfseDraft(id){
 if(state.nfseSaving)return;
 const found=state.nfseDrafts.find(x=>x.id===id);if(!found)return;
 state.nfseDraft={...nfseNewDraft(state.data.company),...found.payload};
 state.nfseId=found.id;state.nfseStep=1;
 state.nfseNotice='Rascunho carregado da sua conta. Confira os dados antes de prosseguir.';
 nfseSaveLocal();render();window.scrollTo({top:0,behavior:'instant'});
}
async function removeNfseDraft(id){
 if(state.nfseSaving||!state.user||!confirm('Excluir este rascunho? A exclusão não poderá ser desfeita.'))return;
 try{
  await deleteNfseCloud(auth,state.user.id,id);
  state.nfseDrafts=state.nfseDrafts.filter(x=>x.id!==id);
  if(state.nfseId===id)newNfse();
  state.nfseNotice='Rascunho excluído da sua conta.';
  render();
 }catch(err){state.nfseNotice=String(err.message||err);render();}
}
function nfseLookupMessage(kind,message,failed=false){
 const el=mount.querySelector('[data-nfse-lookup="'+kind+'"]');
 if(el){el.textContent=message;el.classList.toggle('is-error',failed);}
}
async function consultNfseCnpj(){
 captureNfse();
 if(state.nfseLookup)return;
 if(nfseFieldErrors(state.nfseDraft,1).clientCnpj){
  const field=mount.querySelector('[name="clientCnpj"]');
  setNfseFieldError(field,'Informe um CNPJ válido para consultar.');
  field?.focus();field?.scrollIntoView({behavior:'smooth',block:'center'});return;
 }
 state.nfseLookup=true;
 nfseLookupMessage('cnpj','Consultando cadastro público...');
 try{
  const cnpjRequested=state.nfseDraft.clientCnpj;
  const data=await lookupCnpj(cnpjRequested);
  captureNfse();
  if(state.nfseDraft.clientCnpj!==cnpjRequested)return;
  state.nfseDraft={...state.nfseDraft,...data};
  const caution=data.active?'':' Atenção: situação cadastral não confirmada como ativa.';
  state.nfseNotice='Consulta concluída. Confira os dados cadastrais antes de salvar.'+caution;
  render();
 }catch(err){nfseLookupMessage('cnpj',String(err.message||err)+' Você pode preencher manualmente.',true);}
 finally{state.nfseLookup=false;}
}
async function consultNfseCep(){
 captureNfse();
 if(state.nfseLookup)return;
 if(nfseFieldErrors(state.nfseDraft,1).cep){
  const field=mount.querySelector('[name="cep"]');
  setNfseFieldError(field,'Informe um CEP válido para consultar.');
  field?.focus();field?.scrollIntoView({behavior:'smooth',block:'center'});return;
 }
 state.nfseLookup=true;nfseLookupMessage('cep','Consultando CEP...');
 try{
  const cepRequested=state.nfseDraft.cep;
  const data=await lookupCep(cepRequested);
  captureNfse();
  if(state.nfseDraft.cep!==cepRequested)return;
  state.nfseDraft={...state.nfseDraft,...data};
  state.nfseNotice='Endereço consultado. Confira rua, número e município da obra.';
  render();
 }catch(err){nfseLookupMessage('cep',String(err.message||err)+' O endereço continua editável.',true);}
 finally{state.nfseLookup=false;}
}

function importBudgetToNfse(id){
 captureNfse();
 const b=(state.data.budgets||[]).find(x=>x.id===id&&x.demo===false);
 if(!b)return;
 let amount='';
 try{const priced=priceBudget(b);if(Number.isFinite(priced.totalSale)&&priced.totalSale>0)amount=(priced.totalSale/100).toFixed(2);}catch{/* orçamento ainda não precificado */}
 const description=(b.items||[]).map(item=>item.description).filter(Boolean).join('; ').slice(0,2000);
 state.nfseDraft={...state.nfseDraft,clientName:b.customer||state.nfseDraft.clientName,
  description:description||state.nfseDraft.description,amount:amount||state.nfseDraft.amount,
  reference:b.project||b.title||state.nfseDraft.reference};
 render();delayToast('Dados do orçamento importados. Confira todos os campos fiscais.');
}
mount.addEventListener('change',event=>{
 if(state.view==='budget-edit'&&event.target.dataset.budgetField==='customerSelect'){
  updateBudgetField(event.target);return;
 }
 if(state.view==='nfse')updateNfseFieldError(event.target);
 if(state.view==='nfse'&&event.target.id==='nfse-client-pick'){
  captureNfse();const chosen=state.nfseClients.find(c=>c.cnpj===event.target.value);
  if(chosen){state.nfseDraft={...state.nfseDraft,...clientToDraft(chosen)};
   state.nfseNotice='Cliente cadastrado selecionado. Confira os dados.';render();}
  return;
 }
 if(state.view==='nfse'&&event.target.id==='nfse-budget'){
  if(event.target.value)importBudgetToNfse(event.target.value);return;
 }
 if(state.view==='nfse'&&event.target.name==='workType'&&event.target.form?.id==='nfse-form'){
  captureNfse();render();return;
 }
 if(event.target.id==='catalog-category'){state.catalogCategory=event.target.value;render();return;}
 if(event.target.id==='catalog-import-file'){void loadCatalogImportFile(event.target.files?.[0]);return;}
 if(state.catalogImport){
  const cfg=state.catalogImport,id=event.target.id;
  if(id==='catalog-import-source'){cfg.source=event.target.value;return;}
  if(id==='catalog-import-month'){cfg.month=event.target.value;return;}
  if(id==='catalog-import-sheet'){
   cfg.selectedSheet=Number(event.target.value);
   cfg.headerIndex=bestHeader(cfg.sheets[cfg.selectedSheet].rows);
   cfg.mapping=suggestColumns(cfg.sheets[cfg.selectedSheet].rows,cfg.headerIndex);
   render();return;
  }
  if(id==='catalog-import-header'){
   cfg.headerIndex=Math.max(0,Number(event.target.value)-1);
   cfg.mapping=suggestColumns(cfg.sheets[cfg.selectedSheet].rows,cfg.headerIndex);
   render();return;
  }
  if(event.target.dataset.catalogMap){
   cfg.mapping[event.target.dataset.catalogMap]=Number(event.target.value);return;
  }
 }
 if(event.target.matches('[data-period]')&&/^\d{4}-\d{2}$/.test(event.target.value)){
  state.finMonth=event.target.value;render();
 }
});
mount.addEventListener('click',async event=>{
 const b=event.target.closest('[data-go],[data-action],[data-tab],[data-fin-filter],[data-theme-choice],[data-reply-filter],[data-field-filter]');
 if(!b)return;
 if(b.dataset.go){go(b.dataset.go);return;}
 if(b.dataset.action==='client-delete'){await removeClient(b.dataset.id);return;}
 if(b.dataset.action==='client-edit'){editClient(b.dataset.id);return;}
 if(state.view==='nfse'&&b.dataset.action==='nfse-save'){void saveNfse();return;}
 if(state.view==='nfse'&&b.dataset.action==='nfse-new'){newNfse();return;}
 if(state.view==='nfse'&&b.dataset.action==='nfse-open'){openNfseDraft(b.dataset.id);return;}
 if(state.view==='nfse'&&b.dataset.action==='nfse-delete'){void removeNfseDraft(b.dataset.id);return;}
 if(state.view==='nfse'&&b.dataset.action==='nfse-lookup-cnpj'){void consultNfseCnpj();return;}
 if(state.view==='nfse'&&b.dataset.action==='nfse-lookup-cep'){void consultNfseCep();return;}
 if(state.view==='nfse'&&b.dataset.action==='nfse-prev'){
  captureNfse();state.nfseStep=Math.max(1,state.nfseStep-1);render();return;
 }
 if(b.dataset.tab){state.costTab=b.dataset.tab;render();return;}
 if(b.dataset.replyFilter){state.replyFilter=b.dataset.replyFilter;render();return;}
 if(b.dataset.fieldFilter){state.fieldFilter=b.dataset.fieldFilter;render();return;}
 if(b.dataset.finFilter){state.finFilter=b.dataset.finFilter;render();return;}
 if(b.dataset.themeChoice){await chooseTheme(b.dataset.themeChoice);return;}
 const action=b.dataset.action;
 if(action==='task-section'){
  if(state.busy)return;
  if(state.view==='budget-edit')state.budgetSection=selectedSection('budget',b.dataset.section);
  else if(state.view==='work-detail')state.workSection=selectedSection('work',b.dataset.section);
  else if(state.view==='sub-orders'&&state.subBudgetId)state.subSection=selectedSection('sub',b.dataset.section);
  else return;
  render();mount.querySelector('.cv11-task-menu')?.scrollIntoView({block:'start'});return;
 }
 if(action==='sub-order-open'&&state.view==='sub-orders'){state.subBudgetId=b.dataset.id;state.subSection='summary';render();window.scrollTo(0,0);return;}
 if(action==='sub-order-list'&&state.view==='sub-orders'){state.subBudgetId=null;state.subSection='summary';render();window.scrollTo(0,0);return;}
 if(action==='interface-mode'){if(state.user){state.displayMode=writeMode(localStorage,state.user.id,b.dataset.mode);render();}return;}
 if(action==='production-new'){openProduction(b.dataset.id);return;}
 if(action==='production-approve'){openProduction(b.dataset.id,'approved');return;}
 if(action==='production-reject'){openProduction(b.dataset.id,'rejected');return;}
 if(action==='agreement-new'){openAgreement();return;}
 if(action==='cash-link'){openCashLink(b.dataset.id);return;}
 if(action==='cash-unlink'){void removeCashLink(b.dataset.id);return;}
 if(action==='sub-receivable-new'){openReceivable(b.dataset.id);return;}
 if(action==='sub-installments-new'){openReceivable(b.dataset.id,true);return;}
 if(action==='sub-order-new'){openSubOrder(b.dataset.id);return;}
 if(action==='sub-order-start'){void changeSubOrder(b.dataset.id,'in_progress');return;}
 if(action==='sub-order-finish'){void changeSubOrder(b.dataset.id,'completed');return;}
 if(action==='sub-contract-cancel'){openCancellation(b.dataset.id,'contract');return;}
 if(action==='sub-order-cancel'){openCancellation(b.dataset.id,'order');return;}
 if(action==='agreement-refresh'){void refreshAgreements();return;}
 if(action==='contractor-new'){openContractor();return;}
 if(action==='contractor-edit'){openContractor(b.dataset.id);return;}
 if(action==='contractor-refresh'){void refreshContractors();return;}
 if(action==='auth-mode'){
  state.authMode=b.dataset.mode;state.authError='';render();
 }else if(action==='toggle-password'){
  const i=mount.querySelector('#password');if(i){
   i.type=i.type==='password'?'text':'password';
   b.innerHTML=icon(i.type==='text'?'eye-off':'eye',22);
  }
 }else if(action==='notifications'){
  if(newSiteLeadCount(state.siteLeads)>0){go('site-leads');return;}
  state.replyFilter=unreadReplies(state.data).length?'new':'all';
  state.replySearch='';
  go('inbox');
 }else if(action==='month-info'){
  delayToast('Exibindo os valores mensais cadastrados. Histórico por mês virá depois.');
 }else if(action==='soon'){delayToast('Esta função será construída após aprovarmos a base.');}
 else if(action==='work-open'){openWork(b.dataset.id);}
  else if(action==='work-field-open'){openFieldTracking();}
  else if(action==='field-edit'){openFieldEdit(b.dataset.id);}
  else if(action==='site-leads-refresh'){await refreshSiteLeads();}
  else if(action==='push-toggle'){await togglePush();}
  else if(action==='install-app'){await installCivolten();}
  else if(action==='site-lead-status'){await setSiteLeadStatus(b.dataset.id,b.dataset.status);}
  else if(action==='site-lead-photos'){await openSiteLeadPhotos(b.dataset.id);}
 else if(action==='work-approve-budget'){openWorkApproval(b.dataset.id);}
 else if(action==='work-start'){await updateWorkStatus('in_progress');}
 else if(action==='work-cancel'){await updateWorkStatus('cancelled');}
 else if(action==='work-delete'){await deleteCancelledWork();}
 else if(action==='work-log-new'){openWorkForm('work-log');}
 else if(action==='work-measure-new'){openWorkForm('work-measure');}
 else if(action==='work-measure-approve'){await approveWorkMeasurement(b.dataset.id);}
 else if(action==='work-measure-delete'){await deleteWorkRecord('measurements',b.dataset.id);}
 else if(action==='work-log-delete'){await deleteWorkRecord('workLogs',b.dataset.id);}
 else if(action==='inbox-open'){await openInboxReply(b.dataset.id);}
 else if(action==='inbox-open-budget'){openBudget(b.dataset.id);}
 else if(action==='budget-clone'){cloneBudget(b.dataset.id);}
 else if(action==='budget-invite-create'){await createInviteForBudget(b.dataset.id);}
 else if(action==='budget-invite-copy'){await copyInviteForBudget(b.dataset.id);}
 else if(action==='budget-invite-revoke'){await revokeInviteForBudget(b.dataset.id);}
 else if(action==='work-measure-bill'){openWorkForm('work-bill',b.dataset.id);}
 else if(action==='work-complete'){await updateWorkStatus('completed');}
 else if(action==='work-export'){exportWork();}
 else if(action==='work-contract-print'){await printWorkOrder();}
  else if(action==='work-schedule-print'){await printScheduleForField(true);}
 else if(action==='budget-new'){newBudget();}
 else if(action==='budget-open'){openBudget(b.dataset.id);}
 else if(action==='budget-add-item'){addBudgetItem();}
 else if(action==='budget-choose-service'){addBudgetItem(b.dataset.code);}
 else if(action==='budget-catalog-clear'){
  state.budgetCatalogSearch='';
  const input=mount.querySelector('#budget-catalog-search');
  if(input){input.value='';input.focus();}
  refreshBudgetCatalogResults();
 }
 else if(action==='catalog-edit'){openCatalogItem(b.dataset.code);}
 else if(action==='catalog-import-save'){await saveCatalogImport();}
 else if(action==='budget-edit-item'){editBudgetItem(b.dataset.id);}
 else if(action==='budget-remove-item'){removeBudgetItem(b.dataset.id);}
 else if(action==='budget-regularize'){regularizeBudget();}
 else if(action==='budget-switch-mode'){switchBudgetMode();}
 else if(action==='budget-refresh-pricing'){refreshBudgetPricing();}
 else if(action==='budget-schedule-term'){applyScheduleTerm();}
 else if(action==='budget-schedule-export'){exportSchedule();}
  else if(action==='budget-schedule-pdf'){await printScheduleForField(false);}
 else if(action==='budget-export'){exportBudget();}
 else if(action==='budget-print'){await printBudget();}
 else if(action==='budget-delete'){await removeBudget(b.dataset.id||state.budgetDraft?.id);}
 else if(action==='material-new'){openMaterialEditor();}
 else if(action==='material-edit'){openMaterialEditor(b.dataset.id);}
 else if(action==='material-movement'){openMaterialMovement(b.dataset.id);}
 else if(action==='work-material-select'){await openWorkMaterialPicker(b.dataset.id,b.dataset.workKind);}
 else if(action==='material-delete'){await deleteInventoryRecord('materials',b.dataset.id);}
 else if(action==='supplier-new'){openSupplierEditor();}
 else if(action==='supplier-edit'){openSupplierEditor(b.dataset.id);}
 else if(action==='supplier-delete'){await deleteInventoryRecord('suppliers',b.dataset.id);}
 else if(action==='new-income'){openEditor('ledger',null,'income');}
 else if(action==='new-expense'){openEditor('ledger',null,'expense');}
 else if(action==='settlement-reversal'){await openReversal(b.dataset.id);}
 else if(action==='mark-paid'){await markPaid(b.dataset.id);}
 else if(action==='export-csv'){exportReport();}
 else if(action==='print-report'){window.print();}
 else if(action==='import-cost-presets'){await importCostPresets();}
 else if(action==='new-cost'){openEditor(state.costTab);}
 else if(action==='new-employee'){openEditor('employees');}
 else if(action==='payroll-settings'){openEditor('payroll');}
 else if(action==='edit'){openEditor(b.dataset.kind,b.dataset.id);}
 else if(action==='signout'){await signOut();}
 else if(action==='search-people'){
  const box=mount.querySelector('#team-search');
  box.hidden=!box.hidden;
  if(!box.hidden)box.querySelector('input')?.focus();
 }
});
mount.addEventListener('input',event=>{
 if(state.view==='nfse')updateNfseFieldError(event.target);
 if(event.target.id==='field-search'){
  state.fieldSearch=event.target.value;
  const target=mount.querySelector('#field-result-list');
  const work=workCurrent();
  if(target&&work)target.innerHTML=fieldListHtml(work,state.data,state.fieldFilter,state.fieldSearch);
  return;
 }
 if(event.target.id==='inbox-search'){
  state.replySearch=event.target.value;
  const target=mount.querySelector('#inbox-results');
  if(target)target.innerHTML=responseResultHtml(state.data,state.replyFilter,state.replySearch);
  return;
 }
 if(event.target.id==='budget-catalog-search'){
  state.budgetCatalogSearch=event.target.value;
  refreshBudgetCatalogResults();
  return;
 }
 if(event.target.id==='catalog-search'){
  state.catalogSearch=event.target.value;
  const cursor=event.target.selectionStart??state.catalogSearch.length;
  render();
  const input=mount.querySelector('#catalog-search');
  input?.focus();
  if(input?.setSelectionRange)input.setSelectionRange(cursor,cursor);
  return;
 }
 if(event.target.id==='clients-search'){
  const q=event.target.value.toLowerCase().trim();
  mount.querySelectorAll('[data-client-search]').forEach(row=>row.hidden=!!q&&!row.dataset.clientSearch.includes(q));return;
 }
 if(event.target.id==='cost-search'){
  const query=event.target.value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
  mount.querySelectorAll('.cost-row[data-cost-search]').forEach(row=>{
   row.hidden=!!query&&!row.dataset.costSearch.includes(query);
  });
  return;
 }
 if(event.target.closest('#subcontract-form')){refreshSubcontract(mount);return;}
 if(updateBudgetField(event.target))return;
 if(event.target.matches('[data-pricing-input]')){
  if(event.target.name==='quoteHours')state.quoteHours=event.target.value;
  if(event.target.name==='quoteExtra')state.quoteExtra=event.target.value;
  refreshPricingPreview();return;
 }
 if(event.target.id!=='search-people')return;
 const query=event.target.value.toLowerCase().trim();
 mount.querySelectorAll('[data-search-name]').forEach(card=>{
  card.hidden=!!query&&!card.dataset.searchName.includes(query);
 });
});
mount.addEventListener('focusout',event=>{
 if(state.view==='nfse')updateNfseFieldError(event.target,true);
});
mount.addEventListener('submit',event=>{
 if(event.target.id==='nfse-form'){
  event.preventDefault();
  if(!focusNfseFirstError())return;
  state.nfseStep=Math.min(3,state.nfseStep+1);render();
  void saveNfse({silent:true});return;
 }
 if(event.target.id==='client-form'){event.preventDefault();void saveClientForm(event.target);return;}
 if(event.target.id==='budget-form'){event.preventDefault();void saveBudget(event.target);return;}
 if(event.target.id==='company-form'){event.preventDefault();void saveCompanySettings(event.target);return;}
 if(event.target.id==='subcontract-form'){event.preventDefault();refreshSubcontract(mount);return;}
 if(event.target.id!=='auth-form')return;
 event.preventDefault();submitLogin(event.target);
});
modal.addEventListener('click',event=>{
 const workPick=event.target.closest('[data-action="work-material-pick"]');if(workPick&&state.editor?.kind==='work-material-picker'&&state.editor.owner===state.user?.id){openMaterialMovement(workPick.dataset.id,state.editor.work);return;}
 const b=event.target.closest('[data-action]');if(!b)return;
 const action=b.dataset.action;
 if(action==='close-modal')closeEditor();
 if(action==='delete-record')void removeRecord();
 if(action==='material-delete')void deleteInventoryRecord('materials',b.dataset.id);
 if(action==='supplier-delete')void deleteInventoryRecord('suppliers',b.dataset.id);
});
modal.addEventListener('change',event=>{
 if(event.target.name==='contractType'){toggleContractFields();refreshCltPreview();}
 if(event.target.name==='unit'&&event.target.form?.id==='record-form')refreshVariableCostPreview();
 if(event.target.name==='regime'&&event.target.form?.id==='payroll-form'){
  const p=payrollPreset(event.target.value);
  for(const key of ['fgtsPct','employerPct','ratPct','terceirosPct'])
   event.target.form.elements[key].value=p[key];
 }
});
modal.addEventListener('input',event=>{
 if(['salary','benefits','extras'].includes(event.target.name))refreshCltPreview();
 if(['unitCost','monthQty'].includes(event.target.name))refreshVariableCostPreview();
 if(event.target.form?.id==='budget-service-form'&&
    ['laborHours','directCost','quantity','unit','contractorRate','contractorExtra'].includes(event.target.name))
   refreshBudgetServiceEstimate();
});
modal.addEventListener('input',event=>{if(event.target.form?.id==='agreement-form')agreementPreview(event.target.form,state.editor);if(event.target.form?.id==='sub-receivable-form'&&state.editor?.installments)installmentPreview(event.target.form,state.editor.budget,state.editor.order);});
modal.addEventListener('change',event=>{if(event.target.form?.id==='agreement-form')agreementPreview(event.target.form,state.editor);if(event.target.form?.id==='sub-receivable-form'&&state.editor?.installments)installmentPreview(event.target.form,state.editor.budget,state.editor.order);});
modal.addEventListener('submit',event=>{
 if(event.target.id==='settlement-reversal-form'){event.preventDefault();void saveReversal(event.target);return;}
 if(event.target.id==='sub-receivable-form'){event.preventDefault();void saveReceivable(event.target);return;}
 if(event.target.id==='sub-order-form'){event.preventDefault();void saveSubOrder(event.target);return;}
 if(event.target.id==='sub-cancel-form'){event.preventDefault();void saveCancellation(event.target);return;}
 if(event.target.id==='cash-link-form'){event.preventDefault();void saveCashLink(event.target);return;}
 if(event.target.id==='production-form'){event.preventDefault();void saveProductionForm(event.target);return;}
 if(event.target.id==='agreement-form'){event.preventDefault();void saveAgreementForm(event.target);return;}
 if(event.target.id==='contractor-form'){event.preventDefault();void saveContractorForm(event.target);return;}
 if(event.target.id==='material-form'){event.preventDefault();void saveMaterial(event.target);return;}
 if(event.target.id==='supplier-form'){event.preventDefault();void saveSupplier(event.target);return;}
 if(event.target.id==='material-movement-form'){event.preventDefault();void saveMaterialMovement(event.target);return;}
 if(event.target.id==='field-progress-form'){
  event.preventDefault();void saveFieldEdit(event.target);return;
 }
 if(event.target.id==='work-form'){event.preventDefault();void saveWorkForm(event.target);return;}
 if(event.target.id==='catalog-form'){event.preventDefault();void saveCatalogItem(event.target);return;}
 if(event.target.id==='budget-service-form'){
  event.preventDefault();saveBudgetService(event.target);return;
 }
 if(event.target.id==='payroll-form'){
  event.preventDefault();void savePayrollSettings(event.target);return;
 }
 if(event.target.id!=='record-form')return;
 event.preventDefault();void saveRecord(event.target);
});
modal.addEventListener('change',event=>{
 const form=event.target.form;
 if(form?.id!=='field-progress-form'||event.target.name!=='status')return;
 const qty=form.elements.executedQuantity;
 if(event.target.value==='done')qty.value=qty.max;
 if(event.target.value==='pending')qty.value='0';
});
modal.addEventListener('click',event=>{if(event.target===modal)closeEditor();});
modal.addEventListener('cancel',event=>{event.preventDefault();closeEditor();});
if('serviceWorker' in navigator&&!E2E&&!NATIVE_ANDROID)
 window.addEventListener('load',()=>{
  const previouslyControlled=Boolean(navigator.serviceWorker.controller);
  // Não interrompe formulários nem edições: o usuário decide quando recarregar.
  if(previouslyControlled)navigator.serviceWorker.addEventListener('controllerchange',()=>{
   if(document.querySelector('#civolten-update-prompt'))return;
   const bar=document.createElement('div');
   bar.id='civolten-update-prompt';
   bar.innerHTML='<span>Nova versão do CIVOLTEN disponível.</span>'+
    '<button type="button">Atualizar aplicativo</button>';
   bar.querySelector('button').addEventListener('click',()=>{
    if((state.view==='budget-edit'||modal.open)&&!confirm('Atualizar agora? Edições ainda não salvas podem ser perdidas.'))return;
    location.reload();
   });
   document.body.appendChild(bar);
  });
  navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).then(reg=>{
   window.addEventListener('focus',()=>reg.update().catch(()=>{}));
  }).catch(()=>{});
 });
if(auth?.auth?.onAuthStateChange){
 auth.auth.onAuthStateChange((event)=>{
  if(event==='PASSWORD_RECOVERY'){
   state.checkedSession=true;state.authMode='newpass';render();
  }
 });
}
render();
session();
// Chrome Android libera áudio somente após uma interação real com a página.
window.addEventListener('pointerdown',primeNewLeadTone,{once:true,capture:true});
setInterval(()=>{void refreshInviteReplies();},45000);
setInterval(()=>{if(state.user&&!document.hidden)void refreshSiteLeads();},30000);
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden){void refreshInviteReplies();if(state.user)void refreshSiteLeads();}
});
navigator.serviceWorker?.addEventListener?.('message',event=>{
 if(event.data?.type==='civolten-open-leads'&&state.user)go('site-leads');
});
window.CIVOLTENPreview={get view(){return state.view},get data(){return structuredClone(state.data)},
 get user(){return state.user},go,openEditor,summary:()=>summary(state.data),
 get company(){return structuredClone(state.data.company)},
 get budgets(){return structuredClone(state.data.budgets)},
 get works(){return structuredClone(state.data.works)}};

installVoiceFields();
