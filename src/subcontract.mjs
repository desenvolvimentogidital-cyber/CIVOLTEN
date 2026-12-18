// Custo de empreitada por unidade, independente de folha. Dinheiro em centavos.
import {quoteFromCost} from './pricing.mjs';
function scaled(value,places,min,max,label){
 const s=String(value??'').trim().replace(',','.');
 if(!/^\d+(?:\.\d+)?$/.test(s)||(s.split('.')[1]||'').length>places)throw Error('Revise '+label+'.');
 const n=Number(s),integer=Math.round(n*10**places);
 if(!Number.isSafeInteger(integer)||n<min||n>max)throw Error('Revise '+label+'.');
 return integer;
}
const money=(v,label)=>scaled(v,2,0,999999999,label);
const qty=(v,label)=>scaled(v,3,0.001,100000,label);
const ceil=(a,b)=>(a+b-1n)/b;
const round=(a,b)=>(a+b/2n)/b;
const checked=n=>{if(n>99999999999999n||n<0n)throw Error('Valor total acima do limite permitido.');return Number(n);};
export function calculateSubcontract(input){
 const teams=scaled(input.teams,0,1,100,'número de equipes');
 const days=scaled(input.days,0,1,31,'dias produtivos');
 const daily=qty(input.daily,'produção diária por equipe');
 const projected=teams*days*daily;
 const quantityMilli=String(input.quantity??'').trim()?qty(input.quantity,'quantidade do contrato'):projected;
 if(quantityMilli>100000000)throw Error('Quantidade total acima de 100.000 unidades.');
 const q=BigInt(quantityMilli);
 const rate=money(input.teamRate,'custo por unidade');
 const extras=money(input.extras,'despesas adicionais totais');
 if(rate<=0)throw Error('Informe um custo de empreitada positivo.');
 const tax=scaled(input.tax,2,0,80,'alíquota de imposto');
 const margin=scaled(input.margin,2,0,80,'margem de lucro');
 if(tax+margin>=10000)throw Error('Imposto e margem devem somar menos de 100%.');
 const crew=checked(ceil(BigInt(rate)*q,1000n));
 const cost=crew+extras;
 const target=quoteFromCost(cost,{reviewed:true,taxPct:tax/100,marginPct:margin/100});
 if(!target)throw Error('Preço não calculável.');
 const suggested=checked(ceil(BigInt(target.selling)*1000n,q));
 const breakEven=checked(ceil(BigInt(cost)*10000000n,q*BigInt(10000-tax)));
 const unitSelling=String(input.offered??'').trim()?money(input.offered,'preço negociado por unidade'):suggested;
 const sales=checked(round(BigInt(unitSelling)*q,1000n));
 const taxes=checked(round(BigInt(sales)*BigInt(tax),10000n));
 const contribution=sales-crew-taxes;
 const profit=contribution-extras;
 return {teams,days,daily:daily/1000,projected:projected/1000,quantity:quantityMilli/1000,
  crew,extras,cost,suggested,breakEven,unitSelling,sales,taxes,contribution,profit,
  effectiveMargin:sales?profit/sales*100:0,targetMargin:margin/100,
  belowTarget:BigInt(profit)*10000n<BigInt(sales)*BigInt(margin),loss:profit<0};
}
