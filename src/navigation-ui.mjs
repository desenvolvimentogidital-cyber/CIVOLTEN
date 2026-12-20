import {icon,e} from './views.mjs';
import {brl} from './calc.mjs';
import {dueAgenda,monthSummary} from './finance.mjs';
import {unreadReplies} from './proposal-inbox.mjs';
import {sectors,displayMode} from './navigation.mjs';
const head=(title,back='more')=>'<div class="page-heading"><button type="button" class="small-square" data-go="'+back+'" aria-label="Voltar">'+icon('back',24)+'</button><h1>'+e(title)+'</h1><span class="small-square is-empty"></span></div>';
const row=([go,label,ic,desc],count=0)=>'<button type="button" data-go="'+go+'" class="cv11-menu-row"><span class="cv11-menu-icon">'+icon(ic,23)+'</span><span><b>'+e(label)+'</b><small>'+e(desc)+'</small></span>'+(count?'<b class="cv11-count">'+e(count>99?'99+':count)+'</b>':'')+icon('chevron',18)+'</button>';
const action=(id,label,ic)=>'<button type="button" class="settings-row" data-action="'+id+'">'+icon(ic,21)+e(label)+icon('chevron',17)+'</button>';
const modeControl=mode=>'<section class="cv11-mode"><h2>Modo de utilização</h2><p>O modo Essencial reduz os atalhos. O Completo mostra também as ferramentas avançadas. Seus dados são os mesmos.</p><div class="cv11-choice">'+['essential','complete'].map(v=>'<button type="button" data-action="interface-mode" data-mode="'+v+'" aria-pressed="'+(mode===v)+'" class="'+(mode===v?'active':'')+'">'+(v==='essential'?'Essencial':'Completo')+'</button>').join('')+'</div></section>';
export function essentialHome(data,user,siteUnread=0){
 const first=String(user?.user_metadata?.name||user?.name||user?.email?.split('@')[0]||'usuário').trim().split(/\s+/)[0]||'usuário';
 const a=dueAgenda(data),s=monthSummary(data),unread=unreadReplies(data).length+siteUnread;
 const income=a.overdue.income+a.today.income+a.upcoming.income,expense=a.overdue.expense+a.today.expense+a.upcoming.expense;
 const active=(data.works||[]).filter(w=>w.status==='in_progress').length;
 const card=(label,value,go,ic)=>'<button type="button" class="cv11-kpi" data-go="'+go+'">'+icon(ic,21)+'<small>'+e(label)+'</small><strong>'+e(value)+'</strong></button>';
 return '<section class="dashboard cv11-home"><div class="welcome-row"><div class="avatar-outline">'+icon('user',24)+'</div><div class="welcome-text"><h1>Olá, '+e(first)+'</h1><span>Seu trabalho, de forma simples</span></div><button type="button" class="small-square" data-action="notifications" aria-label="Notificações">'+icon('bell',23)+(unread?'<span class="reply-bell-count">'+e(unread>99?'99+':unread)+'</span>':'')+'</button></div>'+
 '<div class="cv11-kpis">'+card('Caixa do mês',brl(s.balance),'finance','coins')+card('A receber · em aberto',brl(income),'finance-income','arrowup')+card('A pagar · em aberto',brl(expense),'finance-expense','calendar')+card('Obras próprias em execução',String(active),'work-hub','hardhat')+'</div>'+
 '<p class="fin-helper">Caixa do mês: recebimentos menos pagamentos registrados, não saldo bancário. Contas em aberto incluem todos os períodos.'+(a.invalidCount?' Há lançamentos inválidos; consulte o Financeiro.':'')+'</p>'+
 '<button type="button" class="gold-button cv11-primary" data-action="budget-new">'+icon('plus',22)+' Novo orçamento</button><h2>Acesso rápido</h2><div class="cv11-menu">'+
 row(['clients','Clientes','users','Consultar e cadastrar'])+row(['finance-income','Receber','coins','Contas a receber'])+row(['finance-expense','Despesas','file','Contas a pagar'])+row(['site-leads','Solicitações do site','mail','Novos pedidos'],siteUnread)+'</div></section>';
}
export function groupedMenu(user,mode,siteUnread=0){
 return '<section class="fin-screen cv11-sector">'+head('Mais','home')+'<div class="settings-user cv11-account">'+icon('user',30)+'<div><b>'+e(user?.user_metadata?.name||user?.name||'Sua conta')+'</b><span>'+e(user?.email||'')+'</span></div></div>'+modeControl(mode)+'<div class="cv11-menu">'+Object.entries(sectors).map(([key,s])=>row([key,s.title,s.icon,s.description],key==='commercial'?siteUnread:0)).join('')+row(['tools-all','Todas as ferramentas','more','Lista completa dos recursos existentes'])+'</div>'+action('signout','Sair da conta','logout')+'</section>';
}
export function sectorView(key,mode,data,siteUnread=0,pushState='inactive',pushBusy=false){
 const s=sectors[key];if(!s)return '';
 const count=go=>go==='site-leads'?siteUnread:go==='inbox'?unreadReplies(data).length:0;
 const list=items=>items.map(x=>row(x,count(x[0]))).join('');
 return '<section class="fin-screen cv11-sector">'+head(s.title)+'<p class="fin-intro">'+e(s.description)+'</p><div class="cv11-menu">'+list(s.basic)+'</div>'+
 (s.advanced.length?(displayMode(mode)==='complete'?'<h2>Ferramentas avançadas</h2><div class="cv11-menu">'+list(s.advanced)+'</div>':'<details class="cv11-advanced"><summary>Mais ferramentas '+icon('down',18)+'</summary><div class="cv11-menu">'+list(s.advanced)+'</div></details>'):'')+
 (key==='settings'?modeControl(mode)+'<div class="settings-panel">'+action('payroll-settings','Encargos CLT da empresa','settings')+'<button type="button" class="settings-row" data-action="push-toggle" '+(pushBusy?'disabled':'')+'>'+icon('bell',21)+e(pushState==='active'?'Desativar notificações neste celular':pushState==='blocked'?'Permissão bloqueada: consulte o celular':pushState==='unsupported'?'Notificações indisponíveis':'Ativar avisos no celular')+icon('chevron',17)+'</button>'+action('install-app','Instalar CIVOLTEN no celular','home')+'</div>':'')+'</section>';
}
