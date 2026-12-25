import { MONTHS, WEEKDAYS } from "./day";

type Leaf = { name: string; tagline: string; href: string };

// Betikler `data-fill` adlı yerleri doldurur. Türkiye saati bütün yıl UTC+3'tür.
const START = `var p=document.currentScript.parentNode,t=Date.now()+108e5,n=Math.floor(t/864e5),d=new Date(t),
f=function(k){return p.querySelector('[data-fill="'+k+'"]')};`;

const embed = (value: unknown) => JSON.stringify(value).replace(/</g, "\\u003c");

/** Takvim yaprağını, JavaScript dosyaları inmeden önce günün tarihi ve oyunuyla doldurur. */
export function leafScript(games: Leaf[]): string {
  return `(function(){${START}
var g=${embed(games)}[n%${games.length}];
f("month").textContent=${embed(MONTHS)}[d.getUTCMonth()]+" "+d.getUTCFullYear();
f("day").textContent=d.getUTCDate();
f("weekday").textContent=${embed(WEEKDAYS)}[d.getUTCDay()];
if(!d.getUTCDay())f("date").className=f("date").className.replace("text-ink","text-red");
f("name").textContent=g.name;f("tagline").textContent=g.tagline;f("link").href=g.href})()`;
}

/** Haftanın gün sayılarını doldurur. */
export function weekScript(): string {
  return `(function(){${START}
var m=n-(d.getUTCDay()+6)%7;
for(var i=0;i<7;i++)f(i).textContent=new Date((m+i)*864e5).getUTCDate()})()`;
}
