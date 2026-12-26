/* Haftanın Sıralaması: isteyen Instagram adını yazıp katılır. Kayıt komsukent-3 Firebase projesinde: siralama/<oyun>/<hafta>/<kişi> = {n,p,s,t}
   Kural henüz yapıştırılmadıysa ya da internet yoksa hiçbir şey göstermez. */
window.SR=(function(){
var U=window.__SR||'https://komsukent-3-default-rtdb.europe-west1.firebasedatabase.app',KEY='AIzaSyCrwdERhZ9mwVJElV6lpDvLblHrKAXLq3U',OYUN='sahil',OYUNAD='Sahil Kaçışı',YOL='sahil-kacisi/',
HF=6048e5,OF=108e5-3456e5,ILK=2973; /* ilk gerçek hafta: 28 Aralık 2026 pazartesi */
const KKF = (() => {
  const F = s => String(s).toLocaleLowerCase('tr').normalize('NFKD').replace(/i\u0307/g, 'i').replace(/[\u0300-\u036f\u200b-\u200f\u2060\ufeff]/g, '').replace(/[çğıöşü]/g, c => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' }[c]));
  const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', '@': 'a', $: 's', '!': 'i' }, leet = s => s.replace(/[0134578@$!]/g, c => LEET[c]);
  const col = s => s.replace(/(.)\1+/g, '$1');   // siiiktir → siktir
  // bahis
  const BET = ['bahis', 'casino', 'kasino', 'kazino', 'casibom', 'kumarhane', 'freespin', 'bonanza', 'jetbet', 'bets10', 'betsat', 'betsson', 'betboo', 'betist', 'bettilt', 'betpas', 'betpark', 'betturkey', 'betgaranti', 'bahsegel', 'youwin', 'onwin', 'superbet', 'grandpasha', 'meritking', 'meritroyal', 'cratosroyal', 'parimatch', 'mostbet', 'melbet', 'xbet', 'tipobet', 'sahabet', 'sekabet', 'jojobet', 'holigan bet', 'denemebonus', 'yatirimsartsiz', 'cevrimsiz'].map(x => x.replace(/ /g, ''));
  const betTok = t => { const w = t.replace(/(\d+|giris|tr|com|net|resmi)+$/, ''); if (!/bet$/.test(w) || w.length < 5) return false; return !/(sohbet|muhabbet|rekabet|isabet|tibet|diyabet|eli[sz]abet|alfabet|musibet|nobet|elbet|serbet|akibet|cenabet|inabet|garabet|nisbet|necabet|mehabet|heybet|gaybet|giybet)$/.test(w); };
  // her yerde (bitişik yazılmış olsa da) yakalananlar
  const SUB = ['siktir', 'siktim', 'sikerim', 'sikeyim', 'sikiyim', 'sikicem', 'sikecem', 'orospu', 'orosbu', 'oruspu', 'orspu', 'yarrak', 'yarrag', 'pezevenk', 'amcik', 'amcig', 'amkoy', 'aminakoy', 'aminako', 'aminako', 'aminisik', 'ananisik', 'ananiskm', 'gotveren', 'gotunusik', 'gotlek', 'dalyarak', 'dalyarrak', 'yavsak', 'serefsiz', 'kahpe', 'fahise', 'porno', 'pornhub', 'escort', 'eskort', 'onlyfans', 'fuck', 'motherf', 'nigger', 'nigga', 'bitch', 'kokain', 'uyusturucu', 'metamfetamin', 'hitler'].concat(BET);
  const PRE = /^(orosp|orusp|yarak|yarag|pezeven|pezo?venk|yavsag|gavat|surtuk|pustluk|kaltak|kaltag|ibne|ipne|tasak|tasag|penis|vajina|porn|sexy?$|seks(?!en)|kancik|kancig|got(un|une|unu|os|lek|ver)|sik(er|ey|ik$|ici$|tim|tir|tig|is(elim|ek|me|en)|mek|en$|in$|im$|iyim|erler))/;
  const PREOK = /^(sikin[td]|sikil|sikis[it]|yaragi[mn]?iz|gavatepe|penisil)/;
  const EXN = new Set(['amk', 'amq', 'amina', 'sik', 'sikik', 'yarak', 'yarrak', 'pust', 'gavat', 'ibne', 'pkk', 'ypg', 'isid', 'daes', 'feto', 'nazi', 'sex', 'xxx', 'porn', 'ananiskm', 'sktr', 'skm'].filter(x => x !== 'amina'));
  const EXT = new Set(['amk', 'aq', 'amq', 'mk', 'mq', 'sg', 'oc', 'pic', 'pici', 'got', 'gote', 'gotu', 'ibne', 'pust', 'sikik', 'skm', 'sktr', 'skrm', 'oe', 'amina', 'aminda', 'anani', 'avradini', 'sokam', 'ananisikim', 'sex', 'xxx', 'porn', 'pkk']);
  const tokBad = (t, ex) => { if (!t) return false; const l = leet(t), a = [t, l, col(t), col(l)]; if (a.some(x => ex.has(x))) return true; return a.some(x => PRE.test(x) && !PREOK.test(x)); };
  const SUBC = [...new Set(SUB.flatMap(x => x === 'nigga' || x === 'nigger' ? [x] : [x, col(x)]))].filter(x => x.length > 3), SUBOK = /motosikl|bisikl|musik|klasik|besikt/g;
  const subBad = s => { const v = [s, leet(s), col(s), col(leet(s))].map(x => x.replace(SUBOK, '')); return v.some(x => SUBC.some(b => x.includes(b))); };
  const cN = new Map();
  function badName(n) {
    n = String(n ?? ''); if (n.length < 2) return false; let r = cN.get(n); if (r !== undefined) return r;
    const f = F(n), sq = f.replace(/[^a-z0-9@$!]/g, ''), toks = f.split(/[^a-z0-9@$!]+/).filter(Boolean);
    r = /(^|[^\p{L}])(göt|piç|oç)(?!\p{L})/u.test(n.toLocaleLowerCase('tr')) || subBad(sq) || toks.some(t => { const w = t.replace(/^\d+|\d+$/g, ''); return tokBad(t, EXN) || tokBad(w, EXN) || betTok(t) || (/amk$/.test(w) && w.length > 3); }) || EXN.has(sq) || (toks.length > 2 && toks.every(t => t.length === 1) && tokBad(sq, EXN)) || betTok(sq);
    if (r && /^[^\p{L}]*sık[^\p{L}]*$/u.test(n.toLocaleLowerCase('tr'))) r = false;
    if (cN.size > 20000) cN.clear(); cN.set(n, r); return r;
  }
  function wordBad(w) {
    const lo = w.toLocaleLowerCase('tr'), f = F(w);
    if (/^s[ıi]kt[ıi]r/.test(lo)) return true;
    if (/^sık/.test(lo)) return false;                 // sık sık, sıkıldım, sıkıcı
    if (w === 'Amina') return false;                 // gerçek bir isim
    if (/^am[ıi]na(k|g|$|s[ıi]k)/.test(lo)) return true;
    if (f === 'sik' || tokBad(f, EXT) || subBad(f) || (betTok(f))) return true;
    return /amk$/.test(f) && f.length > 3 && !/[aeiou]{2}amk$/.test(f);
  }
  const cT = new Map();
  function text(t) {
    t = String(t ?? ''); if (t.length < 2) return t; let r = cT.get(t); if (r !== undefined) return r;
    r = t.replace(/(?<![\p{L}\p{N}])[\p{L}\p{N}](?:[\s.,\-_*'’]+[\p{L}\p{N}](?![\p{L}\p{N}])){2,}/gu, m => { const j = m.replace(/[^\p{L}\p{N}]/gu, ''), f = F(j); return EXT.has(f) || subBad(f) || PRE.test(f) && !PREOK.test(f) ? '*'.repeat(m.length) : m; })   // a m k, s.i.k.t.i.r
      .replace(/[\p{L}\p{N}@$]+(?:[._\-*!][\p{L}\p{N}@$]+)*/gu, m => { if (/[._\-*!]/.test(m)) { const f = F(m).replace(/[^a-z0-9@$]/g, ''); if (subBad(f) || EXT.has(f)) return '*'.repeat(m.length); } return m.replace(/[\p{L}\p{N}@$]+/gu, w => wordBad(w) ? '*'.repeat(w.length) : w); });
    if (cT.size > 5000) cT.clear(); cT.set(t, r); return r;
  }
  const html = h => String(h).replace(/(<[^>]*>|&[a-z#0-9]+;)|([^<&]+)/gi, (m, tag, tx) => tag ? tag : text(tx));   // etiketlere dokunma
  const alt = n => { let h = 7; for (const c of String(n)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return 'Komşu' + (1000 + h % 9000); };
  const name = n => typeof n === 'string' && badName(n) ? alt(n) : n;
  // veritabanından gelen her ad ve yazı ekrana düşmeden temizlenir (kayıtlara dokunmaz)
  const NM = { name: 1, n: 1, cn: 1, shop: 1, on: 1, byN: 1, fl: 1, by: 1, ow: 1, title: 1 }, TX = { m: 1, msg: 1, q: 1, bio: 1, note: 1, pin: 1, text: 1, b: 1, ti: 1, vaat: 1 }, MP = { members: 1, reqs: 1, friends: 1 };
  function deep(v, k, d) {
    if (typeof v === 'string') { if (v.length < 2 || v.length > 4000) return v; if (k === 'shop') return badName(v) ? 'Dükkân' : v; if (NM[k]) return v.includes('<') ? html(v) : name(v); if (k === 'h') return /[<&]/.test(v) ? html(v) : text(v); if (TX[k]) return text(v); return v; }
    if (!v || typeof v !== 'object' || d > 7) return v;
    let o = v; for (const q in v) { const a = v[q], b = deep(a, MP[k] ? 'name' : q, d + 1); if (b !== a) { if (o === v) o = Array.isArray(v) ? v.slice() : Object.assign({}, v); o[q] = b; } }
    return o;
  }
  const snap = s => { if (!s || typeof s.val !== 'function') return s; let done = false, val; return new Proxy(s, { get(t, p) { if (p === 'val') return () => { if (!done) { val = t.val(); try { val = deep(val, t.key, 0); } catch (e) { } done = true; } return val; }; const x = t[p]; return typeof x === 'function' ? x.bind(t) : x; } }); };
  return { badName, text, html, name, deep, snap };
})();
/* yarış listesi için sıkı ek filtre: bahis adları (…bet, …jet, bahis, slot…) ve noktayla, rakamla gizlenmiş küfürler */
var IYI=/sohbet|muhabb?et|rekabet|isabet|diyabet|(?:eli[sz]|liz|iza)abeth?|alfabet|alphabet|musibet|nobet|elbet(?:te)?|serbet|akibet|nisbet|necabet|mehabet|heybet|gaybet|giybet|bet(?:ul|us(?:h)?(?![a-z])|os(?![a-z])|igul|im(?:le)?(?![a-z])|ty|t?ina|ter|er(?![a-z])|nur|can(?!l)|on(?!win|bah|bet)|imleme|[aho](?![a-z]))|jet(?:ta|a(?![a-z])|ski|on(?!win|bah|bet))|objet|projet/g,
EK='(?:$|[0-9._]|li|ci|cu|lik|giris|tr|com|net|win|spor|sport|guncel|resmi|bonus|canli|link|adres|turk|vip|oyna|kazan|king|park|pas|sat|son|boo|ist|gar|kom|ex|on|in|bet|jet|casino|slot|para|tv|matik|uye)',
KUM=new RegExp('(?:bet|jet)'+EK+'|(?:^|[._0-9])(?:bet|jet)|bahis|bahsi?s|bahseg|casin|kasin|kazino|kumar|slot|rulet|poker|iddaa|jackpot|bonus|bonanza|freespin|aviator|tipster|banko|kupon|blackjack|barbut|(?:^|[._0-9])(?:got|gotu|pic|amk|aq)(?:$|[._0-9])'),
SAYI={0:'o',1:'i',3:'e',4:'a',5:'s',7:'t',8:'b'};
var kumar=function(n){var c=n.replace(/[^a-z0-9]/g,''),L=function(x){return x.replace(/[0134578]/g,function(r){return SAYI[r]})};
return[n,c,L(n),L(c),L(n.replace(/\d+$/,'')),L(c.replace(/\d+$/,''))].some(function(x){x=x.replace(IYI,'~');return KUM.test(x)||KUM.test(x.replace(/([a-z])\1+/g,'$1').replace(IYI,'~'))})};
var kotuB={},kotu=function(n){n=String(n).toLowerCase();if(n in kotuB)return kotuB[n];var d=n.replace(/[._]+/g,' ');return kotuB[n]=kumar(n)||KKF.badName(d)||KKF.badName(n)||KKF.badName(n.replace(/[._]/g,''))||KKF.badName(d.replace(/\d+/g,' ').trim())};
var hafta=function(){return Math.floor((Date.now()+OF)/HF)},bas=function(w){return w*HF-OF};
var L={get:function(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set:function(k,v){try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
var f=function(n){return Math.floor(n).toLocaleString('tr-TR')},$c=function(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
/* --- veri --- */
var on={};
function liste(w,taze){var o=on[w];if(!taze&&o&&Date.now()-o.z<3e4)return o.v;
var v=fetch(U+'/siralama/'+OYUN+'/'+w+'.json?orderBy=%22p%22&limitToLast=20',{cache:'no-store'}).then(function(r){if(!r.ok)throw{kapali:r.status===401||r.status===403};return r.json()}).then(function(j){var g={};return Object.keys(j||{}).map(function(k){return{k:k,n:String(j[k].n||''),p:+j[k].p||0,t:+j[k].t||0}}).filter(function(x){return /^[a-z0-9._]{2,30}$/.test(x.n)&&x.p>0&&!kotu(x.n)}).sort(function(a,b){return b.p-a.p||a.t-b.t}).filter(function(x){return g[x.n]?0:g[x.n]=1}).slice(0,10)});
on[w]={z:Date.now(),v:v};v.catch(function(){delete on[w]});return v}
function birinci(){var w=hafta()-1;return w<ILK?Promise.resolve(null):liste(w).then(function(l){return l[0]||null})}
var tok=null;
function form(u,b,t){return fetch(u,{method:'POST',headers:{'Content-Type':t},body:b}).then(function(r){return r.json().then(function(j){if(!r.ok)throw j;return j})})}
function giris(){if(tok&&tok.z>Date.now())return Promise.resolve(tok);var a=L.get('sr_a');
var yeni=function(){return form('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key='+KEY,'{"returnSecureToken":true}','application/json').then(function(j){L.set('sr_a',{r:j.refreshToken,u:j.localId});return tok={i:j.idToken,u:j.localId,z:Date.now()+3e6}})};
if(!a||!a.r)return yeni();
return form('https://securetoken.googleapis.com/v1/token?key='+KEY,'grant_type=refresh_token&refresh_token='+encodeURIComponent(a.r),'application/x-www-form-urlencoded').then(function(j){L.set('sr_a',{r:j.refresh_token,u:j.user_id});return tok={i:j.id_token,u:j.user_id,z:Date.now()+3e6}},function(e){if(e&&e.error){L.set('sr_a',null);return yeni()}throw e})}
function yaz(w,m,v){return giris().then(function(t){return fetch(U+'/siralama/'+OYUN+'/'+w+'/'+t.u+'.json?print=silent&auth='+t.i,{method:m,body:v?JSON.stringify(v):undefined}).then(function(r){if(!r.ok)throw{red:r.status};delete on[w]})})}
var isim=function(){var n=L.get('sr_n');return n&&!kotu(n)?n:null},enIyi=function(){var b=L.get('sr_b');return b&&b.w===hafta()?b:null};
/* koşu bitince: haftalık en iyisiyse ve katıldıysa gönderir */
function kosu(m,s){m=Math.floor(m);s=Math.ceil(s);if(m<1)return Promise.resolve(null);var w=hafta(),b=enIyi();if(!b||m>b.p){b={w:w,p:m,s:s,g:0};L.set('sr_b',b)}return gonder()}
function gonder(){var b=enIyi(),n=isim();if(!n||!b)return Promise.resolve(null);var is=b.g?Promise.resolve():yaz(b.w,'PUT',{n:n,p:b.p,s:b.s,t:{'.sv':'timestamp'}}).then(function(){b.g=1;L.set('sr_b',b)});return is.then(function(){return liste(b.w,1)}).then(function(l){var i=l.map(function(x){return x.n}).indexOf(n);return{p:b.p,sira:i+1,liste:l}})}
/* --- görünüm --- */
var CSS='.srk{position:fixed;inset:0;z-index:99;background:rgba(8,14,32,.72);display:flex;align-items:center;justify-content:center;padding:calc(14px + env(safe-area-inset-top)) 14px calc(14px + env(safe-area-inset-bottom));font:800 17px/1.25 Baloo,"Baloo 2",ui-rounded,system-ui,sans-serif;color:#2a1a4d;text-align:left}.srk *{box-sizing:border-box}.srk div{display:block;position:static;padding:0;background:none}.srk b{display:inline;font-size:inherit}.srk a{display:inline;position:static;min-height:0;border-radius:0;text-decoration:underline}.srk>section{background:#fff8e6;border-radius:28px;width:100%;max-width:440px;max-height:100%;overflow:auto;padding:18px;position:relative;box-shadow:0 10px 0 rgba(0,0,0,.25);touch-action:pan-y}.srk h2{margin:0 52px 2px 0;font-size:28px;line-height:1.05;color:#6a2fd0}.srk p{margin:4px 0 12px;font-size:16px;color:#5c4a78}.srk .kap{position:absolute;right:12px;top:12px;width:44px;height:44px;border-radius:14px;background:#e6dcf7;color:#4a1c9e;font-size:22px;padding:0}.srk button{border:0;border-radius:18px;background:#ff7a2f;color:#fff;font:inherit;font-size:20px;padding:13px 18px;cursor:pointer;min-height:44px}.srk button.a{background:#e6dcf7;color:#4a1c9e;font-size:16px;padding:10px 14px}.srk button:disabled{opacity:.6}.srk ol{list-style:none;margin:0 0 12px;padding:0}.srk li{display:flex;gap:10px;align-items:center;background:#fff;border-radius:14px;padding:9px 12px;margin:0 0 6px;font-size:18px}.srk li b{display:block;flex:none;width:30px;text-align:center}.srk li span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.srk li.b{background:#ffe9a3}.srk li.ben{outline:3px solid #6a2fd0}.srk .krl{background:linear-gradient(90deg,#6a2fd0,#a13fd0);color:#fff;border-radius:18px;padding:12px 14px;margin:0 0 12px;font-size:17px}.srk .krl strong{display:block;font-size:24px;color:#ffd23f;overflow-wrap:anywhere}.srk .odl{background:#efe6ff;border-radius:16px;padding:10px 14px;margin:0 0 12px;font-size:16px}.srk .odl div{margin-top:4px}.srk input{width:100%;border:3px solid #cdbdf0;border-radius:16px;font:inherit;font-size:19px;padding:11px 14px;margin:6px 0;background:#fff;color:#2a1a4d}.srk input:focus{outline:0;border-color:#6a2fd0}.srk small{display:block;font-size:14px;color:#6b5b86;margin:6px 0 10px;font-weight:600}.srk small a{color:#4a1c9e}.srk .ht{color:#b3261e;font-size:16px;min-height:0;margin:0 0 8px}.srk .ikl{display:flex;gap:8px;flex-wrap:wrap}.srk .ikl button{flex:1}';
function kalan(ms){var d=Math.floor(ms/864e5),h=Math.floor(ms/36e5)%24,m=Math.floor(ms/6e4)%60;return d?d+' gün '+h+' saat':h?h+' saat '+m+' dakika':Math.max(1,m)+' dakika'}
var kat=null;
function kapat(){if(kat){kat.remove();kat=null;document.removeEventListener('keydown',tus,true)}}
function tus(e){if(e.key==='Escape')kapat();e.stopPropagation()}
function ac(sonra){if(!document.getElementById('srcss')){var st=$c('style');st.id='srcss';st.textContent=CSS;document.head.append(st)}
kapat();kat=$c('div','srk');kat.setAttribute('role','dialog');kat.setAttribute('aria-label','Haftanın Sıralaması');var S=$c('section');kat.append(S);
['pointerdown','touchstart','touchmove','mousedown','click'].forEach(function(e){kat.addEventListener(e,function(x){x.stopPropagation();if(e==='click'&&x.target===kat)kapat()})});document.addEventListener('keydown',tus,true);
document.body.append(kat);ciz(S);return kat}
function ciz(S,mesaj){var w=hafta(),dene=w<ILK;S.textContent='';var x=$c('button','kap','✕');x.setAttribute('aria-label','Kapat');x.onclick=kapat;S.append(x,$c('h2','','🏆 Haftanın Sıralaması'));
S.append($c('p','',dene?'Bu hafta deneme turu. Asıl yarış 28 Aralık Pazartesi başlıyor!':OYUNAD+'’nda en uzağa koşan kazanır. Bitmesine '+kalan(bas(w+1)-Date.now())+' var.'));
var K=$c('div'),O=$c('ol'),J=$c('div');O.append($c('li','','Yükleniyor…'));S.append(K,O,J);
birinci().then(function(b){if(b){var k=$c('div','krl','👑 Geçen haftanın Komşusu');k.append($c('strong','','@'+b.n),document.createTextNode(f(b.p)+' metre koştu'));K.append(k)}}).catch(function(){});
liste(w).then(function(l){O.textContent='';if(!l.length)O.append($c('li','','Henüz kimse yok, ilk sen ol!'));l.forEach(function(r,i){var e=$c('li',(i?'':'b')+(r.n===isim()?' ben':''));e.append($c('b','',['🥇','🥈','🥉'][i]||String(i+1)),$c('span','','@'+r.n),$c('em','',f(r.p)+' m'));e.lastChild.style.fontStyle='normal';O.append(e)});var b=enIyi();if(isim()&&b&&!l.some(function(r){return r.n===isim()})&&l.length===10){var q=$c('li','ben');q.append($c('b','','·'),$c('span','','Sen: '+f(b.p)+' m · İlk 10 için '+f(l[9].p-b.p+1)+' m daha'));O.append(q)}}).catch(function(e){O.textContent='';O.append($c('li','',e&&e.kapali?'Sıralama çok yakında açılıyor!':'Liste alınamadı. İnternetini kontrol et.'))});
var o=$c('div','odl','🎁 Birinciye');['👑 Bir hafta “Haftanın Komşusu” olarak girişte ismi yazar','🏖️ Sahildeki panoda ismi çıkar','🎬 Komşukent videosunda ismiyle oynar'].forEach(function(t){o.append($c('div','',t))});J.append(o);
if(mesaj)J.append($c('p','',mesaj));
if(isim()){var ik=$c('div','ikl');J.append($c('p','','Yarışta adın: @'+isim()));var d=$c('button','a','Adımı değiştir'),c=$c('button','a','Listeden çık');d.onclick=function(){katil(J)};
c.onclick=function(){if(c.dataset.e!=='1'){c.dataset.e='1';c.textContent='Emin misin? Çık';return}c.disabled=true;yaz(w,'DELETE').then(function(){L.set('sr_n',null);var b=enIyi();if(b){b.g=0;L.set('sr_b',b)}ciz(S,'Listeden çıktın.')},function(){c.disabled=false;c.textContent='Olmadı, tekrar dene'})};ik.append(d,c);J.append(ik);oyna(J)}else katil(J);
function katil(J){J.textContent='';var h=$c('div','ht'),i=$c('input'),k=$c('button','',isim()?'Kaydet':'Yarışa katıl'),n=$c('small','','Kullanıcı adın ve kaç metre koştuğun listede herkese görünür. İstediğin an çıkabilirsin. Kazanırsan bu Instagram hesabından @komsukent’e yazman yeterli. Başkasının adını yazma. ');var a=$c('a','','Gizlilik');a.href=(location.pathname.indexOf(YOL)>=0?'../':'')+'gizlilik.html';a.target='_blank';a.rel='noopener';n.append(a);
i.placeholder='Instagram kullanıcı adın';i.maxLength=31;i.autocomplete='off';i.setAttribute('autocapitalize','none');i.spellcheck=false;i.setAttribute('aria-label','Instagram kullanıcı adın');i.value=isim()||'';k.style.width='100%';h.setAttribute('role','alert');J.append(o,i,n,h,k);
var git=function(){var v=i.value.trim().replace(/^@+/,'').toLowerCase();if(!/^[a-z0-9._]{2,30}$/.test(v)){h.textContent='Instagram’daki gibi yaz: harf, rakam, nokta ve alt çizgi olur. Boşluk ve Türkçe harf olmaz.';return}if(kotu(v)||/^(komsukent|komsu_?kent.*|admin|instagram)$/.test(v)){h.textContent='Küfürlü ya da bahis çağrıştıran isimler kullanılamaz, başka bir isim yaz.';return}
k.disabled=true;k.textContent='Kaydediliyor…';var es=isim();L.set('sr_n',v);var b=enIyi();if(b){b.g=0;L.set('sr_b',b)}gonder().then(function(r){ciz(S,r?(r.sira?'Tamamdır, '+r.sira+'. sıradasın! 🎉':'Tamamdır, listedesin!'):'Katıldın! Şimdi koş, en iyi mesafen kendiliğinden yazılır.')},function(e){L.set('sr_n',es);k.disabled=false;k.textContent='Tekrar dene';h.textContent=e&&e.red?'Şu an kaydedilemedi. Telefonunun saati doğru mu? Birazdan tekrar dene.':'Bağlantı kurulamadı. İnternetini kontrol et.'})};
k.onclick=git;i.onkeydown=function(e){if(e.key==='Enter')git()};if(!isim())return;i.focus()}
function oyna(J){if(location.pathname.indexOf(YOL)>=0)return;var b=$c('button','','Koşmaya başla');b.style.cssText='width:100%;margin-top:10px';b.onclick=function(){location.href=YOL};J.append(b)}}
return{kotu:kotu,ac:ac,kosu:kosu,liste:liste,birinci:birinci,hafta:hafta,ILK:ILK,isim:isim,f:f,OYUNAD:OYUNAD}
})();
