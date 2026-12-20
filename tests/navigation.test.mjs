import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from '../src/calc.mjs';
import {activeNav,navItems,newRoutes,readMode,writeMode,sectors} from '../src/navigation.mjs';
import {essentialHome,groupedMenu,sectorView} from '../src/navigation-ui.mjs';
import {financeView} from '../src/finance-ui.mjs';
import {budgetsView} from '../src/budget-ui.mjs';
import {shell} from '../src/views.mjs';
test('cinco atalhos principais e destaque em telas filhas',()=>{
 assert.equal(navItems.length,5);assert.equal(activeNav('work-detail'),'work-hub');assert.equal(activeNav('finance-expense'),'finance-hub');assert.equal(activeNav('budget-edit'),'budgets');
 const html=shell('finance-income','');assert.equal((html.match(/class="nav-item /g)||[]).length,5);assert.match(html,/data-go="finance-hub" class="nav-item active"/);
});
test('preferência essencial por padrão e isolada por conta',()=>{
 const m=new Map(),storage={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};
 assert.equal(readMode(storage,'a'),'essential');writeMode(storage,'a','complete');assert.equal(readMode(storage,'a'),'complete');assert.equal(readMode(storage,'b'),'essential');assert.equal(readMode({getItem(){throw Error('blocked')}},'a'),'essential');
});
test('início usa valores reais, ação de orçamento e não confunde caixa mensal com saldo bancário',()=>{
 const data=fresh();const h=essentialHome(data,{email:'<script>@test'},2);assert.match(h,/data-action="budget-new"/);assert.match(h,/Caixa do mês/);assert.match(h,/não saldo bancário/);assert.doesNotMatch(h,/<script>/);
});
test('todos os setores e ferramentas permanecem acessíveis no modo essencial',()=>{
 const data=fresh();const h=groupedMenu({},'essential',2);for(const key of Object.keys(sectors)){assert.ok(newRoutes.includes(key));assert.match(h,new RegExp('data-go="'+key+'"'));const v=sectorView(key,'essential',data);for(const [go] of [...sectors[key].basic,...sectors[key].advanced])assert.ok(v.includes('data-go="'+go+'"'));}assert.match(h,/data-go="tools-all"/);assert.match(h,/data-action="interface-mode"/);assert.match(sectorView('work-hub','essential',data),/<details/);assert.doesNotMatch(sectorView('work-hub','complete',data),/<details/);
});
test('financeiro separado por tarefa e orçamentos sem indicadores operacionais no essencial',()=>{
 const d=fresh();assert.match(financeView(d,undefined,undefined,'finance-income'),/Contas a receber/);assert.doesNotMatch(financeView(d,undefined,undefined,'finance-income'),/data-action="new-expense"/);assert.match(financeView(d,undefined,undefined,'finance-expense'),/data-action="new-expense"/);assert.match(financeView(d,undefined,undefined,'finance-agenda'),/Agenda financeira/);assert.doesNotMatch(budgetsView(d,'essential'),/budget-dashboard-metrics/);assert.match(budgetsView(d,'complete'),/budget-dashboard-metrics/);
});
