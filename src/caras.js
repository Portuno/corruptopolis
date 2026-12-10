/* Corruptópolis · caras procedurales (SVG): candidatos, jefes y quien sale en los eventos.
 * Las usan el juego (index.html) y el video de la partida (video.js), también en el informe de un agente. */
const SKIN=['#f1d3b3','#d9a77c','#b97c55','#8a5a3c'];
function faceSVG(f,size=160){
  const s=SKIN[f.skin%4];let hair='';const hc=f.hairC;
  if(f.hair===1) hair=`<path d="M48 62 Q80 30 112 62 L112 56 Q80 22 48 56Z" fill="${hc}"/>`;
  if(f.hair===2) hair=`<path d="M44 66 Q42 30 80 28 Q118 30 116 66 Q108 44 80 42 Q52 44 44 66Z" fill="${hc}"/>`+[50,62,74,86,98,110].map(x=>`<circle cx="${x}" cy="40" r="9" fill="${hc}"/>`).join('');
  if(f.hair===3) hair=`<path d="M42 70 Q40 26 80 24 Q120 26 118 70 L118 110 Q110 70 104 52 Q80 44 56 52 Q50 70 42 110Z" fill="${hc}"/>`;
  if(f.hair===4) hair=`<path d="M38 72 Q30 20 80 18 Q132 16 124 70 Q118 40 100 40 Q120 30 92 30 Q80 50 60 36 Q56 50 44 46 Q44 60 38 72Z" fill="${hc}"/><path d="M42 74 L46 104 L52 76Z M118 74 L114 104 L108 76Z" fill="${hc}"/>`;
  if(f.hair===5) hair=`<path d="M46 60 Q60 26 100 30 Q118 36 116 60 Q100 40 70 44 Q56 46 46 60Z" fill="${hc}"/>`;
  const brows=['M60 64 L72 63 M88 63 L100 64','M58 62 L72 66 M88 66 L102 62','M58 66 L72 60 M88 60 L102 66'][f.brow%3];
  const mouths=['M68 102 Q80 108 92 102','M68 104 L92 104','M66 100 Q80 114 94 100','M64 98 Q80 118 96 98 Q80 106 64 98Z'][f.mouth%4];
  const beard=f.beard===1?`<path d="M54 96 Q56 130 80 132 Q104 130 106 96 Q98 116 80 116 Q62 116 54 96Z" fill="${hc}" opacity=".9"/>`:f.beard===2?`<path d="M66 96 Q80 92 94 96 Q90 100 80 99 Q70 100 66 96Z" fill="${hc}"/>`:'';
  const glasses=f.glasses?`<g fill="none" stroke="#111" stroke-width="2.5"><rect x="56" y="68" width="20" height="14" rx="3"/><rect x="84" y="68" width="20" height="14" rx="3"/><path d="M76 74 L84 74"/></g>`:'';
  let body=`<path d="M30 160 Q34 128 80 126 Q126 128 130 160Z" fill="${f.shirt}"/>`;
  if(f.tie) body+=`<path d="M74 128 L86 128 L82 136 L86 158 L80 160 L74 158 L78 136Z" fill="${f.tie}"/><path d="M66 126 L80 134 L94 126" fill="none" stroke="#eee" stroke-width="3"/>`;
  if(f.extra==='turtle') body+=`<rect x="64" y="118" width="32" height="14" rx="5" fill="${f.shirt}"/>`;
  const halo=f.extra==='halo'?`<ellipse cx="80" cy="16" rx="30" ry="7" fill="none" stroke="#ffd25e" stroke-width="3"/>`:'';
  return `<svg viewBox="0 0 160 160" width="${size}" height="${size}" aria-hidden="true">${halo}${body}<rect x="70" y="108" width="20" height="22" fill="${s}"/><ellipse cx="80" cy="80" rx="36" ry="42" fill="${s}"/><ellipse cx="44" cy="82" rx="6" ry="9" fill="${s}"/><ellipse cx="116" cy="82" rx="6" ry="9" fill="${s}"/>${hair}<g fill="#111"><circle cx="66" cy="76" r="3.2"/><circle cx="94" cy="76" r="3.2"/></g><path d="${brows}" stroke="#222" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M80 80 L76 94 L82 94" stroke="#00000055" stroke-width="2" fill="none"/>${beard}<path d="${mouths}" stroke="#3a1a1a" stroke-width="3" fill="${f.mouth===3?'#3a1a1a':'none'}" stroke-linecap="round"/>${glasses}</svg>`;
}
function faceInner(f){return faceSVG(f,160).replace(/^<svg[^>]*>/,'').replace(/<\/svg>$/,'')}
