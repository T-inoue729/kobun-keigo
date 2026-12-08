const $=id=>document.getElementById(id);
const KEY='kobun-keigo-drill-v1';
const LS=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}};
const setLS=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const uniq=a=>[...new Set(a)];
const lab=s=>`「${s.w}」${s.obj?`<span class="obj">（${s.obj}）</span>`:''}`;
const ARROW=(a,b)=>`${a} → ${b}`;

/* ===== 問題の生成 ===== */
const T={ // 種類
 kind:{name:'敬語の種類',desc:'尊敬語？謙譲語？丁寧語？',ic:'尊'},
 mean:{name:'現代語訳',desc:'敬語の意味を選ぶ',ic:'訳'},
 base:{name:'敬意のない言葉',desc:'もとの言葉（言ふ・思ふ…）',ic:'本'},
 rev:{name:'敬語を選ぶ',desc:'「言ふ」の尊敬語は？',ic:'逆'},
 dir:{name:'敬意の方向',desc:'だれからだれへの敬意？',ic:'→'},
 mix:{name:'見分け・まとめ',desc:'二重敬語・多義語・活用',ic:'辨'}
};
const Q=[];
const pickDist=(correct,pool,n,pref)=>{
  const tk=x=>x.split('・'),ov=x=>tk(x).some(t=>tk(correct).includes(t));
  const c=pool.filter(x=>x!==correct&&!ov(x));
  const a=shuf(c.filter(x=>pref&&pref(x))), b=shuf(c.filter(x=>!(pref&&pref(x))));
  return uniq([...a.slice(0,2),...b]).slice(0,n);
};
const meanPool=uniq(S.map(s=>s.mean)), basePool=uniq(S.filter(s=>s.base).map(s=>s.base));
S.forEach(s=>{
 // 種類
 Q.push({id:s.id+'-k',t:'kind',p:`${lab(s)}の敬語の種類は？`,o:['尊敬語','謙譲語','丁寧語'],a:KN[s.k],fixed:true,
  why:`${s.w}${s.obj?'（'+s.obj+'）':''}は<b>${KN[s.k]}</b>。敬意は<b>${KWHO[s.k]}</b>に向かいます。${s.mean?'<br>訳：'+s.mean:''}`});
 // 現代語訳
 const same=m=>S.filter(x=>x.mean===m).some(x=>x.k===s.k);
 Q.push({id:s.id+'-m',t:'mean',p:`${lab(s)}の現代語訳は？`,a:s.mean,
  d:pickDist(s.mean,meanPool,3,m=>same(m)),why:`<b>${s.w}</b>${s.obj?'（'+s.obj+'）':''}＝${s.mean}（${KN[s.k]}）${s.base?'<br>もとの言葉：'+s.base:''}`});
 if(s.base)Q.push({id:s.id+'-b',t:'base',p:`${lab(s)}を敬語でない言葉に直すと？`,a:s.base,
  d:pickDist(s.base,basePool,3),why:`<b>${s.w}</b>（${KN[s.k]}）の敬意のない言葉は<b>${s.base}</b>。訳：${s.mean}`});
});
R.forEach((r,i)=>{const all=[r[2],...r[3]];
 Q.push({id:'r'+i,t:'rev',p:`「<b>${r[0]}</b>」の<b>${KN[r[1]]}</b>はどれ？`,a:r[2],d:r[3],
  why:`「${r[0]}」の${KN[r[1]]}は<b>${r[2]}</b>です。`});});
D.forEach((d,i)=>{
 const rev=ARROW(d.to,d.from);let c=[ARROW(d.from,d.to),rev];
 if(d.from==='作者'){c.push(ARROW('読み手',d.to),ARROW('作者',d.e[0]));}
 else{c.push(ARROW('作者',d.to),ARROW(d.from,d.e[0]));}
 c=uniq(c);
 Q.push({id:'d'+i,t:'dir',k:d.k,p:`${d.s}<div class="sub">「${d.w}」（${KN[d.k]}）の敬意の方向は？</div>`,a:c[0],d:c.slice(1,4),
  why:`${KN[d.k]}なので、敬意は<b>${KWHO[d.k]}</b>へ。<br><b>${d.from}</b>から<b>${d.to}</b>への敬意です。`});
});
M.forEach((m,i)=>{Q.push({id:'m'+i,t:'mix',p:m.q,a:m.o[m.a],d:m.o.filter((_,j)=>j!==m.a),why:m.why});});

/* ===== 進捗 ===== */
let P=LS(KEY,{});
const mastered=id=>(P[id]?.s||0)>=2;
const stat=ids=>({n:ids.length,m:ids.filter(mastered).length});
const ofType=t=>Q.filter(q=>t==='all'?true:t==='wrong'?(P[q.id]?.last==='ng'):q.t===t);

/* ===== 画面 ===== */
const MODES=['kind','mean','base','rev','dir','mix'];
function home(){
 const all=stat(Q.map(q=>q.id)),wr=ofType('wrong').length;
 $('app').innerHTML=`
 <header class="top"><div><h1>古文 敬語ドリル</h1><div class="sub">尊敬語・謙譲語・丁寧語を、クイズで身につける｜日南学園高等学校</div></div>
 <div class="total"><b>${all.m}</b> / ${all.n} 問 習得<div class="bar"><i style="width:${all.m/all.n*100}%"></i></div></div></header>
 <div class="rule"><b>敬意の向き</b>　<span class="pill r1">尊敬語</span>→動作の<b>為手</b>　<span class="pill r2">謙譲語</span>→動作の<b>受け手</b>　<span class="pill r3">丁寧語</span>→<b>聞き手（読み手）</b></div>
 <div class="row2"><button class="big" data-go="all">ぜんぶ混ぜて10問</button><button class="big ghost" data-go="wrong" ${wr?'':'disabled'}>${wr?`復習する<small>まちがえた問題 あと${wr}問（最大10問）</small>`:`復習する<small>復習する問題はありません</small>`}</button></div>
 <h2>種類をえらぶ</h2><div class="grid">${MODES.map(t=>{const s=stat(ofType(t).map(q=>q.id));
  return `<button class="card" data-go="${t}"><span class="ic">${T[t].ic}</span><span class="tx"><b>${T[t].name}</b><small>${T[t].desc}</small>
  <span class="n">${s.m} / ${s.n} 習得</span><span class="bar"><i style="width:${s.m/s.n*100}%"></i></span></span></button>`}).join('')}</div>
 <div class="tools"><button class="btn" id="exp">記録を書き出す</button><button class="btn" id="imp">記録を読み込む</button><button class="btn" id="rst">記録をリセット</button></div>
 <div id="bk" hidden><div id="bkh" class="sub"></div><textarea id="bkt" rows="4"></textarea><div class="tools"><button class="btn" id="bkok"></button><button class="btn" id="bkx">閉じる</button><span id="bkm"></span></div></div>
 <p class="foot">出典：敬語のまとめ（第6章 主な敬語一覧・再掲載18語）をもとに作成。2回続けて正解すると「習得」になります。</p>`;
 document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>start(b.dataset.go));
 backup();
}
let run=null;
function start(t){
 let pool=ofType(t);
 if(!pool.length)return;
 const ng=shuf(pool.filter(q=>!mastered(q.id))),ok=shuf(pool.filter(q=>mastered(q.id)));
 run={t,qs:[...ng,...ok].slice(0,10),i:0,sc:0,miss:[]};
 show();
}
function build(q){
 const opts=q.fixed?q.o.slice():shuf([q.a,...q.d.slice(0,3)]);
 return opts;
}
function show(){
 const q=run.qs[run.i];run.cur={q,opts:build(q),done:false};
 $('app').innerHTML=`<div class="qh"><button class="back" id="bk1">◀ もどる</button><span>${run.i+1} / ${run.qs.length}</span><span class="tag">${T[q.t].name}</span></div>
 <div class="bar lg"><i style="width:${run.i/run.qs.length*100}%"></i></div>
 <div class="qbox"><div class="qtext">${q.p}</div></div>
 <div id="steps"></div>
 <button class="big think" id="think">まず自分で答えを考えよう<small>考えたらタップして、選択肢を見る</small></button>
 <div class="opts" id="opts" hidden>${run.cur.opts.map((o,i)=>`<button class="opt" data-i="${i}">${o}</button>`).join('')}</div>
 <div id="fb"></div>`;
 $('think').onclick=()=>{$('think').hidden=true;$('opts').hidden=false;$('opts').scrollIntoView({block:'nearest',behavior:'smooth'})};
 if(q.t==='dir')steps(q);
 $('bk1').onclick=()=>{if(confirm('ここまでの結果は保存されます。ホームに戻りますか？'))home()};
 document.querySelectorAll('.opt').forEach(b=>b.onclick=()=>answer(+b.dataset.i));
 window.scrollTo(0,0);
}
/* 敬意の方向は4ステップ（STEP1 読む → STEP2 種類 → STEP3 向く先 → STEP4 だれからだれへ） */
function steps(q){
 $('think').hidden=true;
 const WHO=['動作の為手（する人）','動作の受け手（される人）','聞き手（読み手）'],KI={尊:0,謙:1,丁:2};
 const defs=[
  {t:'STEP1　文を読む',p:'下線の敬語に注目しよう。だれが、だれに対する動作・会話かを考える。',btn:'考えたら次へ'},
  {t:'STEP2　敬語の種類は？',o:['尊敬語','謙譲語','丁寧語'],a:KI[q.k],why:`${KN[q.k]}です。`},
  {t:'STEP3　敬意はだれに向かう？',o:WHO,a:KI[q.k],why:`${KN[q.k]}は${WHO[KI[q.k]]}に敬意を表します。`}
 ];
 let n=0;const box=$('steps');
 const next=()=>{
  if(n>=defs.length){$('opts').hidden=false;box.insertAdjacentHTML('beforeend','<div class="stephead">STEP4　だれからだれへの敬意？答えを選ぼう</div>');box.appendChild($('opts'));$('opts').scrollIntoView({block:'nearest',behavior:'smooth'});return}
  const d=defs[n++];const el=document.createElement('div');el.className='sblock';
  if(!d.o){el.innerHTML=`<div class="stephead">${d.t}</div><div class="shint">${d.p}</div><button class="big think" style="margin-top:8px">${d.btn}</button>`;
   el.querySelector('button').onclick=e=>{e.target.hidden=true;next()};}
  else{el.innerHTML=`<div class="stephead">${d.t}</div><div class="opts">${d.o.map((o,i)=>`<button class="opt" data-j="${i}">${o}</button>`).join('')}</div><div class="shint"></div>`;
   el.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{const j=+b.dataset.j;
    if(j===d.a){el.querySelectorAll('.opt').forEach(x=>{x.disabled=true;if(+x.dataset.j===d.a)x.classList.add('ok')});el.querySelector('.shint').innerHTML='○ '+d.why;next()}
    else{b.disabled=true;b.classList.add('ng');el.querySelector('.shint').textContent='もう一度考えてみよう'}});}
  box.appendChild(el);el.scrollIntoView({block:'nearest',behavior:'smooth'});
 };
 next();
}
function answer(i){
 const c=run.cur;if(c.done)return;c.done=true;const q=c.q,ok=c.opts[i]===q.a;
 const p=P[q.id]||{s:0,n:0,w:0};p.n++;if(ok){p.s++;p.last='ok';run.sc++}else{p.s=0;p.w++;p.last='ng';run.miss.push(q)}P[q.id]=p;setLS(KEY,P);
 document.querySelectorAll('.opt').forEach((b,j)=>{b.disabled=true;if(c.opts[j]===q.a)b.classList.add('ok');else if(j===i)b.classList.add('ng')});
 $('fb').innerHTML=`<div class="fb ${ok?'ok':'ng'}"><b>${ok?'○ 正解！':'× 残念'}</b><div>${ok?'':'正解：<b>'+q.a+'</b><br>'}${q.why}</div></div>
 <button class="big" id="nx">${run.i+1<run.qs.length?'次の問題へ':'結果を見る'}</button>`;
 $('nx').onclick=()=>{run.i++;run.i<run.qs.length?show():result()};
 $('nx').scrollIntoView({block:'nearest',behavior:'smooth'});
}
function result(){
 const n=run.qs.length,s=run.sc;
 $('app').innerHTML=`<h1 class="rt">結果　${s} / ${n}</h1>
 <div class="bar lg"><i style="width:${s/n*100}%"></i></div>
 <p class="sub">${s===n?'全問正解！すばらしい。':s>=n*.7?'よくできました。まちがえた問題をもう一度。':'まずは解説を読んで、もう一度挑戦しましょう。'}</p>
 ${run.miss.length?`<h2>まちがえた問題</h2>${run.miss.map(q=>`<div class="miss"><div class="qtext">${q.p}</div><div class="fb ng"><div>正解：<b>${q.a}</b><br>${q.why}</div></div></div>`).join('')}`:''}
 <p class="sub" id="pend">${(()=>{const w=ofType('wrong').length;return w?`復習待ち：あと${w}問`:'復習待ち：なし'})()}</p>
<div class="row2">${run.t==='wrong'&&!ofType('wrong').length?'':`<button class="big" id="again">${run.t==='wrong'?'もう一度（次の復習へ）':'もう10問'}</button>`}${run.miss.length?'<button class="big ghost" id="redo">まちがえた問題をやり直す</button>':''}<button class="big ghost" id="hm">ホーム</button></div>`;
 if($('again'))$('again').onclick=()=>start(run.t);$('hm').onclick=home;
 if($('redo'))$('redo').onclick=()=>{const m=run.miss,t=run.t;run={t,qs:shuf(m),i:0,sc:0,miss:[]};show()};
 window.scrollTo(0,0);
}
/* 記録の書き出し/読み込み/リセット */
function backup(){
 const b64e=o=>btoa(unescape(encodeURIComponent(JSON.stringify(o))));
 const b64d=t=>JSON.parse(decodeURIComponent(escape(atob(t.replace(/\s+/g,'')))));
 let mode='';
 const open=m=>{mode=m;$('bk').hidden=false;$('bkm').textContent='';
  if(m==='exp'){$('bkh').textContent='この文字列を全部コピーして、メモなどに保存してください。';$('bkt').value=b64e({app:'kobun-keigo',v:1,p:P});$('bkt').readOnly=true;$('bkok').textContent='コピーする';}
  else{$('bkh').textContent='書き出した文字列を貼り付けて「読み込む」を押してください。';$('bkt').value='';$('bkt').readOnly=false;$('bkok').textContent='読み込む';}};
 $('exp').onclick=()=>open('exp');$('imp').onclick=()=>open('imp');$('bkx').onclick=()=>{$('bk').hidden=true};
 $('rst').onclick=()=>{if(confirm('学習記録をすべて消します。よろしいですか？')){P={};setLS(KEY,P);home()}};
 $('bkok').onclick=async()=>{
  if(mode==='exp'){try{await navigator.clipboard.writeText($('bkt').value);$('bkm').textContent='コピーしました'}catch(e){$('bkt').select();$('bkm').textContent='選択しました。コピーしてください'}return}
  let o;try{o=b64d($('bkt').value);if(o.app!=='kobun-keigo'||!o.p)throw 0}catch(e){$('bkm').textContent='読み込めません。文字列を確認してください。';return}
  let n=0;for(const id of Object.keys(o.p)){const a=P[id],b=o.p[id];if(!a||(b.s||0)>(a.s||0)){P[id]=b;n++}}setLS(KEY,P);$('bkm').textContent=n?`${n}問分の記録を読み込みました`:'新しく追加する記録はありませんでした';
  setTimeout(home,900)};
}
home();
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{});
