/* Corruptópolis · Las 72 Reliquias del Grimorio
 *
 * Cada reliquia es una página de «Para gobernar hay que ganar», el grimorio de Joaquín K. Galturn,
 * y tiene tres hilos (la Triple Hélice):
 *   - el Ángel (uno de los 72 nombres: el orden, el cálculo),
 *   - el Demonio (uno de los 72 de la Goetia: la pulsión, el poder con precio),
 *   - Wukong (una de sus 72 transformaciones: la evasión, el disfraz).
 * La hélice dominante (hx) dice cómo juega: el Ángel ordena (cuotas, mano, memoria), el Demonio da
 * mucho poder con un coste, Wukong esquiva (odio, veto, reglas del jefe).
 *
 * Por ahora solo las usan los agentes de IA (el motor las lee de G.rel). Los efectos son datos (fx)
 * y la descripción se genera a partir de ellos, así texto y regla no se separan nunca.
 * Ficción y sátira: ninguna persona, partido o medio es real.
 */
const RELIQ_ARCANOS = [
  [1, 3, 'I · El Mago', 'Solve et Coagula'], [4, 6, 'II · La Sacerdotisa', 'Bereshit'],
  [7, 9, 'III · La Emperatriz', 'La púrpura es una excelente mortaja'], [10, 13, 'IV · El Emperador', 'God Emperor'],
  [14, 16, 'V · El Hierofante', 'Más papista que el papa'], [17, 20, 'VI · Los Enamorados', 'La consigna'],
  [21, 23, 'VII · El Carro', 'Eje cartesiano'], [24, 26, 'VIII · La Fuerza', 'Metástasis'],
  [27, 30, 'IX · El Ermitaño', 'Outsider contra insiders'], [31, 33, 'X · La Rueda de la Fortuna', 'Sigue girando'],
  [34, 37, 'XI · La Justicia', 'La cruzada'], [38, 40, 'XII · El Colgado', 'Nueve de cada diez dentistas'],
  [41, 43, 'XIII · La Templanza', 'El gen egoísta'], [44, 46, 'XIV · La Muerte', 'Salmos CXLV'],
  [47, 50, 'XV · El Diablo', 'Dogmas y rituales'], [51, 53, 'XVI · La Estrella', 'La Biblioteca del Semás'],
  [54, 56, 'XVII · La Luna', 'Rockstar'], [57, 59, 'XVIII · El Juicio', 'La piedra es la base'],
  [60, 63, 'XIX · El Mundo', 'Luz al final del túnel'], [64, 66, 'XX · El Juicio del Verbo', 'La H no murió'],
  [67, 69, 'XXI · El Loco en tránsito', 'Al mundo le falta un tornillo'], [70, 72, 'XXII · El Universo', 'El Loco'],
];
const RELIQ_ACTOS = [[1, 13, 'Acto I · El despertar'], [14, 23, 'Acto II · El ejército'], [24, 33, 'Acto III · El asedio'], [34, 56, 'Acto IV · La religión política'], [57, 72, 'Acto V · La conquista']];
const RELIQ_ANGELES = ['Vehuiah', 'Jeliel', 'Sitael', 'Elemiah', 'Mahasiah', 'Lelahel', 'Achaiah', 'Cahethel', 'Haziel', 'Aladiah', 'Lauviah', 'Hahaiah', 'Iezalel', 'Mebahel', 'Hariel', 'Hakamiah', 'Lauviah II', 'Caliel', 'Leuviah', 'Pahaliah', 'Nelchael', 'Yeiayel', 'Melahel', 'Haheuiah', 'Nith-Haiah', 'Haaiah', 'Yerathel', 'Seheiah', 'Reiyel', 'Omael', 'Lecabel', 'Vasariah', 'Yehuiah', 'Lehahiah', 'Chavakhiah', 'Menadel', 'Aniel', 'Haamiah', 'Rehael', 'Ieiazel', 'Hahahel', 'Mikael', 'Veuliah', 'Yelahiah', 'Sealiah', 'Ariel', 'Asaliah', 'Mihael', 'Vehuel', 'Daniel', 'Hahasiah', 'Imamiah', 'Nanael', 'Nithael', 'Mebahiah', 'Poyel', 'Nemamiah', 'Yeialel', 'Harahel', 'Mitzrael', 'Umabel', 'Iahhel', 'Anauel', 'Mehiel', 'Damabiah', 'Manakel', 'Eyael', 'Habuhiah', 'Rochel', 'Jabamiah', 'Haiaiel', 'Mumiah'];
const RELIQ_DEMONIOS = ['Bael', 'Agares', 'Vassago', 'Samigina', 'Marbas', 'Valefor', 'Amon', 'Barbatos', 'Paimon', 'Buer', 'Gusion', 'Sitri', 'Beleth', 'Leraje', 'Eligos', 'Zepar', 'Botis', 'Bathin', 'Sallos', 'Purson', 'Marax', 'Ipos', 'Aim', 'Naberius', 'Glasya-Labolas', 'Bune', 'Ronove', 'Berith', 'Astaroth', 'Forneus', 'Foras', 'Asmoday', 'Gäap', 'Furfur', 'Marchosias', 'Stolas', 'Phenex', 'Halphas', 'Malphas', 'Räum', 'Focalor', 'Vepar', 'Sabnock', 'Shax', 'Viné', 'Bifrons', 'Vual', 'Haagenti', 'Crocell', 'Furcas', 'Balam', 'Alloces', 'Camio', 'Murmur', 'Orobas', 'Gremory', 'Ose', 'Amy', 'Orias', 'Vapula', 'Zagan', 'Valac', 'Andras', 'Haures', 'Andrealphus', 'Cimejes', 'Amdusias', 'Belial', 'Decarabia', 'Seere', 'Dantalion', 'Andromalius'];
// Las 72 transformaciones del Rey Mono, en versión de campaña (inspiradas en sus disfraces, no una lista canónica)
const RELIQ_WUKONG = ['gota de rocío', 'mosquito', 'piedra lisa', 'eco en una cueva', 'armadura de bambú', 'tinta derramada', 'gato que bosteza', 'llama doble', 'pez de teflón', 'pergamino en blanco', 'nube con cara', 'hombre gris', 'corona de paja', 'enjambre de abejas', 'insignia de latón', 'grulla vigía', 'sílaba sola', 'flecha de papel', 'loro', 'campana de bronce', 'mapa doblado', 'puerta giratoria', 'gorrión de muchos nidos', 'garrapata', 'hoja seca', 'aguja de acupuntura', 'monje novicio', 'muro de escudos', 'tortuga', 'espejo de feria', 'reloj de arena', 'cometa de papel', 'cronómetro', 'puño pequeño', 'estandarte', 'templo con la cola por mástil', 'inquisidor', 'dado cargado', 'búho con toga', 'red de pesca', 'virus de papel', 'tijeras de jardín', 'concha cerrada', 'podadora', 'serpiente que muda', 'chivo expiatorio', 'campanilla', 'jauría', 'gallo de la mañana', 'esclavo sonriente', 'honda de David', 'semilla al viento', 'francotirador de arroz', 'estrella de rock', 'aura de neón', 'tablero de cinco dimensiones', 'trueno', 'faro', 'bestia amaestrada', 'balanza', 'ministro de piedra', 'ojo por ojo', 'sombra larga', 'tecnosacerdote', 'arquitecto', 'gólem de arcilla', 'máquina de vapor', 'sala blanca', 'camaleón', 'traje formal', 'sabio loco', 'uróboros'];

// fx: efectos. h/v = habla/viral por meme; hlN/vlN = por familia N; hmN/vmN/omN = por modo N; olN = odio por familia.
const RELIQ = [
  { p: 1, n: 'La Gota de Disolvente', fx: { q: .04 }, l: 'Una gota y el consenso se vuelve sopa.' },
  { p: 2, n: 'El Acelerador', fx: { mult: .15, oPlus: 1 }, l: 'Pisa el fondo. Los frenos son para los moderados.' },
  { p: 3, n: 'El Vacío Coagulante', fx: { falta: 1, cool: 1 }, l: 'Desaparece un día: que la red pregunte por ti.' },
  { p: 4, n: 'La Cámara de Eco Primordial', fx: { vm1: 2 }, l: 'Lo que se repite dentro, afuera parece verdad.' },
  { p: 5, n: 'El Exoesqueleto Cognitivo', fx: { vCombo: 2, q: -.05 }, l: 'El mapa te queda mejor que el territorio.' },
  { p: 6, n: 'Tlön', fx: { censura: 1, vl4: 1 }, l: 'Quien nombra, domina. Quien renombra, esquiva.' },
  { p: 7, n: 'La Púrpura del Que No Pide Perdón', fx: { purpura: 1 }, l: 'Pedir perdón es firmar tu propia mortaja. Esta tela no se mancha.' },
  { p: 8, n: 'La Ficha Doblada', fx: { vm0: 3, oPlus: 1 }, l: 'Si te critican, dobla la apuesta. Si te vuelven a criticar, también.' },
  { p: 9, n: 'El Efecto Teflón', fx: { escudo: 1 }, l: 'El escándalo resbala. Una vez.' },
  { p: 10, n: 'El Lienzo del Mesías', fx: { hHome: 40 }, l: 'Borra la biografía; deja el barrio.' },
  { p: 11, n: 'El Egrégor', fx: { hHome: 60, vRule: -1 }, l: 'Mil voluntades en un solo avatar. Cuando ruge el jefe, tiembla.' },
  { p: 12, n: 'El Traje Gris', fx: { contra: 1 }, l: 'El contra-meme busca a alguien. No encuentra a nadie.' },
  { p: 13, n: 'La Corona de la Horda', fx: { vm2: 2, hm2: 20 }, l: 'Los seguidores pasan; los acólitos se quedan.' },
  { p: 14, n: 'La Feromona del Enjambre', fx: { vDist3: 3, mano: -1 }, l: 'Nadie manda y todos obedecen.' },
  { p: 15, n: 'La Taxonomía de la Horda', fx: { swap: 1 }, l: 'Creadores, trolls, fudders: cada uno a su trinchera.' },
  { p: 16, n: 'El Látigo de la Pureza', fx: { cool: 1 }, l: 'Un tibio menos, y el resto se calma solo.' },
  { p: 17, n: 'El Cuántomo', fx: { v: 1, mano: -2 }, l: 'Tres palabras explican el universo. Las demás sobran.' },
  { p: 18, n: 'La Honda Balística', fx: { vm3: 2, om3: 1 }, l: 'No se puede refutar un chiste.' },
  { p: 19, n: 'El Loro Sagrado', fx: { hPers: .5 }, l: 'Repítelo hasta que deje de significar y empiece a mandar.' },
  { p: 20, n: 'El Hechizo Lingüístico', fx: { vl4: 3, vl3: -2 }, l: 'La tesis doctoral contra el dibujito: gana el dibujito.' },
  { p: 21, n: 'El Mapa Nuevo', fx: { cadena: 1 }, l: 'Izquierda y derecha eran un mapa viejo. Dibuja otro.' },
  { p: 22, n: 'La Ventana de Overton', fx: { veto: 1 }, l: 'Propón una locura y lo tuyo parecerá sensato.' },
  { p: 23, n: 'El Paraguas Electoral', fx: { doble: 3, cool: -1 }, l: 'Nichos que no se hablan, bajo el mismo paraguas.' },
  { p: 24, n: 'El Bisturí Biológico', fx: { bronca: 1, om0: 1 }, l: 'Garrapata, tumor, vampiro: la metáfora corta solo hacia afuera.' },
  { p: 25, n: 'La Apoptosis', fx: { qBoss: .15 }, l: 'Las élites caen solas si les das tiempo y fotos.' },
  { p: 26, n: 'La Quimioterapia', fx: { q: .12, swap: -1 }, l: 'Duele porque cura. O eso dice el folleto.' },
  { p: 27, n: 'La Hoja en Blanco', fx: { sinDefecto: 1 }, l: 'Sin pasado no hay defecto que reprochar.' },
  { p: 28, n: 'La Coalición del Pánico', fx: { vRule: 2 }, l: 'Si todos se unen contra ti, es que tienen miedo.' },
  { p: 29, n: 'La Antifragilidad', fx: { vOdio: 3 }, l: 'Cada golpe que recibes es combustible.' },
  { p: 30, n: 'El Atractor Extraño', fx: { evento: 3 }, l: 'Di algo raro y todos los canales hablarán de ti.' },
  { p: 31, n: 'El Ábaco de la Cliodinámica', fx: { sims: 25, qElec: .05 }, l: 'El colapso tiene fecha. La calculaste tú.' },
  { p: 32, n: 'La Nostalgia Dorada', fx: { vl2: 3, vl5: -1 }, l: 'Todo pasado fue mejor, sobre todo el inventado.' },
  { p: 33, n: 'El Cronómetro del Caos', fx: { dorada: 1, vLeak: 2 }, l: 'Las bombas, los viernes a las seis.' },
  { p: 34, n: 'La Minoría Intolerante', fx: { hFirst: 60 }, l: 'Diez que no ceden mueven a mil que no opinan.' },
  { p: 35, n: 'El Estandarte de la Cruzada', fx: { vRule: 3, qBoss: -.1 }, l: 'Ya no es una elección: es una guerra santa.' },
  { p: 36, n: 'El Escudo Teológico', fx: { algoritmo: 1 }, l: 'Si los datos te contradicen, peor para los datos.' },
  { p: 37, n: 'El Índice de los Puros', fx: { mano: 1 }, l: 'Todos compiten por ser el más fiel. Tú eliges.' },
  { p: 38, n: 'La Fábrica de Dudas', fx: { vm3: 3, om3: -1 }, l: 'Nueve de cada diez dentistas no saben de qué hablan.' },
  { p: 39, n: 'El Búho Iconoclasta', fx: { ol2: 1, ol3: 1 }, l: 'El experto es un burócrata con diploma.' },
  { p: 40, n: 'La Antena Descentralizada', fx: { vl5: 2 }, l: 'Las entrevistas, al streamer. La prensa, que espere.' },
  { p: 41, n: 'La Plantilla Mutante', fx: { swap: 2, h: -10 }, l: 'Cambia la plantilla cada día: el filtro nunca te alcanza.' },
  { p: 42, n: 'Las Tijeras del Podador', fx: { cool: 1, om1: 1 }, l: 'Lo viejo se corta sin pena.' },
  { p: 43, n: 'El Memeplex Impermeable', fx: { veto: 1, hPers: .25 }, l: 'Para cada duda, el mismo sticker.' },
  { p: 44, n: 'La Poda Táctica', fx: { oMinus: 1, mano: -1 }, l: 'Corta la rama que pesa y el árbol respira.' },
  { p: 45, n: 'La Piel de Serpiente', fx: { reset: 2 }, l: 'Cambia de nombre y la red olvida lo de antes.' },
  { p: 46, n: 'La Cabeza del Ministro', fx: { escudo: 1, h: -10 }, l: 'A las dos de la mañana, alguien paga por todos.' },
  { p: 47, n: 'La Caja de Skinner', fx: { evento: 2, swap: 1, mano: -1 }, l: 'Un like al azar, y la infantería no duerme.' },
  { p: 48, n: 'La Tabla del Odio', fx: { vOdio: 2, cool: 1 }, l: 'Convierte la rabia en una tabla de posiciones.' },
  { p: 49, n: 'La Liturgia de las Seis', fx: { vLeak: 3, dorada: 1 }, l: 'Un escándalo pequeño cada día, a la misma hora.' },
  { p: 50, n: 'La Cadena Dorada', fx: { plays7: 1, oPlus: 1 }, l: 'Doce horas posteando gratis: eso es libertad.' },
  { p: 51, n: 'La Honda de David', fx: { mult: .1 }, l: 'Cien millones de presupuesto contra cinco minutos de inventiva.' },
  { p: 52, n: 'La Plantilla Vacía', fx: { vCombo: 1, vDist3: 1 }, l: 'Dale la plantilla y la horda hace el resto.' },
  { p: 53, n: 'El Francotirador Conceptual', fx: { hFirst: 40, v: 1, mano: -2 }, l: 'Tres segundos de bostezo anulan tres horas de discurso.' },
  { p: 54, n: 'El Estado de Gracia', fx: { vl0: 2, hl0: 20 }, l: 'Entra como estrella de rock, nunca como funcionario.' },
  { p: 55, n: 'El Aura', fx: { v: 1, q: -.06 }, l: 'Nadie lee el programa; todos llevan la gorra.' },
  { p: 56, n: 'El Tablero de Cinco Dimensiones', fx: { escudo: 1, sims: 10, q: -.04 }, l: 'El error fue a propósito. Todo era parte del plan.' },
  { p: 57, n: 'El Trueno Amigdalino', fx: { elec: .15, oPlus: 1 }, l: 'Las últimas semanas no se piensa: se teme.' },
  { p: 58, n: 'El Faro en la Tormenta', fx: { qElec: .1 }, l: 'O yo o el abismo. Y el abismo no se presenta.' },
  { p: 59, n: 'La Bestia Validada', fx: { vRule: 2, hm0: 20, oPlus: 1 }, l: 'Su pánico es tu mejor anuncio.' },
  { p: 60, n: 'La Partida Post-Victoria', fx: { qElec: .06, hPers: .25 }, l: 'Apaga el personaje y enciende la calculadora.' },
  { p: 61, n: 'El Equilibrio de Nash', fx: { adv: 1, q: -.04 }, l: 'Un gabinete donde traicionar no sale a cuenta.' },
  { p: 62, n: 'El Ojo por Ojo', fx: { oMinus: 1, swap: -1 }, l: 'Sin discursos: recorte o bono.' },
  { p: 63, n: 'La Sombra del Futuro', fx: { q: .06 }, l: 'El sacrificio de hoy es el paraíso de mañana. Siempre mañana.' },
  { p: 64, n: 'El Isomorfismo TechGnosis', fx: { sims: 20, vl3: 2, h: -15 }, l: 'El algoritmo lo predijo, así que es sagrado.' },
  { p: 65, n: 'El Plano del Arquitecto', fx: { mano: 1, swap: 1, q: -.05 }, l: 'Reforma el backend: ningún juez sabe leer código.' },
  { p: 66, n: 'El Gólem del Nombre', fx: { censura: 1, algoritmo: 1 }, l: 'Cambia el nombre del ministerio y cambia la noticia.' },
  { p: 67, n: 'La Máquina de Vapor', fx: { plays7: 1, q: -.08 }, l: 'El Estado es lento; la épica, rapidísima.' },
  { p: 68, n: 'La Sala Blanca', fx: { qBoss: .1, cool: 1, vRule: -1 }, l: 'Una zona donde las reglas viejas no aplican.' },
  { p: 69, n: 'El Camaleón Pragmático', fx: { contra: 1, bronca: 1 }, l: 'Tu enemigo histórico, ahora en tu gabinete.' },
  { p: 70, n: 'El Traje Formal', fx: { veto: 1, oPlus: 1, mult: .1 }, l: 'Firma la locura con corbata y parecerá normal.' },
  { p: 71, n: 'El Grimorio Seudónimo', fx: { purpura: 1, sinDefecto: 1, h: -10 }, l: 'Escríbelo bajo otro nombre para no creerte tu propio meme.' },
  { p: 72, n: 'El Uróboros', fx: { escudo: 1, reset: 2, q: .03 }, l: 'Todo orden envejece y cae ante un nuevo mago. Cobra y vete sonriendo.' },
].map(r => {
  const ar = RELIQ_ARCANOS.find(a => r.p >= a[0] && r.p <= a[1]);
  const ac = RELIQ_ACTOS.find(a => r.p >= a[0] && r.p <= a[1]);
  return {
    id: 'r' + String(r.p).padStart(2, '0'), ...r,
    hx: ['wukong', 'angel', 'demonio'][r.p % 3],
    arcano: ar[2], capitulo: ar[3], acto: ac[2],
    angel: RELIQ_ANGELES[r.p - 1], demonio: RELIQ_DEMONIOS[r.p - 1], wukong: RELIQ_WUKONG[r.p - 1],
  };
});

// Texto de cada efecto, en español y en inglés. Los valores salen de fx.
function relFx(r, en) {
  const L = typeof LIN !== 'undefined' ? LIN : ['Rostros', 'Anfibios', 'Fósiles', 'Armazones', 'Verbo', 'Señal'];
  const M = typeof MODO_ES !== 'undefined' ? MODO_ES : ['Golpe', 'Eco', 'Ejército', 'Bulo'];
  const s = x => (x > 0 ? '+' : '−') + Math.abs(x);
  const pc = x => Math.round(Math.abs(x) * 100) + ' %';
  const out = [];
  for (const [k, x] of Object.entries(r.fx)) {
    const fam = k.match(/^(h|v|o)l(\d)$/), mod = k.match(/^(h|v|o)m(\d)$/);
    if (fam || mod) {
      const [, t, i] = fam || mod, who = fam ? L[+i] : M[+i];
      out.push(t === 'h' ? (en ? `${who} memes ${s(x)} habla` : `${s(x)} habla a los memes ${who}`)
        : t === 'v' ? (en ? `${who} memes ${s(x)} viral` : `${s(x)} viral a los memes ${who}`)
        : (en ? (x > 0 ? `${who} memes burn ${x} less hate` : `${who} memes burn ${-x} more hate`) : (x > 0 ? `los memes ${who} queman ${x} de odio menos` : `los memes ${who} queman ${-x} de odio más`)));
      continue;
    }
    const T = {
      h: [`${s(x)} habla por meme`, `${s(x)} habla per meme`],
      v: [`${s(x)} viral por meme`, `${s(x)} viral per meme`],
      hHome: [`${s(x)} habla en el distrito de tu candidato`, `${s(x)} habla in your candidate's home district`],
      hFirst: [`el primer meme de cada mes ${s(x)} habla`, `the first meme each month ${s(x)} habla`],
      hPers: [`la memoria de la ciudad suma un ${pc(x)} más`, `the city's memory adds ${pc(x)} more`],
      vLeak: [`el leak da ${s(x)} viral más`, `the leak gives ${s(x)} more viral`],
      vRule: [`${s(x)} viral por meme en los meses del jefe (4, 8 y 12)`, `${s(x)} viral per meme in boss months (4, 8, 12)`],
      vCombo: [`${s(x)} viral por cada combo`, `${s(x)} viral per combo`],
      vDist3: [`${s(x)} viral si juegas en 3 distritos distintos`, `${s(x)} viral if you play 3 different districts`],
      vOdio: [`${s(x)} viral a los memes jugados en un distrito con 6 o más de odio`, `${s(x)} viral to memes played in a district with 6+ hate`],
      evento: [`el mes en que atiendes un ???, ${s(x)} viral por meme`, `in a month you answer a ???, ${s(x)} viral per meme`],
      cadena: [`los distritos vecinos dan +${1 + x} por par en vez de +1`, `neighbouring districts give +${1 + x} per pair instead of +1`],
      doble: [`dos memes en el mismo distrito dan ${s(2 + x)} en vez de +2`, `two memes in the same district give ${s(2 + x)} instead of +2`],
      oPlus: [`cada meme quema ${x} de odio más`, `every meme burns ${x} more hate`],
      oMinus: [`cada meme quema ${x} de odio menos`, `every meme burns ${x} less hate`],
      cool: [x > 0 ? `los distritos que no tocas se enfrían ${x} más por mes` : `los distritos que no tocas no se enfrían`, x > 0 ? `untouched districts cool down ${x} more per month` : `untouched districts don't cool down`],
      veto: [`el veto llega en ${12 + x} en vez de 12`, `the veto comes at ${12 + x} instead of 12`],
      escudo: [`una vez por partida, un veto no te para: el odio de ese distrito vuelve a 9`, `once per run a veto doesn't stop you: that district's hate goes back to 9`],
      reset: [`al empezar los meses 4 y 8, el odio de toda la ciudad baja ${x}`, `at the start of months 4 and 8, hate drops ${x} everywhere`],
      bronca: [`la regla del Desaforado no duplica tu odio`, `the Desaforado's rule doesn't double your hate`],
      q: [x > 0 ? `cuotas ${pc(x)} más bajas` : `cuotas ${pc(x)} más altas`, x > 0 ? `quotas ${pc(x)} lower` : `quotas ${pc(x)} higher`],
      qBoss: [x > 0 ? `cuotas de los meses 4 y 8 ${pc(x)} más bajas` : `cuotas de los meses 4 y 8 ${pc(x)} más altas`, x > 0 ? `month 4 and 8 quotas ${pc(x)} lower` : `month 4 and 8 quotas ${pc(x)} higher`],
      qElec: [`la cuota secreta de las elecciones ${pc(x)} más baja`, `the secret election quota ${pc(x)} lower`],
      swap: [x > 0 ? `${s(x)} cambio de mano por mes` : `${-x} cambio de mano menos por mes`, x > 0 ? `${s(x)} hand redraw per month` : `${-x} fewer hand redraw per month`],
      mano: [`${s(x)} carta en la mano`, `${s(x)} card in hand`],
      plays7: [`desde el mes 7, ${s(x)} meme por mes`, `from month 7, ${s(x)} meme per month`],
      adv: [`empiezas con un asesor al azar`, `you start with a random advisor`],
      censura: [`la familia censurada por el Profeta vale la mitad de habla en vez de 0`, `the family the Prophet censors keeps half its habla instead of 0`],
      algoritmo: [`El Algoritmo del Tecnócrata no te esconde los números ni te quita viral`, `the Technocrat's Algorithm neither hides your numbers nor cuts your viral`],
      contra: [`el contra-meme del rival no te afecta`, `the rival's counter-meme doesn't affect you`],
      purpura: [`pedir perdón no te anula la victoria`, `apologising doesn't void your win`],
      sinDefecto: [`el defecto de tu candidato no cuenta`, `your candidate's flaw doesn't count`],
      mult: [`impacto ×${(1 + x).toLocaleString('es-ES')}`, `impact ×${1 + x}`],
      elec: [`impacto ×${(1 + x).toLocaleString('es-ES')} en las elecciones (mes 12)`, `impact ×${1 + x} in the election (month 12)`],
      sims: [`${s(x)} simulaciones por mes`, `${s(x)} simulations per month`],
      falta: [`liga: un día sin jugar por semana no te resta ELO`, `league: one missed day per week doesn't cost ELO`],
      dorada: [`liga: tu hora dorada empieza una hora antes`, `league: your golden hour starts one hour earlier`],
    }[k];
    out.push(T ? T[en ? 1 : 0] : k);
  }
  return out.join(en ? '; ' : '; ');
}
const RELIQ_HX = { angel: ['Ángel', 'Angel', 'orden: calcula y ordena'], demonio: ['Demonio', 'Demon', 'sombra: mucho poder, con precio'], wukong: ['Wukong', 'Wukong', 'evasión: esquiva y se disfraza'] };
function relInfo(r) {
  return { id: r.id, pagina: r.p, nombre: r.n, helice: RELIQ_HX[r.hx][0], efecto: relFx(r), effect: relFx(r, true), lore: r.l, arcano: r.arcano, capitulo: r.capitulo, acto: r.acto, angel: r.angel, demonio: r.demonio, wukong: `Transformación ${r.p}: ${r.wukong}` };
}
if (typeof module !== 'undefined') module.exports = { RELIQ, relFx, relInfo, RELIQ_HX };
