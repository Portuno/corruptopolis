/* Corruptópolis · motor de reglas
 * Todo lo que decide una partida, sin pantalla: azar con semilla, reparto, puntuación,
 * eventos, premios, elecciones y veredicto. Lo usan el navegador (index.html dibuja encima)
 * y el servidor (partidas de agentes, api/_lib/partida.js), así ambos siguen las mismas reglas
 * y consumen el azar en el mismo orden.
 * Depende de los datos del pack (D, POOL, EVENTS…) y de la variable global G (la partida).
 * La progresión del jugador (memeUnlocked, advUnlocked, mastery) solo se consulta en partidas
 * libres del navegador; en el reto del día, la formación y las partidas de agentes está todo abierto.
 */

/* ---------- constantes de reglas ---------- */
const M = [[0,1,-2,2,-1,0],[0,-1,-2,2,-1,2],[1,0,2,1,-2,-2],[1,1,-2,-2,2,0],[-1,2,2,-1,-2,0],[0,-1,-2,2,0,1]];
const MODO = ['strike','echo','astroturf','deepfake'];
const P = [[2,0,-1,1],[-1,2,1,0],[1,-1,0,2],[0,1,-1,-1],[1,1,-1,1],[-1,1,2,0]];
const MODO_Q = [0,0,1,2];
const A09 = ['El presupuesto de convivencia se fue en publicidad institucional.','Pisos de 25 m² a precio de chalet: los jóvenes ya no alquilan, heredan o se van.','Ofrecen empleo fijo discontinuo garantizado a cambio de fichaje biométrico.','Medicamentos a precio libre: la farmacia del Muelle cobra por pastilla.','Se filtra que el censo se vende por portal y escalera.','Un comité de moderación aprueba cada publicación antes de salir.','Un juzgado retransmite en directo y es lo más visto de la semana.','Apagón programado en los barrios que no votaron bien.','Proponen que el Meme de la Semana lo elija el Gobierno.','Desahucio exprés en el Muelle: la policía llegó antes que la orden.','Huelga de Cercanías: el Régimen fija servicios mínimos del 90%.','Vacunación obligatoria con multa y QR en la puerta.','Requisa digital: piden desbloquear el móvil en cada control.','Trending oculto: las métricas desaparecen de la red oficial.','Cita previa obligatoria para todo, con espera de seis meses.','Un centro de datos gasta más agua que tres barrios juntos.','Un deepfake del candidato opositor circula por los grupos de la familia.','Cuota de minutos por facción en la televisión pública.','Ordenanza de silencio: prohibidos campanas y tambores de Semana Santa.','Escolta armada para la procesión de la Virgen del Muelle.','Toque de queda en la Marina «por maniobras».','La Universidad pierde su presupuesto por un tuit.','El Polideportivo se vende a un fondo de inversión con sede en Andorrilla.','Se filtran los chats del Cabildo con los ultras del Fondo Sur.','Un portal entero de pisos turísticos: candados de llaves y ni un vecino.','El Cabildo inaugura por tercera vez la misma rotonda.','Las comisiones de unas mascarillas aparecen en una cuenta de Andorrilla.','El jefe de gabinete vive en un ático del Cabildo a precio de mercado de 1998.','El Cabildo cede la gestión de los papeles a una facción «ya que no hay dinero».','Atestado policial: un cuchillo de untar y un táper de hummus, «armas de la acampada».','Un exministro fuma en rueda de prensa mientras le leen el sumario.','El Régimen anuncia el eclipse como un logro de gestión.','Los fijos discontinuos desaparecen de la estadística del paro: el Régimen celebra el pleno empleo.','El aceite se vende en la joyería del Muelle, al lado de los relojes.','Para pedir cita previa en la Oficina de Empleo hay que pedir antes cita previa.','Se alquila habitación en un pasillo del Ensanche: 400 € y sin ventana.','El tren de Cercanías ya cuesta más que el vuelo al mismo sitio.','El Cabildo retira el belén de la plaza y pone una rotonda con luces.','La falla de este año indulta al ninot del Régimen por «voto popular».','Un hilo mítico del foro desvela los gastos de representación del Cabildo.'];
const RULE_MONTHS = [4,8,12];
const VETO = 12;
const PADRON = [.14,.21,.13,.19,.16,.17];
const DAY0 = Date.UTC(2026,9,1);
// Corpus del jugador: sus memes subidos (nivel 7+), como filas de carta con id 'u:…'.
// El navegador lo rellena al entrar con cuenta. Solo cuentan en sus partidas libres:
// el reto del día, la formación y las partidas de agentes no lo usan (freeAll).
let UPOOL = [];

/* ---------- azar con semilla (el estado vive en G.rs) ----------
 * LEY DEL AZAR: azar de ENTRADA, nunca de SALIDA.
 *  - Entrada (antes de decidir): rival, candidatos, mazo, mano, leak, contra-meme, familia censurada,
 *    qué ??? aparece, qué premios se ofrecen. Hace que cada partida sea distinta y que decidir importe.
 *  - Salida (después de decidir): está prohibida salvo que la opción muestre el rango antes de elegir
 *    («50 % de que se sepa: +4 odio»). La elección NO tiene dado: ganas si tu impacto llega a la cuota
 *    secreta; el ruido del recuento (orden de llegada, decimales por distrito) es solo presentación.
 *  - Todo el azar sale de rnd() con la semilla de la partida (G.seed → G.rs). Nada de Math.random() en
 *    las reglas. Las tiradas que deciden algo se anotan en G.tiradas (registroTexto() las exporta).
 *  - Reglas v2 (G.reglas ≥ 2, desde el reto del día DIA_V2 y en todas las partidas libres y de agentes):
 *    bolsa sin reemplazo con composición visible, pronóstico del mes siguiente (leak y familia
 *    censurada) y premio con garantía de encaje. La formación (niveles guiados) sigue en v1.
 *  - El truco (v2): el contra-meme del jefe se esconde y el jefe «canta» dónde cae. Puede mentir: si miente
 *    o no se sortea al empezar el mes, ANTES de que decidas (azar de entrada, información oculta, como
 *    una carta boca abajo). Querer, no querer y tu propio canto no tiran dados: sus efectos están escritos.
 */
const DIA_V2 = 47;   // 16 nov 2026: el primer reto del día con reglas v2 (el reto en curso no cambia)
function rnd(){let a=(G.rs=(G.rs+0x6D2B79F5)|0);let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
const ri=n=>Math.floor(rnd()*n), pick=a=>a[ri(a.length)];
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=ri(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
// Anota una tirada que decide algo: con la semilla, el número de tirada y el estado del generador se reproduce.
function tirada(tipo,valor){if(!G)return;const t=G.tiradas||(G.tiradas=[]);if(t.length<600)t.push({n:t.length+1,mes:G.month||0,fase:G.phase||'inicio',tipo,valor:String(valor),rs:G.rs>>>0})}
function v2(){return G&&(G.reglas|0)>=2}
/* ---------- v2 · el truco con el Régimen ----------
 * Al empezar el mes el jefe canta «mi contra-meme cae en X». Miente según su tasa de farol por tramo
 * (meses 1–4 / 5–8 / 9–12), que no se muestra: se aprende. Con el canto llega una seña (una carta boca
 * abajo con el color de un distrito) que coincide con lo cantado el 70 % de las veces que dice la verdad
 * y el 30 % de las que miente. Mientras no se revele, las vistas previas usan el distrito cantado.
 *  - Quiero: si mentía, ves dónde cae de verdad y el distrito con más odio baja 2. Si decía la verdad,
 *    +2 de odio en el distrito cantado.  No quiero: no pasa nada; se revela al lanzar.
 *  - Tu canto: anuncias un distrito. Si el Régimen te cree, mueve ahí su contra-meme. Si al lanzar no
 *    jugaste ahí, era un farol: la Iglesia te lo cobra (+1 odio en la Iglesia) y dejan de creerte hasta
 *    que cantes y cumplas. */
const FAROL={profeta:[.2,.3,.4],tecnocrata:[.3,.45,.6],desaforado:[.4,.55,.7]};
function tramo(m){return m<=4?0:m<=8?1:2}
/* ---------- v2 · la ficha del candidato: heridas, misiones, favores, reputación y atributos ----------
 * Todo sin dados. La ficha vive dentro de la partida; el XP y los niveles del jugador siguen fuera.
 *  - Heridas: algunos escándalos quedan abiertos en su distrito (−2 viral a cada meme que juegues ahí)
 *    hasta que des la cara: un mes en que juegues ahí y su odio acabe en 5 o menos.
 *  - Misiones: el Puerto (desde el mes 2) y el Cabildo (desde el mes 6), en tres pasos (problema, la
 *    gente, el arreglo) con plazo; el arreglo es un ??? propio con dos finales, y cada final deja un favor.
 *    Si se pasa un plazo, la misión falla y su distrito te lo cobra (+2 de odio).
 *  - Reputación (por distrito) y atributos (puntería, audacia, arraigo) son palabras, no números. */
const HERIDAS={
  periodista:{t:'El dosier de las cloacas'},bots:{t:'La granja de bots'},hacker:{t:'El censo robado'},
  sobre:{t:'El sobre gordo',sabe:1},atico:{t:'El ático de 1998',sabe:1}
};
const HERIDA_CIERRE=5, HERIDA_V=2;
const QUESTS=[
  {id:'puerto',d:0,n:'Las grúas del Puerto',desde:2,
   pasos:[
     {t:'El problema',txt:'La naviera quiere automatizar las grúas y los estibadores amenazan con huelga.',obj:'Juega un meme en el Puerto.',plazo:2},
     {t:'La gente',txt:'Las familias de los estibadores te piden que des la cara.',obj:'Juega dos memes en el Puerto el mismo mes y que su odio acabe en 6 o menos.',plazo:2},
     {t:'El arreglo',txt:'La asamblea decide mañana.',obj:'Atiende el ??? del Puerto: es la asamblea.',plazo:1}],
   fin:{who:'Asamblea de estibadores',t:'La naviera ofrece grúas automáticas y prejubilaciones. Los estibadores quieren huelga. ¿Con quién estás?',
     si:['Con los estibadores','Favor del muelle: +20 habla a lo que juegues en el Puerto el resto de la campaña · +2 odio en el Cabildo'],
     no:['Con la naviera','Favor de la naviera: +1 cambio de mano cada mes · +3 odio en el Puerto']}},
  {id:'cabildo',d:1,n:'La moción de la Biblioteca',desde:6,
   pasos:[
     {t:'El problema',txt:'El pleno del Cabildo vota vender el edificio de la Biblioteca Municipal a un fondo.',obj:'Juega un meme de la familia Verbo, donde sea.',plazo:2},
     {t:'La gente',txt:'Las bibliotecarias recogen firmas en la puerta del Cabildo.',obj:'Juega en el Cabildo un meme que encaje ahí (encaje positivo).',plazo:2},
     {t:'El arreglo',txt:'Mañana se vota la moción.',obj:'Atiende el ??? del Cabildo: es la votación.',plazo:1}],
   fin:{who:'Portavoz de la plataforma de la Biblioteca',t:'Mañana se vota la venta. Puedes pararla en la calle o negociarla en los despachos.',
     si:['Parar la venta en la calle','Favor de la Biblioteca: +2 viral a los memes de la familia Verbo el resto de la campaña · +2 odio en el Cabildo'],
     no:['Negociar en los despachos','Favor del pleno: la cuota de cada mes de regla (4, 8 y 12) baja un 10 % · +1 odio en todas las facciones']}}
];
const FAVORES={muelle:'+20 habla en el Puerto',naviera:'+1 cambio de mano cada mes',biblioteca:'+2 viral a los memes Verbo',pleno:'cuota −10 % en los meses de regla'};
function fichaOn(){return v2()&&!G.tut&&!G.lv}
function fav(id){return !!(G.favores&&G.favores.includes(id))}
function herida(d){return !!(G.heridas&&G.heridas.some(h=>h.d===d))}
function abrirHerida(id,d){
  if(!fichaOn()||!HERIDAS[id])return;G.heridas=G.heridas||[];if(G.heridas.some(h=>h.id===id))return;
  G.heridas.push({id,d,t:HERIDAS[id].t,mes:G.month});
  news(`<b>HERIDA</b> · «${esc(HERIDAS[id].t)}» queda abierta en ${D[d].n}: −${HERIDA_V} viral a lo que juegues ahí hasta que des la cara.`);
  diarioNota(`Herida abierta en ${D[d].n}: ${HERIDAS[id].t}.`);
}
function questPaso(q){const st=G.quests&&G.quests[q.id];return st&&st.estado==='activa'?q.pasos[st.paso]:null}
// Al empezar el mes: se abren misiones y, si una está en el arreglo, su ??? aparece en su distrito
function questMes(){
  if(!fichaOn())return;G.quests=G.quests||{};G.qQuest=null;
  for(const q of QUESTS){
    let st=G.quests[q.id];
    if(!st&&G.month===q.desde){st=G.quests[q.id]={paso:0,hasta:G.month+q.pasos[0].plazo-1,estado:'activa'};news(`<b>MISIÓN</b> · ${esc(q.n)}: ${esc(q.pasos[0].txt)}`)}
    if(st&&st.estado==='activa'&&st.paso===2&&G.qQuest==null)G.qQuest=q.d;
  }
}
// Al lanzar: avanzan o fallan las misiones y se cierran heridas (R ya puntuado, odio ya actualizado)
function questLanzar(R){
  if(!fichaOn())return;
  const en=d=>R.ev.filter(e=>e.d===d);
  if(G.heridas&&G.heridas.length){
    const cerradas=G.heridas.filter(h=>en(h.d).length&&G.odio[h.d]<=HERIDA_CIERRE);
    for(const h of cerradas){news(`<b>HERIDA</b> · Diste la cara en ${D[h.d].n}: «${esc(h.t)}» se cierra.`);diarioNota(`Cerraste la herida de ${D[h.d].n}.`)}
    G.heridas=G.heridas.filter(h=>!cerradas.includes(h));
  }
  for(const q of QUESTS){
    const st=G.quests&&G.quests[q.id];if(!st||st.estado!=='activa')continue;
    let ok=false;
    if(q.id==='puerto'&&st.paso===0)ok=en(0).length>=1;
    if(q.id==='puerto'&&st.paso===1)ok=en(0).length>=2&&G.odio[0]<=6;
    if(q.id==='cabildo'&&st.paso===0)ok=R.ev.some(e=>e.card.lin===4);
    if(q.id==='cabildo'&&st.paso===1)ok=en(1).some(e=>e.m>=1);
    if(ok){st.paso++;st.hasta=G.month+q.pasos[st.paso].plazo;news(`<b>MISIÓN</b> · ${esc(q.n)}: ${esc(q.pasos[st.paso].txt)}`);diarioNota(`${q.n}: paso cumplido.`)}
    else if(G.month>=st.hasta){st.estado='fallida';G.odio[q.d]+=2;news(`<b>MISIÓN</b> · ${esc(q.n)} fracasa: ${D[q.d].n} se acuerda de quién no apareció (+2 de odio).`);diarioNota(`${q.n}: fracasó.`)}
  }
}
// El ??? del arreglo: sin dados (la cara del que habla no gasta azar)
function questEvento(d){
  const q=QUESTS.find(x=>x.d===d&&G.quests&&G.quests[x.id]&&G.quests[x.id].estado==='activa'&&G.quests[x.id].paso===2);if(!q)return null;
  return {id:'q_'+q.id,quest:q.id,w:0,who:q.fin.who,t:q.fin.t,si:q.fin.si,no:q.fin.no};
}
function questFin(qid,si){
  const q=QUESTS.find(x=>x.id===qid),st=G.quests[qid];if(!q||!st)return;
  const fv=qid==='puerto'?(si?'muelle':'naviera'):(si?'biblioteca':'pleno');
  (G.favores=G.favores||[]).push(fv);st.estado='cumplida';st.final=si?'si':'no';
  if(qid==='puerto'){if(si)G.odio[1]+=2;else G.odio[0]+=3}
  else{if(si)G.odio[1]+=2;else odioAll(1)}
  news(`<b>MISIÓN</b> · ${esc(q.n)}: ${esc(si?q.fin.si[0]:q.fin.no[0])}. Ganas un favor: ${FAVORES[fv]}.`);
  G.qQuest=null;
}
// Palabras de la ficha
function reputacion(d){const o=G.odio[d],m=(G.board[d]||[]).length;
  return o>=10?'al borde':o>=8?'te odian':m>=2&&o<=3?'te quieren':m>=1&&o<=5?'te conocen':m===0&&o<=3?'te ignoran':'te toleran'}
function atributos(){
  const h=G.hist||[],r=h.length?h.reduce((a,x)=>a+Math.min(3,x.q?x.T/x.q:1),0)/h.length:0,roce=G.roces|0,mem=(G.board||[]).reduce((a,l)=>a+l.length,0);
  return {punteria:!h.length?'por ver':r>=1.6?'certera':r>=1.15?'justa':'al límite',audacia:!h.length?'por ver':roce>=3?'temeraria':roce>=1?'atrevida':'prudente',arraigo:mem>=7?'arraigada':mem>=3?'conocida':'de paso'};
}

function cantoRegimen(){
  const miente=rnd()<(FAROL[G.boss.id]||FAROL.tecnocrata)[tramo(G.month)];
  let decl=G.counter;if(miente){do{decl=ri(6)}while(decl===G.counter)}
  let sena=decl;if(rnd()>=(miente?.3:.7)){do{sena=ri(6)}while(sena===decl)}
  G.canto={decl,verdad:!miente,sena,real:G.counter,querido:null,visto:false,yo:null};
  tirada('canto del Régimen',`«cae en ${D[decl].n}» (${miente?'farol: cae en '+D[G.counter].n:'verdad'}) · seña ${D[sena].n}`);
}
// Dónde cae el contra-meme según lo que sabe el jugador (lo cantado, mientras no se revele)
function contraVisto(){return G.canto&&!G.canto.visto?G.canto.decl:G.counter}
function mQuerer(si){
  const c=G.canto;if(!c||c.querido!=null||G.phase!=='play')return null;
  c.querido=!!si;tirada(si?'quiero':'no quiero',D[c.decl].n);
  if(!si){news(`<b>TRUCO</b> · No quieres. ${esc(G.boss.t)} se guarda la carta.`);return {querido:false}}
  c.visto=true;
  if(!c.verdad){const d=G.odio.indexOf(Math.max(...G.odio)),baja=Math.min(2,G.odio[d]);G.odio[d]-=baja;
    news(`<b>TRUCO</b> · ¡Mentía! Su contra-meme cae en ${D[G.counter].n}.${baja?` ${D[d].n} se calma: −${baja} de odio.`:''}`);
    return {querido:true,mentia:true,real:G.counter,d,baja}}
  G.odio[c.decl]+=2;news(`<b>TRUCO</b> · Decía la verdad: cae en ${D[c.decl].n}. Te lo cobra: +2 de odio ahí.`);
  return {querido:true,mentia:false,real:G.counter,d:c.decl}
}
function mCantar(d){
  const c=G.canto;if(!c||c.yo||G.phase!=='play'||!(d>=0&&d<6))return null;
  const creido=G.creible!==false;c.yo={d,creido};tirada('tu canto',`${D[d].n} (${creido?'te creen':'no te creen'})`);
  if(creido){G.counter=d;c.visto=true;news(`<b>TRUCO</b> · ${esc(G.boss.t)} te cree y mueve su contra-meme a ${D[d].n}.`)}
  else news(`<b>TRUCO</b> · ${esc(G.boss.t)} ya no te cree: el contra-meme sigue donde estaba.`);
  return c.yo
}
function seedHash(str){let h=2166136261;for(const ch of str){h^=ch.charCodeAt(0);h=Math.imul(h,16777619)}return h|0}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// Número del reto del día. Sin fecha: el día local del navegador.
function dayNum(at){const n=at||new Date();return Math.floor((Date.UTC(n.getFullYear(),n.getMonth(),n.getDate())-DAY0)/864e5)+1}

/* ---------- utilidades de partida ---------- */
function randFace(){return {skin:ri(4),hair:ri(6),hairC:pick(['#2b1d14','#5a3a22','#8a6a3a','#1a1a1a','#a9a9a9','#c0582c']),beard:ri(3),brow:ri(3),mouth:ri(3),glasses:rnd()<.35?1:0,shirt:pick(['#2b3a63','#4a2b3a','#2f4a3a','#3a3a3a','#5a4a2b']),tie:rnd()<.6?pick(['#ffb547','#5fd4e0','#ff6fb0','#7be08a']):null,extra:''}}
function freeAll(){return G&&(G.daily||G.tut||G.lv||G.agent)}
function canMeme(id){return freeAll()||memeUnlocked(id)}
function canAdv(id){return freeAll()||advUnlocked(id)}
function mk(row,uid){const mb=(typeof G!=='undefined'&&G&&!freeAll()&&uid>=0)?mastery(row[0]):0;return {uid,id:row[0],name:row[1],lin:row[2],mb,R:row[3]+mb,N:row[4],Q:row[5],terr:row[6],modo:row[7],blurb:row[8]}}
function rowOf(id){return POOL.find(r=>r[0]===id)||UPOOL.find(r=>r[0]===id)||EVO.find(e=>e.c[0]===id)?.c}
function evoPartner(card){
  for(const e of EVO){if(card.id===e.a&&G.deck.some(c=>c.id===e.b))return e;if(card.id===e.b&&G.deck.some(c=>c.id===e.a))return e}
  return null;
}
function freshNx(){return {q:1,v:0,dv:[0,0,0,0,0,0],h1:0,ap:0,sw:0}}
function news(html){G.ticker.unshift(html);if(G.ticker.length>14)G.ticker.pop()}
function has(id){return G.adv.includes(id)}
// Reliquias del grimorio (solo partidas de agentes: G.rel). Suma los efectos fx de las activas.
const RXC={k:null,f:{}};
function rx(k){const R=G&&G.rel;if(!R||!R.length||typeof RELIQ==='undefined')return 0;const key=R.join(',');if(RXC.k!==key){RXC.k=key;RXC.f={};for(const id of R){const r=RELIQ.find(x=>x.id===id);if(r)for(const a in r.fx)RXC.f[a]=(RXC.f[a]||0)+r.fx[a]}}return RXC.f[k]||0}
function fl(id){return G.cand.flaw.id===id&&!rx('sinDefecto')}
function vetoAt(){return VETO+rx('veto')}
// Curva de cuota. v1: 180 × 1,43^(mes−1). v2 (balance de nov 2026): ver QV2, calibrada con scripts/partida.mjs --muchas.
const QV2={base:1300,g:1.19,boss:1.2,elec:1.15};   // nov 2026: «equilibrada» gana ~48 %, «max» ~36 %, «novato» ~5 % (antes 17 / 16 / 1)
function quota(m){
  let q=v2()&&!G.tut?QV2.base*Math.pow(QV2.g,m-1):180*Math.pow(1.43,m-1);
  if(G&&G.tut)q*=.6;
  if(G.cur&&m===G.month)q*=G.cur.q;else if(G.nx&&m===G.month+1)q*=G.nx.q;
  if(G.favores&&G.favores.includes('pleno')&&RULE_MONTHS.includes(m))q*=.9;
  if(v2()&&!G.tut){if(m===4||m===8)q*=QV2.boss;if(m===12)q*=QV2.elec}else{if(m===4||m===8)q*=1.2;if(m===12)q*=1.5}
  if(has('encuesta'))q*=.85;
  if(G&&G.rel){q*=1-rx('q');if(m===4||m===8)q*=1-rx('qBoss');if(m===12)q*=1-rx('qElec')}
  q=Math.round(q/10)*10;
  return G&&G.lv?lvQuota(m,q):q;
}
function maxPlays(){return Math.max(1,3+(has('noqui')?1:0)+(G.cur?G.cur.ap:0)+(G.month>=7?rx('plays7'):0))}
function ruleOn(){return RULE_MONTHS.includes(G.month)}
function isElection(){return !!G&&!G.tut&&G.month===12}
function mixRandom(spread){const w=PUEBLO.map(()=>.3+rnd()*spread);const s=w.reduce((a,b)=>a+b,0);const m=w.map(x=>Math.round(x/s*100));m[0]+=100-m.reduce((a,b)=>a+b,0);return m}
function buildings(i){
  const pts=POLY[i];const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
  const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
  const b=[];for(let k=0;k<26;k++){const w=14+ri(26),h=12+ri(22);b.push([x0+ri(Math.max(1,x1-x0-w)),y0+ri(Math.max(1,y1-y0-h)),w,h])}
  const c=[];for(let k=0;k<16;k++){c.push([x0+20+ri(Math.max(1,x1-x0-40)),y0+20+ri(Math.max(1,y1-y0-40)),rnd()*4])}
  return {b,c};
}

/* ---------- inicio de partida ---------- */
// Crea la partida y los tres candidatos. seed ya normalizada. daily: número de reto o 0.
function mNewRun(seed,daily){
  if(daily)seed='ESP'+daily;
  G={rs:seedHash(seed),seed,daily:daily||0,tiradas:[]};
  G.reglas=daily&&daily<DIA_V2?1:2;
  G.boss=pick(BOSSES);tirada('rival',G.boss.n);
  const tr=shuffle(TRAITS.slice()),fl=shuffle(FLAWS.slice()),pa=shuffle(PARTY.slice()),sl=shuffle(SLOGAN.slice()),hm=shuffle([0,1,2,3,4,5]);
  G.cands=[0,1,2].map(i=>({name:pick(FIRST)+' '+pick(LAST),party:pa[i],slogan:sl[i],face:randFace(),home:hm[i],trait:tr[i],flaw:fl[i],pastD:ri(6),bio:`${pick(BIO_A)} ${pick(BIO_B)} ${pick(BIO_C)}`}));
  tirada('candidatos',G.cands.map(c=>`${c.name} (${c.trait.n||c.trait.id} / ${c.flaw.n||c.flaw.id}, ${D[c.home].n})`).join(' · '));
  return G;
}
// Elige candidato y prepara mazo, ciudad y asesores. No empieza el mes (mStartMonth).
// Partida guardada (autoguardado del navegador y partidas de agentes): G llega de JSON con copias sueltas
// de las cartas de la mano y del mapa; se vuelven a enlazar con las del mazo para que evoluciones y
// contadores toquen la misma carta. No consume azar.
function mRestore(g){const by=new Map((g.deck||[]).map(c=>[c.uid,c]));g.hand=(g.hand||[]).map(c=>by.get(c.uid)||c);g.placed=(g.placed||[]).map(p=>Object.assign({},p,{card:by.get(p.card.uid)||p.card}));return g}
function mStartRun(ci){
  const c=G.cands[ci];
  Object.assign(G,{nx:freshNx(),cur:freshNx(),evUsed:[],seeAll:false,purpura:null,elec:null,used:{},qq:null,light:[0,0,0,0,0,0],cand:c,month:1,odio:[0,0,0,0,0,0],adv:[],pauta:0,board:[[],[],[],[],[],[]],ticker:[],total:0,best:0,evolved:[],hist:[],uid:0,hand:[],placed:[],swaps:0,phase:'play'});
  if(fl('pasado'))G.odio[c.pastD]=4;
  if(G.lv||G.tut)G.reglas=1;
  G.evMonths=[3+ri(2),pick([6,8]),10+ri(2)];tirada('meses con ???',G.evMonths.join(', '));
  G.deck=[];
  for(let l=0;l<6;l++){shuffle(POOL.filter(r=>r[2]===l&&canMeme(r[0]))).slice(0,2).forEach(r=>G.deck.push(mk(r,G.uid++)))}
  tirada('mazo inicial',G.deck.map(c=>c.id).join(', '));
  // uno de tus memes empieza en el mazo
  if(!freeAll()&&UPOOL.length)G.deck.push(mk(pick(UPOOL),G.uid++));
  G.famRun=[0,0,0,0,0,0];
  G.mix=D.map(()=>mixRandom(1.2));
  G.blds=D.map((d,i)=>buildings(i));
  if(c.trait.id==='millonario')G.adv.push(pick(ADV.filter(a=>canAdv(a.id))).id);
  for(let k=0;k<rx('adv');k++){const pool=ADV.filter(a=>!G.adv.includes(a.id)&&canAdv(a.id));if(pool.length&&G.adv.length<5)G.adv.push(pick(pool).id)}
  if(G.lv)lvSetup();
  news(`<b>${pick(DIARIOS)}</b> · ${esc(c.name)} lanza su candidatura: «${esc(c.slogan)}»`);
}
function mStartMonth(){
  G.cur=G.nx||freshNx();G.nx=freshNx();
  G.qq=null;if(G.evMonths&&G.evMonths.includes(G.month)){const a=ri(6);let b;do{b=ri(6)}while(b===a);G.qq=[a,b];tirada('???',`${D[a].n} y ${D[b].n}`)}
  G.placed=[];G.swaps=Math.max(0,(G.cand.trait.id==='militante'?2:1)+G.cur.sw+rx('swap')+(fav('naviera')?1:0));G.sel=-1;G.bardeo=null;
  if((G.month===4||G.month===8)&&rx('reset')){odioAll(-rx('reset'));news(`<b>GRIMORIO</b> · La ciudad olvida: el odio baja ${rx('reset')} en todas partes.`)}
  if(v2()&&G.prox&&G.prox.mes===G.month){G.leak=G.prox.leak}
  else G.leak={d:G.month===1?1:ri(6),t:G.month===1?A09[0]:pick(A09.slice(1))};
  do{G.counter=ri(6)}while(G.counter===G.leak.d);
  G.banned=-1;G.canto=null;
  if(ruleOn()){
    if(G.boss.id==='profeta')G.banned=v2()&&G.prox&&G.prox.mes===G.month&&G.prox.ban>=0?G.prox.ban:ri(6);
    if(G.boss.id==='desaforado'){const d=ri(6);G.mix[d]=mixRandom(1.8);G.bardeo=d}
  }
  tirada('leak',D[G.leak.d].n);tirada('contra-meme',D[G.counter].n);
  if(G.banned>=0)tirada('familia censurada',LIN[G.banned]);if(G.bardeo!=null&&ruleOn()&&G.boss.id==='desaforado')tirada('bardeo',D[G.bardeo].n);
  if(v2())cantoRegimen();
  questMes();
  // v2 · pronóstico: el leak (y la familia censurada, si toca) del mes que viene se sortean ya y se anuncian
  if(v2()&&G.month<12){const m2=G.month+1;G.prox={mes:m2,leak:{d:ri(6),t:pick(A09.slice(1))},ban:G.boss.id==='profeta'&&RULE_MONTHS.includes(m2)?ri(6):-1};
    tirada('pronóstico',`mes ${m2}: leak en ${D[G.prox.leak.d].n}${G.prox.ban>=0?`, censura ${LIN[G.prox.ban]}`:''}`)}
  else if(v2())G.prox=null;
  if(G.lv)lvMonth();
  deal();
  if(G.lv)lvAfterDeal();
  if(G.qq)news(`<b>???</b> · Algo pasa en ${D[G.qq[0]].n} y en ${D[G.qq[1]].n}. Solo puedes atender uno.`);
  news(`<b>${pick(DIARIOS)}</b> · LEAK en ${D[G.leak.d].n}: ${esc(G.leak.t)}`);
  if(ruleOn())news(`<b>${esc(G.boss.t)}</b> activa su regla: ${esc(G.boss.rule.split(':')[0])}.`);
  else if(G.month>1)news(`<b>${esc(G.boss.n)}</b> · «${esc(G.boss.taunts[(G.month+G.seed.length)%G.boss.taunts.length])}»`);
}
function deal(){if(G.fixed){G.hand=G.fixed.slice();G.placed=[];G.sel=-1;return}
  const n=Math.max(3,7+rx('mano'));
  if(!v2()){const d=shuffle(G.deck.slice());G.hand=d.slice(0,Math.min(n,d.length));G.placed=[];G.sel=-1;tirada('mano',G.hand.map(c=>c.id).join(', '));return}
  // v2 · LA BOLSA: se roba sin reemplazo. Lo robado (jugado o no) va al descarte; cuando la bolsa no
  // alcanza, el descarte se baraja y vuelve a la bolsa. La composición de la bolsa es pública.
  bolsaSync();
  (G.hand||[]).forEach(c=>{if(G.deck.some(x=>x.uid===c.uid)&&!G.descarte.includes(c.uid))G.descarte.push(c.uid)});
  const hand=[];
  while(hand.length<n){
    if(!G.bolsa.length){const disp=G.descarte.filter(u=>!hand.includes(u));if(!disp.length)break;G.bolsa=shuffle(disp);G.descarte=G.descarte.filter(u=>hand.includes(u));G.barajes=(G.barajes||0)+1;tirada('se baraja el descarte',`${G.bolsa.length} memes vuelven a la bolsa`)}
    hand.push(G.bolsa.shift());
  }
  // Garantía de censura: si el Profeta prohíbe una familia, la mano trae al menos 3 memes jugables cuando la bolsa los tiene
  if(G.banned>=0){const lin=u=>G.deck.find(c=>c.uid===u).lin;
    for(let k=0;k<hand.length&&hand.filter(u=>lin(u)!==G.banned).length<3;k++){const bi=hand.findIndex(u=>lin(u)===G.banned);const ji=G.bolsa.findIndex(u=>lin(u)!==G.banned);if(bi<0||ji<0)break;const t=hand[bi];hand[bi]=G.bolsa[ji];G.bolsa[ji]=t}}
  G.hand=hand.map(u=>G.deck.find(c=>c.uid===u));G.placed=[];G.sel=-1;
  tirada('mano',G.hand.map(c=>c.id).join(', '));
}
// Mantiene la bolsa al día con el mazo: lo que entra al mazo entra a la bolsa (en un sitio al azar), lo que sale, sale.
function bolsaSync(){
  if(!G.bolsa){G.bolsa=shuffle(G.deck.map(c=>c.uid));G.descarte=[];G.barajes=0;tirada('bolsa inicial',`${G.bolsa.length} memes`);return}
  const vivos=new Set(G.deck.map(c=>c.uid));
  G.bolsa=G.bolsa.filter(u=>vivos.has(u));G.descarte=G.descarte.filter(u=>vivos.has(u));
  const enMano=new Set((G.hand||[]).map(c=>c.uid));
  for(const c of G.deck)if(!G.bolsa.includes(c.uid)&&!G.descarte.includes(c.uid)&&!enMano.has(c.uid)){const k=ri(G.bolsa.length+1);G.bolsa.splice(k,0,c.uid);tirada('entra a la bolsa',`${c.id} (posición ${k+1} de ${G.bolsa.length})`)}
}
// Composición pública: cuántos memes de cada familia quedan en la bolsa, y cuántos hay en el descarte
function bolsaInfo(){
  if(!v2()||!G.bolsa)return null;
  const fam=[0,0,0,0,0,0];G.bolsa.forEach(u=>{const c=G.deck.find(x=>x.uid===u);if(c)fam[c.lin]++});
  return {quedan:G.bolsa.length,familias:fam,descarte:G.descarte.length,barajes:G.barajes||0};
}

/* ---------- jugadas ---------- */
// Motivo por el que no se puede poner esa carta ahí, o '' si se puede (sin reglas de la formación).
function mPlaceError(i,d){
  if(G.phase!=='play')return 'No es momento de jugar.';
  const c=G.hand[i];if(!c)return 'Esa carta no está en tu mano.';
  if(!(d>=0&&d<6))return 'Ese distrito no existe.';
  if(G.placed.some(p=>p.card.uid===c.uid))return 'Esa carta ya está en el mapa.';
  if(G.open&&!G.open.includes(d))return `${D[d].n} está cerrado.`;
  if(G.placed.length>=maxPlays())return `Ya hay ${maxPlays()} memes en el mapa: es el máximo del mes.`;
  return '';
}
function mPlace(i,d){const e=mPlaceError(i,d);if(e)return e;G.placed.push({card:G.hand[i],d});G.sel=-1;return ''}
function mSwap(){if(G.swaps<=0||G.placed.length||G.phase!=='play')return false;G.swaps--;deal();return true}

/* ---------- eventos ??? ---------- */
function addCardId(id){const r=POOL.find(x=>x[0]===id);if(r&&!G.deck.some(c=>c.id===id))G.deck.push(mk(r,G.uid++))}
function loseRandomCard(){if(G.deck.length>6){const k=ri(G.deck.length);news(`<b>MCC</b> · «${esc(G.deck[k].name)}» sale del mazo.`);G.deck.splice(k,1)}}
function odioAll(n){G.odio=G.odio.map(o=>Math.max(0,o+n))}
function applyEvent(ev,yes,d){
  const cur=G.cur;const od=(i,n)=>{G.odio[i]=Math.max(0,G.odio[i]+n)};
  if(yes&&APOLOGY[ev.id]&&!G.purpura)G.purpura={m:G.month,d,ev:ev.id};
  switch(ev.id+(yes?'+':'-')){
    case 'declaraciones+':od(d,-6);break; case 'declaraciones-':od(d,3);break;
    case 'puteada+':od(d,-4);break; case 'puteada-':addCardId('fruta');od(d,2);break;
    case 'periodista+':cur.dv[d]+=3;od(d,2);break;
    case 'pacto+':cur.q*=.75;odioAll(2);break; case 'pacto-':cur.q*=1.1;break;
    case 'streamer+':addCardId('stream');od(d,1);break;
    case 'tuit+':G.swaps=Math.max(0,G.swaps-1);break; case 'tuit-':cur.v+=2;od(d,2);break;
    case 'bots+':if(G.adv.length<5&&!has('trolls'))G.adv.push('trolls');od(d,3);break;
    case 'tio+':addCardId('cunao');od(d,1);break; case 'tio-':loseRandomCard();break;
    case 'favor+':od(d,-3);od(d===1?0:1,2);break; case 'favor-':od(d,2);break;
    case 'acto+':for(let i=0;i<6;i++)od(i,i===d?-3:1);break;
    case 'sobre+':{const pool=ADV.filter(a=>!G.adv.includes(a.id)&&canAdv(a.id));if(G.adv.length<5&&pool.length)G.adv.push(pick(pool).id);if(rnd()<.5){od(d,4);news(`<b>El Paíz</b> · Se filtra el sobre de ${D[d].n}.`)}}break;
    case 'sobre-':od(d,1);break;
    case 'luz+':od(d,-3);G.light[d]=Math.min(1,G.light[d]+.5);cur.ap-=1;break; case 'luz-':od(d,2);break;
    case 'remera+':cur.h1+=60;break; case 'remera-':G.board.forEach(l=>l.forEach(b=>b.life++));break;
    case 'debate+':{const w=rnd()<.5;cur.q*=w?.8:1.2;news(w?'<b>Telecirco 24h</b> · El candidato gana el debate.':'<b>Telecirco 24h</b> · El candidato se queda en blanco en el debate.')}break;
    case 'debate-':odioAll(1);break;
    case 'hacker+':G.seeAll=true;od(d,3);break; case 'hacker-':odioAll(-1);break;
    case 'marcha+':od(d,-3);od(d===5?1:5,2);break; case 'marcha-':od(d,2);break;
    case 'encuesta+':cur.v+=3;cur.q*=1.1;break;
    case 'abogado+':if(G.deck.length>6){let k=0;G.deck.forEach((c,i)=>{if(c.R<G.deck[k].R)k=i});news(`<b>MCC</b> · «${esc(G.deck[k].name)}» sale del mazo.`);G.deck.splice(k,1)}break;
    case 'mural+':G.light[d]=Math.min(1,G.light[d]+.5);od(d,-1);break;
    case 'operativo+':od(d,-2);G.swaps=Math.max(0,G.swaps-1);break; case 'operativo-':od(d,3);cur.dv[d]+=4;break;
    case 'mutacion+':{const c=pick(G.deck);c.R=Math.min(12,c.R+2);c.mutated=true;news(`<b>MCC</b> · «${esc(c.name)}» mutó: +2 de Resonancia.`)}break;
    case 'filtracion+':cur.v+=3;odioAll(1);break; case 'filtracion-':G.light=G.light.map(l=>l*.6);break;
    case 'spot+':cur.ap+=1;loseRandomCard();break;
    case 'desahucio+':od(d,-4);od(d===0?1:0,2);break; case 'desahucio-':od(d,2);break;
    case 'rua+':cur.dv[d]+=4;od(d===4?2:4,1);break;
    case 'turistas+':od(d,-3);od(d===0?1:0,2);break; case 'turistas-':od(d,1);break;
    case 'acampada+':od(d,-4);od(d===5?1:5,2);break; case 'acampada-':od(d,1);break;
    case 'atico+':cur.ap+=1;if(rnd()<.5){od(d,4);news(`<b>elDiario.ex</b> · Se publica el contrato del ático en ${D[d].n}.`)}break; case 'atico-':odioAll(-1);break;
    case 'eclipse+':odioAll(-2);cur.v-=2;break;
    case 'belen+':od(2,-3);od(4,2);break; case 'belen-':od(d,1);break;
    case 'campanadas+':cur.v+=3;if(rnd()<.3){od(d,3);news(`<b>Telecirco 24h</b> · El candidato se atraganta con la tercera uva en ${D[d].n}.`)}break;
    case 'ninot+':addCardId('ninot');od(d,1);break; case 'ninot-':od(d,2);od(1,-1);break;
    case 'cocina+':if(rnd()<.5){cur.v+=4;news('<b>Telecirco 24h</b> · El candidato gana la prueba de exteriores.')}else{od(d,3);news('<b>Diez Minutos y Medio</b> · El candidato, con la boca negra en prime time.')}break;
    case 'hilo+':addCardId('pole');od(d,2);break; case 'hilo-':od(d,-1);break;
  }
}
function pickEvent(){
  const pool=EVENTS.filter(e=>!G.evUsed.includes(e.id));let tot=pool.reduce((a,e)=>a+e.w,0),r=rnd()*tot;
  for(const e of pool){r-=e.w;if(r<0){tirada('evento',e.id);return e}}tirada('evento',pool[0].id);return pool[0];
}
// Abre el ??? del distrito d. Devuelve el evento, o null si no se puede.
function mOpenEvent(d){
  if(G.phase==='play'&&G.qQuest===d){const ev=questEvento(d);if(ev){const rs=G.rs;G.ev=ev;G.evD=d;G.phase='event';G.sel=-1;G.evFace=randFace();G.rs=rs;return ev}}
  if(G.phase!=='play'||!G.qq||!G.qq.includes(d))return null;
  const ev=G.lv===2?(EVENTS.find(e=>e.id==='periodista')||pickEvent()):pickEvent();G.evUsed.push(ev.id);G.ev=ev;G.evD=d;G.phase='event';G.sel=-1;
  G.evFace=ev.who==='boss'?G.boss.face:randFace();
  return ev;
}
function mAnswerEvent(yes){
  if(G.phase!=='event')return false;
  if(G.ev&&G.ev.quest){questFin(G.ev.quest,yes);tirada('misión',`${G.ev.quest}: ${yes?G.ev.si[0]:G.ev.no[0]}`);diarioNota(`${D[G.evD].n}: ${yes?G.ev.si[0]:G.ev.no[0]}.`);G.phase='play';return true}
  const od0=G.odio.slice();
  const rs0=G.rs;applyEvent(G.ev,yes,G.evD);if(rx('evento'))G.cur.evRel=1;
  if(G.rs!==rs0)tirada('resultado del evento',`${G.ev.id}: ${G.ticker[0]?G.ticker[0].replace(/<[^>]+>/g,''):'sin novedad'}`);
  if(yes&&HERIDAS[G.ev.id]&&(!HERIDAS[G.ev.id].sabe||G.odio[G.evD]-od0[G.evD]>=4))abrirHerida(G.ev.id,G.evD);
  diarioNota(`Atendiste el ??? de ${D[G.evD].n}: ${yes?G.ev.si[0]:G.ev.no[0]}.`);news(`<b>${esc(D[G.evD].n)}</b> · ${esc(yes?G.ev.si[0]:G.ev.no[0])}.`);
  G.qq=null;G.phase='play';
  return true;
}

/* ---------- puntuación: habla × viral ---------- */
function domPueblo(d){const m=G.mix[d];return m.indexOf(Math.max(...m))}
function encaje(card,d){let m=M[card.lin][d];if(has('cura')&&d===2&&m<0)m=0;return m}
function cardScore(card,d){
  const pd=domPueblo(d);const m=encaje(card,d);const c=G.cand;
  let h=10*card.R+10*P[pd][card.modo];
  if(fl('aburrido'))h-=10;
  if(c.trait.id==='calle'&&card.terr==='castizo')h+=20;
  if(d===c.home)h+=25+rx('hHome');
  if(d===0&&fav('muelle'))h+=20;
  if(G.rel)h+=rx('h')+rx('hl'+card.lin)+rx('hm'+card.modo);
  if(has('puntero')&&d===G.leak.d)h+=40;
  if(has('tiktoker')&&card.R<=3)h+=30;
  if(has('barra')&&d===3)h*=2;
  if(G.boss.id==='tecnocrata'&&d===contraVisto()&&!rx('contra'))h-=30;
  if(G.banned===card.lin)h=rx('censura')?Math.floor(h/2):0;
  h=Math.max(0,h);
  let v=1+Math.max(0,m);
  if(d===G.leak.d)v+=(has('periodista')?6:3)+rx('vLeak');
  if(G.rel)v+=rx('v')+rx('vl'+card.lin)+rx('vm'+card.modo)+(ruleOn()?rx('vRule'):0)+(G.odio[d]>=6?rx('vOdio'):0)+(G.cur&&G.cur.evRel?rx('evento'):0);
  if(G.cur){v+=G.cur.v+G.cur.dv[d]}
  if(c.trait.id==='carisma')v+=1;
  if(card.lin===4&&fav('biblioteca'))v+=2;
  if(herida(d))v-=HERIDA_V;
  if(c.trait.id==='nativo'&&card.lin===5)v+=2;
  if(c.trait.id==='orador'&&card.lin===4)v+=2;
  if(c.trait.id==='academico'&&card.lin===3)v+=2;
  if(c.trait.id==='meme'&&card.lin===0)v+=2;
  if(has('primo')&&card.lin===3)v+=3;
  if(has('trolls')&&G.mix[d][0]>=20)v+=2;
  if(has('editor')&&card.modo===3)v+=4;
  if(has('vocero')&&card.modo===1)v+=G.board[d].length;
  if(fl('sincalle')&&d===3)v-=1;
  if(G.boss.id==='desaforado'&&d===contraVisto()&&!rx('contra'))v-=2;
  if(ruleOn()&&G.boss.id==='tecnocrata'&&!G.seeAll&&!rx('algoritmo')&&(card.lin===5||pd===5))v-=3;
  v=Math.max(0,v);
  let o=Math.max(0,card.Q+MODO_Q[card.modo]-m);
  if(has('cm'))o+=1;
  if(has('abogado'))o-=1;
  if(fl('bocon')&&d===1)o+=1;
  if(fl('alergico')&&card.modo===3)o+=2;
  if(G.boss.id==='profeta'&&d===contraVisto()&&!rx('contra'))o+=1;
  if(G.rel)o+=rx('oPlus')-rx('oMinus')-rx('ol'+card.lin)-rx('om'+card.modo);
  o=Math.max(0,o);
  if(ruleOn()&&G.boss.id==='desaforado'&&!rx('bronca'))o*=2;
  return {h,v,o,pd,m};
}
function turnScore(placed){
  const ev=placed.map(p=>({...p,...cardScore(p.card,p.d)}));
  const combos=[];
  const byLin={};ev.forEach(e=>byLin[e.card.lin]=(byLin[e.card.lin]||0)+1);
  Object.entries(byLin).forEach(([l,n])=>{if(n===2)combos.push([`Combo ${LIN[l]}`,2]);if(n>=3)combos.push([`Tridente ${LIN[l]}`,5])});
  const ds=[...new Set(ev.map(e=>e.d))];
  let pairs=0;for(let i=0;i<ds.length;i++)for(let j=i+1;j<ds.length;j++)if(ADJ[ds[i]].includes(ds[j]))pairs++;
  if(pairs)combos.push([`Cadena ×${pairs}`,pairs*(1+rx('cadena'))]);
  const byModo={};ev.forEach(e=>byModo[e.card.modo]=(byModo[e.card.modo]||0)+1);
  Object.entries(byModo).forEach(([m,n])=>{if(n>=3)combos.push([`Saturación de ${MODO_ES[m]}`,3])});
  if(ev.length>ds.length)combos.push(['Doble golpe',2+rx('doble')]);
  if(rx('vCombo')&&combos.length)combos.push(['Grimorio: combos',rx('vCombo')*combos.length]);
  if(rx('vDist3')&&ds.length>=3)combos.push(['Grimorio: tres distritos',rx('vDist3')]);
  let persist=0;G.board.forEach(list=>list.forEach(b=>persist+=b.R*(has('bot')?10:5)));
  if(rx('hPers'))persist=Math.round(persist*(1+rx('hPers')));
  const x=[];
  if(has('cm'))x.push(['Community Manager','cm',1.5]);
  if(has('data')&&ds.length>=3)x.push(['Data Scientist','data',2]);
  if(G.cur&&G.cur.h1&&ev.length)ev[0].h+=G.cur.h1;
  if(rx('hFirst')&&ev.length)ev[0].h+=rx('hFirst');
  if(rx('mult'))x.push(['Grimorio','rel',1+rx('mult')]);
  if(G.month===12&&rx('elec'))x.push(['Grimorio (elecciones)','relE',1+rx('elec')]);
  const H=ev.reduce((a,e)=>a+e.h,0)+persist;
  const V=ev.reduce((a,e)=>a+e.v,0)+combos.reduce((a,c)=>a+c[1],0)+(has('pauta')?G.pauta:0);
  const T=Math.round(H*V*x.reduce((a,b)=>a*b[2],1));
  return {ev,combos,persist,x,H,V,T};
}

/* ---------- lanzar ---------- */
// Primera mitad: cuenta y reacciones de cada distrito (consume azar, escribe el teletipo).
function mScore(){
  if(G.canto)G.canto.destapado=true;
  if(G.canto&&!G.canto.visto){G.canto.visto=true;news(`<b>TRUCO</b> · Se destapa: el contra-meme ${G.canto.verdad?'caía donde dijo,':'no caía en '+D[G.canto.decl].n+', sino'} en ${D[G.counter].n}.`)}
  const R=turnScore(G.placed);R.q=quota(G.month);R.odio0=G.odio.slice();
  R.reacts=R.ev.map(e=>{const txt=pick(REACT[e.pd]);news(`<b>${pick(DIARIOS)}</b> · «${esc(e.card.name)}» sacude ${D[e.d].n}. Los ${PUEBLO[e.pd]} responden: «${esc(txt)}»`);return txt});
  return R;
}
// Segunda mitad: odio, memoria de la ciudad, luz, evoluciones. Devuelve {vetoF, evo, evos}.
function mApply(R){
  const T=R.T,q=R.q;
  R.ev.forEach(e=>{G.odio[e.d]+=e.o});
  const touched=new Set(R.ev.map(e=>e.d));
  G.odio=G.odio.map((o,i)=>touched.has(i)?o:Math.max(0,o-1-rx('cool')));
  if(G.canto&&G.canto.yo){const y=G.canto.yo;y.cumplido=touched.has(y.d);
    if(y.cumplido)G.creible=true;else{G.creible=false;G.odio[2]+=1;news(`<b>TRUCO</b> · Cantaste ${D[y.d].n} y no fuiste: la Iglesia te lo cobra, +1 de odio. Ya no te creen.`)}}
  questLanzar(R);if(fichaOn()&&Math.max(...G.odio)>=9)G.roces=(G.roces|0)+1;
  G.board.forEach(l=>l.forEach(b=>b.life--));G.board=G.board.map(l=>l.filter(b=>b.life>0));
  const lifeAdj=fl('lento')?-1:0;
  R.ev.forEach(e=>G.board[e.d].push({lin:e.card.lin,R:e.card.R,life:Math.max(1,Math.ceil(e.card.N/2)+lifeAdj+(has('abuela')&&e.card.modo===1?1:0)),name:e.card.name}));
  G.total+=T;G.best=Math.max(G.best,T);G.hist.push({T,q});
  diarioMes(R);
  R.ev.forEach(e=>{G.used[e.card.name]=(G.used[e.card.name]||0)+1;if(G.famRun)G.famRun[e.card.lin]+=e.h*e.v/40});
  G.qq=null;
  if(T>=q){R.ev.forEach(e=>{G.light[e.d]=Math.min(1,G.light[e.d]+.18+Math.min(.25,T/q*.05))})}
  G.light=G.light.map((l,i)=>touched.has(i)?l:Math.max(0,l-.04));
  if(has('pauta'))G.pauta++;
  const played=R.ev.map(e=>e.card),evos=[];
  for(const e of EVO){const a=played.find(c=>c.id===e.a),b=played.find(c=>c.id===e.b);
    if(a&&b){G.deck=G.deck.filter(c=>c.uid!==a.uid&&c.uid!==b.uid);G.deck.push(mk(e.c,G.uid++));G.evolved.push(e.c[1]);evos.push({id:e.c[0],name:e.c[1]})}}
  const evo=evos[evos.length-1]||null;
  if(evo)news(`<b>EVOLUCIÓN</b> · Nace «${esc(evo.name)}». Ya está en tu mazo.`);
  let vetoF=G.odio.findIndex(o=>o>=vetoAt());
  while(vetoF>=0&&(G.escudo||0)<rx('escudo')){G.escudo=(G.escudo||0)+1;G.odio[vetoF]=9;news(`<b>GRIMORIO</b> · ${D[vetoF].n} iba a vetarte; una reliquia lo impidió. El odio vuelve a 9.`);vetoF=G.odio.findIndex(o=>o>=vetoAt())}
  return {vetoF,evo,evos};
}
// Qué pasa tras lanzar (sin formación): 'veto' | 'elec' | 'cuota' | 'win' | 'next'
function mOutcome(T,q,vetoF){
  if(vetoF>=0)return 'veto';
  if(isElection())return 'elec';
  if(T<q)return 'cuota';
  if(G.month===12)return 'win';
  return 'next';
}

/* ---------- premios entre meses ---------- */
function mOffers(){
  G.phase='reward';
  const elite=G.month===4||G.month===8;
  const owned=new Set(G.deck.map(c=>c.id));
  const cardPool=shuffle(POOL.filter(r=>!owned.has(r[0])&&canMeme(r[0])));
  const advPool=shuffle(ADV.filter(a=>!G.adv.includes(a.id)&&canAdv(a.id)));
  let offers=[];
  if(elite&&G.adv.length<5)offers=advPool.slice(0,3).map(a=>({k:'adv',a}));
  else{offers=cardPool.slice(0,2).map(r=>({k:'card',r}));let ai=0;while(offers.length<2&&G.adv.length<5&&advPool[ai+1])offers.push({k:'adv',a:advPool[1+ai++]});if(G.adv.length<5&&advPool.length)offers.push({k:'adv',a:advPool[0]});else if(cardPool[2])offers.push({k:'card',r:cardPool[2]})}
  // en la mitad de los premios de meme, uno es de tu corpus (si no lo llevas ya)
  if(!freeAll()&&!(elite&&G.adv.length<5)){const mine=UPOOL.filter(r=>!owned.has(r[0]));if(mine.length&&rnd()<.5){const o={k:'card',r:pick(mine)};const i=offers.findIndex(x=>x.k==='card');if(i>=0)offers[i]=o;else offers.push(o)}}
  // Partidas de agentes: tras los meses 2, 5, 7 y 10, una de las ofertas es una página del grimorio
  if(G.relOn&&typeof RELIQ!=='undefined'&&[2,5,7,10].includes(G.month)){const pool=RELIQ.filter(r=>!G.rel.includes(r.id));if(pool.length)offers[Math.max(0,offers.length-1)]={k:'rel',r:pick(pool)}}
  // v2 · premio con garantía: un meme que encaja con el leak anunciado del mes que viene
  if(v2()&&G.prox&&!(elite&&G.adv.length<5)){const d=G.prox.leak.d;const enc=cardPool.filter(r=>M[r[2]][d]>=1).sort((a,b)=>M[b[2]][d]-M[a[2]][d]);
    if(enc.length&&!offers.some(o=>o.k==='card'&&M[o.r[2]][d]>=1)){const i=offers.findIndex(o=>o.k==='card');const o={k:'card',r:enc[0],encaja:d};if(i>=0)offers[i]=o;else offers.unshift(o)}
    else{const o=offers.find(o=>o.k==='card'&&M[o.r[2]][d]>=1);if(o)o.encaja=d}}
  G.offers=offers;G.offerElite=elite;
  tirada('premios',offers.map(o=>o.k==='adv'?'asesor '+o.a.n:o.k==='rel'?'reliquia '+o.r.n:'meme '+o.r[1]).join(' · '));
  return offers;
}
function mTakeOffer(i){
  const o=G.offers&&G.offers[i];if(!o||G.phase!=='reward')return null;
  if(o.k==='rel'){G.rel.push(o.r.id);(G.relFound=G.relFound||[]).push(o.r.id);news(`<b>GRIMORIO</b> · Aparece la página ${o.r.p}: «${esc(o.r.n)}».`)}
  else if(o.k==='adv'){G.adv.push(o.a.id);news(`<b>MCC</b> · Se suma ${esc(o.a.n)} al equipo.`)}
  else{G.deck.push(mk(o.r,G.uid++));news(`<b>MCC</b> · «${esc(o.r[1])}» entra al mazo.`)}
  diarioNota(`Premio: ${o.k==='adv'?'se suma '+o.a.n:o.k==='rel'?'la reliquia '+o.r.n:'«'+o.r[1]+'» entra al mazo'}.`);
  return o;
}
function mSkipOffer(){if(G.phase!=='reward')return false;news('<b>MCC</b> · Mes sin refuerzos.');diarioNota('Sin premio este mes.');return true}

/* ---------- diario: tres líneas por mes, secas, sacadas del estado (sin adjetivos) ---------- */
function diarioNota(t){(G.diarioPend=G.diarioPend||[]).push(t);const d=G.diario&&G.diario[G.diario.length-1];if(d&&d.mes===G.month&&G.phase==='reward')d.lineas.push(t)}
function diarioMes(R){
  const D_=d=>D[d].n,maxO=Math.max(...G.odio),dO=G.odio.indexOf(maxO);
  const l1=R.ev.length?`${MONTHS[G.month-1]}: ${R.ev.length} meme${R.ev.length>1?'s':''} (${R.ev.map(e=>`«${e.card.name}» en ${D_(e.d)}`).join(', ')}).`:`${MONTHS[G.month-1]}: ningún meme.`;
  const l2=`Impacto ${R.T.toLocaleString('es-ES')} ${isElection()?'en las elecciones':`contra una cuota de ${R.q.toLocaleString('es-ES')} (${R.T>=R.q?'cumplida':'no cumplida'})`}. Odio más alto: ${maxO} en ${D_(dO)}.`;
  const extra=(G.diarioPend||[]).filter(x=>!/^Premio|^Sin premio/.test(x));G.diarioPend=[];
  (G.diario=G.diario||[]).push({mes:G.month,lineas:[l1,l2].concat(extra.length?[extra.join(' ')]:[])});
}
// El registro de tiradas como texto (para copiar, exportar o auditar una partida)
function registroTexto(){
  const t=G.tiradas||[];
  return `Corruptópolis · registro de tiradas · semilla ${G.seed} · reglas v${G.reglas||1}\n`+t.map(x=>`${String(x.n).padStart(3)} · mes ${String(x.mes).padStart(2)} · ${x.fase} · ${x.tipo}: ${x.valor} [rs ${x.rs}]`).join('\n');
}
function diarioTexto(){return (G.diario||[]).map(d=>`${d.fin?'Final:':d.mes+'.'} ${d.lineas.join(' ')}`).join('\n')}
function mNextMonth(){G.phase='play';G.month++;mStartMonth()}

/* ---------- elecciones (mes 12): T = cuota secreta → 50 % ---------- */
function pctTxt(x){const o={minimumFractionDigits:1,maximumFractionDigits:1},I=typeof globalThis!=='undefined'&&globalThis.CORRUPTO_I18N;return (I?I.num(x,o):x.toLocaleString('es-ES',o))+'%'}
function voteShare(T,q){const r=Math.max(.05,T/q);let s=50+15*Math.log2(r);s=r>=1?Math.max(s,50.2):Math.min(s,49.8);return Math.max(18,Math.min(82,s))}
function pollEstimate(T){
  // ruido fijo por combinación de jugadas: no titila, pero miente hasta ±5 puntos
  const key=G.seed+'|'+G.placed.map(p=>p.card.uid+'@'+p.d).sort().join(',');
  const n=((seedHash(key)>>>0)%1000)/1000;
  return Math.max(20,Math.min(80,Math.round(voteShare(T,quota(12))+(n-.5)*10)));
}
function electionData(T,q){
  const s=voteShare(T,q),win=T>=q;
  let w=PADRON.map(p=>p*(.9+rnd()*.2));const ws=w.reduce((a,b)=>a+b,0);w=w.map(x=>x/ws);
  const avg=a=>a.reduce((x,y,i)=>x+y*w[i],0);
  const L=G.light,B=G.board.map(l=>l.length),O=G.odio;
  const aL=avg(L),aB=avg(B),aO=avg(O);
  let sh=D.map((_,i)=>s+14*(L[i]-aL)+2.5*(B[i]-aB)-1.3*(O[i]-aO)+(G.cand.home===i?4:0)+(rnd()-.5)*7);
  for(let k=0;k<6;k++){const m=avg(sh);sh=sh.map(x=>Math.max(6,Math.min(94,x+s-m)))}
  const total=2_480_000+Math.floor(rnd()*160_000);
  const votes=w.map(x=>Math.round(total*x));
  let cv=votes.reduce((a,v,i)=>a+v*sh[i]/100,0),fs=cv/total*100;
  if((fs>=50)!==win){const fix=(win?50.15:49.85)-fs;sh=sh.map(x=>x+fix);fs=win?50.15:49.85}
  // orden de llegada: a veces engaña (primero llegan los distritos del que pierde), a veces no
  let order=D.map((_,i)=>i);
  if(G.lv===3||rnd()<.6)order.sort((a,b)=>win?sh[a]-sh[b]:sh[b]-sh[a]);else order=shuffle(order);
  const chunks=[];const parts=[.38,.34,.28];
  parts.forEach((p,k)=>order.forEach((d,j)=>{const e=k<2?(rnd()-.5)*6:0;chunks.push({d,v:Math.round(votes[d]*p),sh:sh[d]+e,k,j})}));
  // la última tanda compensa el ruido para que cada distrito cierre en su número real
  D.forEach((_,d)=>{const cs=chunks.filter(c=>c.d===d);const last=cs[2];const done=cs[0].v*cs[0].sh+cs[1].v*cs[1].sh;last.v=votes[d]-cs[0].v-cs[1].v;last.sh=(votes[d]*sh[d]-done)/last.v});
  chunks.sort((a,b)=>a.k-b.k||a.j-b.j);
  const boca=Math.max(20,Math.min(80,s+(rnd()-.5)*8));
  tirada('recuento (solo presentación)',`${win?'gana':'pierde'} por impacto ${T} contra ${q}; boca de urna ${boca.toFixed(1)} %`);
  return {s:fs,win,sh,votes,total,chunks,boca};
}

/* ---------- final ---------- */
// Veredicto y puntos. kind: 'win' | 'veto' | 'cuota' | 'lvok' (f: distrito del veto)
function mVerdict(kind,f){
  const maxO=Math.max(...G.odio);
  let verdict,sub,col;
  if(kind==='win'&&G.purpura&&!rx('purpura'))kind='purpura';
  if(kind==='purpura'){verdict='La púrpura es una excelente mortaja';col='#c98bff';sub=`${G.cand.name} ganó la elección… pero en ${MONTHS[G.purpura.m-1]} pidió perdón en ${D[G.purpura.d].n}. Cláusula oculta: en Corruptópolis el que se disculpa ya perdió. El Régimen anuló el resultado.`}
  else if(kind==='win'){
    if(maxO<=6){verdict='Victoria de fondo';col='var(--ok)';sub=`${G.cand.name} gana la elección${G.elec?` con ${pctTxt(G.elec.s)}`:''}. Eres el nombre más hablado de Corruptópolis y ninguna facción te odia lo suficiente para vetarte.`}
    else{verdict='Has ganado sucio';col='var(--warn)';sub=`${G.cand.name} le gana la elección a ${G.boss.n}${G.elec?` (${pctTxt(G.elec.s)} a ${pctTxt(100-G.elec.s)})`:''}, pero ${D[G.odio.indexOf(maxO)].n} no te lo va a perdonar.`}
  }else if(kind==='lvok'){verdict='Aguantaste';col='var(--ok)';sub=`${G.cand.name} llegó al final del mes ${G.month} sin que ninguna facción le vetara.`}
  else if(kind==='veto'){verdict='Vetado';col='var(--odio)';sub=`La facción de ${D[f].n} llegó a ${G.odio[f]} de odio y vetó a ${G.cand.name}. ${G.boss.n} ni tuvo que salir al balcón.`}
  else if(G.elec){verdict='Derrota en las urnas';col='var(--odio)';sub=`${G.cand.name} sacó ${pctTxt(G.elec.s)} contra ${pctTxt(100-G.elec.s)} de ${G.boss.n}. La ciudad habló, pero no lo suficiente: ${G.boss.t} sigue en el poder.`}
  else{verdict='Sin cuota';col='var(--odio)';sub=`En ${MONTHS[G.month-1]} la campaña no llegó a la cuota de habla. La ciudad cambió de tema y ${G.boss.t} sigue en el poder.`}
  if(G.purpura&&kind==='win')sub+=' Pediste perdón, pero la púrpura no te alcanzó: una reliquia la desvió.';
  else if(G.purpura&&kind!=='purpura')sub+=' Además, pediste perdón: aunque hubieras ganado, no te lo iban a dejar pasar.';
  if(kind==='cuota'){const q=quota(G.month);const last=G.hist[G.hist.length-1];if(last)sub+=` Te faltaron ${(q-last.T).toLocaleString('es-ES')} de habla.`}
  const win=kind==='win',clean=win&&maxO<=6,meses=(win||kind==='purpura'||G.elec)?12:G.month-1;
  const puntos=G.total+(win?3000:0)+(clean?2000:0)+meses*100;
  G.phase='end';G.endKind=kind;G.puntos=puntos;
  (G.diario=G.diario||[]).push({mes:G.month,fin:true,lineas:[`${verdict}. ${puntos.toLocaleString('es-ES')} puntos.`]});
  return {kind,verdict,sub,col,win,clean,meses,puntos,maxO};
}
function emojiGrid(){
  let s='';for(let i=0;i<12;i++){const h=G.hist[i];s+=!h?'⬛':h.T<h.q?'🟥':h.T>=h.q*2?'🟩':'🟦'}return s;
}
