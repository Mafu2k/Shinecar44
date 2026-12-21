export const BAR_REGION_ID = "paski";

export const BAR_BOOT_STYLE_ID = "paski-start";

export const BAR_TIME_CLASS = "bar-czas";

export const COUNTDOWN_JS =
  'function(x){if(!(x>0))return"";var t=Math.floor(x/6e4),d=Math.floor(t/1440),h=Math.floor(t%1440/60),m=t%60;' +
  'return d>0?d+" "+(d===1?"dzie\\u0144":"dni")+" "+h+" h":h>0?h+" h "+m+" min":Math.max(m,1)+" min"}';

export const BAR_BOOT_SCRIPT = `(function(){try{
var r=document.getElementById("${BAR_REGION_ID}");if(!r)return;
var f=${COUNTDOWN_JS},b=r.children,n=Date.now(),s=null,w=-1,c="",i,e,o,d;
try{s=window.localStorage}catch(_){}
for(i=0;i<b.length;i++){e=b[i];o=e.getAttribute("data-od");d=e.getAttribute("data-do");
if(o&&n<+o)continue;if(d&&n>+d)continue;
if(s){try{if(s.getItem(e.getAttribute("data-klucz"))!==null)continue}catch(_){}}
w=i;break}
if(w<0)c=":root{--bar-h:0px!important}#${BAR_REGION_ID}{display:none}";
else{var p="#${BAR_REGION_ID}>.bar:nth-child("+(w+1)+")";e=b[w];d=e.getAttribute("data-do");
if(w>0)c="#${BAR_REGION_ID}>.bar{display:none!important}"+p+"{display:flex!important}";
if(d&&e.getAttribute("data-odliczanie")){var t=f(+d-n);if(t)c+=p+" .${BAR_TIME_CLASS}::after{content:\\""+t+"\\"}"}}
if(!c)return;
e=document.createElement("style");e.id="${BAR_BOOT_STYLE_ID}";e.textContent=c;document.head.appendChild(e);
}catch(_){}})();`;
