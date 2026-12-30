(function(){
/* 今週の目標を設定できる曜日（0=日 1=月 2=火 3=水 4=木 5=金 6=土）。月曜だけにしたいので [1] */
const GOAL_DAYS=[1];
const p2=n=>String(n).padStart(2,"0");
const dn=s=>{const a=s.split("-").map(Number);return Math.round(Date.UTC(a[0],a[1]-1,a[2])/864e5)};
const ds=n=>{const d=new Date(n*864e5);return d.getUTCFullYear()+"-"+p2(d.getUTCMonth()+1)+"-"+p2(d.getUTCDate())};
/* その日が含まれる週（月曜始まり）の、月曜日の日付 */
const weekKey=s=>{const n=dn(s);return ds(n-((n+3)%7))};
const todayStr=()=>{const d=new Date();return d.getFullYear()+"-"+p2(d.getMonth()+1)+"-"+p2(d.getDate())};
/* "730" "0730" "7:30" "７：３０" → "07:30"。空は ""、形式が違えば null */
function normTime(s){
  s=String(s||"").trim().replace(/[０-９：]/g,c=>c==="："?":":String.fromCharCode(c.charCodeAt(0)-65248));
  if(!s)return "";
  let h,m,x;
  if((x=/^(\d{1,2}):(\d{1,2})$/.exec(s))){h=+x[1];m=+x[2]}
  else if((x=/^(\d{1,2})$/.exec(s))){h=+x[1];m=0}
  else if((x=/^(\d{3,4})$/.exec(s))){const n=s.padStart(4,"0");h=+n.slice(0,2);m=+n.slice(2)}
  else return null;
  if(h>23||m>59)return null;
  return p2(h)+":"+p2(m);
}
const toM=t=>+t.slice(0,2)*60+ +t.slice(3);
/* 就寝→起床の時間（分）。日をまたぐ場合も計算する */
const sleepMin=(wake,sleep)=>{const d=((toM(wake)-toM(sleep))%1440+1440)%1440;return d||null};
const fmtDur=m=>`${Math.floor(m/60)}時間${p2(m%60)}分`;
/* 「時」「分」のプルダウンを作る（24時間表記）。未選択は "--" */
function mountTime(id,onchange){
  const box=document.getElementById(id);box.classList.add("tsel");box.textContent="";
  const mk=(sfx,vals,unit)=>{const s=document.createElement("select");s.id=id+"_"+sfx;s.setAttribute("aria-label",box.dataset.label+" "+unit);
    const o=document.createElement("option");o.value="";o.textContent="--";s.append(o);
    vals.forEach(i=>{const x=document.createElement("option");x.value=p2(i);x.textContent=p2(i);s.append(x)});
    const u=document.createElement("span");u.textContent=unit;box.append(s,u);return s};
  const h=mk("h",Array.from({length:24},(_,i)=>i),"時"),m=mk("m",[0,10,20,30,40,50],"分");
  h.onchange=()=>{if(h.value&&!m.value)m.value="00";if(!h.value)m.value="";if(onchange)onchange()};
  m.onchange=()=>{if(onchange)onchange()};
}
const getTime=id=>{const h=document.getElementById(id+"_h").value,m=document.getElementById(id+"_m").value;return h?h+":"+(m||"00"):""};
const setTime=(id,v)=>{const a=/^(\d\d):(\d\d)$/.exec(v||""),m=document.getElementById(id+"_m");
  /* 10分刻みでない時刻（以前に別の方法で入れたもの）も、そのまま残せるように、選択肢に足す */
  if(a&&![...m.options].some(o=>o.value===a[2])){const o=document.createElement("option");o.value=a[2];o.textContent=a[2];m.append(o);[...m.options].filter(x=>x.value).sort((p,q)=>p.value-q.value).forEach(x=>m.append(x))}
  document.getElementById(id+"_h").value=a?a[1]:"";m.value=a?a[2]:""};
const addDays=(s,n)=>ds(dn(s)+n);
window.DU={addDays,mountTime,getTime,setTime,GOAL_DAYS,weekKey,todayStr,normTime,sleepMin,fmtDur,isGoalDay:()=>GOAL_DAYS.includes(new Date().getDay())};
})();
