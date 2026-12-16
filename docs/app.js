const labels={up:"正常",slow:"応答遅延",down:"接続不可",unknown:"未確認"};
const el=(tag,text,cls)=>{const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e};
const fmt=t=>new Date(t).toLocaleString("ja-JP",{timeZone:"Asia/Tokyo"});
async function refresh(){
 const summary=document.querySelector("#summary"),root=document.querySelector("#services");
 try{
 const r=await fetch("status.json",{cache:"no-store"});if(!r.ok)throw Error();const d=await r.json();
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
 const bars=el("div","","bars");for(let i=29;i>=0;i--){const end=now-i*86400000,start=end-86400000;const h=s.history.filter(x=>Date.parse(x.at)>start&&Date.parse(x.at)<=end);const valid=h.filter(x=>x.state!=="unknown");const st=!valid.length?"unknown":valid.some(x=>x.state==="down")?"down":valid.some(x=>x.state==="slow")?"slow":"up";const b=el("span","",st);b.title=fmt(start)+" ～ "+fmt(end)+" "+labels[st];bars.append(b)}a.append(bars);
 const rates=[1,7,30].map(n=>{const h=s.history.filter(x=>Date.parse(x.at)>now-n*86400000&&x.state!=="unknown");return n+"日："+(h.length?(100*h.filter(x=>x.state!=="down").length/h.length).toFixed(2)+"%（"+h.length+"回）":"—")});a.append(el("p",rates.join("　")));
 a.append(el("p","SSL証明書："+(s.expires?fmt(s.expires)+"（残り"+Math.floor((Date.parse(s.expires)-now)/86400000)+"日）":"未確認")));root.append(a)
 }}
 }catch(e){summary.textContent="監視結果を取得できません（未確認）";root.replaceChildren();document.querySelector("#updated").textContent=""}
}refresh();setInterval(refresh,60000);
