/* Corruptópolis · paquete de contenido es-AR (rioplatense · voseo)
 * Ciudad, distritos, memes, asesores, candidatos, jefes, eventos y titulares.
 * Las cartas son las mismas que en el resto de paquetes (mismo id, familia, números y modo):
 * cambian el nombre, el pie, el dibujo y el lore. Las pruebas (tests/paquetes.test.mjs)
 * comprueban que la mecánica y el largo de cada lista coinciden con el hispano, así el reto
 * diario sale igual en cualquier país.
 * El motor (index.html) no contiene texto de lore: lo lee de aquí.
 */
const PACK={id:'es-AR',pais:'AR',idioma:'es-AR',nombre:'Argentina',ciudad:'Corruptópolis',lore:'ARG',rio:'RÍO DE LA PLATITA',local:'rioplatense'};

const D=[
 {n:'Puerto',r:'económico',lm:'Dársena Madera · Torres del Dique',key:'q'},
 {n:'Cabildo',r:'político',lm:'Plaza de Junio · Casa Naranja',key:'w'},
 {n:'Iglesia',r:'religioso',lm:'Catedral del Obelisco · Basílica de Luján Chico',key:'e'},
 {n:'Polideportivo',r:'cultural',lm:'Estadio La Bombonería · La Popular',key:'a'},
 {n:'Universidad',r:'científico',lm:'Ciudad Universitaria del Río de la Platita',key:'s'},
 {n:'Marina',r:'militar',lm:'Edificio Lealtad · Cuartel de Palermo Chico',key:'d'}
];

const ADJ=[[1,5,3],[0,2,3,4,5],[1,3,4],[1,0,2],[1,2,5],[1,4,0]];

const POLY=[
 [[628,205],[850,225],[856,440],[632,422]],
 [[336,214],[592,200],[612,392],[322,408]],
 [[40,190],[232,160],[318,210],[302,420],[62,432]],
 [[310,432],[620,436],[652,582],[280,586]],
 [[250,30],[562,20],[582,172],[330,198],[240,150]],
 [[592,20],[842,30],[852,210],[604,190]]
];

const LIN=['Rostros','Anfibios','Fósiles','Armazones','Verbo','Señal'];

const PUEBLO=['troll','clon','fudders','jannies','memeros','bots'];

const MODO_ES=['Golpe','Eco','Ejército','Trucho'];

const MODO_D=['Un golpe solo y fuerte. Les pega bien a los trolls.','Repetir hasta saturar. Rinde con clones, memeros y bots; +1 viral si ya jugaste en ese distrito este mes.','Un ejército de cuentas truchas que simula apoyo. A los bots les encanta. Quema +1 de odio.','Trucho: montaje o deepfake. Prende con fudders y trolls. +1 viral, quema +2 de odio.'];

const POOL=[
 ['npc','Cara Gris NPC',0,4,4,2,'global',1,'La masa que repite lo que dijo la tele.'],
 ['torero','¡GENIO!',0,5,4,3,'rioplatense',1,'Aplaude todo lo que hace su ídolo. Todo es genialidad.'],
 ['mandibula','Mandíbula de Piedra',0,4,4,2,'global',0,'Asiente. Cierra el debate.'],
 ['senalador','Llorón Señalador',0,4,3,3,'global',0,'«¡Mirá lo que dijo en 2014!»'],
 ['doomer','Doomer de Balcón',0,3,4,1,'global',1,'La ciudad se cae y él fuma.'],
 ['bota','Caricatura de Bota',0,6,3,5,'global',0,'Orden, ya. Mano dura para los otros.'],
 ['cunao','El Tío del Grupo de Familia',0,4,5,2,'rioplatense',1,'Sabe de todo. Te lo explica en Navidad.'],
 ['aplauso','Cacerolazo de las Nueve',0,4,5,1,'rioplatense',1,'Todo el barrio en el balcón. Nadie sabe contra quién.'],
 ['portero','Arquero con Mate',0,5,4,2,'rioplatense',0,'El rival no patea al arco. Vos, mate.'],
 ['jubilado','Jubilado Mirando la Obra',0,4,5,1,'rioplatense',1,'Controla la ciudad desde el vallado.'],
 ['perrochill','Perro Tranqui del Conurbano',0,4,5,1,'rioplatense',1,'Sonríe mientras arde el Cabildo. Paz total.'],
 ['rana-engreida','Rana Engreída',1,5,4,3,'global',1,'Victoria silenciosa.'],
 ['rana-payaso','Rana Payaso',1,5,3,4,'global',3,'Te reíste, ahora gobierna.'],
 ['rana-copium','Rana Copium',1,4,4,2,'global',1,'Derrota más negación.'],
 ['rana-rey','Rana Coronada',1,5,4,4,'global',2,'Coronación memética.'],
 ['rana-triste','Rana Triste',1,3,4,1,'global',1,'El leak que duele.'],
 ['rana-arma','Rana Armada',1,6,2,5,'global',0,'La Marina sonríe. Cuidado.'],
 ['rana-vermu','Rana con Mate',1,4,5,1,'rioplatense',1,'Sin apuro. Domingo, bizcochitos y debate.'],
 ['troll','Cara de Troll',2,4,3,3,'global',0,'¿Problem?'],
 ['desafio','Desafío Aceptado',2,3,3,1,'global',0,'Aceptar el dilema.'],
 ['yuno','Y U NO, Cabildo',2,4,3,2,'global',0,'Exigencia en mayúsculas.'],
 ['scumbag','Concejal Scumbag',2,5,4,3,'global',2,'Promete un hospital, inaugura una rotonda.'],
 ['mesa','Mesa Volcada',2,3,2,2,'global',0,'Furia institucional.'],
 ['ecce','El Prócer Restaurado',2,5,5,2,'rioplatense',1,'La restauración que se hizo más famosa que el prócer.'],
 ['votante','Votante Solitario',2,3,4,1,'global',0,'Fue a votar. Nadie más.'],
 ['cuantocabron','Viñeta de Bronca',2,4,4,2,'rioplatense',0,'Rage comic de 2010 que todavía se reenvía.'],
 ['relaxing','Very Nice, Very Cheap',2,5,4,2,'rioplatense',1,'Inglés de academia vendiendo la ciudad en dólares.'],
 ['cuadrante','Cuadrante 2×2',3,5,5,2,'global',1,'Todo cabe en cuatro casillas.'],
 ['midwit','Campana Midwit',3,5,4,3,'global',0,'Los extremos coinciden.'],
 ['iceberg','Iceberg de la Casta',3,4,5,2,'rioplatense',1,'Cuanto más abajo, más ñoquis.'],
 ['cerebro','Cerebro en Expansión',3,4,4,1,'global',1,'Escalada de opiniones.'],
 ['dospaneles','Dos Paneles: No / Sí',3,4,4,1,'global',0,'A contra B.'],
 ['cambiame','Cambiame la Opinión',3,5,4,3,'global',0,'Tesis en cartel.'],
 ['alineamiento','Tabla de Alineamientos',3,5,5,2,'rioplatense',1,'Nueve casilleros, nueve traidores.'],
 ['taifas','Mapa de los Gobernadores',3,5,4,3,'rioplatense',0,'Veinticuatro caudillos peleando la misma coparticipación.'],
 ['cis','Encuesta Trucha',3,4,4,2,'rioplatense',2,'Siempre gana el que paga la encuesta.'],
 ['tortilla','Empanada: ¿Frita o al Horno?',3,5,5,1,'rioplatense',1,'La única grieta que une al país.'],
 ['zulo','Monoambiente en Dólares',3,5,4,3,'rioplatense',1,'18 m², luminoso, 500 dólares por mes. Ideal parejas.'],
 ['portada','Tapa de Revista de Chimentos',3,5,4,3,'rioplatense',0,'«Al límite: no puedo más». Sirve para cualquier ministro.'],
 ['casta','La Casta',4,6,5,4,'rioplatense',0,'Epíteto total. Sirve para cualquiera que no seas vos.'],
 ['sobre','El Sobre',4,4,3,2,'rioplatense',2,'Plata en efectivo. Sin factura.'],
 ['enchufado','Ñoqui de Planta',4,4,4,2,'rioplatense',1,'Cobra a fin de mes. Nadie lo vio nunca en la oficina.'],
 ['dosespanas','La Grieta Eterna',4,5,5,4,'rioplatense',1,'Siempre nosotros contra ellos. Desde hace setenta años.'],
 ['norepresentan','Que Se Vayan Todos',4,6,5,4,'rioplatense',0,'La plaza llena de 2001 todavía resuena.'],
 ['fruta','Andá a Cantarle a Gardel',4,5,4,4,'rioplatense',0,'Insulto con elegancia. Ya se vende en remeras.'],
 ['frankenstein','Alianza Frankenstein',4,5,4,3,'rioplatense',1,'Piezas cosidas que siguen andando.'],
 ['okupa','¡Usurpación en el Barrio!',4,5,3,4,'rioplatense',2,'Tu casa, en el noticiero del mediodía.'],
 ['vecino','La Pesada Herencia',4,4,5,1,'rioplatense',1,'La culpa siempre es del anterior. Fin de la conferencia.'],
 ['cincocomido','Se Corta, No Te Escucho',4,4,3,2,'rioplatense',1,'Excusa universal para no contestar en conferencia.'],
 ['paratrato','El Fallido del Recinto',4,5,3,3,'rioplatense',0,'El lapsus que dijo la verdad en el Senado.'],
 ['seisadjetivos','Los Seis Adjetivos',4,6,3,5,'rioplatense',0,'Chanta, mentiroso, inútil… Leídos de corrido en la sesión.'],
 ['audio','Audio Filtrado',5,6,3,6,'global',3,'Siete minutos. Nadie sabe quién habla.'],
 ['debatefake','Deepfake del Debate a Cinco',5,7,2,6,'global',3,'El rival dijo lo que no dijo.'],
 ['phonk','Edit con Phonk',5,5,3,2,'global',1,'Cámara lenta, bajo saturado.'],
 ['poster','Póster IA Barroco',5,4,4,2,'global',2,'Propaganda que brilla.'],
 ['vineboom','Golpe Sonoro',5,3,2,1,'global',0,'Remate instantáneo.'],
 ['stream','Vivo del Concejal',5,5,3,2,'global',1,'Lo vieron cuatro. Una es la madre.'],
 ['andorra','Me Voy a Uruguayita',5,5,3,3,'rioplatense',1,'Video de despedida con lágrimas fiscales.'],
 ['velada','La Pelea de Streamers',5,6,3,2,'rioplatense',0,'Boxeo entre influencers. Rating de final del Mundial.'],
 ['crucero','El Micro al Acto',5,5,4,3,'rioplatense',0,'Choripán, micro y presentismo. Nadie sabe de quién es el acto.'],
 ['mapache','El Carpincho del Country',5,5,4,2,'rioplatense',1,'Se metió en el country y nadie lo puede echar.'],
 ['pitillo','El Puchito del Exministro',5,6,3,5,'rioplatense',2,'Una pitada en plena conferencia. Causa abierta.'],
 ['yate','Influencer en Yate',5,4,4,4,'rioplatense',2,'Lujo en alta mar mientras la Dársena no llega a fin de mes.'],
 ['shurmano','El Posteador del Foro',0,4,4,2,'rioplatense',1,'Deja diez puntos y un «+1 reco». No aporta.'],
 ['linkedin','Emprendedor de LinkedIn',0,4,4,2,'rioplatense',2,'Siempre en modo crecimiento. Foto en el gimnasio.'],
 ['opositor','El Estudiante Crónico',0,3,6,1,'rioplatense',1,'Le faltan dos finales desde 2019. Resaltador flúo.'],
 ['taxista','Taxista Opinólogo',0,5,4,3,'rioplatense',0,'«Esto con mano dura se arreglaba en dos días».'],
 ['cayetano','El Cheto del Country',0,5,4,3,'rioplatense',0,'Mocasines, quinta en el campo y bandera en el perfil.'],
 ['mileurista','El Treintañero en Pesos',0,4,5,1,'rioplatense',1,'Dos laburos y vive en su cuarto de la infancia. Con póster.'],
 ['ninot','El Muñeco de Año Nuevo',0,5,5,2,'rioplatense',1,'Cartón con tu cara. Se quema a las doce.'],
 ['rana-oposita','Rana Rindiendo Final',1,4,6,1,'rioplatense',1,'Bolilla 7 de 12. Quedan 5.'],
 ['rana-uvas','Rana Atragantada',1,4,4,2,'rioplatense',1,'Iba por el turrón y ya era Año Nuevo.'],
 ['pole','Primero en el Post',2,4,3,2,'rioplatense',0,'Primero en comentar. No aporta nada. +10.'],
 ['cadenacorreo','Cadena de Mail',2,4,5,2,'rioplatense',1,'«Reenviá a diez personas o te visita un muerto».'],
 ['nick','Nick de MSN con Corazones',2,3,5,1,'rioplatense',1,'xX_eL_kAbIlDo_Xx ♥ estado: ausente.'],
 ['var','El VAR Eterno',3,5,4,3,'rioplatense',0,'Revisión de seis minutos para no decidir nada.'],
 ['sixtina','El Relevo Sixtino',3,5,5,1,'global',1,'Un dedo viejo y uno joven. Pasa el testigo.'],
 ['pasillo','Pieza en un PH',3,5,4,3,'rioplatense',1,'Sin ventana, con onda, expensas aparte.'],
 ['aceite','El Asado de Inversión',3,4,4,2,'rioplatense',1,'Antes comprabas asado. Ahora es un activo.'],
 ['citaprevia','Turno Online en Tres Meses',3,4,5,2,'rioplatense',0,'Para sacar turno, sacá antes un turno.'],
 ['liadoparda','Me Mandé una Macana',4,5,4,2,'rioplatense',0,'Confesión universal antes de la catástrofe.'],
 ['sabencomo','¿Pa Qué Me Invitan?',4,5,4,3,'rioplatense',0,'«Si saben cómo me pongo…». La verdad del que toma.'],
 ['pocodeporfavor','¡Un Poco de Seriedad!',4,4,5,1,'rioplatense',1,'Pedir calma desde el palier mientras se incendia el edificio.'],
 ['milibro','Vine a Hablar de Mi Libro',4,5,4,2,'rioplatense',0,'Evasión de manual. Sirve para cualquier pregunta.'],
 ['hastaaqui','Vamos a una Pausa',4,4,4,1,'rioplatense',1,'Fin de las preguntas. Volvemos después de los comerciales.'],
 ['asindeclaro','…Y Punto',4,4,4,2,'rioplatense',0,'Cierre de debate por contundencia, no por razón.'],
 ['dato','Dato Mata Relato',4,5,3,3,'rioplatense',0,'Preparación del golpe. El dato es lo de menos.'],
 ['fijodisc','Monotributista de por Vida',4,4,4,2,'rioplatense',2,'Le factura al mismo jefe hace diez años. Cuenta como emprendedor.'],
 ['aura','+1000 de Aura',4,4,3,2,'global',1,'Sube el aura. Baja el sentido.'],
 ['risitas','El de la Risa Floja',5,5,4,2,'global',1,'Cuenta cómo lo estafaron y no puede parar de reírse.'],
 ['hastaluego','¡Me Voy del Programa!',5,5,4,3,'rioplatense',0,'Portazo en el estudio. Despedida de Estado.'],
 ['campanadas','El Vestido de la Gala',5,5,3,2,'rioplatense',1,'El país entero opinando de un vestido en la entrega de premios.'],
 ['batamanta','Solución de Televentas',5,4,4,2,'rioplatense',2,'¿Frío? ¿Inflación? ¿Corrupción? Llame ya.'],
 ['filtros','Misa con Filtros',5,5,4,3,'global',1,'El cura no sabía que tenía orejas de gato.'],
 ['popceleste','Hermanas del Cuarteto Celestial',5,4,5,1,'rioplatense',1,'Teclado, coro y fe. Diez millones de vistas.'],
 ['pimpam','¡OAAA!',5,5,3,3,'rioplatense',0,'Grito de festejo viral. Sirve para cualquier cosa.'],
 ['abuelatoper','La Abuela del Tupper',0,5,6,1,'rioplatense',1,'«¿Comiste?». Milanesas para toda la semana.'],
 ['funcionario','Ventanilla a las 12:58',0,4,5,2,'rioplatense',0,'Abierto de 8 a 13. Son las 12:58. Ya no.'],
 ['guiri','El Gringo en Ojotas con Medias',0,5,4,2,'rioplatense',1,'Choripán a las once de la mañana y la espalda colorada.'],
 ['portera','La Encargada del Edificio',0,4,5,2,'rioplatense',1,'Sabe quién entra, quién sale y con quién.'],
 ['siesta','Siesta en el Debate',0,4,5,1,'rioplatense',1,'Debate a cinco en vivo. Él, en el sillón, con la frazada.'],
 ['rana-toalla','Rana en la Costa',1,4,5,2,'rioplatense',1,'Siete de la mañana. Sombrilla clavada en primera fila.'],
 ['rana-sanfermin','Rana Hincha',1,5,3,2,'rioplatense',0,'Corre detrás de la caravana sin saber adónde va.'],
 ['spaindifferent','El Granero del Mundo',2,5,5,1,'rioplatense',1,'Lámina escolar de los años cuarenta. Sigue en el pizarrón.'],
 ['teletexto','La Placa de Último Momento',2,3,6,1,'rioplatense',1,'Fondo rojo, letras blancas y la sirena de fondo.'],
 ['politono','Cumbia en el Bondi',2,4,3,2,'rioplatense',0,'Todo el colectivo escuchando la misma cumbia. Sin auriculares.'],
 ['notavecinos','Cartel en el Ascensor',3,5,5,2,'rioplatense',0,'«Al del 3°B». Con cinta, mayúsculas y rencor.'],
 ['comunidad','Grupo del Consorcio',3,5,5,3,'rioplatense',1,'Asamblea extraordinaria por una bici en el palier.'],
 ['menu','Menú Ejecutivo',3,5,5,1,'rioplatense',1,'Plato, bebida y postre o café. Panera incluida.'],
 ['cartelfiestas','Cartel de la Fiesta Nacional',3,5,4,1,'rioplatense',1,'Banda, choripán y acto. En ese orden.'],
 ['mapatiempo','Mapa del Calor en Enero',3,5,4,2,'rioplatense',0,'Todo el país en rojo. Cuarenta y cinco de térmica.'],
 ['facturaluz','La Boleta de la Luz',3,4,4,3,'rioplatense',2,'Cargo fijo, impuestos y un total que duele.'],
 ['cerradoagosto','Cerrado por Vacaciones',3,4,5,1,'rioplatense',1,'La persiana baja hasta marzo. La ciudad, vacía.'],
 ['vuelvamanana','Venga Mañana con Fotocopia',4,5,6,2,'rioplatense',1,'Escrito en un expediente de 1983. Sigue vigente.'],
 ['esloquehay','Es lo Que Hay',4,4,5,1,'rioplatense',1,'Resignación nacional. Encogés los hombros y seguís.'],
 ['lobo','¡Se Viene el Estallido!',4,5,4,3,'rioplatense',2,'Campaña del miedo. Cada dos años, el mismo estallido.'],
 ['ojocuidao','Ojo al Piojo',4,4,4,2,'rioplatense',0,'Aviso universal. Vale para todo y no explica nada.'],
 ['culpagobierno','¿Llueve? Culpa del Gobierno',4,5,5,3,'rioplatense',1,'Funciona con cualquier gobierno y cualquier lluvia.'],
 ['bombogordo','El Gordo de Navidad',5,5,4,1,'rioplatense',1,'Bolillas, cantos y «salud, que es lo que importa».'],
 ['cabalgata','Caramelos del Corso',5,4,4,2,'rioplatense',0,'Caramelos y espuma a noventa kilómetros por hora.'],
 ['tertulia','Panel de Cuatro Ventanitas',5,5,3,4,'rioplatense',3,'Cuatro gritando a la vez. Zócalo: «¿Es esto una dictadura?».'],
 ['castells','La Popular',0,5,5,2,'rioplatense',1,'Diez mil saltando para que uno levante la mano.'],
 ['chirigota','La Murga del Barrio',0,6,4,3,'rioplatense',0,'Disfrazados de concejales, cantándole las cuarenta al Cabildo.'],
 ['sidra','Cebando Mate',0,4,5,1,'rioplatense',1,'La pava a ochenta grados y ni una gota afuera.'],
 ['piedra','Levantar el País',0,5,4,2,'rioplatense',0,'Cien kilos al hombro. Como levantar el país.'],
 ['guagua','Esperando el Bondi',0,4,5,1,'rioplatense',1,'«Ya viene». Lleva viniendo desde 2029.'],
 ['cola','La Fila del Turno',0,4,6,2,'rioplatense',1,'Número 347. Van por el 12.'],
 ['patinete','Monopatín por la Vereda',0,4,4,3,'rioplatense',0,'Veinticinco por hora entre las señoras de la feria.'],
 ['rana-terraza','Rana en la Vereda del Bar',1,4,5,1,'rioplatense',1,'Un fernet y una picada. La revolución, mañana.'],
 ['rana-flamenca','Rana en la Peña',1,5,4,2,'rioplatense',1,'Bombo, empanadas y una mesa que no es la suya.'],
 ['elefante','El Elefante del Senado',1,4,6,2,'rioplatense',1,'Cementerio de elefantes. Banca vitalicia y siesta.'],
 ['cabra','El Caballo del Desfile',1,5,4,3,'rioplatense',0,'Desfila mejor que todo el Estado Mayor.'],
 ['fotolog','El Flogger',2,3,5,1,'rioplatense',1,'Flequillo, foto desde arriba y «firmame, porfa».'],
 ['sms','Mensajito de Texto',2,3,4,1,'rioplatense',0,'«TQM. LLAMAME». Ciento sesenta caracteres de política.'],
 ['feria','El Quincho VIP',3,5,4,3,'rioplatense',1,'Guirnaldas, fernet y un patovica que pide la lista.'],
 ['queimada','La Caña con Ruda',3,4,5,1,'rioplatense',1,'Primero de agosto: contra la mala suerte y los concejales.'],
 ['paellachorizo','Asado con Kétchup',3,5,4,4,'rioplatense',0,'Crimen culinario. Indignación nacional.'],
 ['chiringuito','El Parador de la Costa',3,5,4,2,'rioplatense',1,'Choclo, sombrilla y un licuado a doce lucas.'],
 ['bar','El Bar con la Tele Prendida',3,5,5,2,'rioplatense',1,'Servilletas en el piso, maní gratis y el fútbol a todo volumen.'],
 ['cordon','Cordón Sanitario',3,5,4,3,'rioplatense',2,'Precinto alrededor de un partido. Dura hasta la próxima alianza.'],
 ['depende','¿Sube o Baja? Depende',4,5,5,1,'rioplatense',1,'Respuesta en la escalera mecánica. Ni sí ni no, sino todo lo contrario.'],
 ['sorpasso','El Batacazo',4,5,3,2,'rioplatense',0,'Ganar desde el tercer puesto en las encuestas.'],
 ['lawfare','Lawfare',4,5,3,4,'rioplatense',2,'Palabra en inglés para decir «me imputó un juez».'],
 ['mocion','Juicio Político',4,5,3,3,'rioplatense',0,'El quinto pedido del año. Esta vez sí, dicen.'],
 ['tomatina','La Guerra de Bombuchas',5,6,3,2,'rioplatense',0,'Veinte mil vecinos y cien mil bombuchas en carnaval.'],
 ['mercadillo','La Feria del Domingo',5,5,4,2,'rioplatense',1,'«¡A mil, a mil! ¡Me lo sacan de las manos!».'],
 ['plasma','La Cadena Nacional',5,5,3,4,'rioplatense',2,'Discurso en todos los canales. Sin preguntas.']
];

const EVO=[
 {a:'npc',b:'vineboom',c:['granja','Granja de NPC',0,8,6,1,'global',2,'Mil caras grises repitiendo tu golpe.']},
 {a:'cuadrante',b:'midwit',c:['plancha','La Plancha 9×9',3,9,6,2,'global',1,'Ochenta y un arquetipos. Todos te votan.']},
 {a:'torero',b:'casta',c:['torerocasta','¡GENIO! a la Casta',4,10,5,3,'rioplatense',0,'El aplauso se dio vuelta.']},
 {a:'aplauso',b:'casta',c:['torerocasta','¡GENIO! a la Casta',4,10,5,3,'rioplatense',0,'El aplauso se dio vuelta.']},
 {a:'rana-payaso',b:'audio',c:['mundopayaso','Mundo Payaso',5,11,4,4,'global',3,'Te reíste. Ahora gobernamos.']},
 {a:'doomer',b:'rana-triste',c:['bloomer','El Bloomer',0,7,8,0,'global',1,'Amaneció. La ciudad tiene arreglo.']},
 {a:'scumbag',b:'iceberg',c:['expediente','La Causa',2,9,5,2,'rioplatense',0,'Cuanto más abajo, más nombres. La causa duerme en un cajón.']},
 {a:'cunao',b:'senalador',c:['cadena','Cadena de Audios del Tío',0,9,6,3,'rioplatense',2,'Llegó a todos los grupos antes del asado.']},
 {a:'tortilla',b:'dosespanas',c:['tercera','La Avenida del Medio',3,11,6,2,'rioplatense',1,'Ni frita ni al horno: con lo que haya.']},
 {a:'sobre',b:'enchufado',c:['cajab','La Contabilidad en Negro',4,10,5,4,'rioplatense',2,'Un cuaderno que lo explicaba todo.']},
 {a:'pitillo',b:'portada',c:['exclusiva','La Tapa del Puchito',3,11,5,4,'rioplatense',2,'Tapa, causa y pitada. Ocho días en el kiosco.']},
 {a:'mapache',b:'perrochill',c:['zoologico','El Zoológico Electoral',5,10,6,1,'rioplatense',1,'Un carpincho y un perro bailando sobre las ruinas. Lo más visto del año.']},
 {a:'pole',b:'shurmano',c:['hilomitico','El Post Épico',2,10,6,2,'rioplatense',1,'Cuarenta páginas, capturas y un ladrillo. Queda archivado para siempre.']},
 {a:'opositor',b:'fijodisc',c:['plaza','Pasó a Planta',0,11,8,1,'rioplatense',1,'Pasó a planta permanente. Nadie lo puede creer. Él tampoco.']},
 {a:'hastaluego',b:'portada',c:['telebasura','El Escándalo de la Tarde',5,11,4,4,'rioplatense',3,'Estudio, portazo y tapa. El país no habla de otra cosa.']},
 {a:'cunao',b:'linkedin',c:['cunaocoach','El Tío Coach',0,10,5,3,'rioplatense',2,'Ahora cobra por los consejos que antes daba gratis.']},
 {a:'menu',b:'vuelvamanana',c:['programa','La Plataforma Electoral',3,11,6,2,'rioplatense',1,'Entrada: promesas. Principal: más promesas. El postre no entra.']},
 {a:'guiri',b:'zulo',c:['pisoturistico','Temporario Exprés',3,10,5,4,'rioplatense',2,'Ayer era tu casa. Hoy se alquila por noche y en dólares.']},
 {a:'abuelatoper',b:'cunao',c:['domingo','El Asado del Domingo',0,10,7,2,'rioplatense',1,'Asado, cuatro horas de sobremesa y la política en el postre.']},
 {a:'plasma',b:'milibro',c:['ruedaperfecta','La Conferencia Perfecta',5,11,5,4,'rioplatense',2,'Por videollamada, sin preguntas y hablando de su libro.']},
 {a:'mocion',b:'sorpasso',c:['vuelco','El Vuelco',4,11,5,3,'rioplatense',0,'Juicio político, batacazo y ballotage en el mismo mes.']}
];

const ADV=[
 {id:'trolls',n:'Granja de Trolls',ab:'GT',d:'+2 viral por meme jugado en un distrito con 20% o más de trolls.'},
 {id:'pauta',n:'Dueño de la Pauta',ab:'DP',d:'+1 viral permanente por cada mes que lo tengas.'},
 {id:'cm',n:'Community Manager Quemado',ab:'CM',d:'Viral ×1,5. Cada meme quema +1 de odio.'},
 {id:'encuesta',n:'Encuestador Trucho',ab:'ET',d:'Las cuotas bajan un 15%.'},
 {id:'noqui',n:'Ñoqui Infiltrado',ab:'ÑI',d:'Podés jugar 4 memes por mes en vez de 3.'},
 {id:'abogado',n:'Abogado de Medios',ab:'AM',d:'Cada meme quema 1 de odio menos.'},
 {id:'primo',n:'El Primo en la Facultad',ab:'PF',d:'Armazones +3 viral.'},
 {id:'barra',n:'Barrabrava',ab:'BB',d:'Los memes en el Polideportivo hacen el doble de habla.'},
 {id:'cura',n:'Cura Influencer',ab:'CI',d:'En la Iglesia ningún linaje encaja mal: el encaje negativo cuenta como 0.'},
 {id:'bot',n:'Bot de Medianoche',ab:'BM',d:'Los memes pegados en la ciudad suman el doble de habla.'},
 {id:'data',n:'Científico de Datos',ab:'CD',d:'Viral ×2 si jugás 3 memes en 3 distritos distintos.'},
 {id:'editor',n:'Editor de Deepfakes',ab:'ED',d:'Los memes truchos suman +4 viral.'},
 {id:'puntero',n:'Puntero del Barrio',ab:'PB',d:'+40 habla a cada meme jugado en el distrito del leak.'},
 {id:'vocero',n:'Vocero Repetidor',ab:'VR',d:'Memes eco: +1 viral por cada meme ya pegado en ese distrito.'},
 {id:'tiktoker',n:'Tiktoker de 19 Años',ab:'TT',d:'Los memes con Resonancia 3 o menos suman +30 habla.'},
 {id:'periodista',n:'Periodista Ensobrado',ab:'PE',d:'El leak da +6 viral en vez de +3.'},
 {id:'abuela',n:'Abuela del Grupo de WhatsApp',ab:'AW',d:'Los memes eco se quedan pegados un mes más.'}
];

const TRAITS=[
 {id:'carisma',t:'Carismático',d:'+1 viral por meme'},
 {id:'calle',t:'De la calle',d:'+20 habla en memes rioplatenses'},
 {id:'nativo',t:'Habla como pibe de TikTok',d:'Señal +2 viral'},
 {id:'orador',t:'Orador de acto',d:'Verbo +2 viral'},
 {id:'academico',t:'Doctor (con tesis de verdad)',d:'Armazones +2 viral'},
 {id:'millonario',t:'Hijo de estanciero',d:'Empieza con un asesor'},
 {id:'militante',t:'Militante incansable',d:'Cambiá la mano 2 veces por mes'},
 {id:'meme',t:'Meme viviente',d:'Rostros +2 viral'}
];

const FLAWS=[
 {id:'pasado',t:'Pasado oscuro',d:'Empieza con 4 de odio en una facción'},
 {id:'aburrido',t:'Un plomo',d:'−10 habla por meme'},
 {id:'bocon',t:'Bocón',d:'+1 odio por meme en el Cabildo'},
 {id:'sincalle',t:'Nunca pisó una cancha',d:'Polideportivo −1 viral'},
 {id:'alergico',t:'Alérgico a lo trucho',d:'Los truchos queman +2 de odio'},
 {id:'lento',t:'Lento de reflejos',d:'Los memes duran un mes menos pegados'}
];

const FIRST=['Rodolfo','Mirta','Facundo','Graciela','Lisandro','Nahuel','Romina','Ezequiel','Valeria','Horacio','Celeste','Tobías','Lucrecia','Agustín','Brenda','Ramiro','Soledad','Iván','Norma','Matías','Yanina','Cacho','Milagros','Thiago'];

const LAST=['Pereyra Lunghi','Ocampo','Zabaleta','Ferrán','Quiroga','Benegas','Lamothe','Sosa Vidal','Iturraspe','Echenique','Barrionuevo','Montaldo','Cufré','Arregui','Di Pietro','Gauna','Rinaldi Paz'];

const PARTY=['Frente Insurgente','Movimiento Río Turbio','Alianza de Barrios Libres','Partido de la Pantalla Rota','Bloque del Subte','Unión Vecinal Insomne','Inquilinos Autoconvocados','La Cooperativa del Conurbano','Generación Monotributo'];

const BIO_A=['Fue repartidor de delivery durante la crisis del 29.','Fue maestra suplente en una escuela técnica del sur de la ciudad.','Hacía streams de política desde un PH compartido en la Dársena.','Laburó doce años en una ventanilla del Cabildo.','Fue arquero suplente de un club que se fue al descenso tres veces.','Empezó Sociología y la dejó por un call center.','Fue panelista de radio a las cuatro de la mañana.','Estuvo siete años con la tesis y la dejó a dos capítulos.','Durmió tres semanas en la toma de la facultad.','Fue participante de un reality y la echaron la primera semana.','Fue monotributista en una fábrica de alfajores.','Lleva cuatro intentos de pasar a planta y dice que este es el bueno.'];

const BIO_B=['Se hizo conocido por un video que nadie le pidió.','Tiene un hilo fijado que todavía genera peleas.','Nunca ganó nada, pero en el barrio todos lo saludan.','Dice que entró en política por un apagón.','Su mejor meme lo hizo el sobrino.','Lo echaron de un partido grande por contestar un audio.','La abuela sale en todas sus fotos de campaña.','Una vez salió en una revista de chimentos por error.','Hay un post épico en un foro con su nombre.','Fue a un programa de cocina de la tele y quemó el asado.'];

const BIO_C=['Su encuesta interna dice que puede ganar.','No tiene plata. Te tiene a vos.','El Régimen todavía no se lo toma en serio.','Lo odian en un distrito y lo aman en otro.','Promete abrir los cajones del Cabildo.','Alquila. Es su principal argumento.'];

const SLOGAN=['Ahora sí.','La ciudad es nuestra.','Sin miedo y sin casta.','Corruptópolis tiene arreglo.','Del barrio al Cabildo.','Que hablen. Que voten.','Ni un desalojo más.','No es crisis, es afano.','Lo inteligente es votar.','Es por vos. Y por tu dueño no.'];

const BOSSES=[
 {id:'desaforado',n:'Leoncio Bramante',t:'El Desaforado',
  lore:'Ex panelista de televisión que gritó tanto que terminaron votándolo. Gobierna desde el balcón de la Casa Naranja, insulta a todo el mundo a la mañana y a la tarde se abraza con los mismos. Su lema de campaña es «Ahora es cuando», y lo usa desde hace doce años. Jura que el riesgo país le habla en sueños.',
  rule:'Bardeo: agita el pueblo de un distrito y todo el odio que generes se duplica.',
  counter:'−2 viral a cada meme que juegues en el distrito marcado.',
  beat:'Causa cerrada: el día de las elecciones se quedó afónico. Nadie notó la diferencia.',
  face:{skin:1,hair:4,hairC:'#6b4a2e',beard:1,brow:2,mouth:3,glasses:0,shirt:'#2a2a2a',tie:'#d23b3b',extra:''},
  intro:'¡Afuera todos! Menos yo. Yo me quedo.',
  taunts:['¿Memes? Yo soy un meme y gané.','El que critica es casta. El que aplaude también, pero de la buena.','Hoy no insulté a nadie. Ah, no, pará, ahí va.','Mi economista es mi intuición. Mi intuición tiene un posgrado.','Lo vi en un sueño: mayoría absoluta.','Si me votan, prometo dejar de gritar. Mentira.','¡A ese distrito lo ordeno yo personalmente!','¡Son todos unos b*****s! Bueno, casi todos.','Al que me critique lo mando a la c******.','Las encuestas mienten. Las mías no: las mías las cocino yo.','Ahora es cuando. También lo era hace cuatro años.','La culpa es del anterior. Y del anterior.','Y punto.','Vine a hablar de mi plataforma. No la tengo.'],
  mid:'¡Contraofensiva! Tráiganme el megáfono.',final:'Esta ciudad la grito yo.'},
 {id:'tecnocrata',n:'Teodoro Vahl',t:'El Tecnócrata',
  lore:'Fundó la consultora que maneja los datos de la ciudad y después la ciudad lo contrató para manejarla mejor. Puerta giratoria de ida y vuelta. No hace campaña: compra el padrón. Vive en un piso de la Dársena Madera pagado a precio de 2001. Dice que la democracia es un bug con buena prensa.',
  rule:'El Algoritmo: esconde los números de tus memes y castiga la Señal y los bots (−3 viral).',
  counter:'−30 habla a cada meme que juegues en el distrito marcado.',
  beat:'Causa cerrada: sus servidores votaron por vos. Nadie sabe quién los configuró.',
  face:{skin:0,hair:1,hairC:'#c9c3b6',beard:0,brow:0,mouth:1,glasses:1,shirt:'#1e2a36',tie:null,extra:'turtle'},
  intro:'Ya sé a quién vas a votar. Lo sé desde 2027.',
  taunts:['Tu candidato tiene un 34% de probabilidad de llorar en vivo.','No hago campaña. Hago actualizaciones.','La libertad es un parámetro.','El padrón es un dataset con nostalgia.','Optimicé la ciudad. Sobraron personas.','Sus memes ya están en mi set de entrenamiento.','Cada clic de ustedes me hace un poco más rico.','No odio a nadie. Odiar es ineficiente.','El proyecto es ilusionante. El de ustedes no.','Se corta… no te escucho… siguiente pregunta.','Dato mata relato. El dato me lo inventé.','Vamos a una pausa.'],
  mid:'Iniciando parche de seguridad democrática.',final:'Las elecciones son un trámite con interfaz.'},
 {id:'profeta',n:'Hermano Elio Santoro',t:'El Profeta de la Plataforma',
  lore:'Dueño de la red social donde vive media ciudad. La convirtió en parroquia: los likes son diezmo y la moderación, absolución o pecado. Siempre usa la misma remera gris y transmite la misa del domingo desde un yate.',
  rule:'Moderación Divina: prohíbe un linaje entero. Esos memes no hacen habla.',
  counter:'+1 odio por cada meme que juegues en el distrito marcado.',
  beat:'Causa cerrada: lo moderó su propio algoritmo. Apeló. Sigue esperando respuesta.',
  face:{skin:1,hair:2,hairC:'#3a2a1e',beard:0,brow:1,mouth:2,glasses:0,shirt:'#8a8f99',tie:null,extra:'halo'},
  intro:'Bienvenidos a la comunidad. Por favor, acepten los términos.',
  taunts:['Cada like es una oración. Cada share, un milagro.','No censuro. Bendigo el alcance.','Hoy moderamos con amor.','La remera gris es humildad. Tengo cuatrocientas.','Sus datos están a salvo. En mi nube. En el cielo.','El algoritmo da y el algoritmo quita.','Recen por su engagement.','Que Dios los b******… digo, los bendiga.','Lo que no sale en mi feed no existe.','Los influencers no cobran de la pauta oficial. Cobran de la mía.','Un poco de seriedad en los comentarios.','Reenviá este mensaje a diez fieles o perdés el alcance.'],
  mid:'Momento de oración: ciertos memes dejan de existir.',final:'Hágase mi feed.'}
];

const DIARIOS=['La Nazión','Clarinete','Página/13','Infobaje','El Destape del Río','Canal 26 y Medio','Crónica Turbia','Perfiles','Ámbito Finanzero','Radio Bitre'];

const REACT=[
 ['qué bardo','esto es oro','se pudrió todo','la c***','lo rompiste','te la mandaste','me meo'],
 ['ESTO.','+1','primero','x2','+10','first page'],
 ['¿y quién lo paga?','seguí la plata','fuente: mi tío','cortina de humo','es fake','red flag'],
 ['[moderado]','denunciado','ojo con las reglas','post cerrado'],
 ['¡GENIO!','basado','lo remixeo','re piola','fiaca total','+1000 aura','alta facha','un golazo'],
 ['Excelente propuesta 👍','Totalmente de acuerdo','#Corruptópolis2032','Ahora es cuando 🇦🇷','Un poco de seriedad 🙏']
];
const MONTHS=['Oct 2031','Nov 2031','Dic 2031','Ene 2032','Feb 2032','Mar 2032','Abr 2032','May 2032','Jun 2032','Jul 2032','Ago 2032','Elecciones'];

const GROUP=['El gremio de portuarios','Los concejales del Cabildo','La curia de la Iglesia','La barra del Polideportivo','El centro de estudiantes','Los mandos de la Marina'];

const WHO=['Un portuario de la Dársena','Una concejala del Cabildo','Un cura villero de la Iglesia','El jefe de la barra','Una delegada del centro de estudiantes','Un coronel de la Marina'];

const EVENTS=[
 {id:'declaraciones',w:4,who:'{G}',t:'En {D} están que trinan por unas declaraciones del candidato. Exigen que pida disculpas en público.',si:['Pedir disculpas','Mejora mucho la relación con {D}: −6 odio'],no:['Redoblar','El candidato lo repite más fuerte: +3 odio en {D}']},
 {id:'puteada',w:2,who:'{W}',t:'El candidato largó una puteada de antología en una radio de {D}. Está en todos lados.',si:['Pedir perdón','−4 odio en {D}'],no:['Hacerla remera','«Andá a Cantarle a Gardel» entra al mazo · +2 odio en {D}']},
 {id:'periodista',w:2,who:'Periodista ensobrado',t:'Tengo una carpeta sobre {D}. Te la paso si me hacés vocero.',si:['Publicarla','+3 viral en {D} este mes · +2 odio en {D}'],no:['No, gracias','Nada cambia']},
 {id:'pacto',w:1,who:'boss',t:'Bajá el tono en {D} y te bajo la cuota. Entre nosotros.',si:['Aceptar el pacto','Cuota −25% este mes · +2 odio en todas las facciones'],no:['Rechazar','El Régimen se ofende: cuota +10% este mes']},
 {id:'streamer',w:1,who:'Un streamer de {D}',t:'¿El candidato se viene a mi stream esta noche? Somos cuarenta mil.',si:['Ir','«Vivo del Concejal» entra al mazo · +1 odio en {D}'],no:['Mandar un audio','Nada cambia']},
 {id:'tuit',w:2,who:'Community manager',t:'El candidato tuiteó a las 3 de la mañana contra {D}: «¡Son todos unos h********!». ¿Lo borramos?',si:['Borrarlo','−1 cambio de mano este mes'],no:['Bancarlo','+2 viral en todos los memes este mes · +2 odio en {D}']},
 {id:'bots',w:1,who:'Vendedor de bots',t:'Liquido una granja de veinte mil cuentas, todas de {D}. Precio amigo.',si:['Comprar','Asesor Granja de Trolls si tenés lugar · +3 odio en {D}'],no:['No','Nada cambia']},
 {id:'tio',w:1,who:'El tío del candidato',t:'Reenvié un audio tuyo al grupo de {D}. Ya está en todos lados. Perdón.',si:['Bancarlo','«El Tío del Grupo de Familia» entra al mazo · +1 odio en {D}'],no:['Desmentirlo','Perdés un meme al azar del mazo']},
 {id:'favor',w:2,who:'{W}',t:'Necesitamos una mano: entradas, un micro y una heladera. Para {D}, obvio.',si:['Hacerles el favor','−3 odio en {D} · +2 odio en el Cabildo'],no:['Negarse','+2 odio en {D}']},
 {id:'acto',w:2,who:'{W}',t:'Te invitamos a un acto en {D}. Va a estar explotado.',si:['Ir','−3 odio en {D} · +1 odio en todas las demás'],no:['Faltar','Nada cambia']},
 {id:'sobre',w:1,who:'Alguien de {D}',t:'Un sobre. Sin remitente. Bastante gordo.',si:['Abrirlo','Un asesor al azar · 50% de que se sepa: +4 odio en {D}'],no:['Devolverlo','+1 odio en {D}']},
 {id:'luz',w:1,who:'Vecinos de {D}',t:'Corte de luz en {D}. Hace tres días. ¿Mandamos grupos electrógenos?',si:['Mandar','−3 odio en {D} · {D} se ilumina · −1 jugada este mes'],no:['No hay plata','+2 odio en {D}']},
 {id:'remera',w:1,who:'Un puestero de la feria de {D}',t:'Tu meme ya es remera en la feria de {D}. ¿Cobramos derechos?',si:['Cobrar','+60 habla en el primer meme que juegues este mes'],no:['Liberarlo','Los memes pegados en la ciudad duran un mes más']},
 {id:'debate',w:1,who:'Canal de televisión',t:'Debate a cinco en vivo desde {D}, mañana a la noche. ¿Va el candidato?',si:['Ir al debate','Moneda al aire: cuota −20% o +20% este mes'],no:['Atril vacío','+1 odio en todas las facciones']},
 {id:'hacker',w:1,who:'Hacker anónimo',t:'Tengo el padrón completo de {D}. Con direcciones.',si:['Comprarlo','Ves los números aunque el Régimen los esconda · +3 odio en {D}'],no:['Denunciarlo','−1 odio en todas las facciones']},
 {id:'marcha',w:1,who:'{G}',t:'Mañana hay marcha en {D}. Desde la plaza hasta el Cabildo. ¿Venís?',si:['Marchar','−3 odio en {D} · +2 odio en la Marina'],no:['Quedarse afuera','+2 odio en {D}']},
 {id:'encuesta',w:1,who:'Encuestadora de confianza',t:'Te damos ganador en {D} por doce puntos. Solo tenés que difundirla.',si:['Difundirla','+3 viral en todos los memes este mes · cuota +10%'],no:['Ignorarla','Nada cambia']},
 {id:'abogado',w:1,who:'Abogado de la campaña',t:'Un diario de {D} nos quiere demandar. Podemos negociar y sacarte un meme de encima.',si:['Negociar','Sacás del mazo tu meme más flojo'],no:['Dejarlo','Nada cambia']},
 {id:'mural',w:1,who:'Muralista de {D}',t:'Quiero pintar la cara del candidato en una medianera de {D}.',si:['Dale','{D} se ilumina · −1 odio en {D}'],no:['Mejor no','Nada cambia']},
 {id:'operativo',w:1,who:'{W}',t:'Hay un «control de rutina» en la puerta del acto de mañana en {D}. Casualidad.',si:['Suspender el acto','−2 odio en {D} · −1 cambio de mano este mes'],no:['Hacerlo igual','+3 odio en {D} · +4 viral en {D} este mes']},
 {id:'mutacion',w:1,who:'Grupos de WhatsApp de {D}',t:'Uno de tus memes mutó solo en los grupos de {D}. Ahora dice otra cosa y prende más.',si:['Adoptar la mutación','Un meme al azar de tu mazo gana +2 de Resonancia'],no:['Volver al original','Nada cambia']},
 {id:'filtracion',w:1,who:'boss',t:'Filtramos tus chats con gente de {D}. Saludos.',si:['Responder con humor','+3 viral este mes · +1 odio en todas las facciones'],no:['Hacerse el distraído','Las luces de la ciudad bajan un poco']},
 {id:'spot',w:1,who:'Productora de {D}',t:'Un spot en horario central. Para pagarlo hay que recortar algo.',si:['Pagarlo','+1 jugada este mes · perdés un meme al azar'],no:['Seguir en redes','Nada cambia']},
 {id:'desahucio',w:2,who:'Asamblea de inquilinos de {D}',t:'Mañana desalojan a una vecina de 87 años en {D}. Las cámaras ya están. ¿Venís?',si:['Plantarse en la puerta','−4 odio en {D} · +2 odio en {P}'],no:['Mandar un comunicado','+2 odio en {D}']},
 {id:'rua',w:1,who:'Peña futbolera de {D}',t:'¡Campeones otra vez! La caravana de la selección pasa por {D}. ¿Te subís al micro descapotable?',si:['Subirse al micro','+4 viral en {D} este mes · +1 odio en {U}'],no:['Verlo por la tele','Nada cambia']},
 {id:'turistas',w:1,who:'Vecinos de {D}',t:'En {D} están hartos de los temporarios en dólares: carteles de «Tourists go home» en cada balcón. Te piden que te juegues.',si:['Jugarse','−3 odio en {D} · +2 odio en {P}'],no:['Ni fu ni fa','+1 odio en {D}']},
 {id:'acampada',w:1,who:'{G}',t:'Acampe por la vivienda en la plaza de {D}. El acta policial muestra como prueba un cuchillo de untar y un tupper de hummus.',si:['Dormir en el acampe','−4 odio en {D} · +2 odio en {M}'],no:['Apoyar desde el sillón','+1 odio en {D}']},
 {id:'atico',w:1,who:'Una inmobiliaria amiga de {D}',t:'Te alquilamos un piso con vista en {D} a precio… de 2001. Nadie se va a enterar.',si:['Aceptar el piso','+1 jugada este mes · 50% de que se sepa: +4 odio en {D}'],no:['Seguir en el PH compartido','−1 odio en todas las facciones']},
 {id:'eclipse',w:1,who:'Community manager',t:'Mañana hay eclipse total y nadie va a mirar otra cosa. ¿Aprovechamos para tapar lo de {D}?',si:['Cortina de humo','−2 odio en todas las facciones · −2 viral este mes'],no:['Mirar el eclipse con anteojos homologados','Nada cambia']},
 {id:'belen',w:1,who:'{W}',t:'El Cabildo quiere sacar el pesebre de la plaza de {D} y poner una rotonda. Te piden que te juegues.',si:['Defender el pesebre','−3 odio en la Iglesia · +2 odio en la Universidad'],no:['Ni pesebre ni rotonda','+1 odio en {D}']},
 {id:'campanadas',w:1,who:'Canal de televisión',t:'Te ofrecemos conducir el brindis de Año Nuevo desde un balcón de {D}. El vestuario lo ponemos nosotros.',si:['Conducir el brindis','+3 viral en todos los memes este mes · 30% de atragantarte: +3 odio en {D}'],no:['Brindar en casa','Nada cambia']},
 {id:'ninot',w:1,who:'Los pibes del barrio de {D}',t:'Armamos un muñeco gigante del candidato para quemarlo en Año Nuevo en {D}. Arde a las doce.',si:['Sacarse una foto con el muñeco','«El Muñeco de Año Nuevo» entra al mazo · +1 odio en {D}'],no:['Pedir que lo saquen','+2 odio en {D} · −1 odio en el Cabildo']},
 {id:'cocina',w:1,who:'Productora de {D}',t:'Concurso de cocina de famosos grabado en {D}. Podés salir trending o con el asado quemado en horario central.',si:['Entrar al concurso','Moneda al aire: +4 viral este mes o +3 odio en {D}'],no:['Mandar a un asesor','Nada cambia']},
 {id:'hilo',w:1,who:'Un forista de {D}',t:'Hay un post épico sobre el candidato: cuarenta páginas, capturas y un ladrillo. ¿Entrás a contestar?',si:['Comentar primero','«Primero en el Post» entra al mazo · +2 odio en {D}'],no:['No alimentar al troll','−1 odio en {D}']}
];

const APOLOGY={declaraciones:true,puteada:true};

function evText(t,d){return t.replace(/\{P\}/g,d===0?'el Cabildo':'el Puerto').replace(/\{U\}/g,d===4?'la Iglesia':'la Universidad').replace(/\{M\}/g,d===5?'el Cabildo':'la Marina').replace(/\{D\}/g,D[d].n).replace(/\{G\}/g,GROUP[d]).replace(/\{W\}/g,WHO[d])}

const ELEC_LINES=['Participación récord en las escuelas','Falta contar el voto por correo','Fiscales denuncian boletas con memes','El Régimen pide prudencia','La resistencia festeja antes de tiempo','Se cae la página de resultados, otra vez','Un fiscal se durmió abrazado a la urna','Hay boletas con stickers de ¡GENIO!','Filas de dos cuadras en la Marina','En la Universidad cuentan a mano y en voz alta','Llegan los votos del exterior, tarde como siempre','El voto del interior da vuelta la tendencia','Un fiscal grita «me mandé una macana» y se reinicia el conteo','En el foro ya hay post: «resultados en vivo, primero»','Un conductor hace el brindis de Año Nuevo por error a la medianoche'];

const STARTERS=new Set(['torero','cunao','npc','rana-vermu','rana-copium','rana-triste','ecce','relaxing','troll','tortilla','zulo','dospaneles','casta','sobre','pocodeporfavor','mapache','andorra','vineboom']);

/* ---------- textos del paquete que usa el motor ----------
 * Leaks de las reglas v2, heridas, misiones y favores de la ficha, y las noticias que deja cada evento.
 * Las noticias llevan huecos {d} que el motor rellena (PT en src/motor.js). */
const A09 = ['La plata de la pauta oficial se fue en publicidad del Cabildo.','Monoambientes de 25 m² en dólares: los jóvenes ya no alquilan, heredan o se van.','Ofrecen pasar a planta garantizado a cambio de fichaje biométrico.','Remedios a precio libre: la farmacia de la Dársena cobra por pastilla.','Se filtra que el padrón se vende por manzana y por piso.','Un comité de moderación aprueba cada publicación antes de salir.','Un juicio se transmite en vivo y es lo más visto de la semana.','Cortes de luz programados en los barrios que no votaron bien.','Proponen que el Meme de la Semana lo elija el Gobierno.','Desalojo exprés en la Dársena: la policía llegó antes que la orden.','Paro de colectivos: el Régimen fija servicios mínimos del 90%.','Vacunación obligatoria con multa y QR en la puerta.','Requisa digital: piden desbloquear el celular en cada control.','Trending oculto: las métricas desaparecen de la red oficial.','Turno online obligatorio para todo, con espera de seis meses.','Un centro de datos gasta más agua que tres barrios juntos.','Un deepfake del candidato opositor circula por los grupos de la familia.','Cupo de minutos por facción en la televisión pública.','Ordenanza de silencio: prohibidos los bombos y las murgas.','Custodia armada para la procesión de la Virgen de la Dársena.','Toque de queda en la Marina «por maniobras».','La Universidad pierde el presupuesto por un tuit.','El Polideportivo se vende a un fondo de inversión con sede en Uruguayita.','Se filtran los chats del Cabildo con la barra de la Popular.','Un edificio entero de temporarios en dólares: cajas de llaves y ni un vecino.','El Cabildo inaugura por tercera vez la misma bicisenda.','Las comisiones de unos barbijos aparecen en una cuenta de Uruguayita.','El jefe de gabinete vive en un piso de la Dársena Madera a precio de 2001.','El Cabildo le cede el manejo de los planes a una facción «porque no hay plata».','Acta policial: un cuchillo de untar y un tupper de hummus, «armas del acampe».','Un exministro fuma en plena conferencia mientras le leen la causa.','El Régimen anuncia el eclipse como un logro de gestión.','Los monotributistas desaparecen de la estadística del desempleo: el Régimen festeja el pleno empleo.','La carne se vende en la joyería de la Dársena, al lado de los relojes.','Para sacar turno en la oficina de empleo hay que sacar antes un turno.','Se alquila una pieza en el pasillo de un PH: 300 lucas y sin ventana.','El tren ya cuesta más que el avión al mismo lugar.','El Cabildo saca el pesebre de la plaza y pone una rotonda con luces.','El muñeco del Régimen se salva de la quema de Año Nuevo por «voto popular».','Un post épico del foro revela los gastos de representación del Cabildo.'];
const HERIDAS={
  periodista:{t:'La carpeta del ensobrado'},bots:{t:'La granja de bots'},hacker:{t:'El padrón robado'},
  sobre:{t:'El sobre gordo',sabe:1},atico:{t:'El piso de 2001',sabe:1}
};
const QUESTS=[
  {id:'puerto',d:0,n:'Las grúas de la Dársena',desde:2,
   pasos:[
     {t:'El problema',txt:'La naviera quiere automatizar las grúas y los portuarios amenazan con un paro.',obj:'Jugá un meme en el Puerto.',plazo:2},
     {t:'La gente',txt:'Las familias de los portuarios te piden que des la cara.',obj:'Jugá dos memes en el Puerto el mismo mes y que su odio termine en 6 o menos.',plazo:2},
     {t:'El arreglo',txt:'La asamblea decide mañana.',obj:'Atendé el ??? del Puerto: es la asamblea.',plazo:1}],
   fin:{who:'Asamblea de portuarios',t:'La naviera ofrece grúas automáticas y jubilaciones anticipadas. Los portuarios quieren paro. ¿Con quién estás?',
     si:['Con los portuarios','Favor del muelle: +20 habla a lo que juegues en el Puerto el resto de la campaña · +2 odio en el Cabildo'],
     no:['Con la naviera','Favor de la naviera: +1 cambio de mano cada mes · +3 odio en el Puerto']}},
  {id:'cabildo',d:1,n:'La sesión de la Biblioteca',desde:6,
   pasos:[
     {t:'El problema',txt:'El Concejo del Cabildo vota vender el edificio de la Biblioteca Municipal a un fondo.',obj:'Jugá un meme de la familia Verbo, donde sea.',plazo:2},
     {t:'La gente',txt:'Las bibliotecarias juntan firmas en la puerta del Cabildo.',obj:'Jugá en el Cabildo un meme que encaje ahí (encaje positivo).',plazo:2},
     {t:'El arreglo',txt:'Mañana se vota la ordenanza.',obj:'Atendé el ??? del Cabildo: es la votación.',plazo:1}],
   fin:{who:'Vocera de la asamblea de la Biblioteca',t:'Mañana se vota la venta. Podés frenarla en la calle o negociarla en los despachos.',
     si:['Frenar la venta en la calle','Favor de la Biblioteca: +2 viral a los memes de la familia Verbo el resto de la campaña · +2 odio en el Cabildo'],
     no:['Negociar en los despachos','Favor del Concejo: la cuota de cada mes de regla (4, 8 y 12) baja un 10 % · +1 odio en todas las facciones']}}
];
const FAVORES={muelle:'+20 habla en el Puerto',naviera:'+1 cambio de mano cada mes',biblioteca:'+2 viral a los memes Verbo',pleno:'cuota −10 % en los meses de regla'};
const PACK_TXT={
  'ev.sobre':'<b>La Nazión</b> · Se filtra el sobre de {d}.',
  'ev.debate_gana':'<b>Canal 26 y Medio</b> · El candidato gana el debate.',
  'ev.debate_blanco':'<b>Canal 26 y Medio</b> · El candidato se queda en blanco en el debate.',
  'ev.atico':'<b>El Destape del Río</b> · Se publica el contrato del piso en {d}.',
  'ev.campanadas':'<b>Canal 26 y Medio</b> · El candidato se atraganta con el turrón en {d}.',
  'ev.cocina_gana':'<b>Canal 26 y Medio</b> · El candidato gana la prueba de exteriores.',
  'ev.cocina_pierde':'<b>Revista Caritas</b> · El candidato quema el asado en horario central.',
};
