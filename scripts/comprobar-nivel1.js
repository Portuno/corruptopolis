/* Comprobación del nivel 1 (pegar en la consola del navegador con el juego abierto).
 * Recorre todas las jugadas posibles del mes 2 y, para cada una, todas las del mes 3.
 * Resultado esperado: bad = [] (ninguna jugada llega a la cuota sin veto)
 * y noReach = [] (siempre hay alguna jugada que llega a la cuota).
 * Al terminar, recarga la página.
 */
(
// Ejecutado en la página: recorre todas las jugadas posibles del mes 2 y del mes 3 del nivel 1.
async ()=>{
  window.sleep=()=>Promise.resolve();
  flyCard=()=>Promise.resolve(); showPortada=()=>{};
  startLevel(1);
  const L=LV[1];
  // mes 1 guiado
  G.gd.i=G.gd.steps.findIndex(s=>s.k==='launch');
  const hi=id=>G.hand.findIndex(c=>c.id===id);
  G.placed=[{card:G.hand[hi('casta')],d:1},{card:G.hand[hi('troll')],d:4}];
  await launch(); await new Promise(r=>setTimeout(r,400));
  if(G.month!==2) return {err:'no month 2', m:G.month, ph:G.phase};
  const snap=JSON.parse(JSON.stringify(G));
  const q2=quota(2), q3=L.quotas[2];
  const res={q2,q3,start:G.odio.slice(),branches:0,m2veto:0,m2low:0,bad:[],noReach:[],summary:[]};
  const evo=EVO.filter(e=>L&&LV1_HAND.includes(e.a)&&LV1_HAND.includes(e.b)).map(e=>e.a+'+'+e.b);
  res.evo=evo;
  const opts=lvPlays(G.hand,G.open,3);
  for(const p of opts){
    G=JSON.parse(JSON.stringify(snap));
    const placed=p.map(x=>({card:G.hand.find(c=>c.uid===x.card.uid),d:x.d}));
    const R=turnScore(placed);
    const od=G.odio.slice();R.ev.forEach(e=>od[e.d]+=e.o);
    if(od.some(o=>o>=VETO)){res.m2veto++;continue}
    if(R.T<q2){res.m2low++;continue}
    res.branches++;
    // consecuencias (copiadas de launch)
    const touched=new Set(R.ev.map(e=>e.d));
    G.odio=od.map((o,i)=>touched.has(i)?o:Math.max(0,o-1));
    G.board.forEach(l=>l.forEach(b=>b.life--));G.board=G.board.map(l=>l.filter(b=>b.life>0));
    R.ev.forEach(e=>G.board[e.d].push({lin:e.card.lin,R:e.card.R,life:Math.max(1,Math.ceil(e.card.N/2)),name:e.card.name}));
    // mes 3
    G.month=3;G.cur=G.nx;G.leak.d=L.leak[2];G.counter=0;
    G.hand=G.fixed.slice();
    let safe=null,reach=0,best=0;
    for(const p3 of lvPlays(G.hand,G.open,3)){
      const r=lvEval(p3);best=Math.max(best,r.T);
      if(r.T>=q3){reach++;if(!r.veto&&!safe)safe=playTxt(r)+' T='+r.T+' odio='+r.odio.join(',')}
    }
    const tag=p.map(x=>x.card.id+'@'+x.d).join(' ');
    if(safe)res.bad.push(tag+' → '+safe);
    if(!reach)res.noReach.push(tag+' best='+best);
    if(res.summary.length<6)res.summary.push(tag+' odio3='+G.odio.join(',')+' reach='+reach+' best='+best);
  }
  return res;
}
)().then(r => console.log(JSON.stringify({ q2: r.q2, q3: r.q3, ramas: r.branches, bad: r.bad, noReach: r.noReach }, null, 1)));
