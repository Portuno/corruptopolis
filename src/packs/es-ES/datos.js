/* Corruptópolis · paquete de contenido es-ES (España · español)
 * Ciudad, distritos, memes, asesores, candidatos, jefes, eventos y titulares.
 * Cada país + idioma tiene su paquete con las mismas variables globales.
 * El motor (index.html) no contiene texto de lore: lo lee de aquí.
 */
const PACK={id:'es-ES',pais:'ES',idioma:'es',nombre:'España',ciudad:'Corruptópolis',lore:'ESP',rio:'RÍO APRENDIZ',local:'castizo'};

const D=[
 {n:'Puerto',r:'económico',lm:'Muelle del Levante · Torres del ÍBICE',key:'q'},
 {n:'Cabildo',r:'político',lm:'Congreso de los Leones Dormidos · Palacio de la Monclúa',key:'w'},
 {n:'Iglesia',r:'religioso',lm:'Catedral de la Almudeña · La Obra Eterna',key:'e'},
 {n:'Polideportivo',r:'cultural',lm:'Estadio del Paseo de la Castañeda · Fondo Sur',key:'a'},
 {n:'Universidad',r:'científico',lm:'Ciudad Universitaria del Río Aprendiz',key:'s'},
 {n:'Marina',r:'militar',lm:'Palacio de Malavista · Cuartel del Recreo',key:'d'}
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

const MODO_ES=['Golpe','Eco','Ejército','Bulo'];

const MODO_D=['Un golpe solo y fuerte. Les pega bien a los trolls.','Repetir hasta saturar. Rinde con clones, memeros y bots; +1 viral si ya jugaste en ese distrito este mes.','Un ejército de cuentas falsas que simula apoyo. A los bots les encanta. Quema +1 de odio.','Bulo: montaje o deepfake. Prende con fudders y trolls. +1 viral, quema +2 de odio.'];

const POOL=[
 ['npc','Cara Gris NPC',0,4,4,2,'global',1,'La masa que repite lo que dijo la tele.'],
 ['torero','¡TORERO!',0,5,4,3,'castizo',1,'Aplaude todo lo que hace su ídolo. Todo es faena.'],
 ['mandibula','Mandíbula de Piedra',0,4,4,2,'global',0,'Asiente. Cierra el debate.'],
 ['senalador','Llorón Señalador',0,4,3,3,'global',0,'«¡Mira lo que dijo en 2014!»'],
 ['doomer','Doomer de Balcón',0,3,4,1,'global',1,'La ciudad se cae y él fuma.'],
 ['bota','Caricatura de Bota',0,6,3,5,'global',0,'Orden, ya. Mano dura para los otros.'],
 ['cunao','El Cuñao',0,4,5,2,'castizo',1,'Sabe de todo. Te lo explica en Nochebuena.'],
 ['aplauso','Aplausos de las Ocho',0,4,5,1,'castizo',1,'Todo el barrio en el balcón. Nadie sabe para quién.'],
 ['portero','Portero con Cafelito',0,5,4,2,'castizo',0,'El rival no tira a puerta. Tú, café.'],
 ['jubilado','Jubilado Mirando Obras',0,4,5,1,'castizo',1,'Supervisa la ciudad desde la valla.'],
 ['perrochill','Perro Chill de C*****s',0,4,5,1,'castizo',1,'Sonríe mientras arde el Cabildo. Paz absoluta.'],
 ['rana-engreida','Rana Engreída',1,5,4,3,'global',1,'Victoria silenciosa.'],
 ['rana-payaso','Rana Payaso',1,5,3,4,'global',3,'Te reíste, ahora gobierna.'],
 ['rana-copium','Rana Copium',1,4,4,2,'global',1,'Derrota más negación.'],
 ['rana-rey','Rana Coronada',1,5,4,4,'global',2,'Coronación memética.'],
 ['rana-triste','Rana Triste',1,3,4,1,'global',1,'El leak que duele.'],
 ['rana-arma','Rana Armada',1,6,2,5,'global',0,'La Marina sonríe. Cuidado.'],
 ['rana-vermu','Rana con Vermú',1,4,5,1,'castizo',1,'Sin prisa. Domingo, aceitunas y debate.'],
 ['troll','Cara de Troll',2,4,3,3,'global',0,'¿Problem?'],
 ['desafio','Desafío Aceptado',2,3,3,1,'global',0,'Aceptar el dilema.'],
 ['yuno','Y U NO, Cabildo',2,4,3,2,'global',0,'Exigencia en mayúsculas.'],
 ['scumbag','Concejal Scumbag',2,5,4,3,'global',2,'Promete un hospital, inaugura una rotonda.'],
 ['mesa','Mesa Volcada',2,3,2,2,'global',0,'Furia institucional.'],
 ['ecce','El Ecce Mono',2,5,5,2,'castizo',1,'La restauración que se hizo más famosa que el original.'],
 ['votante','Votante Solitario',2,3,4,1,'global',0,'Fue a votar. Nadie más.'],
 ['cuantocabron','Viñeta de Qué Cabreo',2,4,4,2,'castizo',0,'Rage comic de 2010 que todavía se reenvía.'],
 ['relaxing','Relaxing Cup of Cortado',2,5,4,2,'castizo',1,'Inglés de academia vendiendo la plaza mayor.'],
 ['cuadrante','Cuadrante 2×2',3,5,5,2,'global',1,'Todo cabe en cuatro casillas.'],
 ['midwit','Campana Midwit',3,5,4,3,'global',0,'Los extremos coinciden.'],
 ['iceberg','Iceberg de las Puertas Giratorias',3,4,5,2,'castizo',1,'Cuanto más abajo, más consejos de administración.'],
 ['cerebro','Cerebro en Expansión',3,4,4,1,'global',1,'Escalada de opiniones.'],
 ['dospaneles','Dos Paneles: No / Sí',3,4,4,1,'global',0,'A contra B.'],
 ['cambiame','Cámbiame la Opinión',3,5,4,3,'global',0,'Tesis en cartel.'],
 ['alineamiento','Tabla de Alineamientos',3,5,5,2,'castizo',1,'Nueve casillas, nueve traidores.'],
 ['taifas','Mapa de Taifas',3,5,4,3,'castizo',0,'Diecisiete reinos discutiendo la misma tarta.'],
 ['cis','Encuesta Cocinada',3,4,4,2,'castizo',2,'Siempre gana el que paga la cocina.'],
 ['tortilla','Tortilla: Con o Sin Cebolla',3,5,5,1,'castizo',1,'La única grieta que une al país.'],
 ['zulo','Zulo con Encanto',3,5,4,3,'castizo',1,'18 m², luminoso, 1.100 € al mes. Ideal parejas.'],
 ['portada','Portada del Corazón',3,5,4,3,'castizo',0,'«Al límite: no puedo más». Sirve para cualquier ministro.'],
 ['casta','La Casta',4,6,5,4,'castizo',0,'Epíteto total. Nació en una plaza y no se fue nunca.'],
 ['sobre','El Sobre',4,4,3,2,'castizo',2,'Sobresueldo en efectivo. Sin recibo.'],
 ['enchufado','El Enchufado',4,4,4,2,'castizo',1,'Entró por la puerta de atrás. Todos lo conocen.'],
 ['dosespanas','Las Dos Orillas',4,5,5,4,'castizo',1,'Siempre nosotros contra ellos. Desde hace un siglo.'],
 ['norepresentan','No Nos Representan',4,6,5,4,'castizo',0,'La plaza llena de 2011 todavía resuena.'],
 ['fruta','Me Encanta la Fruta',4,5,4,4,'castizo',0,'Insulto en clave. Ya se vende en camisetas.'],
 ['frankenstein','Gobierno Frankenstein',4,5,4,3,'castizo',1,'Piezas cosidas que siguen andando.'],
 ['okupa','¡Alarma Okupa!',4,5,3,4,'castizo',2,'Tu casa, en el telediario de las tres.'],
 ['vecino','Muy Vecinos y Mucho Vecinos',4,4,5,1,'castizo',1,'Redundancia de Estado. Fin de la cita.'],
 ['cincocomido','Son las Seis y No He Merendado',4,4,3,2,'castizo',1,'Excusa universal para no contestar en rueda de prensa.'],
 ['paratrato','Corrupción Para Rato',4,5,3,3,'castizo',0,'El lapsus que dijo la verdad en el Senado.'],
 ['seisadjetivos','Los Seis Adjetivos',4,6,3,5,'castizo',0,'Inútil, mentiroso, incapaz… Leídos de corrido en comisión.'],
 ['audio','Audio Filtrado',5,6,3,6,'global',3,'Siete minutos. Nadie sabe quién habla.'],
 ['debatefake','Deepfake del Debate a Cinco',5,7,2,6,'global',3,'El rival dijo lo que no dijo.'],
 ['phonk','Edit con Phonk',5,5,3,2,'global',1,'Cámara lenta, bajo saturado.'],
 ['poster','Póster IA Barroco',5,4,4,2,'global',2,'Propaganda que brilla.'],
 ['vineboom','Golpe Sonoro',5,3,2,1,'global',0,'Remate instantáneo.'],
 ['stream','Directo del Concejal',5,5,3,2,'global',1,'Lo vieron cuatro. Una es su madre.'],
 ['andorra','Me Piro a Andorrilla',5,5,3,3,'castizo',1,'Vídeo de despedida con lágrimas fiscales.'],
 ['velada','Velada de Streamers',5,6,3,2,'castizo',0,'Boxeo entre influencers. Audiencia de final de Mundial.'],
 ['crucero','El Crucero del Pajarito',5,5,4,3,'castizo',0,'Antidisturbios alojados en un barco con dibujos.'],
 ['mapache','Mapache Bailongo',5,5,4,2,'castizo',1,'«Paco, Paco, Paco». Gira y gira. Nadie sabe por qué.'],
 ['pitillo','El Pitillo del Exministro',5,6,3,5,'castizo',2,'Una calada en plena rueda de prensa. Sumario abierto.'],
 ['yate','Influencer en Yate',5,4,4,4,'castizo',2,'Lujo en alta mar mientras el Muelle no llega a fin de mes.'],
 ['shurmano','El Shurmano del Foro',0,4,4,2,'castizo',1,'Firma con el coche que no tiene. Sitio.'],
 ['linkedin','Emprendedor de LinkedIn',0,4,4,2,'castizo',2,'Siempre en modo crecimiento. Foto en el gimnasio.'],
 ['opositor','Opositor Eterno',0,3,6,1,'castizo',1,'Cuarta convocatoria. Subrayador fosforito.'],
 ['taxista','Taxista Opinólogo',0,5,4,3,'castizo',0,'«Esto con mano dura se arreglaba en dos días».'],
 ['cayetano','El Cayetano de Barbour',0,5,4,3,'castizo',0,'Mocasines, finca en el campo y bandera en el perfil.'],
 ['mileurista','El Mileurista de 35',0,4,5,1,'castizo',1,'Vive en su cuarto de la infancia. Con póster.'],
 ['ninot','El Ninot Indultado',0,5,5,2,'castizo',1,'Cartón piedra con tu cara. Arde el día 19.'],
 ['rana-oposita','Rana Opositora',1,4,6,1,'castizo',1,'Tema 47 de 90. Quedan 43.'],
 ['rana-uvas','Rana Atragantada',1,4,4,2,'castizo',1,'Iba por la sexta uva y empezó el año.'],
 ['pole','Pole en el Hilo Mítico',2,4,3,2,'castizo',0,'Primero en contestar. No aporta nada. Sitio.'],
 ['cadenacorreo','Cadena de Correo',2,4,5,2,'castizo',1,'«Reenvía a diez personas o te visita un muerto».'],
 ['nick','Nick con Corazones de 2006',2,3,5,1,'castizo',1,'xX_eL_kAbIlDo_Xx ♥ estado: ausente.'],
 ['var','El VAR Eterno',3,5,4,3,'castizo',0,'Revisión de seis minutos para no decidir nada.'],
 ['sixtina','El Relevo Sixtino',3,5,5,1,'global',1,'Un dedo viejo y uno joven. Pasa el testigo.'],
 ['pasillo','Habitación en Pasillo, 400 €',3,5,4,3,'castizo',1,'Sin ventana, con encanto, gastos aparte.'],
 ['aceite','Oro Líquido',3,4,4,2,'castizo',1,'Antes compraba aceite. Ahora invierto en él.'],
 ['citaprevia','Cita Previa en Tres Meses',3,4,5,2,'castizo',0,'Para pedir la cita, pide antes una cita.'],
 ['liadoparda','La He Liado Parda',4,5,4,2,'castizo',0,'Confesión universal antes de la catástrofe.'],
 ['sabencomo','¿Pa Qué Me Invitan?',4,5,4,3,'castizo',0,'«Si saben cómo me pongo…». La verdad del que bebe.'],
 ['pocodeporfavor','Un Poquito de Por Favor',4,4,5,1,'castizo',1,'Pedir calma desde el rellano mientras arde el edificio.'],
 ['milibro','He Venido a Hablar de Mi Libro',4,5,4,2,'castizo',0,'Evasión de manual. Sirve para cualquier pregunta.'],
 ['hastaaqui','Y Hasta Aquí Puedo Leer',4,4,4,1,'castizo',1,'Fin del turno de preguntas. Gracias.'],
 ['asindeclaro','Asín de Claro',4,4,4,2,'castizo',0,'Cierre de debate por contundencia, no por razón.'],
 ['dato','Le Voy a Dar un Dato',4,5,3,3,'castizo',0,'Preparación del zasca. El dato es lo de menos.'],
 ['fijodisc','Fijo Discontinuo',4,4,4,2,'castizo',2,'Trabaja tres meses, para nueve, cuenta como fijo.'],
 ['aura','+1000 de Aura',4,4,3,2,'global',1,'Sube el aura. Baja el sentido.'],
 ['risitas','El de la Risa Floja',5,5,4,2,'global',1,'Cuenta cómo lo timaron y no puede parar de reír.'],
 ['hastaluego','Hasta Luego, Mari Carmen',5,5,4,3,'castizo',0,'Portazo en plató. Despedida de Estado.'],
 ['campanadas','El Vestido de las Campanadas',5,5,3,2,'castizo',1,'La nación entera opinando de un vestido a las 23:59.'],
 ['batamanta','Solución de Teletienda',5,4,4,2,'castizo',2,'¿Frío? ¿Paro? ¿Corrupción? Llame ahora.'],
 ['filtros','Misa con Filtros',5,5,4,3,'global',1,'El cura no sabía que llevaba orejas de gato.'],
 ['popceleste','Hermanas del Pop Celestial',5,4,5,1,'castizo',1,'Teclado, coro y fe. Diez millones de visitas.'],
 ['pimpam','¡Pim, Pam, Toma!',5,5,3,3,'castizo',0,'Burla al control de alcoholemia. Clásico de 2006.'],
 ['abuelatoper','La Abuela del Táper',0,5,6,1,'castizo',1,'«¿Has comido?». Lentejas para toda la semana.'],
 ['funcionario','Ventanilla a las 13:58',0,4,5,2,'castizo',0,'Abierto de 9 a 14. Son las 13:58. Ya no.'],
 ['guiri','Guiri en Chanclas con Calcetines',0,5,4,2,'castizo',1,'Sangría a las once de la mañana y gamba en la espalda.'],
 ['portera','La Portera del Edificio',0,4,5,2,'castizo',1,'Sabe quién entra, quién sale y con quién.'],
 ['siesta','Siesta en el Debate',0,4,5,1,'castizo',1,'Debate a cinco en directo. Él, en el sofá, con la manta.'],
 ['rana-toalla','Rana con la Toalla Puesta',1,4,5,2,'castizo',1,'Siete de la mañana. Sitio en primera línea cogido.'],
 ['rana-sanfermin','Rana con Pañuelo Rojo',1,5,3,2,'castizo',0,'Corre por la calle sin saber muy bien por qué.'],
 ['spaindifferent','Spain Is Different',2,5,5,1,'castizo',1,'Cartel turístico de los sesenta. Sigue siendo verdad.'],
 ['teletexto','Página 888 del Teletexto',2,3,6,1,'castizo',1,'Resultados electorales en letras de colores. Página 101.'],
 ['politono','Politono en el Autobús',2,4,3,2,'castizo',0,'Todo el autobús escuchando la misma canción. Sin auriculares.'],
 ['notavecinos','Nota en el Ascensor',3,5,5,2,'castizo',0,'«Al del 3ºB». Con celo, mayúsculas y rencor.'],
 ['comunidad','Grupo de la Comunidad',3,5,5,3,'castizo',1,'Junta extraordinaria por una bici en el portal.'],
 ['menu','Menú del Día',3,5,5,1,'castizo',1,'Primero, segundo, postre o café. Pan y bebida incluidos.'],
 ['cartelfiestas','Cartel de Fiestas Patronales',3,5,4,1,'castizo',1,'Orquesta, paella popular y mitin. Por ese orden.'],
 ['mapatiempo','Mapa del Tiempo en Agosto',3,5,4,2,'castizo',0,'Todo el país en rojo. Cuarenta y siete a la sombra.'],
 ['facturaluz','La Factura de la Luz',3,4,4,3,'castizo',2,'Término de potencia, peajes y un total que duele.'],
 ['cerradoagosto','Cerrado por Vacaciones',3,4,5,1,'castizo',1,'La persiana bajada hasta septiembre. La ciudad, vacía.'],
 ['vuelvamanana','Vuelva Usted Mañana',4,5,6,2,'castizo',1,'Escrito en 1833. Sigue vigente.'],
 ['esloquehay','Es lo Que Hay',4,4,5,1,'castizo',1,'Resignación nacional. Encoge los hombros y sigue.'],
 ['lobo','¡Que Viene el Lobo!',4,5,4,3,'castizo',2,'Campaña del miedo. Cada cuatro años, el mismo lobo.'],
 ['ojocuidao','Ojo Cuidao',4,4,4,2,'castizo',0,'Aviso universal. Vale para todo y no explica nada.'],
 ['culpagobierno','¿Llueve? Culpa del Gobierno',4,5,5,3,'castizo',1,'Funciona con cualquier gobierno y cualquier lluvia.'],
 ['bombogordo','El Bombo del Gordo',5,5,4,1,'castizo',1,'Bolas, cánticos y «salud, que es lo que importa».'],
 ['cabalgata','Caramelos de Cabalgata',5,4,4,2,'castizo',0,'Caramelos lanzados a noventa kilómetros por hora.'],
 ['tertulia','Tertulia a Cuatro Pantallas',5,5,3,4,'castizo',3,'Cuatro gritando a la vez. Rótulo: «¿Es esto una dictadura?».'],
 ['castells','El Castell',0,5,5,2,'castizo',1,'Nueve pisos de gente para que uno levante la mano.'],
 ['chirigota','La Chirigota',0,6,4,3,'castizo',0,'Disfrazados de concejales, cantándole las cuarenta al Cabildo.'],
 ['sidra','Escanciando Sidra',0,4,5,1,'castizo',1,'El brazo arriba, el vaso abajo, ni una gota fuera.'],
 ['piedra','Levantamiento de Piedra',0,5,4,2,'castizo',0,'Doscientos kilos al hombro. Como levantar el país.'],
 ['guagua','Esperando la Guagua',0,4,5,1,'castizo',1,'«Ahorita viene». Lleva viniendo desde 2029.'],
 ['cola','La Cola de la Oficina de Empleo',0,4,6,2,'castizo',1,'Número 347. Van por el 12.'],
 ['patinete','Patinete por la Acera',0,4,4,3,'castizo',0,'Veinticinco por hora entre las señoras del mercado.'],
 ['rana-terraza','Rana en la Terraza',1,4,5,1,'castizo',1,'Unas cañas y unas bravas. La revolución, mañana.'],
 ['rana-flamenca','Rana en la Feria',1,5,4,2,'castizo',1,'Volantes, farolillos y una caseta que no es la suya.'],
 ['elefante','El Elefante del Senado',1,4,6,2,'castizo',1,'Cementerio de elefantes. Escaño vitalicio y siesta.'],
 ['cabra','La Cabra del Desfile',1,5,4,3,'castizo',0,'Mascota oficial del regimiento. Desfila mejor que nadie.'],
 ['fotolog','Fotoblog con Purpurina',2,3,5,1,'castizo',1,'Foto desde arriba, brillos y «firmad, porfa».'],
 ['sms','SMS a 15 Céntimos',2,3,4,1,'castizo',0,'«Q T QIERO. LLAMAM». Ciento sesenta caracteres de política.'],
 ['feria','Caseta Privada',3,5,4,3,'castizo',1,'Farolillos, rebujito y un portero que pide el carné de socio.'],
 ['queimada','La Queimada',3,4,5,1,'castizo',1,'Conjuro contra meigas, trasgos y concejales.'],
 ['paellachorizo','Paella con Chorizo',3,5,4,4,'castizo',0,'Crimen culinario. Indignación en todo el Levante.'],
 ['chiringuito','El Chiringuito',3,5,4,2,'castizo',1,'Espetos, hamacas y un mojito a doce euros.'],
 ['bar','El Bar con la Tele Puesta',3,5,5,2,'castizo',1,'Servilletas en el suelo, aceitunas gratis y el fútbol a todo volumen.'],
 ['cordon','Cordón Sanitario',3,5,4,3,'castizo',2,'Precinto alrededor de un partido. Dura hasta el siguiente pacto.'],
 ['depende','¿Sube o Baja? Depende',4,5,5,1,'castizo',1,'Respuesta en la escalera. Ni sí ni no, sino todo lo contrario.'],
 ['sorpasso','El Sorpasso',4,5,3,2,'castizo',0,'Adelantar por la derecha (o por la izquierda) en las encuestas.'],
 ['lawfare','Lawfare',4,5,3,4,'castizo',2,'Palabra en inglés para decir «un juez me ha imputado».'],
 ['mocion','Moción de Censura',4,5,3,3,'castizo',0,'La quinta de la legislatura. Esta vez sí, dicen.'],
 ['tomatina','La Tomatina',5,6,3,2,'castizo',0,'Veinte mil personas y ciento veinte toneladas de tomate.'],
 ['mercadillo','El Mercadillo del Domingo',5,5,4,2,'castizo',1,'«¡A euro, a euro! ¡Que me lo quitan de las manos!».'],
 ['plasma','La Comparecencia en Plasma',5,5,3,4,'castizo',2,'Rueda de prensa en una pantalla. Sin preguntas.']
];

const EVO=[
 {a:'npc',b:'vineboom',c:['granja','Granja de NPC',0,8,6,1,'global',2,'Mil caras grises repitiendo tu golpe.']},
 {a:'cuadrante',b:'midwit',c:['plancha','La Plancha 9×9',3,9,6,2,'global',1,'Ochenta y un arquetipos. Todos te votan.']},
 {a:'torero',b:'casta',c:['torerocasta','¡TORERO! a la Casta',4,10,5,3,'castizo',0,'El aplauso se dio la vuelta.']},
 {a:'aplauso',b:'casta',c:['torerocasta','¡TORERO! a la Casta',4,10,5,3,'castizo',0,'El aplauso se dio la vuelta.']},
 {a:'rana-payaso',b:'audio',c:['mundopayaso','Mundo Payaso',5,11,4,4,'global',3,'Te reíste. Ahora gobernamos.']},
 {a:'doomer',b:'rana-triste',c:['bloomer','El Bloomer',0,7,8,0,'global',1,'Amaneció. La ciudad tiene arreglo.']},
 {a:'scumbag',b:'iceberg',c:['expediente','El Sumario',2,9,5,2,'castizo',0,'Cuanto más abajo, más nombres. Secreto de sumario.']},
 {a:'cunao',b:'senalador',c:['cadena','Cadena de Audios del Cuñao',0,9,6,3,'castizo',2,'Llegó a todos los grupos antes del vermú.']},
 {a:'tortilla',b:'dosespanas',c:['tercera','La Tercera Orilla',3,11,6,2,'castizo',1,'Ni con cebolla ni sin: con lo que haya.']},
 {a:'sobre',b:'enchufado',c:['cajab','Contabilidad en B',4,10,5,4,'castizo',2,'Una libreta que lo explicaba todo.']},
 {a:'pitillo',b:'portada',c:['exclusiva','La Exclusiva del Pitillo',3,11,5,4,'castizo',2,'Portada, sumario y calada. Ocho días en el quiosco.']},
 {a:'mapache',b:'perrochill',c:['zoologico','El Zoológico Electoral',5,10,6,1,'castizo',1,'Un mapache y un perro bailando sobre las ruinas. Lo más visto del año.']},
 {a:'pole',b:'shurmano',c:['hilomitico','El Hilo Mítico',2,10,6,2,'castizo',1,'Cuarenta páginas, capturas y un tochaco. Se archiva para siempre.']},
 {a:'opositor',b:'fijodisc',c:['plaza','La Plaza en Propiedad',0,11,8,1,'castizo',1,'Aprobó. Nadie se lo cree. Él tampoco.']},
 {a:'hastaluego',b:'portada',c:['telebasura','Telebasura Total',5,11,4,4,'castizo',3,'Plató, portazo y portada. El país no habla de otra cosa.']},
 {a:'cunao',b:'linkedin',c:['cunaocoach','El Cuñao Coach',0,10,5,3,'castizo',2,'Ahora cobra por los consejos que antes daba gratis.']},
 {a:'menu',b:'vuelvamanana',c:['programa','El Programa Electoral',3,11,6,2,'castizo',1,'Primero, promesas. Segundo, más promesas. El postre no entra.']},
 {a:'guiri',b:'zulo',c:['pisoturistico','Piso Turístico Exprés',3,10,5,4,'castizo',2,'Ayer era tu casa. Hoy tiene candado de llaves en la puerta.']},
 {a:'abuelatoper',b:'cunao',c:['domingo','Comida Familiar de Domingo',0,10,7,2,'castizo',1,'Paella, cuatro horas de sobremesa y la política en el café.']},
 {a:'plasma',b:'milibro',c:['ruedaperfecta','La Rueda de Prensa Perfecta',5,11,5,4,'castizo',2,'En plasma, sin preguntas y hablando de su libro.']},
 {a:'mocion',b:'sorpasso',c:['vuelco','El Vuelco',4,11,5,3,'castizo',0,'Moción, sorpasso y repetición electoral en el mismo mes.']}
];

const ADV=[
 {id:'trolls',n:'Granja de Trolls',ab:'GT',d:'+2 viral por meme jugado en un distrito con 20% o más de trolls.'},
 {id:'pauta',n:'Dueño de la Publicidad Institucional',ab:'PI',d:'+1 viral permanente por cada mes que lo tengas.'},
 {id:'cm',n:'Community Manager Quemado',ab:'CM',d:'Viral ×1,5. Cada meme quema +1 de odio.'},
 {id:'encuesta',n:'Cocinero de Encuestas',ab:'CE',d:'Las cuotas bajan un 15%.'},
 {id:'noqui',n:'Enchufado Infiltrado',ab:'EI',d:'Puedes jugar 4 memes al mes en vez de 3.'},
 {id:'abogado',n:'Abogado de Medios',ab:'AM',d:'Cada meme quema 1 de odio menos.'},
 {id:'primo',n:'El Primo en la Universidad',ab:'PU',d:'Armazones +3 viral.'},
 {id:'barra',n:'Ultras del Fondo Sur',ab:'US',d:'Los memes en el Polideportivo hacen el doble de habla.'},
 {id:'cura',n:'Cura Influencer',ab:'CI',d:'En la Iglesia ningún linaje encaja mal: el encaje negativo cuenta como 0.'},
 {id:'bot',n:'Bot de Madrugada',ab:'BM',d:'Los memes pegados en la ciudad suman el doble de habla.'},
 {id:'data',n:'Científico de Datos',ab:'CD',d:'Viral ×2 si juegas 3 memes en 3 distritos distintos.'},
 {id:'editor',n:'Editor de Bulos',ab:'EB',d:'Los memes bulo suman +4 viral.'},
 {id:'puntero',n:'Cacique de Pueblo',ab:'CP',d:'+40 habla a cada meme jugado en el distrito del leak.'},
 {id:'vocero',n:'Tertuliano Todoterreno',ab:'TT',d:'Memes eco: +1 viral por cada meme ya pegado en ese distrito.'},
 {id:'tiktoker',n:'Streamer Exiliado en Andorrilla',ab:'SA',d:'Los memes con Resonancia 3 o menos suman +30 habla.'},
 {id:'periodista',n:'Periodista de las Cloacas',ab:'PC',d:'El leak da +6 viral en vez de +3.'},
 {id:'abuela',n:'Abuela del Grupo de Guasap',ab:'AW',d:'Los memes eco se quedan pegados un mes más.'}
];

const TRAITS=[
 {id:'carisma',t:'Carismático',d:'+1 viral por meme'},
 {id:'calle',t:'De barrio',d:'+20 habla en memes castizos'},
 {id:'nativo',t:'Habla en potaxie',d:'Señal +2 viral'},
 {id:'orador',t:'Orador de mitin',d:'Verbo +2 viral'},
 {id:'academico',t:'Doctor (con tesis de verdad)',d:'Armazones +2 viral'},
 {id:'millonario',t:'Hijo de notario',d:'Empieza con un asesor'},
 {id:'militante',t:'Militante incansable',d:'Cambia la mano 2 veces al mes'},
 {id:'meme',t:'Meme viviente',d:'Rostros +2 viral'}
];

const FLAWS=[
 {id:'pasado',t:'Pasado oscuro',d:'Empieza con 4 de odio en una facción'},
 {id:'aburrido',t:'Soso',d:'−10 habla por meme'},
 {id:'bocon',t:'Bocazas',d:'+1 odio por meme en el Cabildo'},
 {id:'sincalle',t:'Nunca pisó un campo',d:'Polideportivo −1 viral'},
 {id:'alergico',t:'Alérgico a los bulos',d:'Los bulos queman +2 de odio'},
 {id:'lento',t:'Lento de reflejos',d:'Los memes duran un mes menos pegados'}
];

const FIRST=['Paco','Mari Carmen','Jorge','Begoña','Íñigo','Lucía','Manolo','Rocío','Álvaro','Nuria','Xavi','Inma','Borja','Amparo','Rubén','Ainhoa','Pepe','Montse','Iker','Vicenta','Toñi','Kevin','Yaiza','Fermín'];

const LAST=['García Lozano','Martín Ballesteros','Gómez Arrieta','López de Haro','Navarro Soler','Ortega Villa','Romero Puig','Vidal Ferrer','Herrero Lago','Sanz Blasco','Muñoz Roca','Iturbe','Peña Galindo','Castaño Rius','Ferrándiz','Quintanilla','del Pozo Seco'];

const PARTY=['Frente Insumiso','Plataforma de Afectados por Todo','Mareas Unidas del Ensanche','Partido del Balcón','Sindicato de Inquilinos Cabreados','Unión Vecinal Insomne','Bloque del Cercanías','La Comarca Existe','Movimiento Potaxie'];

const BIO_A=['Fue rider durante la crisis del 29.','Fue interina en un instituto de FP del sur de la ciudad.','Hacía directos de política desde un piso compartido en el Muelle.','Trabajó doce años en una ventanilla del Cabildo.','Fue portero suplente de un club que bajó tres veces de categoría.','Estudió Sociología y la dejó por un teleoperador.','Fue tertuliano de radio a las cuatro de la madrugada.','Opositó siete años a notarías y lo dejó a dos temas.','Durmió tres semanas en la acampada por la vivienda.','Fue concursante de un reality y la echaron la primera semana.','Fue fijo discontinuo en una fábrica de turrones.','Lleva cuatro convocatorias de oposición y dice que esta es la buena.'];

const BIO_B=['Se hizo conocido por un vídeo que nadie le pidió.','Tiene un hilo fijado que todavía genera peleas.','Nunca ganó nada, pero en su barrio todo el mundo lo saluda.','Dice que entró en política por un apagón.','Su mejor meme lo hizo su sobrino.','Lo echaron de un partido grande por contestar un audio.','Su abuela sale en todas sus fotos de campaña.','Una vez salió en una portada del corazón por error.','Hay un hilo mítico en un foro con su nombre.','Salió en un concurso de cocina de la tele y quemó la paella.'];

const BIO_C=['Su encuesta interna dice que puede ganar.','No tiene dinero. Te tiene a ti.','El Régimen todavía no se lo toma en serio.','Lo odian en un distrito y lo adoran en otro.','Promete abrir los cajones del Cabildo.','Vive de alquiler. Es su principal argumento.'];

const SLOGAN=['Ahora sí.','La ciudad es nuestra.','Sin miedo y sin casta.','Corruptópolis tiene arreglo.','Del barrio al Cabildo.','Que hablen. Que voten.','Ni un desahucio más.','No es crisis, es estafa.','Lo inteligente es votar.','Es por ti. Y por tu casero no.'];

const BOSSES=[
 {id:'desaforado',n:'Bernardo Trueno',t:'El Desaforado',
  lore:'Ex tertuliano de televisión que gritó tanto que acabaron votándolo. Gobierna desde el balcón del Cabildo, insulta a todo el mundo por la mañana y por la tarde se abraza con los mismos. Su lema de campaña es «Es el momento», y lo usa desde hace doce años. Jura que el ÍBICE le habla en sueños.',
  rule:'Bronca: agita el pueblo de un distrito y todo el odio que generes se duplica.',
  counter:'−2 viral a cada meme que juegues en el distrito marcado.',
  beat:'Expediente cerrado: el día de las elecciones se quedó afónico. Nadie notó la diferencia.',
  face:{skin:1,hair:4,hairC:'#6b4a2e',beard:1,brow:2,mouth:3,glasses:0,shirt:'#2a2a2a',tie:'#d23b3b',extra:''},
  intro:'¡Fuera todos! Menos yo. Yo me quedo.',
  taunts:['¿Memes? Yo soy un meme y gané.','El que critica es casta. El que aplaude también, pero de la buena.','Hoy no he insultado a nadie. Ah, no, espera, ahí va.','Mi economista es mi intuición. Mi intuición tiene un máster.','Lo vi en un sueño: mayoría absoluta.','Si me votáis, prometo dejar de gritar. Mentira.','¡A ese distrito lo pongo firme yo personalmente!','¡Sois todos unos g*****s! Bueno, casi todos.','Al que me critique lo mando a la m*****.','Las encuestas mienten. Las mías no: las mías las cocino yo.','Es el momento. Lo era también hace cuatro años.','Esta ciudad es muy ciudad y mucho ciudad. Fin de la cita.','Asín de claro.','He venido aquí a hablar de mi programa. No lo tengo.'],
  mid:'¡Contraofensiva! Que me traigan el megáfono.',final:'Esta ciudad la grito yo.'},
 {id:'tecnocrata',n:'Íñigo Valdemar',t:'El Tecnócrata',
  lore:'Fundó la consultora que gestiona los datos de la ciudad y luego la ciudad lo fichó para gestionarla mejor. Puerta giratoria de ida y vuelta. No hace campaña: compra el censo. Vive en un ático a precio de mercado de 1998. Dice que la democracia es un bug con buena prensa.',
  rule:'El Algoritmo: esconde los números de tus memes y castiga la Señal y los bots (−3 viral).',
  counter:'−30 habla a cada meme que juegues en el distrito marcado.',
  beat:'Expediente cerrado: sus servidores votaron por ti. Nadie sabe quién los configuró.',
  face:{skin:0,hair:1,hairC:'#c9c3b6',beard:0,brow:0,mouth:1,glasses:1,shirt:'#1e2a36',tie:null,extra:'turtle'},
  intro:'Ya sé a quién vas a votar. Lo sé desde 2027.',
  taunts:['Tu candidato tiene un 34% de probabilidad de llorar en directo.','No hago campaña. Hago actualizaciones.','La libertad es un parámetro.','El censo es un dataset con nostalgia.','Optimicé la ciudad. Sobraron personas.','Vuestros memes ya están en mi set de entrenamiento.','Cada clic vuestro me hace un poco más rico.','No odio a nadie. Odiar es ineficiente.','El proyecto es ilusionante. El vuestro no.','Son las seis y no he merendado. Siguiente pregunta.','Le voy a dar un dato. Me lo he inventado, pero es un dato.','Y hasta aquí puedo leer.'],
  mid:'Iniciando parche de seguridad democrática.',final:'Las elecciones son un trámite con interfaz.'},
 {id:'profeta',n:'Fray Celestino Prado',t:'El Profeta de la Plataforma',
  lore:'Dueño de la red social donde vive media ciudad. La convirtió en parroquia: los likes son diezmo y la moderación, absolución o pecado. Lleva siempre la misma camiseta gris y retransmite la misa del domingo desde un yate.',
  rule:'Moderación Divina: prohíbe un linaje entero. Esos memes no hacen habla.',
  counter:'+1 odio por cada meme que juegues en el distrito marcado.',
  beat:'Expediente cerrado: lo moderó su propio algoritmo. Recurrió. Sigue esperando respuesta.',
  face:{skin:1,hair:2,hairC:'#3a2a1e',beard:0,brow:1,mouth:2,glasses:0,shirt:'#8a8f99',tie:null,extra:'halo'},
  intro:'Bienvenidos a la comunidad. Por favor, aceptad los términos.',
  taunts:['Cada like es una oración. Cada share, un milagro.','No censuro. Bendigo el alcance.','Hoy moderamos con amor.','La camiseta gris es humildad. Tengo cuatrocientas.','Vuestros datos están a salvo. En mi nube. En el cielo.','El algoritmo da y el algoritmo quita.','Rezad por vuestro engagement.','Que Dios os b******… digo, os bendiga.','Lo que no sale en mi feed no existe.','Los influencers no cobran del dinero público. Cobran del mío.','Un poquito de por favor en los comentarios.','Reenvía este mensaje a diez fieles o pierdes el alcance.'],
  mid:'Momento de oración: ciertos memes dejan de existir.',final:'Hágase mi feed.'}
];

const DIARIOS=['El Paíz','El Mundillo','ABZ','La Razón Pura','elDiario.ex','El Confidencialísimo','Telecirco 24h','La Vanguardia del Muelle','Diez Minutos y Medio','Radio Tertulia'];

const REACT=[
 ['menudo zasca','esto es oro','se ha liado parda','me c**o en todo','lo has roto','la has liado parda','me meo'],
 ['ESTO.','+1','pole','x2','sitio','first page'],
 ['¿y quién lo paga?','sigue el dinero','fuente: mi cuñao','cortina de humo','eso es un bulo','red flag'],
 ['[moderado]','denunciado','ojo con las normas','hilo cerrado'],
 ['¡TORERO!','basado','lo remezclo','potaxie','fife total','+1000 aura','to flama','y la queso'],
 ['Excelente propuesta 👍','Totalmente de acuerdo','#Corruptópolis2032','Es el momento 🇪🇸','Un poquito de por favor 🙏']
];

const MONTHS=['Oct 2031','Nov 2031','Dic 2031','Ene 2032','Feb 2032','Mar 2032','Abr 2032','May 2032','Jun 2032','Jul 2032','Ago 2032','Elecciones'];

const GROUP=['Los estibadores del Puerto','Los concejales del Cabildo','La curia de la Iglesia','Los ultras del Polideportivo','La asamblea de estudiantes','Los mandos de la Marina'];

const WHO=['Un estibador del Puerto','Una concejala del Cabildo','Un cura de la Iglesia','El capo de los ultras','Una portavoz de la asamblea de estudiantes','Un coronel de la Marina'];

const EVENTS=[
 {id:'declaraciones',w:4,who:'{G}',t:'En {D} están que trinan por unas declaraciones del candidato. Exigen una disculpa pública.',si:['Disculparse','Mejora mucho la relación con {D}: −6 odio'],no:['Redoblar','El candidato lo repite más alto: +3 odio en {D}']},
 {id:'puteada',w:2,who:'{W}',t:'El candidato soltó «me c**o en la p*** madre que os p***ó» en una radio de {D}. Está en todas partes.',si:['Pedir perdón','−4 odio en {D}'],no:['Hacerlo camiseta','«Me Gusta la Fruta» entra al mazo · +2 odio en {D}']},
 {id:'periodista',w:2,who:'Periodista de las cloacas',t:'Tengo un dosier sobre {D}. Te lo paso si me haces portavoz.',si:['Publicarlo','+3 viral en {D} este mes · +2 odio en {D}'],no:['No, gracias','Nada cambia']},
 {id:'pacto',w:1,who:'boss',t:'Baja el tono en {D} y te bajo la cuota. Entre nosotros.',si:['Aceptar el pacto','Cuota −25% este mes · +2 odio en todas las facciones'],no:['Rechazar','El Régimen se ofende: cuota +10% este mes']},
 {id:'streamer',w:1,who:'Un streamer de {D}',t:'¿El candidato se viene a mi directo esta noche? Somos cuarenta mil.',si:['Ir','«Directo del Concejal» entra al mazo · +1 odio en {D}'],no:['Mandar un audio','Nada cambia']},
 {id:'tuit',w:2,who:'Community manager',t:'El candidato tuiteó a las 3 de la madrugada contra {D}: «¡Sois todos unos h********!». ¿Lo borramos?',si:['Borrarlo','−1 cambio de mano este mes'],no:['Mantenerlo','+2 viral en todos los memes este mes · +2 odio en {D}']},
 {id:'bots',w:1,who:'Vendedor de bots',t:'Liquido una granja de veinte mil cuentas, todas de {D}. Precio de amigo.',si:['Comprar','Asesor Granja de Trolls si tienes hueco · +3 odio en {D}'],no:['No','Nada cambia']},
 {id:'tio',w:1,who:'El cuñao del candidato',t:'He reenviado un audio tuyo al grupo de {D}. Ya está en todas partes. Perdona.',si:['Defenderlo','«El Cuñao» entra al mazo · +1 odio en {D}'],no:['Desmentirlo','Pierdes un meme al azar del mazo']},
 {id:'favor',w:2,who:'{W}',t:'Necesitamos un favor: entradas, un autobús y una nevera. Para {D}, claro.',si:['Hacerles el favor','−3 odio en {D} · +2 odio en el Cabildo'],no:['Negarse','+2 odio en {D}']},
 {id:'acto',w:2,who:'{W}',t:'Te invitamos a un mitin en {D}. Va a estar a reventar.',si:['Ir','−3 odio en {D} · +1 odio en todas las demás'],no:['Faltar','Nada cambia']},
 {id:'sobre',w:1,who:'Alguien de {D}',t:'Un sobre. Sin remitente. Bastante gordo.',si:['Abrirlo','Un asesor al azar · 50% de que se sepa: +4 odio en {D}'],no:['Devolverlo','+1 odio en {D}']},
 {id:'luz',w:1,who:'Vecinos de {D}',t:'Apagón en {D}. Desde hace tres días. ¿Mandamos generadores?',si:['Mandar','−3 odio en {D} · {D} se ilumina · −1 jugada este mes'],no:['No hay dinero','+2 odio en {D}']},
 {id:'remera',w:1,who:'Un tendero del mercadillo de {D}',t:'Tu meme ya es camiseta en el mercadillo de {D}. ¿Cobramos derechos?',si:['Cobrar','+60 habla en el primer meme que juegues este mes'],no:['Liberarlo','Los memes pegados en la ciudad duran un mes más']},
 {id:'debate',w:1,who:'Cadena de televisión',t:'Debate a cinco en directo desde {D}, mañana por la noche. ¿Va el candidato?',si:['Ir al debate','Moneda al aire: cuota −20% o +20% este mes'],no:['Atril vacío','+1 odio en todas las facciones']},
 {id:'hacker',w:1,who:'Hacker anónimo',t:'Tengo el censo completo de {D}. Con direcciones.',si:['Comprarlo','Ves los números aunque el Régimen los oculte · +3 odio en {D}'],no:['Denunciarlo','−1 odio en todas las facciones']},
 {id:'marcha',w:1,who:'{G}',t:'Mañana hay manifestación en {D}. Desde la plaza hasta el Cabildo. ¿Te vienes?',si:['Manifestarse','−3 odio en {D} · +2 odio en la Marina'],no:['Quedarse al margen','+2 odio en {D}']},
 {id:'encuesta',w:1,who:'Demoscópica de confianza',t:'Te damos ganador en {D} por doce puntos. Solo tienes que difundirla.',si:['Difundirla','+3 viral en todos los memes este mes · cuota +10%'],no:['Ignorarla','Nada cambia']},
 {id:'abogado',w:1,who:'Abogado de la campaña',t:'Un periódico de {D} nos quiere demandar. Podemos negociar y quitarte un meme de encima.',si:['Negociar','Sacas del mazo tu meme más flojo'],no:['Dejarlo','Nada cambia']},
 {id:'mural',w:1,who:'Grafitero de {D}',t:'Quiero pintar la cara del candidato en una medianera de {D}.',si:['Venga','{D} se ilumina · −1 odio en {D}'],no:['Mejor no','Nada cambia']},
 {id:'operativo',w:1,who:'{W}',t:'Hay un «control rutinario» delante del mitin de mañana en {D}. Casualidad.',si:['Suspender el mitin','−2 odio en {D} · −1 cambio de mano este mes'],no:['Hacerlo igual','+3 odio en {D} · +4 viral en {D} este mes']},
 {id:'mutacion',w:1,who:'Grupos de Guasap de {D}',t:'Uno de tus memes ha mutado solo en los grupos de {D}. Ahora dice otra cosa y prende más.',si:['Adoptar la mutación','Un meme al azar de tu mazo gana +2 de Resonancia'],no:['Volver al original','Nada cambia']},
 {id:'filtracion',w:1,who:'boss',t:'Hemos filtrado tus chats con gente de {D}. Un saludo.',si:['Responder con humor','+3 viral este mes · +1 odio en todas las facciones'],no:['Guardar silencio','Las luces de la ciudad bajan un poco']},
 {id:'spot',w:1,who:'Productora de {D}',t:'Un anuncio en prime time. Para pagarlo hay que recortar algo.',si:['Pagarlo','+1 jugada este mes · pierdes un meme al azar'],no:['Seguir en redes','Nada cambia']},
 {id:'desahucio',w:2,who:'Plataforma de afectados de {D}',t:'Mañana desahucian a una vecina de 87 años en {D}. Las cámaras ya están. ¿Vienes?',si:['Plantarse en la puerta','−4 odio en {D} · +2 odio en {P}'],no:['Mandar un comunicado','+2 odio en {D}']},
 {id:'rua',w:1,who:'Peña futbolera de {D}',t:'¡Campeones otra vez! La rúa de la selección pasa por {D}. ¿Te subes al autobús descapotable?',si:['Subirse al autobús','+4 viral en {D} este mes · +1 odio en {U}'],no:['Verlo por la tele','Nada cambia']},
 {id:'turistas',w:1,who:'Vecinos de {D}',t:'Pistolas de agua contra los turistas en {D}: «Tourists go home». Te piden que te mojes.',si:['Mojarse','−3 odio en {D} · +2 odio en {P}'],no:['Ni frío ni calor','+1 odio en {D}']},
 {id:'acampada',w:1,who:'{G}',t:'Acampada por la vivienda en la plaza de {D}. El atestado policial enseña como prueba un cuchillo de untar y un táper de hummus.',si:['Dormir en la acampada','−4 odio en {D} · +2 odio en {M}'],no:['Apoyar desde el sofá','+1 odio en {D}']},
 {id:'atico',w:1,who:'Una inmobiliaria amiga de {D}',t:'Te alquilamos un ático en {D} a precio de mercado… de 1998. Nadie se va a enterar.',si:['Aceptar el ático','+1 jugada este mes · 50% de que se sepa: +4 odio en {D}'],no:['Seguir en el piso compartido','−1 odio en todas las facciones']},
 {id:'eclipse',w:1,who:'Community manager',t:'Mañana hay eclipse total y nadie va a mirar otra cosa. ¿Aprovechamos para enterrar lo de {D}?',si:['Cortina de humo','−2 odio en todas las facciones · −2 viral este mes'],no:['Mirar el eclipse con gafas homologadas','Nada cambia']},
 {id:'belen',w:1,who:'{W}',t:'El Cabildo quiere quitar el belén de la plaza de {D} y poner una rotonda. Te piden que te mojes.',si:['Defender el belén','−3 odio en la Iglesia · +2 odio en la Universidad'],no:['Ni belén ni rotonda','+1 odio en {D}']},
 {id:'campanadas',w:1,who:'Cadena de televisión',t:'Te ofrecemos dar las campanadas desde un balcón de {D}. El vestido lo ponemos nosotros.',si:['Dar las campanadas','+3 viral en todos los memes este mes · 30% de atragantarte: +3 odio en {D}'],no:['Comerse las uvas en casa','Nada cambia']},
 {id:'ninot',w:1,who:'Comisión fallera de {D}',t:'Hemos hecho un ninot gigante del candidato para la falla de {D}. Arde el día 19.',si:['Posar con el ninot','«El Ninot Indultado» entra al mazo · +1 odio en {D}'],no:['Pedir que lo quiten','+2 odio en {D} · −1 odio en el Cabildo']},
 {id:'cocina',w:1,who:'Productora de {D}',t:'Concurso de cocina de famosos grabado en {D}. Puedes salir trending o con la boca negra de tinta de calamar.',si:['Entrar al concurso','Moneda al aire: +4 viral este mes o +3 odio en {D}'],no:['Mandar a un asesor','Nada cambia']},
 {id:'hilo',w:1,who:'Un forero de {D}',t:'Hay un hilo mítico sobre el candidato: cuarenta páginas, capturas y un tochaco. ¿Entras a contestar?',si:['Hacer la pole','«Pole en el Hilo Mítico» entra al mazo · +2 odio en {D}'],no:['No alimentar al troll','−1 odio en {D}']}
];

const APOLOGY={declaraciones:true,puteada:true};

function evText(t,d){return t.replace(/\{P\}/g,d===0?'el Cabildo':'el Puerto').replace(/\{U\}/g,d===4?'la Iglesia':'la Universidad').replace(/\{M\}/g,d===5?'el Cabildo':'la Marina').replace(/\{D\}/g,D[d].n).replace(/\{G\}/g,GROUP[d]).replace(/\{W\}/g,WHO[d])}

const ELEC_LINES=['Participación récord en los colegios','Falta por contar el voto por correo','Interventores denuncian papeletas con memes','El Régimen pide prudencia','La resistencia lo celebra antes de tiempo','Se cae la web de resultados, otra vez','Un interventor se durmió abrazado a la urna','Hay papeletas con pegatinas de ¡TORERO!','Colas de dos manzanas en la Marina','En la Universidad cuentan a mano y en voz alta','Llegan los votos del extranjero, tarde como siempre','El voto rural cambia la tendencia','Un interventor grita «la he liado parda» y se reinicia el recuento','En el foro ya hay hilo: «resultados en directo, pole»','Un presentador da las campanadas por error a las doce de la noche'];

const STARTERS=new Set(['torero','cunao','npc','rana-vermu','rana-copium','rana-triste','ecce','relaxing','troll','tortilla','zulo','dospaneles','casta','sobre','pocodeporfavor','mapache','andorra','vineboom']);

/* ---------- textos del paquete que usa el motor ----------
 * Leaks de las reglas v2, heridas, misiones y favores de la ficha, y las noticias que deja cada evento.
 * Antes vivían en src/motor.js; son lore de España, así que viajan con el paquete (fase I2.3).
 * Las noticias llevan huecos {d} que el motor rellena (PT en src/motor.js). */
const A09 = ['El presupuesto de convivencia se fue en publicidad institucional.','Pisos de 25 m² a precio de chalet: los jóvenes ya no alquilan, heredan o se van.','Ofrecen empleo fijo discontinuo garantizado a cambio de fichaje biométrico.','Medicamentos a precio libre: la farmacia del Muelle cobra por pastilla.','Se filtra que el censo se vende por portal y escalera.','Un comité de moderación aprueba cada publicación antes de salir.','Un juzgado retransmite en directo y es lo más visto de la semana.','Apagón programado en los barrios que no votaron bien.','Proponen que el Meme de la Semana lo elija el Gobierno.','Desahucio exprés en el Muelle: la policía llegó antes que la orden.','Huelga de Cercanías: el Régimen fija servicios mínimos del 90%.','Vacunación obligatoria con multa y QR en la puerta.','Requisa digital: piden desbloquear el móvil en cada control.','Trending oculto: las métricas desaparecen de la red oficial.','Cita previa obligatoria para todo, con espera de seis meses.','Un centro de datos gasta más agua que tres barrios juntos.','Un deepfake del candidato opositor circula por los grupos de la familia.','Cuota de minutos por facción en la televisión pública.','Ordenanza de silencio: prohibidos campanas y tambores de Semana Santa.','Escolta armada para la procesión de la Virgen del Muelle.','Toque de queda en la Marina «por maniobras».','La Universidad pierde su presupuesto por un tuit.','El Polideportivo se vende a un fondo de inversión con sede en Andorrilla.','Se filtran los chats del Cabildo con los ultras del Fondo Sur.','Un portal entero de pisos turísticos: candados de llaves y ni un vecino.','El Cabildo inaugura por tercera vez la misma rotonda.','Las comisiones de unas mascarillas aparecen en una cuenta de Andorrilla.','El jefe de gabinete vive en un ático del Cabildo a precio de mercado de 1998.','El Cabildo cede la gestión de los papeles a una facción «ya que no hay dinero».','Atestado policial: un cuchillo de untar y un táper de hummus, «armas de la acampada».','Un exministro fuma en rueda de prensa mientras le leen el sumario.','El Régimen anuncia el eclipse como un logro de gestión.','Los fijos discontinuos desaparecen de la estadística del paro: el Régimen celebra el pleno empleo.','El aceite se vende en la joyería del Muelle, al lado de los relojes.','Para pedir cita previa en la Oficina de Empleo hay que pedir antes cita previa.','Se alquila habitación en un pasillo del Ensanche: 400 € y sin ventana.','El tren de Cercanías ya cuesta más que el vuelo al mismo sitio.','El Cabildo retira el belén de la plaza y pone una rotonda con luces.','La falla de este año indulta al ninot del Régimen por «voto popular».','Un hilo mítico del foro desvela los gastos de representación del Cabildo.'];
const HERIDAS={
  periodista:{t:'El dosier de las cloacas'},bots:{t:'La granja de bots'},hacker:{t:'El censo robado'},
  sobre:{t:'El sobre gordo',sabe:1},atico:{t:'El ático de 1998',sabe:1}
};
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
const PACK_TXT={
  'ev.sobre':'<b>El Paíz</b> · Se filtra el sobre de {d}.',
  'ev.debate_gana':'<b>Telecirco 24h</b> · El candidato gana el debate.',
  'ev.debate_blanco':'<b>Telecirco 24h</b> · El candidato se queda en blanco en el debate.',
  'ev.atico':'<b>elDiario.ex</b> · Se publica el contrato del ático en {d}.',
  'ev.campanadas':'<b>Telecirco 24h</b> · El candidato se atraganta con la tercera uva en {d}.',
  'ev.cocina_gana':'<b>Telecirco 24h</b> · El candidato gana la prueba de exteriores.',
  'ev.cocina_pierde':'<b>Diez Minutos y Medio</b> · El candidato, con la boca negra en prime time.',
};
