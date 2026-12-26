/* Oyunlara kaç kişi giriyor: sadece sayı tutar. İsim, IP ya da kişiyi belli eden bir şey kaydetmez. */
(function(){try{
var o=(document.currentScript||{}).dataset;o=o&&o.oyun;if(!o||location.hash==='#yonetim'||(location.hostname!=='komsukent.github.io'&&!window.__SAYAC))return;
var U=window.__SAYAC||'https://komsukent-default-rtdb.europe-west1.firebasedatabase.app',A='sayac_'+o,mesgul=false,kez=0;
function say(){
if(mesgul||document.hidden)return;
var n=Date.now(),t=new Date(n+108e5).toISOString(),g=t.slice(0,10),s={};
try{s=JSON.parse(localStorage.getItem(A))||{}}catch(e){}
if(s.t&&n-s.t<18e5&&s.g===g)return;               /* yarım saat içinde tekrar açmak yeni giriş sayılmaz */
var p={},b={'.sv':{increment:1}};p[g+'/g']=b;p[g+'/s'+t.slice(11,13)]=b;if(s.g!==g)p[g+'/k']=b;if(!s.t)p[g+'/y']=b;
mesgul=true;
fetch(U+'/sayac/'+o+'.json?print=silent',{method:'PATCH',body:JSON.stringify(p),keepalive:true}).then(function(r){mesgul=false;if(r.ok){kez=0;try{localStorage.setItem(A,JSON.stringify({t:n,g:g}))}catch(e){}}},function(){mesgul=false;if(kez++<5)setTimeout(say,kez*6000)})}
say();
document.addEventListener('visibilitychange',function(){kez=0;say()}); /* oyun açık kalıp sonra geri dönülürse */
addEventListener('online',function(){kez=0;say()});
/* aktif süre: ekran açıkken ve son bir dakikada dokunulmuşsa işler, her dolan dakika +1 yazılır */
var B='sayacs_'+o,dok=Date.now(),son=Date.now(),bir=0,yol=false;
try{bir=Math.min(6e4,Math.max(0,+localStorage.getItem(B)||0))}catch(e){}
['pointerdown','pointermove','touchstart','touchmove','mousedown','keydown','wheel'].forEach(function(e){addEventListener(e,function(){dok=Date.now()},{capture:true,passive:true})});
setInterval(function(){var n=Date.now(),f=n-son;son=n;if(document.hidden||f>15e3||f<0||n-dok>6e4)return;bir+=f;try{localStorage.setItem(B,Math.min(bir,6e4))}catch(e){}
if(bir<6e4||yol)return;yol=true;fetch(U+'/sayac/'+o+'/'+new Date(n+108e5).toISOString().slice(0,10)+'.json?print=silent',{method:'PATCH',body:'{"s60":{".sv":{"increment":1}}}',keepalive:true}).then(function(r){yol=false;if(r.ok){bir=Math.max(0,bir-6e4);try{localStorage.setItem(B,Math.min(bir,6e4))}catch(e){}}},function(){yol=false})},5e3);
}catch(e){}})();
