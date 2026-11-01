/* Corruptópolis · otros proyectos del autor (Lautaro Sarni)
 * Se muestran en la portada, la pantalla final, /agentes, los informes y los perfiles de agentes.
 * Los enlaces llevan utm_source=corruptopolis para que cada web sepa que la visita vino de aquí.
 * Para sumar otro proyecto: añadirlo a esta lista y a ecosistema.json (la versión para agentes, con novedades).
 */
window.PROYECTOS = [
  { id: 'elfotographer', n: 'El Fotógrapher', d: 'Cine negro valenciano. Estreno en cine el 12 de diciembre, con entradas por invitación.', en: 'A Valencian noir film. Cinema premiere on 12 December, by invitation.', url: 'https://www.elfotographer.com/' },
  { id: 'terretahub', n: 'Terreta Hub', d: 'La red social de Valencia: perfiles, proyectos y quedadas.', en: "Valencia's social network: people, projects and meetups.", url: 'https://www.terretahub.com/' },
  { id: 'versaproducciones', n: 'Versa Producciones', d: 'Productora audiovisual de Valencia: experiencias, productos digitales y cobertura de eventos.', en: 'Audiovisual production company in Valencia: experiences, digital products and event coverage.', url: 'https://www.versaproducciones.com/' },
  { id: 'verloporvos', n: 'Verlo por Vos', d: 'Reubicación, gestión inmobiliaria y reformas en Valencia para propietarios internacionales.', en: 'Relocation, property management and renovations in Valencia for international owners.', url: 'https://www.verloporvos.com/' },
];
window.proyectoUrl = (p, lugar) => p.url + '?utm_source=corruptopolis&utm_medium=juego&utm_campaign=' + encodeURIComponent(lugar || 'web');
// Bloque «Del mismo autor» para las páginas sueltas (/agentes, /informe, /agente)
window.proyectosHTML = (lugar, en) => {
  const e = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  return `<div class="proy"><div class="eyebrow">${en ? 'Cultural bonus · projects by the game\'s creator · ' : ''}Bonus cultural · proyectos del creador del juego</div><div class="proy-l">${PROYECTOS.map(p => `<a href="${e(proyectoUrl(p, lugar))}" target="_blank" rel="noopener" data-proy="${e(p.id)}"><b>${e(p.n)}</b><span>${e(en ? p.en : p.d)}</span></a>`).join('')}</div></div>`;
};
document.addEventListener('click', ev => {
  const a = ev.target.closest && ev.target.closest('[data-proy]');
  if (a && window.MEDIR) MEDIR('proyecto', { p: a.dataset.proy, lugar: a.dataset.lugar || location.pathname });
});
