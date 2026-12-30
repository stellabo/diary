const $=id=>document.getElementById(id);
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e};
const hm=m=>`${Math.floor(m/60)}時間${String(m%60).padStart(2,"0")}分`;
const ymd=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
(async()=>{
  try{
    const idx=await (await fetch("data/index.json",{cache:"no-cache"})).json();
    const rs=(await Promise.all(idx.reports.map(f=>fetch("data/reports/"+f+".json",{cache:"no-cache"}).then(r=>r.json())))).sort((a,b)=>(b.date+b.start).localeCompare(a.date+a.start));
    let goals={};try{const g=await fetch("data/goals.json",{cache:"no-cache"});if(g.ok)goals=(await g.json()).goals||{}}catch(e){}
    const sum=l=>l.reduce((s,r)=>s+r.minutes,0);
    const now=new Date(),mon=new Date(now);mon.setDate(now.getDate()-((now.getDay()+6)%7));
    const wk=sum(rs.filter(r=>r.date>=ymd(mon))),mo=sum(rs.filter(r=>r.date.startsWith(ymd(now).slice(0,7))));
    $("total").textContent=hm(sum(rs));
    $("sub").textContent=`${rs.length}件の日報 · ${new Set(rs.map(r=>r.date)).size}日分`;
    [["今週",hm(wk)],["今月",hm(mo)]].forEach(([k,v])=>{const d=el("div");d.append(el("span","muted",k),el("b","",v));$("stats").append(d)});
    const bp={};rs.forEach(r=>bp[r.project]=(bp[r.project]||0)+r.minutes);
    Object.entries(bp).sort((a,b)=>b[1]-a[1]).forEach(([p,m])=>{const tr=el("tr");tr.append(el("td","",p),el("td","",hm(m)));$("byProject").append(tr)});
    rs.forEach(r=>{const e=el("div","entry");
      e.append(el("h3","date",r.date),el("div","meta",`${r.start}〜${r.end}（${hm(r.minutes)}）  ${r.source==="timer"?"ボタン記録":"手入力"}`),el("div","tag",r.project));
      if(r.wake||r.sleep){
        /* 就寝が起床以降の時刻なら前日の夜、早朝（起床より前）なら当日として、日付を付ける */
        const md=s=>s.slice(5).replace("-","/"),sd=r.sleep&&r.wake&&r.sleep<r.wake?r.date:DU.addDays(r.date,-1);
        const sm=r.wake&&r.sleep?DU.sleepMin(r.wake,r.sleep):null;
        const t=[r.sleep?`就寝 ${md(sd)} ${r.sleep}`:"",r.wake?`起床 ${md(r.date)} ${r.wake}`:""].filter(Boolean).join(" 〜 ");
        e.append(el("div","meta",t+(sm?`（睡眠 ${DU.fmtDur(sm)}）`:"")))}
      if(r.image){const i=el("img");i.src=r.image;i.alt=r.project+"の写真";i.loading="lazy";e.append(i)}
      if(r.edited)e.append(el("div","meta badge",`修正済み（元：${r.edited.original.date} ${r.edited.original.start}〜${r.edited.original.end}）`));e.append(r.content?el("p","",r.content):el("p","muted","未記入（後で追記します）"));
      const gl=goals[DU.weekKey(r.date)];
      if(gl)e.append(el("div","meta","今週の目標"),el("p","goal",gl));
      if(r.feeling)e.append(el("div","meta","目標に対する所感"),el("p","",r.feeling));
      $("entries").append(e)});
    if(!rs.length)$("entries").append(el("p","muted","まだ日報がありません。「日報を書く」から最初の1件を書きましょう。"));
    try{Game.init(rs)}catch(e){console.error(e)}
    if(idx.summaries.length){$("summaries").textContent="";
      for(const k of [...idx.summaries].sort().reverse()){
        const s=await (await fetch("data/summaries/"+k+".json",{cache:"no-cache"})).json();
        const d=el("details");d.append(el("summary","",s.title),el("p","",s.body));$("summaries").append(d)}}
  }catch(e){$("total").textContent="読み込めません";$("sub").textContent="ローカルでは python -m http.server で開いてください。"}
})();
