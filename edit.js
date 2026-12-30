const $=id=>document.getElementById(id);
const clean=s=>(s||"").replace(/\s/g,"");
const S={repo:clean(localStorage.repo)||(location.hostname.endsWith(".github.io")?location.hostname.replace(".github.io","")+"/"+location.hostname:""),token:clean(localStorage.token)};
const say=(t,c)=>{$("msg").textContent=t;$("msg").className=c||""};
const b64=s=>btoa(unescape(encodeURIComponent(s))),unb64=s=>decodeURIComponent(escape(atob(s.replace(/\n/g,""))));
const gh=(p,o={})=>fetch(`https://api.github.com/repos/${S.repo}/contents/${p}`,{...o,cache:"no-store",headers:{Authorization:"Bearer "+S.token,Accept:"application/vnd.github+json"}});
async function put(path,c,msg,sha){const r=await gh(path,{method:"PUT",body:JSON.stringify({message:msg,content:c,sha})});if(!r.ok)throw new Error(`${path} を保存できません（${r.status}）。リポジトリ名とトークンを確認してください。`);return r.json()}
async function shrink(f){const bm=await createImageBitmap(f),k=Math.min(1,1400/Math.max(bm.width,bm.height)),c=document.createElement("canvas");
  c.width=bm.width*k;c.height=bm.height*k;c.getContext("2d").drawImage(bm,0,0,c.width,c.height);return c.toDataURL("image/jpeg",.82).split(",")[1]}
const mins=()=>{const[a,b]=[$("start").value,$("end").value];if(!a||!b)return 0;const f=t=>+t.slice(0,2)*60+ +t.slice(3);let d=f(b)-f(a);if(d<=0)d+=1440;return d};
$("start").oninput=$("end").oninput=()=>$("dur").textContent=mins()?`作業時間：${Math.floor(mins()/60)}時間${mins()%60}分`:"";
const sl=()=>{const a=DU.getTime("wake"),b=DU.getTime("sleep"),m=a&&b?DU.sleepMin(a,b):null;$("sleepnote").textContent=m?"睡眠時間："+DU.fmtDur(m):""};
DU.mountTime("wake",sl);DU.mountTime("sleep",sl);
let goals={};
(async()=>{try{if(S.repo&&S.token){const r=await gh("data/goals.json?t="+Date.now());if(r.ok)goals=JSON.parse(unb64((await r.json()).content)).goals||{}}}catch(e){}})();
const showGoal=()=>{const d=$("date").value;$("goal").value=(d&&goals[DU.weekKey(d)])||"";$("goal").placeholder="この週の目標は設定されていません"};
$("date").onchange=showGoal;
let cur=null,sha=null,id=null;
(async()=>{
  if(!S.repo||!S.token)return say("先に「日報を書く」ページで保存先を設定してください。","err");
  try{const g=await gh("data/index.json?t="+Date.now());if(!g.ok)throw new Error(`日報の一覧を読み込めません（${g.status}）。リポジトリ名とトークンを確認してください。`);
    const ids=JSON.parse(unb64((await g.json()).content)).reports.sort().reverse();
    for(const i of ids){const o=document.createElement("option");o.value=i;o.textContent=i.replace("_"," ");$("pick").append(o)}
    if(!ids.length)say("編集できる日報がまだありません。");
  }catch(e){say(e.message,"err")}})();
$("pick").onchange=async()=>{
  id=$("pick").value;$("f").hidden=!id;say("");if(!id)return;
  try{const r=await gh("data/reports/"+id+".json?t="+Date.now());if(!r.ok)throw new Error(`日報を読み込めません（${r.status}）。`);
    const g=await r.json();sha=g.sha;cur=JSON.parse(unb64(g.content));
    for(const k of ["project","date","start","end","content","feeling"])$(k).value=cur[k]||"";
    DU.setTime("wake",cur.wake);DU.setTime("sleep",cur.sleep);sl();showGoal();
    $("start").oninput();
    $("info").textContent=cur.source==="timer"?"ボタンで記録した日報です。":"手入力の日報です。";
    $("tnote").textContent=cur.source==="timer"?"時刻を変えると「修正済み」と表示され、元の時刻も残ります。":"";
  }catch(e){say(e.message,"err")}};
$("go").onclick=async()=>{
  try{$("go").disabled=true;say("保存中…");
    const r={...cur};r.project=$("project").value.trim();r.content=$("content").value.trim();r.feeling=$("feeling").value.trim();
    const wake=DU.getTime("wake"),sleep=DU.getTime("sleep");
    if(wake)r.wake=wake;else delete r.wake;if(sleep)r.sleep=sleep;else delete r.sleep;
    if(!r.project)throw new Error("プロジェクトは必須です。");
    const d=$("date").value,s=$("start").value,e=$("end").value;
    if(!d||!mins())throw new Error("日付と開始・終了時刻を入れてください。");
    if(d!==cur.date||s!==cur.start||e!==cur.end){
      if(cur.source==="timer")r.edited={at:new Date().toISOString(),original:cur.edited?cur.edited.original:{date:cur.date,start:cur.start,end:cur.end,minutes:cur.minutes}};
      r.date=d;r.start=s;r.end=e;r.minutes=mins()}
    const f=$("image").files[0];
    let oldImg=null;
    if(f){oldImg=r.image||null;const path="images/"+id+"-"+Date.now().toString(36)+".jpg";
      await put(path,await shrink(f),"画像を差し替え "+id);r.image=path}
    const j=await put("data/reports/"+id+".json",b64(JSON.stringify(r,null,1)),"日報を編集 "+id,sha);
    sha=j.content.sha;cur=r;$("image").value="";
    if(oldImg&&oldImg!==r.image){try{const x=await gh(oldImg+"?t="+Date.now());
      if(x.ok)await gh(oldImg,{method:"DELETE",body:JSON.stringify({message:"古い画像を削除 "+id,sha:(await x.json()).sha})})}catch(e){}}
    $("info").textContent=r.source==="timer"?"ボタンで記録した日報です。":"手入力の日報です。";
    say("保存しました。公開ページへの反映には1〜2分かかります。","good");
  }catch(e){say(e.message,"err")}$("go").disabled=false};
