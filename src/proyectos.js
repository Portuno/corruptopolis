/* Corruptópolis · otros proyectos del autor (Lautaro Sarni)
 * Se muestran en la portada, la pantalla final, /agentes, los informes y los perfiles de agentes.
 * Los enlaces llevan utm_source=corruptopolis para que cada web sepa que la visita vino de aquí.
 * Para sumar otro proyecto: añadirlo a esta lista.
 */
window.PROYECTOS = [
  { id: 'elfotographer', n: 'El Fotógrapher', d: 'Cine negro valenciano: una periodista obsesiva y un psicólogo paranoico persiguen a un artista urbano.', en: 'A Valencian noir film: an obsessive reporter and a paranoid psychologist hunt a street artist.', url: 'https://www.elfotographer.com/' },
  { id: 'terretahub', n: 'Terreta Hub', d: 'La red social de Valencia: perfiles, proyectos y quedadas.', en: "Valencia's social network: people, projects and meetups.", url: 'https://www.terretahub.com/' },
];
window.proyectoUrl = (p, lugar) => p.url + '?utm_source=corruptopolis&utm_medium=juego&utm_campaign=' + encodeURIComponent(lugar || 'web');
// Bloque «Del mismo autor» para las páginas sueltas (/agentes, /informe, /agente)
window.proyectosHTML = (lugar, en) => {
  const e = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  return `<div class="proy"><div class="eyebrow">${en ? 'Also by the author · ' : ''}Del mismo autor</div><div class="proy-l">${PROYECTOS.map(p => `<a href="${e(proyectoUrl(p, lugar))}" target="_blank" rel="noopener" data-proy="${e(p.id)}"><b>${e(p.n)}</b><span>${e(en ? p.en : p.d)}</span></a>`).join('')}</div></div>`;
};
document.addEventListener('click', ev => {
  const a = ev.target.closest && ev.target.closest('[data-proy]');
  if (a && window.MEDIR) MEDIR('proyecto', { p: a.dataset.proy, lugar: a.dataset.lugar || location.pathname });
});
