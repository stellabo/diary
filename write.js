const $=id=>document.getElementById(id);
const S={repo:localStorage.repo||(location.hostname.endsWith(".github.io")?location.hostname.replace(".github.io","")+"/"+location.hostname:""),token:localStorage.token||""};
$("repo").value=S.repo;$("token").value=S.token;if(!S.token)$("setup").open=true;
const now=new Date();$("date").value=now.getFullYear()+"-"+String(now.getMonth()+1).padStart(2,"0")+"-"+String(now.getDate()).padStart(2,"0");
const mins=()=>{const[a,b]=[$("start").value,$("end").value];if(!a||!b)return 0;const f=t=>+t.slice(0,2)*60+ +t.slice(3);let d=f(b)-f(a);if(d<=0)d+=1440;return d};
const upd=()=>$("dur").textContent=mins()?`作業時間：${Math.floor(mins()/60)}時間${mins()%60}分`:"";
$("start").oninput=$("end").oninput=upd;
$("saveSet").onclick=()=>{localStorage.repo=S.repo=$("repo").value.trim();localStorage.token=S.token=$("token").value.trim();say("設定を保存しました。","good")};
const say=(t,c)=>{$("msg").textContent=t;$("msg").className=c||""};
const b64=s=>btoa(unescape(encodeURIComponent(s)));
const gh=(p,o={})=>fetch(`https://api.github.com/repos/${S.repo}/contents/${p}`,{...o,headers:{Authorization:"Bearer "+S.token,Accept:"application/vnd.github+json"}});
async function put(path,b64c,msg,sha){const r=await gh(path,{method:"PUT",body:JSON.stringify({message:msg,content:b64c,sha})});if(!r.ok)throw new Error(`${path} を保存できません（${r.status}）。リポジトリ名とトークンを確認してください。`)}
async function shrink(f){const bm=await createImageBitmap(f),k=Math.min(1,1400/Math.max(bm.width,bm.height)),c=document.createElement("canvas");
  c.width=bm.width*k;c.height=bm.height*k;c.getContext("2d").drawImage(bm,0,0,c.width,c.height);return c.toDataURL("image/jpeg",.82).split(",")[1]}
(async()=>{try{const i=await (await fetch("data/index.json",{cache:"no-cache"})).json();
  const ps=new Set(await Promise.all(i.reports.map(f=>fetch("data/reports/"+f+".json").then(r=>r.json()).then(r=>r.project))));
  ps.forEach(p=>{const o=document.createElement("option");o.value=p;$("plist").append(o)})}catch(e){}})();
$("go").onclick=async()=>{
  const r={date:$("date").value,start:$("start").value,end:$("end").value,minutes:mins(),project:$("project").value.trim(),content:$("content").value.trim(),feeling:$("feeling").value.trim()};
  if(!S.repo||!S.token)return say("先に「保存先の設定」を入力してください。","err");
  if(!r.date||!r.minutes||!r.project||!r.content)return say("日付、開始・終了時刻、プロジェクト、作業内容は必須です。","err");
  $("go").disabled=true;say("保存中…");
  try{
    const id=r.date+"_"+r.start.replace(":","");
    if($("image").files[0]){r.image="images/"+id+".jpg";await put(r.image,await shrink($("image").files[0]),"画像 "+id)}
    await put("data/reports/"+id+".json",b64(JSON.stringify(r,null,1)),"日報 "+id);
    const g=await (await gh("data/index.json?t="+Date.now())).json();
    const idx=JSON.parse(decodeURIComponent(escape(atob(g.content.replace(/\n/g,"")))));
    if(!idx.reports.includes(id))idx.reports.push(id);
    await put("data/index.json",b64(JSON.stringify(idx,null,1)),"目次を更新 "+id,g.sha);
    say("保存しました。公開ページへの反映には1〜2分かかります。","good");
  }catch(e){say(e.message,"err")}
  $("go").disabled=false};
