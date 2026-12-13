(function(){
const p2=n=>String(n).padStart(2,"0");
const ymd=d=>d.getFullYear()+"-"+p2(d.getMonth()+1)+"-"+p2(d.getDate());
const dn=s=>{const a=s.split("-").map(Number);return Math.round(Date.UTC(a[0],a[1]-1,a[2])/864e5)};
const ds=n=>{const d=new Date(n*864e5);return d.getUTCFullYear()+"-"+p2(d.getUTCMonth()+1)+"-"+p2(d.getUTCDate())};
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e};
const g=id=>document.getElementById(id);
const TICKETS=2,DAY_BONUS=30,KEY="diary.game.v1";
const MILES=[3,7,14,30,60,100,200,365],HOURS=[1,10,50,100,200,500];
const STAGE_MSG=["胴体ができた","頭が付いた","腕が付いた","太ももが付いた","足が付いた","歩けるようになった"];
const need=L=>50*L*(L-1);
const levelOf=e=>{let L=1;while(e>=need(L+1))L++;return L};
const stageOf=L=>Math.min(5,L-1);

function compute(rs,today){
  const days=new Map();let total=0;
  rs.forEach(r=>{if(!r.date)return;const m=r.minutes||0;days.set(r.date,(days.get(r.date)||0)+m);total+=m});
  const exp=total+DAY_BONUS*days.size,level=levelOf(exp);
  let streak=0;const tk=new Set(),used={};
  if(days.size){
    const first=dn([...days.keys()].sort()[0]),t=dn(today);
    for(let d=first;d<=t;d++){const s=ds(d);
      if(days.has(s))streak++;
      else if(d===t){}
      else if(streak>0){const mk=s.slice(0,7);
        if((used[mk]||0)<TICKETS){used[mk]=(used[mk]||0)+1;tk.add(s)}else streak=0}}
  }
  return{days,total,exp,level,stage:stageOf(level),floor:need(level),ceil:need(level+1),streak,tk,
    left:TICKETS-(used[today.slice(0,7)]||0),todayDone:days.has(today)};
}
const snap=(st,today)=>({exp:st.exp,level:st.level,streak:st.streak,total:st.total,tickets:st.tk.size,stamp:st.todayDone?today:null});
function diff(prev,st,today){
  const ev=[];
  if(st.todayDone&&prev.stamp!==today)ev.push({t:"stamp"});
  if(st.exp>prev.exp)ev.push({t:"exp",gain:st.exp-prev.exp});
  if(st.level>prev.level)ev.push({t:"level",from:prev.level,to:st.level});
  MILES.forEach(n=>{if(prev.streak<n&&st.streak>=n)ev.push({t:"streak",n})});
  HOURS.forEach(h=>{if(prev.total<h*60&&st.total>=h*60)ev.push({t:"hours",h})});
  if(st.tk.size>prev.tickets)ev.push({t:"ticket",n:st.tk.size-prev.tickets});
  if(prev.streak>0&&st.streak===0)ev.push({t:"reset"});
  return ev;
}
const load=()=>{try{return JSON.parse(localStorage.getItem(KEY))}catch(e){return null}};
const save=s=>{try{localStorage.setItem(KEY,JSON.stringify(s))}catch(e){}};

function robot(stage,level){
  const c=ok=>ok?"rp":"rp ghost";
  const leg=(x,k)=>`<g class="leg ${k}"><rect x="${x}" y="104" width="14" height="22" rx="4" class="${c(stage>=3)}"/><rect x="${x+1}" y="126" width="12" height="20" rx="3" class="${c(stage>=4)}"/><rect x="${x-4}" y="144" width="22" height="8" rx="3" class="${c(stage>=4)}"/></g>`;
  const arm=(x,k)=>`<g class="arm ${k}"><rect x="${x}" y="64" width="10" height="34" rx="5" class="${c(stage>=2)}"/></g>`;
  const head=stage>=1?`<rect x="44" y="26" width="32" height="28" rx="6" class="rp"/><circle cx="53" cy="40" r="3.5" class="re"/><circle cx="67" cy="40" r="3.5" class="re"/><line x1="60" y1="26" x2="60" y2="17" class="rl"/><circle cx="60" cy="14" r="3" class="re"/>`
    :`<rect x="44" y="26" width="32" height="28" rx="6" class="rp ghost"/>`;
  const n=Math.max(0,level-6),stars=n?"★".repeat(Math.min(n,5))+(n>5?"+"+(n-5):""):"";
  return `<svg class="robot${stage>=5?" walk":""}" viewBox="0 0 120 176" role="img" aria-label="ロボット Lv.${level}：${STAGE_MSG[stage]}"><ellipse cx="60" cy="154" rx="34" ry="3" class="rg"/><g class="body">${leg(42,"l")}${leg(64,"r")}${arm(27,"l")}${arm(83,"r")}<rect x="40" y="60" width="40" height="44" rx="6" class="rp"/><circle cx="60" cy="82" r="5" class="re"/>${head}</g>${stars?`<text x="60" y="172" text-anchor="middle" class="rs">${stars}</text>`:""}</svg>`;
}

function show(st,ev){
  if(!ev.length||g("rwov"))return;
  const has=t=>ev.find(e=>e.t===t),all=t=>ev.filter(e=>e.t===t);
  const lv=has("level"),big=!!(lv||all("streak").length||all("hours").length);
  const back=document.activeElement;
  const ov=el("div","rw-ov");ov.id="rwov";ov.setAttribute("role","dialog");ov.setAttribute("aria-modal","true");ov.setAttribute("aria-labelledby","rwt");
  const card=el("div","rw-card"+(big?" big":""));
  card.append(el("h2","",has("stamp")?"今日のスタンプ！":lv?"レベルアップ！":has("welcome")?"スタンプカードが始まりました":has("reset")?"おかえりなさい":"経験値を獲得！"));
  card.firstChild.id="rwt";
  const rb=el("div","rw-robot");rb.innerHTML=robot(st.stage,st.level);card.append(rb);
  if(has("stamp")){card.append(el("div","rw-stamp","✓"),el("p","rw-big",`連続 ${st.streak}日目`))}
  if(has("welcome"))card.append(el("p","","日報を書くとスタンプが押され、ロボットが少しずつ組み上がります。"),el("p","",`いまは Lv.${st.level}、連続 ${st.streak}日です。`));
  const x=has("exp");if(x)card.append(el("p","rw-big",`＋${x.gain} EXP`));
  if(lv){card.append(el("p","rw-big",`Lv.${lv.from} → Lv.${lv.to}`));
    for(let k=stageOf(lv.from)+1;k<=stageOf(lv.to);k++)card.append(el("p","",`ロボット：${STAGE_MSG[k]}`));
    const sb=Math.max(0,lv.from-6),sa=Math.max(0,lv.to-6);if(sa>sb)card.append(el("p","",`星が${sa-sb}つ増えた`))}
  all("streak").forEach(e=>card.append(el("p","rw-ach",`実績：連続${e.n}日を達成！`)));
  all("hours").forEach(e=>card.append(el("p","rw-ach",`実績：累計${e.h}時間を達成！`)));
  const tk=has("ticket");if(tk)card.append(el("p","",`お休み券を${tk.n}枚使って、連続を守りました。`));
  if(has("reset"))card.append(el("p","","連続は途切れましたが、レベルと累計時間は残っています。今日からまた始めましょう。"));
  const bar=el("div","bar"),fill=el("i");fill.style.width=Math.round((st.exp-st.floor)/(st.ceil-st.floor)*100)+"%";bar.append(fill);
  card.append(bar,el("p","muted",`Lv.${st.level+1} まであと ${st.ceil-st.exp} EXP`));
  const b=el("button","","閉じる");b.type="button";card.append(b);ov.append(card);document.body.append(ov);
  const close=()=>{document.removeEventListener("keydown",key);ov.remove();if(back&&back.focus)back.focus()};
  const key=e=>{if(e.key==="Escape")close()};
  document.addEventListener("keydown",key);b.onclick=close;ov.onclick=e=>{if(e.target===ov)close()};b.focus();
}

function renderPanel(st,today){
  if(g("robot"))g("robot").innerHTML=robot(st.stage,st.level);
  if(g("lv"))g("lv").textContent="Lv."+st.level;
  if(g("expnote"))g("expnote").textContent=`経験値 ${st.exp}（次のレベルまであと ${st.ceil-st.exp}）`;
  const pct=Math.round((st.exp-st.floor)/(st.ceil-st.floor)*100);
  if(g("expbar"))g("expbar").style.width=pct+"%";
  if(g("barwrap")){g("barwrap").setAttribute("aria-valuenow",pct);g("barwrap").setAttribute("aria-valuemin","0");g("barwrap").setAttribute("aria-valuemax","100")}
  if(g("streak"))g("streak").textContent=`連続 ${st.streak}日`+(st.todayDone?"（今日のスタンプ済み）":st.streak>0?"（今日はまだ書いていません）":"");
  if(g("ticketnote"))g("ticketnote").textContent=`今月のお休み券：残り ${st.left}/${TICKETS}枚`;
  const nx=MILES.find(n=>n>st.streak);
  if(g("nextgoal"))g("nextgoal").textContent=nx?`次の実績：連続${nx}日まで、あと${nx-st.streak}日`:"連続の実績をすべて達成しました。";
  const root=g("cal");if(!root)return;
  const[ty,tm]=today.split("-").map(Number);let y=ty,m=tm;
  root.textContent="";
  const nav=el("div","calnav"),pv=el("button","sub","前の月"),nxb=el("button","sub","次の月"),ti=el("b");
  pv.type=nxb.type="button";
  const tbl=el("table","cal"),th=el("thead"),hr=el("tr");
  "日月火水木金土".split("").forEach(w=>{const c=el("th","",w);c.scope="col";hr.append(c)});th.append(hr);
  const tb=el("tbody");tbl.append(th,tb);nav.append(pv,ti,nxb);root.append(nav,tbl);
  const draw=()=>{
    ti.textContent=`${y}年${m}月`;nxb.disabled=(y===ty&&m===tm);tb.textContent="";
    const first=new Date(y,m-1,1).getDay(),n=new Date(y,m,0).getDate();let tr=el("tr");
    for(let i=0;i<first;i++)tr.append(el("td"));
    for(let d=1;d<=n;d++){
      const s=`${y}-${p2(m)}-${p2(d)}`,td=el("td"),sp=el("span","d",String(d));
      if(st.days.has(s)){sp.classList.add("stamp");sp.setAttribute("aria-label",`${m}月${d}日 日報あり`)}
      else if(st.tk.has(s)){sp.classList.add("tkt");sp.setAttribute("aria-label",`${m}月${d}日 お休み券を使用`)}
      else if(s>today)sp.classList.add("fut");
      if(s===today)sp.classList.add("today");
      td.append(sp);tr.append(td);
      if((first+d)%7===0){tb.append(tr);tr=el("tr")}}
    if(tr.children.length)tb.append(tr);
  };
  pv.onclick=()=>{m--;if(m<1){m=12;y--}draw()};
  nxb.onclick=()=>{m++;if(m>12){m=1;y++}draw()};
  draw();
}

function init(rs){
  const today=ymd(new Date()),st=compute(rs,today);
  renderPanel(st,today);
  const prev=load();
  const ev=!prev?(rs.length?[{t:"welcome"}]:[]):diff(prev,st,today);
  if(!prev||st.exp>=prev.exp)save(snap(st,today));
  show(st,ev);
}
function afterSave(beforeList,afterList){
  const today=ymd(new Date()),b=compute(beforeList,today),a=compute(afterList,today);
  const ev=diff(snap(b,today),a,today);save(snap(a,today));show(a,ev);
}
window.Game={compute,diff,snap,init,afterSave,robot,show};
})();
