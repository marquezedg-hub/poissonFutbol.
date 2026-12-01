const $ = id => document.getElementById(id);
const state = {date:new Date(),fixtures:[],filter:"all",apiBase:localStorage.getItem("poissonApiBase")||""};
const dateKey = d => [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
const fmtTime = value => new Intl.DateTimeFormat("es-MX",{hour:"2-digit",minute:"2-digit"}).format(new Date(value));
const pct = x => Number(x).toFixed(2)+"%";
const odds = x => x && x>0 ? Number(x).toFixed(2) : "—";
function setMessage(text,kind=""){$("message").textContent=text;$("message").className="message "+kind;$("message").hidden=!text;}
function api(path){
 if(!state.apiBase) throw new Error("Primero configura la URL del servidor en el botón ⚙. La clave privada no se introduce en esta pantalla.");
 return fetch(state.apiBase.replace(/\/$/,"")+path).then(async r=>{const data=await r.json();if(!r.ok)throw new Error(data.error||"No se pudo consultar el servidor.");return data;});
}
function category(f){
 const n=(f.league.name+" "+f.league.country+" "+f.league.round).toLowerCase();
 if(/champions|europa league|conference league|libertadores|sudamericana|concacaf|nations league|world cup|copa américa|afcon|asian cup/.test(n))return "international";
 if(/cup|copa|coppa|pokal|coupe|fa trophy|super cup|supercopa/.test(n))return "cup";
 return "league";
}
function renderFixtures(){
 const filtered=state.fixtures.filter(f=>state.filter==="all"||category(f)===state.filter);
 $("matchCount").textContent=filtered.length+" partidos";
 $("fixtures").innerHTML="";
 if(!filtered.length){setMessage(state.fixtures.length?"No hay partidos en este filtro.":"No se encontraron encuentros para esta fecha.");return;}
 setMessage("");
 const groups=new Map();
 filtered.forEach(f=>{const key=f.league.id+"-"+f.league.season; if(!groups.has(key))groups.set(key,[]);groups.get(key).push(f);});
 for(const games of groups.values()){
  const l=games[0].league, section=document.createElement("section");section.className="competition";
  const head=document.createElement("div");head.className="competition-head";
  const img=document.createElement("img");img.src=l.logo||"";img.alt="";img.onerror=()=>img.hidden=true;
  const title=document.createElement("div");title.className="competition-name";
  const strong=document.createElement("b");strong.textContent=l.name;
  const sub=document.createElement("small");sub.textContent=[l.country,"Temporada "+l.season].filter(Boolean).join(" · ");
  title.append(strong,sub);head.append(img,title);section.append(head);
  games.sort((a,b)=>new Date(a.date)-new Date(b.date)).forEach(f=>section.append(makeFixture(f)));
  $("fixtures").append(section);
 }
}
function makeFixture(f){
 const card=document.createElement("button");card.className="fixture";card.type="button";
 const status=document.createElement("span");status.className="fixture-time";
 const live=["1H","2H","HT","ET","P","LIVE"].includes(f.status);
 status.textContent=live?(f.elapsed!==null?f.elapsed+"'":f.status):fmtTime(f.date);
 const teams=document.createElement("span");teams.className="fixture-teams";
 for(const [team,goals] of [[f.home,f.goals.home],[f.away,f.goals.away]]){
  const row=document.createElement("span");row.className="team-row";
  const logo=document.createElement("img");logo.src=team.logo||"";logo.alt="";logo.onerror=()=>logo.hidden=true;
  const name=document.createElement("span");name.textContent=team.name;
  const score=document.createElement("b");score.textContent=goals===null?"":goals;
  row.append(logo,name,score);teams.append(row);
 }
 const chevron=document.createElement("span");chevron.className="chevron";chevron.textContent="›";
 card.append(status,teams,chevron);card.addEventListener("click",()=>loadAnalysis(f));return card;
}
async function loadFixtures(){
 $("matchDate").value=dateKey(state.date);$("analysis").hidden=true;$("fixtures").hidden=false;
 $("listHeading");setMessage("Cargando calendario oficial…");
 $("fixtures").innerHTML="";$("matchCount").textContent="…";
 try{
  const data=await api("/api/fixtures?date="+dateKey(state.date));state.fixtures=data.fixtures||[];
  renderFixtures();
 }catch(e){setMessage(e.message,"error");$("matchCount").textContent="—";}
}
function metric(label,obj){
 const box=document.createElement("div");box.className="metric";
 const name=document.createElement("span");name.textContent=label;
 const val=document.createElement("b");val.textContent=pct(obj.probability);
 const odd=document.createElement("small");odd.textContent="Momio justo "+odds(obj.fairOdds);
 box.append(name,val,odd);return box;
}
function panel(title,child){
 const p=document.createElement("section");p.className="data-panel";
 const h=document.createElement("h3");h.textContent=title;p.append(h,child);return p;
}
function renderAnalysis(data){
 const a=data.analysis,root=$("analysisContent");root.innerHTML="";
 const head=document.createElement("div");head.className="analysis-match";
 const comp=document.createElement("div");comp.className="eyebrow";comp.textContent=a.competition.name+" · "+a.competition.season;
 const names=document.createElement("h2");names.textContent=a.teams.home+" vs "+a.teams.away;
 const date=document.createElement("p");date.textContent=new Intl.DateTimeFormat("es-MX",{dateStyle:"full",timeStyle:"short"}).format(new Date(data.fixture.date));
 const lambdas=document.createElement("div");lambdas.className="lambda-row";
 [["λ "+a.teams.home,a.lambdas.home],["λ "+a.teams.away,a.lambdas.away],["λ total",a.lambdas.total]].forEach(([n,v])=>{const d=document.createElement("div");d.innerHTML="<small></small><b></b>";d.children[0].textContent=n;d.children[1].textContent=Number(v).toFixed(3);lambdas.append(d);});
 head.append(comp,names,date,lambdas);root.append(head);
 const market=document.createElement("div");market.className="metric-grid";market.append(metric("Gana "+a.teams.home,a.oneXtwo.home),metric("Empate",a.oneXtwo.draw),metric("Gana "+a.teams.away,a.oneXtwo.away));
 root.append(panel("Probabilidades 1X2",market));
 const btts=document.createElement("div");btts.className="metric-grid two-col";btts.append(metric("Ambos anotan · Sí",a.btts.yes),metric("Ambos anotan · No",a.btts.no));root.append(panel("Ambos equipos anotan",btts));
 const totals=document.createElement("div");totals.className="table-scroll";
 const table=document.createElement("table");table.innerHTML="<thead><tr><th>Línea</th><th>Over</th><th>Momio</th><th>Under</th><th>Momio</th><th>Push</th></tr></thead>";
 const tbody=document.createElement("tbody");a.totals.forEach(t=>{const tr=document.createElement("tr");[t.line,pct(t.over.probability),odds(t.over.fairOdds),pct(t.under.probability),odds(t.under.fairOdds),pct(t.push)].forEach(v=>{const td=document.createElement("td");td.textContent=v;tr.append(td)});tbody.append(tr)});table.append(tbody);totals.append(table);root.append(panel("Over / Under · goles totales",totals));
 const scores=document.createElement("div");scores.className="score-list";a.topScores.forEach(s=>{const row=document.createElement("div");row.className="score-row";const label=document.createElement("b");label.textContent=s.home+" - "+s.away;const val=document.createElement("span");val.textContent=pct(s.probability);row.append(label,val);scores.append(row)});root.append(panel("10 marcadores exactos más probables",scores));
 const note=document.createElement("p");note.className="coverage-note";note.textContent="Cobertura matriz 0–10: "+pct(a.coverage)+" · Cola residual: "+pct(a.residual)+". La cola no se redistribuye. Fuente: API-Football. Fórmulas: Poisson Original 1.0.";root.append(note);
}
async function loadAnalysis(f){
 $("fixtures").hidden=true;$("analysis").hidden=false;$("analysisContent").innerHTML='<div class="loading">Consultando estadísticas de esta competición…</div>';
 $("analysis").scrollIntoView({behavior:"smooth",block:"start"});
 try{const data=await api("/api/analyze?fixture="+f.id);renderAnalysis(data);}
 catch(e){const box=document.createElement("div");box.className="message error";box.textContent=e.message;$("analysisContent").replaceChildren(box);}
}
$("settingsToggle").addEventListener("click",()=>{$("settings").hidden=!$("settings").hidden;$("apiBase").value=state.apiBase;});
$("saveApi").addEventListener("click",()=>{state.apiBase=$("apiBase").value.trim().replace(/\/$/,"");localStorage.setItem("poissonApiBase",state.apiBase);$("settings").hidden=true;loadFixtures();});
$("prevDay").addEventListener("click",()=>{state.date.setDate(state.date.getDate()-1);loadFixtures();});
$("nextDay").addEventListener("click",()=>{state.date.setDate(state.date.getDate()+1);loadFixtures();});
$("today").addEventListener("click",()=>{state.date=new Date();loadFixtures();});
$("matchDate").addEventListener("change",e=>{const [y,m,d]=e.target.value.split("-").map(Number);state.date=new Date(y,m-1,d);loadFixtures();});
document.querySelectorAll(".filter").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll(".filter").forEach(x=>x.classList.toggle("active",x===b));state.filter=b.dataset.filter;renderFixtures();}));
$("backToFixtures").addEventListener("click",()=>{$("analysis").hidden=true;$("fixtures").hidden=false;window.scrollTo({top:0,behavior:"smooth"});});
$("matchDate").value=dateKey(state.date);
if(state.apiBase)loadFixtures();else{$("settings").hidden=false;$("apiBase").value="";setMessage("Para cargar el calendario falta conectar el servidor seguro. Abre ⚙ y guarda la dirección del Worker cuando esté publicado.","warning");}
