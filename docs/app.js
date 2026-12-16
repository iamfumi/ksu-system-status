const labels={up:"正常",slow:"応答遅延",down:"接続不可",unknown:"未確認"};
const el=(tag,text,cls)=>{const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e};
const fmt=t=>new Date(t).toLocaleString("ja-JP",{timeZone:"Asia/Tokyo"});
const periods=[{label:"24時間",count:48,step:1800000,unit:"30分"},{label:"7日間",count:56,step:10800000,unit:"3時間"},{label:"30日間",count:30,step:86400000,unit:"24時間"}];
let selected=0, latest=null;
const controls=el("div","","period-controls");
controls.setAttribute("role","group");controls.setAttribute("aria-label","表示期間");
const buttons=periods.map((p,i)=>{const b=el("button",p.label);b.type="button";b.addEventListener("click",()=>{selected=i;updateControls();if(latest)render(latest)});controls.append(b);return b});
const periodNote=el("p","");
controls.append(periodNote);
document.querySelector("#services").before(controls);
function updateControls(){buttons.forEach((b,i)=>b.setAttribute("aria-pressed",String(i===selected)));periodNote.textContent="直近"+periods[selected].label+"（1マス："+periods[selected].unit+"）";}
updateControls();
function render(d){
 const summary=document.querySelector("#summary"),root=document.querySelector("#services");
 try{
 const period=periods[selected];
 const now=Date.now(), stale=!d.updated||now-Date.parse(d.updated)>20*60000;
 root.replaceChildren();
 summary.textContent=stale||!d.services.length?"監視結果未確認":d.services.every(s=>s.state==="up")?"すべての監視対象は正常":"一部の監視対象に異常または未確認があります";
 document.querySelector("#updated").textContent=d.updated?"最終確認："+fmt(d.updated)+" JST":"最終確認：未実施";
 const groups=[["学内システム",["website","moodle","gakunin","bindnote","ccinfo"]],["外部クラウドサービス",["m365","outlook","teams"]]];
 for(const [group,ids] of groups){
 root.append(el("h2",group));
 if(group==="外部クラウドサービス"){const p=el("p","公開URLへの接続確認のみです。各サービスや本学テナントの正常性を保証しません。 ");const link=el("a","Microsoft公式稼働状況");link.href="https://status.cloud.microsoft/";p.append(link);root.append(p);}
 for(const s of d.services.filter(s=>ids.includes(s.id))){
 const a=el("article",""),line=el("div","","line"),state=stale?"unknown":s.state;
 line.append(el("h2",s.name),el("strong",labels[state],state));a.append(line);
 a.append(el("p",stale?"応答時間：未確認":"応答時間："+(s.code?s.ms+" ms":"取得不可")+" ／ HTTP "+(s.code||"—")));
 const bars=el("div","","bars");for(let i=period.count-1;i>=0;i--){const end=now-i*period.step,start=end-period.step;const h=s.history.filter(x=>Date.parse(x.at)>start&&Date.parse(x.at)<=end);const valid=h.filter(x=>x.state!=="unknown");const st=!valid.length?"unknown":valid.some(x=>x.state==="down")?"down":valid.some(x=>x.state==="slow")?"slow":"up";const b=el("span","",st);b.title=fmt(start)+" ～ "+fmt(end)+" "+labels[st];bars.append(b)}a.append(bars);const axis=el("div","","line");axis.append(el("small",period.label+"前"),el("small","現在"));a.append(axis);
 const rates=[1,7,30].map(n=>{const h=s.history.filter(x=>Date.parse(x.at)>now-n*86400000&&x.state!=="unknown");return n+"日："+(h.length?(100*h.filter(x=>x.state!=="down").length/h.length).toFixed(2)+"%（"+h.length+"回）":"—")});a.append(el("p",rates.join("　")));
 root.append(a)
 }}
 }catch(e){summary.textContent="監視結果を取得できません（未確認）";root.replaceChildren();document.querySelector("#updated").textContent=""}
 }
async function refresh(){try{const r=await fetch("status.json",{cache:"no-store"});if(!r.ok)throw Error();latest=await r.json();render(latest)}catch(e){latest=null;document.querySelector("#summary").textContent="監視結果を取得できません（未確認）";document.querySelector("#services").replaceChildren();document.querySelector("#updated").textContent=""}}
refresh();setInterval(refresh,60000);
