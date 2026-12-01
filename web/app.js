const $=id=>document.getElementById(id);
const num=id=>Number($(id).value);
const pct=x=>(x*100).toFixed(2)+"%";
const odd=x=>x>0?(1/x).toFixed(2):"N/D";
const sum=a=>a.reduce((s,x)=>s+x,0);
function poisson(k,lambda){return Math.pow(lambda,k)*Math.exp(-lambda)/factorial(k)}
function factorial(n){let x=1;for(let i=2;i<=n;i++)x*=i;return x}
function metric(label,p){return '<div class="metric"><span>'+label+'</span><strong>'+pct(p)+'</strong><small>Momio justo: '+odd(p)+'</small></div>'}
$("analysis-form").addEventListener("submit",e=>{
 e.preventDefault();$("error").textContent="";
 const local=$("local").value.trim(),visitante=$("visitante").value.trim();
 const pjL=num("pjLocal"),gfL=num("gfLocal"),gcL=num("gcLocal"),pjV=num("pjVisita"),gfV=num("gfVisita"),gcV=num("gcVisita"),mL=num("mediaLocal"),mV=num("mediaVisita");
 if(!local||!visitante||pjL<=0||pjV<=0||mL<=0||mV<=0||[gfL,gcL,gfV,gcV].some(x=>x<0)||![pjL,gfL,gcL,pjV,gfV,gcV,mL,mV].every(Number.isFinite)){$("error").textContent="Revisa los datos: partidos y promedios deben ser mayores que cero; los goles no pueden ser negativos.";return}
 // Fórmulas originales del motor Poisson: no modificar.
 const promGfL=gfL/pjL,promGcL=gcL/pjL,promGfV=gfV/pjV,promGcV=gcV/pjV;
 const FAL=promGfL/mL,FDL=promGcL/mV,FAV=promGfV/mV,FDV=promGcV/mL;
 const lamL=FAL*FDV*mL,lamV=FAV*FDL*mV,lamT=lamL+lamV;
 if(![lamL,lamV,lamT].every(Number.isFinite)||lamL<0||lamV<0){$("error").textContent="No se pudieron calcular los goles esperados con esos datos.";return}
 const pL=Array.from({length:11},(_,k)=>poisson(k,lamL)),pV=Array.from({length:11},(_,k)=>poisson(k,lamV));
 const matrix=pL.map(a=>pV.map(b=>a*b));let home=0,draw=0,away=0,bttsYes=0,bttsNo=0,cov=0;
 for(let i=0;i<=10;i++)for(let j=0;j<=10;j++){const p=matrix[i][j];cov+=p;if(i>j)home+=p;else if(i===j)draw+=p;else away+=p;if(i>0&&j>0)bttsYes+=p;else bttsNo+=p}
 $("fixture").textContent=local+" vs "+visitante;
 $("lambdas").innerHTML=[["λ local · "+local,lamL],["λ visitante · "+visitante,lamV],["λ total",lamT]].map(([a,b])=>'<div class="lambda"><span>'+a+'</span><strong>'+b.toFixed(3)+'</strong></div>').join("");
 $("oneXtwo").innerHTML=metric("Gana "+local,home)+metric("Empate",draw)+metric("Gana "+visitante,away);
 $("btts").innerHTML=metric("Sí",bttsYes)+metric("No",bttsNo);
 const lines=[.5,1,1.5,2,2.5,3,3.5,4,4.5,5];
 $("totals").innerHTML=lines.map(line=>{let over=0,under=0,push=0;for(let i=0;i<=10;i++)for(let j=0;j<=10;j++){let g=i+j,p=matrix[i][j];if(g>line)over+=p;else if(g<line)under+=p;else push+=p}return '<tr><td>'+line+'</td><td>'+pct(over)+'</td><td>'+odd(over)+'</td><td>'+pct(under)+'</td><td>'+odd(under)+'</td><td>'+pct(push)+'</td></tr>'}).join("");
 $("localHead").textContent=local;$("visitanteHead").textContent=visitante;
 $("teamGoals").innerHTML=pL.map((p,k)=>'<tr><td>'+k+'</td><td>'+pct(p)+'</td><td>'+pct(pV[k])+'</td></tr>').join("");
 const scores=[];for(let i=0;i<=10;i++)for(let j=0;j<=10;j++)scores.push({p:matrix[i][j],i,j});scores.sort((a,b)=>b.p-a.p);
 $("scores").innerHTML=scores.slice(0,10).map(s=>'<div class="score"><span>'+local+' <strong>'+s.i+' - '+s.j+'</strong> '+visitante+'</span><strong>'+pct(s.p)+'</strong></div>').join("");
 $("coverage").innerHTML='<strong>Cobertura de la matriz 0–10:</strong> '+pct(cov)+'<br><strong>Cola residual no incluida:</strong> '+pct(Math.max(0,1-cov))+'<br><br>Los mercados se calculan con la matriz de marcadores 0–10. La cola residual se muestra por separado y no se redistribuye.';
 $("results").hidden=false;$("results").scrollIntoView({behavior:"smooth"});
});