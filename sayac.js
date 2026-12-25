/* Oyunlara kaç kişi giriyor: sadece sayı tutar. İsim, IP ya da kişiyi belli eden bir şey kaydetmez. */
(function(){try{
var o=(document.currentScript||{}).dataset;o=o&&o.oyun;if(!o||location.hash==='#yonetim'||(location.hostname!=='komsukent.github.io'&&!window.__SAYAC))return;
var U=window.__SAYAC||'https://komsukent-default-rtdb.europe-west1.firebasedatabase.app',A='sayac_'+o,n=Date.now(),t=new Date(n+108e5).toISOString(),g=t.slice(0,10),s={};
try{s=JSON.parse(localStorage.getItem(A))||{}}catch(e){}
if(s.t&&n-s.t<18e5&&s.g===g)return;               /* yarım saat içinde tekrar açmak yeni giriş sayılmaz */
var p={},b={'.sv':{increment:1}};p[g+'/g']=b;p[g+'/s'+t.slice(11,13)]=b;if(s.g!==g)p[g+'/k']=b;if(!s.t)p[g+'/y']=b;
fetch(U+'/sayac/'+o+'.json?print=silent',{method:'PATCH',body:JSON.stringify(p),keepalive:true}).then(function(r){if(r.ok)try{localStorage.setItem(A,JSON.stringify({t:n,g:g}))}catch(e){}}).catch(function(){})
}catch(e){}})();
