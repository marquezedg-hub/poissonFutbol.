const API = "https://v3.football.api-sports.io";
const CACHE_TTL_FIXTURES = 300;
const CACHE_TTL_STATS = 21600;

function json(data, status = 200, origin = "*") {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "access-control-allow-origin": origin,
      "access-control-allow-methods": "GET, OPTIONS",
      "access-control-allow-headers": "content-type",
      "cache-control": "no-store"
    }
  });
}

async function apiFetch(path, ttl = 300, apiKey) {
  const cache = caches.default;
  const cacheKey = new Request("https://poisson-cache.invalid/" + encodeURIComponent(path));
  const cached = await cache.match(cacheKey);
  if (cached) return cached.json();
  const response = await fetch(API + path, {
    headers: { "x-apisports-key": apiKey }
  });
  if (!response.ok) throw new Error("El proveedor de fútbol respondió HTTP " + response.status);
  const data = await response.json();
  if (data.errors && Object.keys(data.errors).length) {
    throw new Error("API-Football: " + JSON.stringify(data.errors));
  }
  const stored = new Response(JSON.stringify(data), {
    headers: { "content-type": "application/json", "cache-control": "public, max-age=" + ttl }
  });
  await cache.put(cacheKey, stored);
  return data;
}

function poisson(k, lambda) {
  let fact = 1;
  for (let i = 2; i <= k; i++) fact *= i;
  return Math.pow(lambda, k) * Math.exp(-lambda) / fact;
}
const sum = values => values.reduce((a, b) => a + b, 0);

async function leagueAverages(leagueId, season, apiKey) {
  // Promedios reales de la competición: solo partidos finalizados de esa liga y temporada.
  const first = await apiFetch("/fixtures?league="+leagueId+"&season="+season+"&status=FT&page=1", CACHE_TTL_STATS, apiKey);
  const paging = first.paging || {};
  const totalPages = Math.max(1, Number(paging.total) || 1);
  let fixtures = [...(first.response || [])];
  // Consultar páginas en grupos pequeños para respetar los límites del proveedor.
  for (let start = 2; start <= totalPages; start += 3) {
    const pages = [];
    for (let page = start; page < Math.min(start + 3, totalPages + 1); page++) {
      pages.push(apiFetch("/fixtures?league="+leagueId+"&season="+season+"&status=FT&page="+page, CACHE_TTL_STATS, apiKey));
    }
    const batches = await Promise.all(pages);
    for (const batch of batches) fixtures.push(...(batch.response || []));
  }
  const finished = fixtures.filter(x => x.fixture?.status?.short === "FT" &&
    Number.isFinite(Number(x.goals?.home)) && Number.isFinite(Number(x.goals?.away)));
  if (!finished.length) throw new Error("API-Football no devolvió partidos finalizados suficientes para calcular los promedios de liga.");
  return {
    home: sum(finished.map(x => Number(x.goals.home))) / finished.length,
    away: sum(finished.map(x => Number(x.goals.away))) / finished.length,
    matches: finished.length
  };
}

function calculate(home, away, homeName, awayName, leagueGoals) {
  const p = x => x * 100;
  const avg = (n, d) => d > 0 ? n / d : null;
  const hPlayed = home.fixtures.played.home;
  const aPlayed = away.fixtures.played.away;
  const hGF = home.goals.for.total.home;
  const hGA = home.goals.against.total.home;
  const aGF = away.goals.for.total.away;
  const aGA = away.goals.against.total.away;
  const leagueHome = Number(leagueGoals.home);
  const leagueAway = Number(leagueGoals.away);
  const required = [hPlayed, aPlayed, hGF, hGA, aGF, aGA, leagueHome, leagueAway];
  if (required.some(v => v === null || v === undefined || !Number.isFinite(Number(v))) ||
      hPlayed <= 0 || aPlayed <= 0 || leagueHome <= 0 || leagueAway <= 0) {
    throw new Error("No hay estadísticas completas de localía para esta competición y temporada. No se estimarán datos faltantes.");
  }

  // Fórmulas del motor original, sin modificaciones.
  const promGfLocal = hGF / hPlayed;
  const promGcLocal = hGA / hPlayed;
  const promGfVisita = aGF / aPlayed;
  const promGcVisita = aGA / aPlayed;
  const FAL = promGfLocal / leagueHome;
  const FDL = promGcLocal / leagueAway;
  const FAV = promGfVisita / leagueAway;
  const FDV = promGcVisita / leagueHome;
  const lambdaLocal = FAL * FDV * leagueHome;
  const lambdaVisita = FAV * FDL * leagueAway;
  const pl = Array.from({length: 11}, (_, k) => poisson(k, lambdaLocal));
  const pv = Array.from({length: 11}, (_, k) => poisson(k, lambdaVisita));
  const matrix = pl.map(a => pv.map(b => a * b));
  let homeWin=0, draw=0, awayWin=0, bttsYes=0, coverage=0;
  const totals = [.5,1,1.5,2,2.5,3,3.5,4,4.5,5].map(line => ({line, over:0, under:0, push:0}));
  const scores = [];
  for (let i=0;i<=10;i++) for (let j=0;j<=10;j++) {
    const value = matrix[i][j]; coverage += value;
    if(i>j) homeWin += value; else if(i===j) draw += value; else awayWin += value;
    if(i>0 && j>0) bttsYes += value;
    for(const t of totals) { if(i+j>t.line)t.over+=value; else if(i+j<t.line)t.under+=value; else t.push+=value; }
    scores.push({home:i, away:j, probability:value});
  }
  scores.sort((a,b)=>b.probability-a.probability);
  const market = x => ({probability:p(x), fairOdds:x>0?1/x:null});
  return {
    teams:{home:homeName,away:awayName},
    competition:{id:home.league.id,name:home.league.name,season:home.league.season},
    lambdas:{home:lambdaLocal,away:lambdaVisita,total:lambdaLocal+lambdaVisita},
    oneXtwo:{home:market(homeWin),draw:market(draw),away:market(awayWin)},
    btts:{yes:market(bttsYes),no:market(1-bttsYes)},
    totals:totals.map(t=>({...t,over:market(t.over),under:market(t.under),push:p(t.push)})),
    teamGoals:pl.map((v,k)=>({goals:k,home:p(v),away:p(pv[k])})),
    topScores:scores.slice(0,10).map(s=>({...s,probability:p(s.probability)})),
    coverage:p(coverage), residual:p(Math.max(0,1-coverage)),
    leagueAverages:{home:leagueHome,away:leagueAway,matches:leagueGoals.matches},
    dataSource:"API-Football",
    method:"Poisson Original 1.0 · matriz 0–10 · fórmulas originales"
  };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "*";
    if (request.method === "OPTIONS") return new Response(null, {headers:{
      "access-control-allow-origin": origin,
      "access-control-allow-methods":"GET, OPTIONS",
      "access-control-allow-headers":"content-type"
    }});
    if (request.method !== "GET") return json({error:"Método no permitido"},405,origin);
    if (!env.API_FOOTBALL_KEY) return json({error:"Falta configurar el secreto API_FOOTBALL_KEY en el servidor."},503,origin);
    try {
      if (url.pathname === "/api/health") return json({ok:true,service:"Poisson Futbol API"},200,origin);
      if (url.pathname === "/api/fixtures") {
        const date = url.searchParams.get("date");
        if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return json({error:"Fecha inválida. Usa YYYY-MM-DD."},400,origin);
        const data = await apiFetch("/fixtures?date="+date, CACHE_TTL_FIXTURES, env.API_FOOTBALL_KEY);
        const fixtures = (data.response || []).map(x => ({
          id:x.fixture.id, date:x.fixture.date, timestamp:x.fixture.timestamp,
          status:x.fixture.status.short, statusLong:x.fixture.status.long,
          elapsed:x.fixture.status.elapsed, venue:x.fixture.venue.name,
          league:{id:x.league.id,name:x.league.name,country:x.league.country,logo:x.league.logo,flag:x.league.flag,season:x.league.season,round:x.league.round},
          home:{id:x.teams.home.id,name:x.teams.home.name,logo:x.teams.home.logo},
          away:{id:x.teams.away.id,name:x.teams.away.name,logo:x.teams.away.logo},
          goals:x.goals
        }));
        return json({date, count:fixtures.length, fixtures},200,origin);
      }
      if (url.pathname === "/api/analyze") {
        const id = url.searchParams.get("fixture");
        if (!id || !/^\d+$/.test(id)) return json({error:"Identificador de partido inválido."},400,origin);
        const fixtureData = await apiFetch("/fixtures?id="+id, CACHE_TTL_FIXTURES, env.API_FOOTBALL_KEY);
        const fixture = fixtureData.response?.[0];
        if (!fixture) return json({error:"No se encontró el partido."},404,origin);
        const leagueId = fixture.league.id, season = fixture.league.season;
        const homeId = fixture.teams.home.id, awayId = fixture.teams.away.id;
        const [homeStats,awayStats,leagueGoals] = await Promise.all([
          apiFetch("/teams/statistics?league="+leagueId+"&season="+season+"&team="+homeId,CACHE_TTL_STATS,env.API_FOOTBALL_KEY),
          apiFetch("/teams/statistics?league="+leagueId+"&season="+season+"&team="+awayId,CACHE_TTL_STATS,env.API_FOOTBALL_KEY),
          leagueAverages(leagueId,season,env.API_FOOTBALL_KEY)
        ]);
        const analysis = calculate(homeStats.response,awayStats.response,fixture.teams.home.name,fixture.teams.away.name,leagueGoals);
        return json({fixture:{id:fixture.fixture.id,date:fixture.fixture.date,league:analysis.competition,
          home:fixture.teams.home,away:fixture.teams.away},analysis},200,origin);
      }
      return json({error:"Ruta no encontrada."},404,origin);
    } catch (error) {
      return json({error:error.message || "Error inesperado al consultar los datos."},502,origin);
    }
  }
};
