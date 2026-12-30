const $=id=>document.getElementById(id);
const clean=s=>(s||"").replace(/\s/g,"");
const S={repo:clean(localStorage.repo)||(location.hostname.endsWith(".github.io")?location.hostname.replace(".github.io","")+"/"+location.hostname:""),token:clean(localStorage.token)};
$("repo").value=S.repo;$("token").value=S.token;if(!S.token)$("setup").open=true;
const p2=n=>String(n).padStart(2,"0"),ymd=d=>d.getFullYear()+"-"+p2(d.getMonth()+1)+"-"+p2(d.getDate()),hm=d=>p2(d.getHours())+":"+p2(d.getMinutes());
$("date").value=ymd(new Date());
const say=(t,c)=>{$("msg").textContent=t;$("msg").className=c||""};
const mins=()=>{const[a,b]=[$("start").value,$("end").value];if(!a||!b)return 0;const f=t=>+t.slice(0,2)*60+ +t.slice(3);let d=f(b)-f(a);if(d<=0)d+=1440;return d};
const upd=()=>$("dur").textContent=mins()?`作業時間：${Math.floor(mins()/60)}時間${mins()%60}分`:"";
$("start").oninput=$("end").oninput=upd;
$("saveSet").onclick=()=>{localStorage.repo=S.repo=clean($("repo").value);localStorage.token=S.token=clean($("token").value);say("設定を保存しました。","good");init();initGoals()};
const b64=s=>btoa(unescape(encodeURIComponent(s))),unb64=s=>decodeURIComponent(escape(atob(s.replace(/\n/g,""))));
const need=()=>{if(!S.repo||!S.token)throw new Error("先に「保存先の設定」を入力し、「設定を保存」を押してください。")};
const gh=(p,o={})=>fetch(`https://api.github.com/repos/${S.repo}/contents/${p}`,{...o,cache:"no-store",headers:{Authorization:"Bearer "+S.token,Accept:"application/vnd.github+json"}});
async function put(path,c,msg,sha){const r=await gh(path,{method:"PUT",body:JSON.stringify({message:msg,content:c,sha})});if(!r.ok)throw new Error(`${path} を保存できません（${r.status}）。リポジトリ名とトークンを確認してください。`);return r.json()}
async function del(path,sha,msg){const r=await gh(path,{method:"DELETE",body:JSON.stringify({message:msg,sha})});if(!r.ok)throw new Error(`${path} を削除できません（${r.status}）。`)}
async function shrink(f){const bm=await createImageBitmap(f),k=Math.min(1,1400/Math.max(bm.width,bm.height)),c=document.createElement("canvas");
  c.width=bm.width*k;c.height=bm.height*k;c.getContext("2d").drawImage(bm,0,0,c.width,c.height);return c.toDataURL("image/jpeg",.82).split(",")[1]}
/* 起床・就寝 */
const sl=()=>{const a=DU.getTime("wake"),b=DU.getTime("sleep"),m=a&&b?DU.sleepMin(a,b):null;$("sleepnote").textContent=m?"睡眠時間："+DU.fmtDur(m):""};
DU.mountTime("wake",sl);DU.mountTime("sleep",sl);
/* 今週の目標（月曜日に1回だけ確定。確定後は変更できない） */
let goals={},goalReady=false,armed=false,armT=null;
const GOAL_BTN="今週の目標を確定する";
async function loadGoals(){
  try{if(S.repo&&S.token){const r=await gh("data/goals.json?t="+Date.now());
      if(r.status===404)return{};if(r.ok)return JSON.parse(unb64((await r.json()).content)).goals||{}}
    const r=await fetch("data/goals.json",{cache:"no-cache"});if(r.ok)return(await r.json()).goals||{}}catch(e){}
  return{}}
function renderGoal(){
  const g=goals[DU.weekKey(DU.todayStr())],t=$("goal"),b=$("goalbtn");b.hidden=true;
  if(!goalReady){t.readOnly=true;$("goalnote").textContent="読み込み中…";return}
  if(g){t.value=g;t.readOnly=true;$("goalnote").textContent="月曜日に設定した今週の目標です。この週は変更できません。"}
  else if(DU.isGoalDay()){t.readOnly=false;t.placeholder="今週の目標を書いてください";$("goalnote").textContent="確定すると、この週は変更できません。書き直せないので、よく考えて確定してください。";b.hidden=false}
  else{t.value="";t.readOnly=true;t.placeholder="未設定";$("goalnote").textContent="今週の目標は未設定です。目標は月曜日にだけ設定できます。"}
}
async function initGoals(){goalReady=false;renderGoal();goals=await loadGoals();goalReady=true;renderGoal()}
$("goalbtn").onclick=async()=>{
  const b=$("goalbtn");
  if(!armed){armed=true;b.textContent="もう一度押すと確定します（確定後は変更できません）";armT=setTimeout(()=>{armed=false;b.textContent=GOAL_BTN},6000);return}
  clearTimeout(armT);armed=false;b.textContent=GOAL_BTN;
  try{need();const text=$("goal").value.trim();if(!text)throw new Error("目標を入力してください。");
    if(!DU.isGoalDay())throw new Error("目標を設定できる曜日ではありません。");
    b.disabled=true;say("確定中…");const wk=DU.weekKey(DU.todayStr());
    const r=await gh("data/goals.json?t="+Date.now());let data={goals:{}},sha;
    if(r.ok){const g=await r.json();sha=g.sha;data=JSON.parse(unb64(g.content));data.goals=data.goals||{}}else if(r.status!==404)throw new Error(`目標を確認できません（${r.status}）。リポジトリ名とトークンを確認してください。`);
    if(data.goals[wk]){goals=data.goals;renderGoal();throw new Error("今週の目標は、すでに設定されています。変更はできません。")}
    data.goals[wk]=text;await put("data/goals.json",b64(JSON.stringify(data,null,1)),"今週の目標 "+wk,sha);
    goals=data.goals;renderGoal();say("今週の目標を確定しました。","good")
  }catch(e){say(e.message,"err")}b.disabled=false};
let act=null,actSha=null;
async function loadAct(){act=null;if(!S.repo||!S.token)return;const r=await gh("data/active.json?t="+Date.now());
  if(r.status===404)return;if(!r.ok)throw new Error(`作業状態を確認できません（${r.status}）。リポジトリ名とトークンを確認してください。`);
  const g=await r.json();actSha=g.sha;act=JSON.parse(unb64(g.content))}
async function mark(data,msg){const j=await put("data/active.json",b64(JSON.stringify(data)),msg,actSha);actSha=j.content.sha;return j.commit}
function render(){
  $("tbtn").hidden=!!act;
  if(!act){$("tstat").textContent="作業していません。";$("go").textContent="手入力で保存して公開する"}
  else{if(act.project&&!$("project").value)$("project").value=act.project;
    if(!act.end){const m=Math.max(0,Math.round((Date.now()-new Date(act.start))/60000));
      $("tstat").textContent=`作業中：${act.project}（${hm(new Date(act.start))}に開始、${m}分経過）`;$("go").textContent="作業を終了して保存して公開する"}
    else{$("tstat").textContent="終了済みで、まだ保存されていない作業があります。";$("go").textContent="保存して公開する"}}}
async function init(){try{await loadAct();render()}catch(e){$("tstat").textContent="状態を確認できません。";say(e.message,"err")}}
setInterval(()=>{if(act&&!act.end)render()},30000);
let known=null;
(async()=>{try{const i=await (await fetch("data/index.json",{cache:"no-cache"})).json();
  const list=await Promise.all(i.reports.map(f=>fetch("data/reports/"+f+".json",{cache:"no-cache"}).then(r=>r.json())));known=list;
  {const t=list.filter(x=>x.date===DU.todayStr()&&(x.wake||x.sleep)).sort((a,b)=>b.start.localeCompare(a.start))[0];if(t){if(t.wake&&!DU.getTime("wake"))DU.setTime("wake",t.wake);if(t.sleep&&!DU.getTime("sleep"))DU.setTime("sleep",t.sleep);sl()}}
  const ps=new Set(list.map(r=>r.project));
  ps.forEach(p=>{const o=document.createElement("option");o.value=p;$("plist").append(o)})}catch(e){}})();
initGoals();
if(S.token)init();else{$("tstat").textContent="先に保存先を設定してください。";}
$("tbtn").onclick=async()=>{
  try{need();const p=$("project").value.trim();if(!p)throw new Error("プロジェクトを入力してから開始してください。");
    $("tbtn").disabled=true;say("開始を記録中…");await loadAct();if(act)throw new Error("すでに作業中の記録があります。");
    const c=await mark({project:p},"作業開始 "+p);act={project:p,start:c.author.date,startSha:c.sha};
    await mark(act,"開始時刻を記録");render();say("開始を記録しました。作業が終わったら、内容を書いて「終了して保存」を押してください。","good")
  }catch(e){say(e.message,"err")}$("tbtn").disabled=false};
$("go").onclick=async()=>{
  try{need();const project=$("project").value.trim(),content=$("content").value.trim();
    if(!project)throw new Error("プロジェクトは必須です。");
    $("go").disabled=true;say("保存中…");let r;
    if(act){
      if(!act.end){const c=await mark({...act,ending:true},"作業終了");act={...act,end:c.author.date,endSha:c.sha};await mark(act,"終了時刻を記録")}
      const s=new Date(act.start),e=new Date(act.end);
      r={date:ymd(s),start:hm(s),end:hm(e),minutes:Math.max(1,Math.round((e-s)/60000)),project,source:"timer",startSha:act.startSha,endSha:act.endSha}
    }else{
      r={date:$("date").value,start:$("start").value,end:$("end").value,minutes:mins(),project,source:"manual"};
      if(!r.date||!r.minutes)throw new Error("手入力のときは、日付と開始・終了時刻が必要です。")}
    const wake=DU.getTime("wake"),sleep=DU.getTime("sleep");
    if(wake)r.wake=wake;if(sleep)r.sleep=sleep;
    r.content=content;r.feeling=$("feeling").value.trim();
    const id=r.date+"_"+r.start.replace(":","");
    if($("image").files[0]){r.image="images/"+id+".jpg";await put(r.image,await shrink($("image").files[0]),"画像 "+id)}
    await put("data/reports/"+id+".json",b64(JSON.stringify(r,null,1)),"日報 "+id);
    const g=await (await gh("data/index.json?t="+Date.now())).json(),idx=JSON.parse(unb64(g.content));
    if(!idx.reports.includes(id))idx.reports.push(id);
    await put("data/index.json",b64(JSON.stringify(idx,null,1)),"目次を更新 "+id,g.sha);
    if(act){await del("data/active.json",actSha,"作業記録を保存 "+id);act=null;actSha=null}
    render();say("保存しました。公開ページへの反映には1〜2分かかります。","good");
    try{if(known){const rest=known.filter(x=>x.date+"_"+x.start.replace(":","")!==id);Game.afterSave(rest,rest.concat([r]));known=rest.concat([r])}}catch(e){console.error(e)}
  }catch(e){say(e.message,"err")}$("go").disabled=false};
