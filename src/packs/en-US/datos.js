/* Corruptópolis · content pack en-US (Yankee · English, the universal pack)
 * City, districts, memes, advisors, candidates, bosses, events and headlines.
 * Same cards as every other pack (same id, family, numbers and mode): only the name,
 * caption, drawing and lore change. tests/paquetes.test.mjs checks that the mechanics
 * and the length of every list match the Spanish pack, so the daily challenge is the
 * same game everywhere.
 * The engine (index.html) holds no lore text: it reads it from here.
 */
const PACK={id:'en-US',pais:'US',idioma:'en',nombre:'United States',ciudad:'Corruptópolis',lore:'USA',rio:'POTOMUCK RIVER',local:'yankee'};

const D=[
 {n:'Dockside',r:'economic',lm:'Pier 47 · Hedge Fund Towers',key:'q'},
 {n:'City Hall',r:'political',lm:'The Rotunda · The Oval-ish Office',key:'w'},
 {n:'Steeple Hill',r:'religious',lm:'Prosperity Megachurch · Drive-Thru Chapel',key:'e'},
 {n:'Arena Park',r:'cultural',lm:'Freedom Dome · The Nosebleeds',key:'a'},
 {n:'College Hill',r:'scientific',lm:'Ivy-Adjacent University on the Potomuck',key:'s'},
 {n:'Fort Freedom',r:'military',lm:'The Pentagonish · Shipyard Barracks',key:'d'}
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

const LIN=['Faces','Amphibians','Fossils','Frames','Verb','Signal'];

const PUEBLO=['trolls','clones','fudders','jannies','memers','bots'];

const MODO_ES=['Strike','Echo','Army','Hoax'];

const MODO_D=['One hard hit. Works well on trolls.','Repeat until it saturates. Pays off with clones, memers and bots; +1 viral if you already played in that district this month.','An army of fake accounts faking support. Bots love it. Burns +1 hate.','Hoax: an edit or a deepfake. Catches fire with fudders and trolls. +1 viral, burns +2 hate.'];

const POOL=[
 ['npc','NPC Gray Face',0,4,4,2,'global',1,'The crowd that repeats what the TV said.'],
 ['torero','BASED!',0,5,4,3,'yankee',1,'Cheers everything his idol does. Everything is based.'],
 ['mandibula','Stone Jaw',0,4,4,2,'global',0,'Nods. Ends the debate.'],
 ['senalador','Crying Pointer',0,4,3,3,'global',0,'"Look what he said in 2014!"'],
 ['doomer','Balcony Doomer',0,3,4,1,'global',1,'The city falls apart and he smokes.'],
 ['bota','Boot Caricature',0,6,3,5,'global',0,'Order, now. Iron fist for everyone else.'],
 ['cunao','Uncle at Thanksgiving',0,4,5,2,'yankee',1,'Knows everything. Explains it over turkey.'],
 ['aplauso','The 7 PM Clap',0,4,5,1,'yankee',1,'The whole block at the windows. Nobody remembers for whom.'],
 ['portero','Goalie with Iced Coffee',0,5,4,2,'yankee',0,'The rival never shoots. You, iced coffee.'],
 ['jubilado','Retiree Watching Roadwork',0,4,5,1,'yankee',1,'Supervises the city from behind the fence.'],
 ['perrochill','Chill Dog',0,4,5,1,'yankee',1,'Smiles while City Hall burns. Total peace.'],
 ['rana-engreida','Smug Frog',1,5,4,3,'global',1,'Silent victory.'],
 ['rana-payaso','Clown Frog',1,5,3,4,'global',3,'You laughed. Now it governs.'],
 ['rana-copium','Copium Frog',1,4,4,2,'global',1,'Defeat plus denial.'],
 ['rana-rey','Crowned Frog',1,5,4,4,'global',2,'Memetic coronation.'],
 ['rana-triste','Sad Frog',1,3,4,1,'global',1,'The leak that hurts.'],
 ['rana-arma','Armed Frog',1,6,2,5,'global',0,'Fort Freedom smiles. Careful.'],
 ['rana-vermu','Frog with a Martini',1,4,5,1,'yankee',1,'No rush. Sunday, olives and the debate.'],
 ['troll','Troll Face',2,4,3,3,'global',0,'Problem?'],
 ['desafio','Challenge Accepted',2,3,3,1,'global',0,'Accepting the dilemma.'],
 ['yuno','Y U NO, City Hall',2,4,3,2,'global',0,'Demands in all caps.'],
 ['scumbag','Scumbag Councilman',2,5,4,3,'global',2,'Promises a hospital, opens a parking lot.'],
 ['mesa','Table Flip',2,3,2,2,'global',0,'Institutional rage.'],
 ['ecce','The Restored Statue',2,5,5,2,'yankee',1,'The restoration that got more famous than the original.'],
 ['votante','Lonely Voter',2,3,4,1,'global',0,'Went to vote. Nobody else did.'],
 ['cuantocabron','Rage Comic',2,4,4,2,'yankee',0,'A 2010 rage comic still getting forwarded.'],
 ['relaxing','The Latte Pitch',2,5,4,2,'yankee',1,'Startup jargon selling the city over oat milk.'],
 ['cuadrante','2×2 Grid',3,5,5,2,'global',1,'Everything fits in four boxes.'],
 ['midwit','Midwit Bell Curve',3,5,4,3,'global',0,'The extremes agree.'],
 ['iceberg','The Lobbyist Iceberg',3,4,5,2,'yankee',1,'The deeper you go, the more lobbyists.'],
 ['cerebro','Expanding Brain',3,4,4,1,'global',1,'Escalating opinions.'],
 ['dospaneles','Two Panels: No / Yes',3,4,4,1,'global',0,'A versus B.'],
 ['cambiame','Change My Mind',3,5,4,3,'global',0,'A thesis on a sign.'],
 ['alineamiento','Alignment Chart',3,5,5,2,'yankee',1,'Nine boxes, nine traitors.'],
 ['taifas','Map of the 50 Fiefdoms',3,5,4,3,'yankee',0,'Fifty governors fighting over the same pie.'],
 ['cis','Cooked Poll',3,4,4,2,'yankee',2,'Whoever pays the pollster wins.'],
 ['tortilla','Pineapple on Pizza?',3,5,5,1,'yankee',1,'The only divide that unites the nation.'],
 ['zulo','Shoebox Studio',3,5,4,3,'yankee',1,'180 sq ft, sunny, $3,100 a month. Ideal for couples.'],
 ['portada','Tabloid Cover',3,5,4,3,'yankee',0,'"At my limit: I can\'t take it anymore." Works for any cabinet member.'],
 ['casta','The Swamp',4,6,5,4,'yankee',0,'Total epithet. Works for anyone who isn\'t you.'],
 ['sobre','The Envelope',4,4,3,2,'yankee',2,'Cash. No receipt.'],
 ['enchufado','Nepo Baby',4,4,4,2,'yankee',1,'Got in through the back door. Everyone knows him.'],
 ['dosespanas','The Two Americas',4,5,5,4,'yankee',1,'Always us versus them. Since forever.'],
 ['norepresentan','We Are the 99%',4,6,5,4,'yankee',0,'The packed park of 2011 still echoes.'],
 ['fruta','Bless Your Heart',4,5,4,4,'yankee',0,'An insult in code. Already on T-shirts.'],
 ['frankenstein','Frankenstein Coalition',4,5,4,3,'yankee',1,'Stitched-together pieces that still walk.'],
 ['okupa','Squatter Alert!',4,5,3,4,'yankee',2,'Your house, on the six o\'clock news.'],
 ['vecino','Thoughts and Prayers',4,4,5,1,'yankee',1,'State-issued redundancy. End of statement.'],
 ['cincocomido','I Don\'t Recall',4,4,3,2,'yankee',1,'Universal excuse to dodge any question at a hearing.'],
 ['paratrato','The Freudian Slip',4,5,3,3,'yankee',0,'The slip that told the truth on the Senate floor.'],
 ['seisadjetivos','The Six Adjectives',4,6,3,5,'yankee',0,'Useless, liar, crook… read aloud in committee.'],
 ['audio','Leaked Audio',5,6,3,6,'global',3,'Seven minutes. Nobody knows who is talking.'],
 ['debatefake','Five-Way Debate Deepfake',5,7,2,6,'global',3,'The rival said what he never said.'],
 ['phonk','Phonk Edit',5,5,3,2,'global',1,'Slow motion, blown-out bass.'],
 ['poster','Baroque AI Poster',5,4,4,2,'global',2,'Propaganda that shines.'],
 ['vineboom','Vine Boom',5,3,2,1,'global',0,'Instant punchline.'],
 ['stream','Councilman Live',5,5,3,2,'global',1,'Four viewers. One is his mom.'],
 ['andorra','Moving to Tax Island',5,5,3,3,'yankee',1,'Goodbye video with fiscal tears.'],
 ['velada','Influencer Boxing Night',5,6,3,2,'yankee',0,'Boxing between influencers. Super Bowl ratings.'],
 ['crucero','The Bus to the Rally',5,5,4,3,'yankee',0,'Free hot dogs, a bus and attendance taken. Nobody knows whose rally it is.'],
 ['mapache','Dancing Trash Panda',5,5,4,2,'yankee',1,'Spins and spins. Nobody knows why.'],
 ['pitillo','The Ex-Secretary\'s Vape',5,6,3,5,'yankee',2,'A puff in the middle of a press conference. Indictment pending.'],
 ['yate','Influencer on a Yacht',5,4,4,4,'yankee',2,'Luxury at sea while Dockside can\'t make rent.'],
 ['shurmano','Reply Guy',0,4,4,2,'yankee',1,'Signs off with the car he doesn\'t own. Ratio.'],
 ['linkedin','LinkedIn Founder',0,4,4,2,'yankee',2,'Always in growth mode. Gym selfie.'],
 ['opositor','Eternal Bar Exam Taker',0,3,6,1,'yankee',1,'Fourth attempt. Neon highlighter.'],
 ['taxista','Opinionated Cab Driver',0,5,4,3,'yankee',0,'"An iron fist would fix this in two days."'],
 ['cayetano','The Country Club Kid',0,5,4,3,'yankee',0,'Boat shoes, a ranch upstate and a flag in his bio.'],
 ['mileurista','The 35-Year-Old Gig Worker',0,4,5,1,'yankee',1,'Lives in his childhood bedroom. With the poster.'],
 ['ninot','The Parade Balloon',0,5,5,2,'yankee',1,'A giant inflatable of your face. Deflates on live TV.'],
 ['rana-oposita','Frog Studying for the Bar',1,4,6,1,'yankee',1,'Chapter 47 of 90. Forty-three to go.'],
 ['rana-uvas','Choking Frog',1,4,4,2,'yankee',1,'Was on the sixth grape when the ball dropped.'],
 ['pole','First!',2,4,3,2,'yankee',0,'First to comment. Adds nothing.'],
 ['cadenacorreo','Chain Email',2,4,5,2,'yankee',1,'"Forward to ten people or a ghost visits you."'],
 ['nick','Screen Name with Hearts',2,3,5,1,'yankee',1,'xX_CiTy_HaLL_Xx ♥ status: away.'],
 ['var','Endless Instant Replay',3,5,4,3,'yankee',0,'A six-minute review to decide nothing.'],
 ['sixtina','The Sistine Handoff',3,5,5,1,'global',1,'An old finger and a young one. Passing the torch.'],
 ['pasillo','Room in a Hallway, $1,400',3,5,4,3,'yankee',1,'No window, lots of charm, utilities extra.'],
 ['aceite','Liquid Gold',3,4,4,2,'yankee',1,'You used to buy eggs. Now you invest in them.'],
 ['citaprevia','DMV Appointment in Three Months',3,4,5,2,'yankee',0,'To book an appointment, first book an appointment.'],
 ['liadoparda','I Messed Up Big Time',4,5,4,2,'yankee',0,'Universal confession before the catastrophe.'],
 ['sabencomo','Why Did You Invite Me?',4,5,4,3,'yankee',0,'"You know how I get…" The truth of the drinker.'],
 ['pocodeporfavor','A Little Decorum, Please',4,4,5,1,'yankee',1,'Asking for calm from the hallway while the building burns.'],
 ['milibro','I\'m Here to Talk About My Book',4,5,4,2,'yankee',0,'Textbook dodge. Works for any question.'],
 ['hastaaqui','We\'ll Be Right Back',4,4,4,1,'yankee',1,'End of questions. Back after the break.'],
 ['asindeclaro','Period.',4,4,4,2,'yankee',0,'Ends the debate by force, not by reason.'],
 ['dato','Let Me Give You a Fact',4,5,3,3,'yankee',0,'The setup for the dunk. The fact doesn\'t matter.'],
 ['fijodisc','Independent Contractor',4,4,4,2,'yankee',2,'Has invoiced the same boss for ten years. Counts as an entrepreneur.'],
 ['aura','+1000 Aura',4,4,3,2,'global',1,'Aura up. Sense down.'],
 ['risitas','The Giggler',5,5,4,2,'global',1,'Tells how he got scammed and can\'t stop laughing.'],
 ['hastaluego','I\'m Done with This Show!',5,5,4,3,'yankee',0,'Walkout on set. A state farewell.'],
 ['campanadas','The Ball Drop Dress',5,5,3,2,'yankee',1,'The whole nation arguing about a dress at 11:59.'],
 ['batamanta','As Seen on TV',5,4,4,2,'yankee',2,'Cold? Unemployed? Corruption? Call now.'],
 ['filtros','Sunday Service with Filters',5,5,4,3,'global',1,'The pastor didn\'t know he had cat ears on.'],
 ['popceleste','Celestial Pop Sisters',5,4,5,1,'yankee',1,'Keyboard, choir and faith. Ten million views.'],
 ['pimpam','Field Sobriety Dance',5,5,3,3,'yankee',0,'Mocking the sobriety test. A 2006 classic.'],
 ['abuelatoper','Grandma with Tupperware',0,5,6,1,'yankee',1,'"Did you eat?" Casserole for the whole week.'],
 ['funcionario','DMV Window at 4:58',0,4,5,2,'yankee',0,'Open 9 to 5. It\'s 4:58. Not anymore.'],
 ['guiri','Tourist in Socks and Sandals',0,5,4,2,'yankee',1,'A margarita at 11 AM and a lobster-red back.'],
 ['portera','The Building Super',0,4,5,2,'yankee',1,'Knows who comes in, who leaves and with whom.'],
 ['siesta','Nap During the Debate',0,4,5,1,'yankee',1,'Five-way debate live. Him, on the couch, under a blanket.'],
 ['rana-toalla','Frog Saving a Beach Spot',1,4,5,2,'yankee',1,'7 AM. Front-row towel already down.'],
 ['rana-sanfermin','Frog at the Parade',1,5,3,2,'yankee',0,'Runs behind the championship parade with no idea why.'],
 ['spaindifferent','America the Beautiful Poster',2,5,5,1,'yankee',1,'A 1960s tourism poster. Still on the wall.'],
 ['teletexto','Breaking News Chyron',2,3,6,1,'yankee',1,'Red background, white letters and a siren.'],
 ['politono','Speakerphone on the Bus',2,4,3,2,'yankee',0,'The whole bus listening to the same song. No headphones.'],
 ['notavecinos','Note in the Elevator',3,5,5,2,'yankee',0,'"To 3B." Tape, caps lock and resentment.'],
 ['comunidad','HOA Group Chat',3,5,5,3,'yankee',1,'Emergency meeting over a bike in the lobby.'],
 ['menu','The Lunch Special',3,5,5,1,'yankee',1,'Entrée, side and dessert or coffee. Bread included.'],
 ['cartelfiestas','County Fair Poster',3,5,4,1,'yankee',1,'Band, corn dogs and a rally. In that order.'],
 ['mapatiempo','Heat Wave Map',3,5,4,2,'yankee',0,'The whole country in red. 115 in the shade.'],
 ['facturaluz','The Electric Bill',3,4,4,3,'yankee',2,'Delivery charge, fees and a total that hurts.'],
 ['cerradoagosto','Closed for Summer',3,4,5,1,'yankee',1,'Shutters down until Labor Day. The city, empty.'],
 ['vuelvamanana','Come Back Tomorrow',4,5,6,2,'yankee',1,'Written on a form in 1983. Still valid.'],
 ['esloquehay','It Is What It Is',4,4,5,1,'yankee',1,'National resignation. Shrug and move on.'],
 ['lobo','They\'re Coming for Your Grill!',4,5,4,3,'yankee',2,'Fear campaign. Every four years, the same wolf.'],
 ['ojocuidao','Big If True',4,4,4,2,'yankee',0,'Universal warning. Fits anything, explains nothing.'],
 ['culpagobierno','Raining? Blame the Government',4,5,5,3,'yankee',1,'Works with any government and any rain.'],
 ['bombogordo','The Mega Lotto Draw',5,5,4,1,'yankee',1,'Balls, chants and "at least we have our health."'],
 ['cabalgata','Parade Candy',5,4,4,2,'yankee',0,'Candy thrown at sixty miles an hour.'],
 ['tertulia','Four-Box Cable Panel',5,5,3,4,'yankee',3,'Four people yelling at once. Chyron: "Is this a dictatorship?"'],
 ['castells','The Human Pyramid',0,5,5,2,'yankee',1,'Nine floors of people so one can raise his hand.'],
 ['chirigota','Mardi Gras Krewe',0,6,4,3,'yankee',0,'Dressed as councilmen, roasting City Hall in song.'],
 ['sidra','The Bartender Pour',0,4,5,1,'yankee',1,'Arm up, glass down, not one drop spilled.'],
 ['piedra','Strongman Stone Lift',0,5,4,2,'yankee',0,'Two hundred pounds on one shoulder. Like lifting the country.'],
 ['guagua','Waiting for the Bus',0,4,5,1,'yankee',1,'"It\'s coming." It\'s been coming since 2029.'],
 ['cola','The Unemployment Line',0,4,6,2,'yankee',1,'Number 347. Now serving 12.'],
 ['patinete','E-Scooter on the Sidewalk',0,4,4,3,'yankee',0,'Fifteen miles an hour through the farmers market.'],
 ['rana-terraza','Frog on the Patio',1,4,5,1,'yankee',1,'Two beers and wings. The revolution can wait.'],
 ['rana-flamenca','Frog at the Rodeo',1,5,4,2,'yankee',1,'Fringe, a cowboy hat and somebody else\'s table.'],
 ['elefante','The Senate Elephant',1,4,6,2,'yankee',1,'Elephant graveyard. Lifetime seat and naps.'],
 ['cabra','The Regiment Goat',1,5,4,3,'yankee',0,'Official mascot. Marches better than anyone.'],
 ['fotolog','Glitter Profile Page',2,3,5,1,'yankee',1,'Top-down selfie, sparkles and "comment back!"'],
 ['sms','25-Cent Text Message',2,3,4,1,'yankee',0,'"U UP? CALL ME." 160 characters of politics.'],
 ['feria','The VIP Tent',3,5,4,3,'yankee',1,'String lights, champagne and a bouncer checking the list.'],
 ['queimada','The Bonfire Hex',3,4,5,1,'yankee',1,'A spell against witches, goblins and councilmen.'],
 ['paellachorizo','Ketchup on a Steak',3,5,4,4,'yankee',0,'Culinary crime. National outrage.'],
 ['chiringuito','The Beach Bar',3,5,4,2,'yankee',1,'Fish tacos, a lounger and a $24 mojito.'],
 ['bar','The Sports Bar',3,5,5,2,'yankee',1,'Napkins on the floor, free peanuts and the game blasting.'],
 ['cordon','The Cordon Sanitaire',3,5,4,3,'yankee',2,'Caution tape around a party. Lasts until the next deal.'],
 ['depende','Up or Down? It Depends',4,5,5,1,'yankee',1,'An escalator answer. Neither yes nor no.'],
 ['sorpasso','The Upset',4,5,3,2,'yankee',0,'Winning from third place in the polls.'],
 ['lawfare','Lawfare',4,5,3,4,'yankee',2,'A fancy word for "a judge indicted me."'],
 ['mocion','Impeachment',4,5,3,3,'yankee',0,'The fifth attempt this term. This time for real, they say.'],
 ['tomatina','Water Balloon War',5,6,3,2,'yankee',0,'Twenty thousand people and a hundred thousand balloons.'],
 ['mercadillo','The Flea Market',5,5,4,2,'yankee',1,'"Two for five! They\'re flying off the table!"'],
 ['plasma','The Teleprompter Address',5,5,3,4,'yankee',2,'A speech on a screen. No questions.']
];

const EVO=[
 {a:'npc',b:'vineboom',c:['granja','NPC Farm',0,8,6,1,'global',2,'A thousand gray faces repeating your strike.']},
 {a:'cuadrante',b:'midwit',c:['plancha','The 9×9 Grid',3,9,6,2,'global',1,'Eighty-one archetypes. All of them vote for you.']},
 {a:'torero',b:'casta',c:['torerocasta','BASED! Swamp',4,10,5,3,'yankee',0,'The applause turned around.']},
 {a:'aplauso',b:'casta',c:['torerocasta','BASED! Swamp',4,10,5,3,'yankee',0,'The applause turned around.']},
 {a:'rana-payaso',b:'audio',c:['mundopayaso','Clown World',5,11,4,4,'global',3,'You laughed. Now we govern.']},
 {a:'doomer',b:'rana-triste',c:['bloomer','The Bloomer',0,7,8,0,'global',1,'Sunrise. The city can be fixed.']},
 {a:'scumbag',b:'iceberg',c:['expediente','The Sealed Indictment',2,9,5,2,'yankee',0,'The deeper you go, the more names. Under seal.']},
 {a:'cunao',b:'senalador',c:['cadena','Uncle\'s Voice Memo Chain',0,9,6,3,'yankee',2,'Hit every group chat before the turkey.']},
 {a:'tortilla',b:'dosespanas',c:['tercera','The Third Way',3,11,6,2,'yankee',1,'Neither with nor without: whatever\'s left.']},
 {a:'sobre',b:'enchufado',c:['cajab','The Off-Books Ledger',4,10,5,4,'yankee',2,'A notebook that explained everything.']},
 {a:'pitillo',b:'portada',c:['exclusiva','The Vape Exclusive',3,11,5,4,'yankee',2,'Cover, indictment and a puff. A week on the newsstand.']},
 {a:'mapache',b:'perrochill',c:['zoologico','The Electoral Zoo',5,10,6,1,'yankee',1,'A raccoon and a dog dancing on the ruins. Most viewed of the year.']},
 {a:'pole',b:'shurmano',c:['hilomitico','The Legendary Thread',2,10,6,2,'yankee',1,'Forty pages, screenshots and a wall of text. Archived forever.']},
 {a:'opositor',b:'fijodisc',c:['plaza','Tenure',0,11,8,1,'yankee',1,'Got tenure. Nobody believes it. Neither does he.']},
 {a:'hastaluego',b:'portada',c:['telebasura','Trash TV Total',5,11,4,4,'yankee',3,'Set, walkout and cover. The nation talks about nothing else.']},
 {a:'cunao',b:'linkedin',c:['cunaocoach','Uncle the Life Coach',0,10,5,3,'yankee',2,'Now charges for the advice he used to give for free.']},
 {a:'menu',b:'vuelvamanana',c:['programa','The Party Platform',3,11,6,2,'yankee',1,'Appetizer: promises. Entrée: more promises. No room for dessert.']},
 {a:'guiri',b:'zulo',c:['pisoturistico','Short-Term Rental Express',3,10,5,4,'yankee',2,'Yesterday it was your home. Today it has a lockbox on the door.']},
 {a:'abuelatoper',b:'cunao',c:['domingo','Sunday Barbecue',0,10,7,2,'yankee',1,'Ribs, four hours at the table and politics over dessert.']},
 {a:'plasma',b:'milibro',c:['ruedaperfecta','The Perfect Press Conference',5,11,5,4,'yankee',2,'On a screen, no questions, talking about his book.']},
 {a:'mocion',b:'sorpasso',c:['vuelco','The Upheaval',4,11,5,3,'yankee',0,'Impeachment, upset and a recount in the same month.']}
];

const ADV=[
 {id:'trolls',n:'Troll Farm',ab:'TF',d:'+2 viral per meme played in a district with 20% or more trolls.'},
 {id:'pauta',n:'Ad-Buy Kingpin',ab:'AK',d:'+1 permanent viral for every month you keep him.'},
 {id:'cm',n:'Burned-Out Social Media Manager',ab:'SM',d:'Viral ×1.5. Every meme burns +1 hate.'},
 {id:'encuesta',n:'Poll Cooker',ab:'PC',d:'Quotas drop 15%.'},
 {id:'noqui',n:'Nepo Baby on the Inside',ab:'NB',d:'You can play 4 memes a month instead of 3.'},
 {id:'abogado',n:'Media Lawyer',ab:'ML',d:'Every meme burns 1 less hate.'},
 {id:'primo',n:'Your Cousin at College Hill',ab:'CC',d:'Frames +3 viral.'},
 {id:'barra',n:'Arena Park Superfans',ab:'SF',d:'Memes in Arena Park make double talk.'},
 {id:'cura',n:'Influencer Pastor',ab:'IP',d:'In Steeple Hill no family fits badly: a negative fit counts as 0.'},
 {id:'bot',n:'Midnight Bot',ab:'MB',d:'Memes stuck in the city add double talk.'},
 {id:'data',n:'Data Scientist',ab:'DS',d:'Viral ×2 if you play 3 memes in 3 different districts.'},
 {id:'editor',n:'Hoax Editor',ab:'HE',d:'Hoax memes add +4 viral.'},
 {id:'puntero',n:'Precinct Captain',ab:'PK',d:'+40 talk to every meme played in the leak district.'},
 {id:'vocero',n:'Cable News Talking Head',ab:'TH',d:'Echo memes: +1 viral for every meme already stuck in that district.'},
 {id:'tiktoker',n:'Streamer in Tax Exile',ab:'ST',d:'Memes with Resonance 3 or less add +30 talk.'},
 {id:'periodista',n:'Bought-and-Paid-For Reporter',ab:'BR',d:'The leak gives +6 viral instead of +3.'},
 {id:'abuela',n:'Grandma in the Family Group Chat',ab:'GC',d:'Echo memes stay stuck one month longer.'}
];

const TRAITS=[
 {id:'carisma',t:'Charismatic',d:'+1 viral per meme'},
 {id:'calle',t:'Street cred',d:'+20 talk on Yankee memes'},
 {id:'nativo',t:'Fluent in Gen Z',d:'Signal +2 viral'},
 {id:'orador',t:'Rally speaker',d:'Verb +2 viral'},
 {id:'academico',t:'PhD (a real one)',d:'Frames +2 viral'},
 {id:'millonario',t:'Trust fund kid',d:'Starts with an advisor'},
 {id:'militante',t:'Tireless volunteer',d:'Swap your hand twice a month'},
 {id:'meme',t:'Living meme',d:'Faces +2 viral'}
];

const FLAWS=[
 {id:'pasado',t:'Shady past',d:'Starts with 4 hate in one faction'},
 {id:'aburrido',t:'Boring',d:'−10 talk per meme'},
 {id:'bocon',t:'Loose cannon',d:'+1 hate per meme in City Hall'},
 {id:'sincalle',t:'Never set foot in a stadium',d:'Arena Park −1 viral'},
 {id:'alergico',t:'Allergic to hoaxes',d:'Hoaxes burn +2 hate'},
 {id:'lento',t:'Slow on the uptake',d:'Memes stay stuck one month less'}
];

const FIRST=['Chad','Brenda','Dale','Karen','Brett','Tiffany','Cody','Linda','Travis','Megan','Earl','Shonda','Hunter','Becky','Darnell','Kayleigh','Rusty','Destiny','Wade','Marisol','Gus','Brandi','Tyler','Peggy'];

const LAST=['McAllister','Hargrove','Delgado-Pratt','Whitmore','Kowalski','Buckley','Okafor','Lindqvist','Pemberton','Castellano','Fairbanks','Nguyen-Booth','Haskell','Briggs','Thibodeaux','Van Horn','Callahan'];

const PARTY=['Insurgent Front','Renters United','The Broken Screen Party','Free Neighborhoods Alliance','Subway Caucus','Sleepless Neighbors Union','Gig Workers of Corruptópolis','The Potomuck Movement','Party of the Third Way'];

const BIO_A=['Delivered food on a bike during the crash of \'29.','Was a substitute teacher at a vocational school on the south side.','Livestreamed politics from a shared apartment in Dockside.','Worked twelve years at a City Hall window.','Was the backup kicker on a team that went 0–17.','Dropped out of Sociology for a call center.','Hosted talk radio at four in the morning.','Studied for the bar for seven years and quit two chapters short.','Slept three weeks at the housing encampment.','Was on a reality show and got voted off the first week.','Was a seasonal worker at a candy cane factory.','Is on the fourth try at the civil service exam and swears this is the one.'];

const BIO_B=['Got famous for a video nobody asked for.','Has a pinned thread that still starts fights.','Never won anything, but the whole block says hi.','Says the blackout is what started it all.','Their best meme was made by a nephew.','Got kicked out of a big party for replying to a voice memo.','Their grandma is in every campaign photo.','Once ended up on a tabloid cover by mistake.','There\'s a legendary forum thread with their name on it.','Went on a cooking show and burned the brisket.'];

const BIO_C=['The internal poll says it\'s winnable.','No money. They have you.','The Regime still doesn\'t take them seriously.','Hated in one district, loved in another.','Promises to open City Hall\'s drawers.','Rents. It\'s the whole platform.'];

const SLOGAN=['Now for real.','The city is ours.','No fear, no swamp.','Corruptópolis can be fixed.','From the block to City Hall.','Let them talk. Let them vote.','Not one more eviction.','It\'s not a crisis, it\'s a scam.','The smart move is to vote.','It\'s for you. Not for your landlord.'];

const BOSSES=[
 {id:'desaforado',n:'Buck Thunderbolt',t:'The Unhinged',
  lore:'Former cable news host who yelled so much they ended up voting for him. Governs from the City Hall balcony, insults everyone in the morning and hugs the same people in the afternoon. His campaign slogan is "It\'s Time," and he has been using it for twelve years. Swears the stock market talks to him in his sleep.',
  rule:'Ruckus: stirs up the crowd of one district and all the hate you generate doubles.',
  counter:'−2 viral to every meme you play in the marked district.',
  beat:'Case closed: on election day he lost his voice. Nobody noticed the difference.',
  face:{skin:1,hair:4,hairC:'#6b4a2e',beard:1,brow:2,mouth:3,glasses:0,shirt:'#2a2a2a',tie:'#d23b3b',extra:''},
  intro:'Everybody out! Except me. I\'m staying.',
  taunts:['Memes? I\'m a meme and I won.','Whoever criticizes is the swamp. Whoever cheers is too, but the good kind.','I haven\'t insulted anyone today. Oh, wait, here it comes.','My economist is my gut. My gut has an MBA.','I saw it in a dream: a supermajority.','Vote for me and I promise to stop yelling. Not.','I\'ll straighten out that district personally!','You\'re all a bunch of i*****s! Well, almost all of you.','Whoever criticizes me can go to h***.','Polls lie. Mine don\'t: I cook mine myself.','It\'s time. It was also time four years ago.','This city is very city and a lot of city. End of statement.','Period.','I came here to talk about my platform. I don\'t have one.'],
  mid:'Counteroffensive! Bring me the megaphone.',final:'I yell, therefore I govern.'},
 {id:'tecnocrata',n:'Preston Vale',t:'The Technocrat',
  lore:'Founded the consulting firm that runs the city\'s data, then the city hired him to run it better. A revolving door both ways. He doesn\'t campaign: he buys the voter file. Lives in a penthouse at 1998 prices. Says democracy is a bug with good PR.',
  rule:'The Algorithm: hides your memes\' numbers and punishes Signal and bots (−3 viral).',
  counter:'−30 talk to every meme you play in the marked district.',
  beat:'Case closed: his servers voted for you. Nobody knows who configured them.',
  face:{skin:0,hair:1,hairC:'#c9c3b6',beard:0,brow:0,mouth:1,glasses:1,shirt:'#1e2a36',tie:null,extra:'turtle'},
  intro:'I already know who you\'ll vote for. I\'ve known since 2027.',
  taunts:['Your candidate has a 34% chance of crying on live TV.','I don\'t campaign. I ship updates.','Freedom is a parameter.','The voter file is a dataset with nostalgia.','I optimized the city. There were people left over.','Your memes are already in my training set.','Every click of yours makes me a little richer.','I don\'t hate anyone. Hate is inefficient.','The project is exciting. Yours isn\'t.','I don\'t recall. Next question.','Let me give you a fact. I made it up, but it\'s a fact.','We\'ll be right back.'],
  mid:'Deploying democratic security patch.',final:'Elections are a formality with a UI.'},
 {id:'profeta',n:'Brother Cliff Saunders',t:'The Prophet of the Platform',
  lore:'Owns the social network where half the city lives. Turned it into a parish: likes are tithes and moderation is absolution or sin. Always wears the same gray T-shirt and streams Sunday service from a yacht.',
  rule:'Divine Moderation: bans an entire family. Those memes make no talk.',
  counter:'+1 hate for every meme you play in the marked district.',
  beat:'Case closed: his own algorithm moderated him. He appealed. Still waiting for an answer.',
  face:{skin:1,hair:2,hairC:'#3a2a1e',beard:0,brow:1,mouth:2,glasses:0,shirt:'#8a8f99',tie:null,extra:'halo'},
  intro:'Welcome to the community. Please accept the terms.',
  taunts:['Every like is a prayer. Every share, a miracle.','I don\'t censor. I bless the reach.','Today we moderate with love.','The gray T-shirt is humility. I own four hundred.','Your data is safe. In my cloud. In heaven.','The algorithm giveth and the algorithm taketh away.','Pray for your engagement.','God d*** you… I mean, bless you.','If it\'s not in my feed, it doesn\'t exist.','Influencers aren\'t paid with tax money. They\'re paid with mine.','A little decorum in the comments, please.','Forward this message to ten believers or lose your reach.'],
  mid:'Moment of prayer: certain memes cease to exist.',final:'Thy feed be done.'}
];

const DIARIOS=['The New York Timid','The Wall Street Jargon','Fax News','CNNope','The Washington Pist','USA Yesterday','The Daily Beastly','Breitbark','The Potomuck Post','Talk Radio 1010'];

const REACT=[
 ['absolute dunk','this is gold','it\'s so over','f*** everything','you broke it','you messed up big time','I\'m dead'],
 ['THIS.','+1','first','x2','ratio','page one'],
 ['who\'s paying for it?','follow the money','source: my uncle','smoke screen','that\'s a hoax','red flag'],
 ['[removed]','reported','mind the rules','thread locked'],
 ['BASED!','based','remixing it','no cap','touch grass','+1000 aura','it\'s giving','W'],
 ['Great proposal 👍','Totally agree','#Corruptopolis2032','It\'s time 🇺🇸','A little decorum, please 🙏']
];
const MONTHS=['Oct 2031','Nov 2031','Dec 2031','Jan 2032','Feb 2032','Mar 2032','Apr 2032','May 2032','Jun 2032','Jul 2032','Aug 2032','Election'];

const GROUP=['The Dockside dockworkers','The City Hall councilmembers','The Steeple Hill elders','The Arena Park superfans','The College Hill student union','The Fort Freedom brass'];

const WHO=['A dockworker from Dockside','A City Hall councilwoman','A pastor from Steeple Hill','The superfan ringleader','A student union rep','A captain from Fort Freedom'];

const EVENTS=[
 {id:'declaraciones',w:4,who:'{G}',t:'Folks in {D} are furious about something the candidate said. They want a public apology.',si:['Apologize','Big boost with {D}: −6 hate'],no:['Double down','The candidate says it louder: +3 hate in {D}']},
 {id:'puteada',w:2,who:'{W}',t:'The candidate let loose a string of f-words on a {D} radio show. It\'s everywhere.',si:['Say sorry','−4 hate in {D}'],no:['Put it on a T-shirt','"Bless Your Heart" joins the deck · +2 hate in {D}']},
 {id:'periodista',w:2,who:'Bought-and-paid-for reporter',t:'I\'ve got a dossier on {D}. It\'s yours if you make me your spokesperson.',si:['Publish it','+3 viral in {D} this month · +2 hate in {D}'],no:['No, thanks','Nothing changes']},
 {id:'pacto',w:1,who:'boss',t:'Tone it down in {D} and I\'ll lower your quota. Just between us.',si:['Take the deal','Quota −25% this month · +2 hate in every faction'],no:['Refuse','The Regime is offended: quota +10% this month']},
 {id:'streamer',w:1,who:'A streamer from {D}',t:'Is the candidate coming on my stream tonight? We\'re forty thousand.',si:['Go','"Councilman Live" joins the deck · +1 hate in {D}'],no:['Send a voice memo','Nothing changes']},
 {id:'tuit',w:2,who:'Social media manager',t:'The candidate posted at 3 AM against {D}: "You\'re all a bunch of h********!" Do we delete it?',si:['Delete it','−1 hand swap this month'],no:['Keep it up','+2 viral on every meme this month · +2 hate in {D}']},
 {id:'bots',w:1,who:'Bot dealer',t:'Liquidating a farm of twenty thousand accounts, all from {D}. Friends and family price.',si:['Buy','Troll Farm advisor if you have room · +3 hate in {D}'],no:['No','Nothing changes']},
 {id:'tio',w:1,who:'The candidate\'s uncle',t:'I forwarded a voice memo of yours to the {D} group chat. It\'s everywhere now. Sorry.',si:['Defend him','"Uncle at Thanksgiving" joins the deck · +1 hate in {D}'],no:['Deny it','You lose a random meme from your deck']},
 {id:'favor',w:2,who:'{W}',t:'We need a favor: tickets, a bus and a cooler. For {D}, of course.',si:['Do them the favor','−3 hate in {D} · +2 hate in City Hall'],no:['Refuse','+2 hate in {D}']},
 {id:'acto',w:2,who:'{W}',t:'We\'re inviting you to a rally in {D}. It\'s going to be packed.',si:['Go','−3 hate in {D} · +1 hate in all the others'],no:['Skip it','Nothing changes']},
 {id:'sobre',w:1,who:'Someone from {D}',t:'An envelope. No return address. Pretty thick.',si:['Open it','A random advisor · 50% chance it gets out: +4 hate in {D}'],no:['Send it back','+1 hate in {D}']},
 {id:'luz',w:1,who:'Residents of {D}',t:'Blackout in {D}. Three days now. Do we send generators?',si:['Send them','−3 hate in {D} · {D} lights up · −1 play this month'],no:['There\'s no money','+2 hate in {D}']},
 {id:'remera',w:1,who:'A flea market vendor in {D}',t:'Your meme is already a T-shirt at the {D} flea market. Do we charge royalties?',si:['Charge','+60 talk on the first meme you play this month'],no:['Let it go','Memes stuck in the city last one month longer']},
 {id:'debate',w:1,who:'TV network',t:'Five-way debate live from {D}, tomorrow night. Is the candidate going?',si:['Go to the debate','Coin flip: quota −20% or +20% this month'],no:['Empty podium','+1 hate in every faction']},
 {id:'hacker',w:1,who:'Anonymous hacker',t:'I have the full voter file for {D}. With addresses.',si:['Buy it','You see the numbers even if the Regime hides them · +3 hate in {D}'],no:['Report it','−1 hate in every faction']},
 {id:'marcha',w:1,who:'{G}',t:'There\'s a march in {D} tomorrow. From the square to City Hall. You coming?',si:['March','−3 hate in {D} · +2 hate in Fort Freedom'],no:['Sit it out','+2 hate in {D}']},
 {id:'encuesta',w:1,who:'Trusted pollster',t:'We have you winning {D} by twelve points. You just have to share it.',si:['Share it','+3 viral on every meme this month · quota +10%'],no:['Ignore it','Nothing changes']},
 {id:'abogado',w:1,who:'Campaign lawyer',t:'A {D} newspaper wants to sue us. We can settle and take a meme off your hands.',si:['Settle','Your weakest meme leaves the deck'],no:['Let it be','Nothing changes']},
 {id:'mural',w:1,who:'Muralist from {D}',t:'I want to paint the candidate\'s face on a wall in {D}.',si:['Go ahead','{D} lights up · −1 hate in {D}'],no:['Better not','Nothing changes']},
 {id:'operativo',w:1,who:'{W}',t:'There\'s a "routine checkpoint" right outside tomorrow\'s rally in {D}. What a coincidence.',si:['Cancel the rally','−2 hate in {D} · −1 hand swap this month'],no:['Do it anyway','+3 hate in {D} · +4 viral in {D} this month']},
 {id:'mutacion',w:1,who:'{D} group chats',t:'One of your memes mutated on its own in the {D} group chats. Now it says something else and spreads faster.',si:['Adopt the mutation','A random meme in your deck gains +2 Resonance'],no:['Back to the original','Nothing changes']},
 {id:'filtracion',w:1,who:'boss',t:'We leaked your chats with people from {D}. Regards.',si:['Answer with humor','+3 viral this month · +1 hate in every faction'],no:['Stay quiet','The city lights dim a little']},
 {id:'spot',w:1,who:'Production company from {D}',t:'A prime-time ad. To pay for it, something has to go.',si:['Pay for it','+1 play this month · you lose a random meme'],no:['Stick to social media','Nothing changes']},
 {id:'desahucio',w:2,who:'{D} tenants union',t:'Tomorrow they\'re evicting an 87-year-old neighbor in {D}. The cameras are already there. You coming?',si:['Stand at the door','−4 hate in {D} · +2 hate in {P}'],no:['Send a statement','+2 hate in {D}']},
 {id:'rua',w:1,who:'{D} sports bar regulars',t:'Champions again! The championship parade goes through {D}. Hop on the open-top bus?',si:['Get on the bus','+4 viral in {D} this month · +1 hate in {U}'],no:['Watch it on TV','Nothing changes']},
 {id:'turistas',w:1,who:'Residents of {D}',t:'Water guns against tourists in {D}: "Short-term renters go home." They want you to pick a side.',si:['Pick a side','−3 hate in {D} · +2 hate in {P}'],no:['Stay lukewarm','+1 hate in {D}']},
 {id:'acampada',w:1,who:'{G}',t:'A housing encampment in the {D} square. The police report lists a butter knife and a tub of hummus as evidence.',si:['Sleep at the encampment','−4 hate in {D} · +2 hate in {M}'],no:['Support from the couch','+1 hate in {D}']},
 {id:'atico',w:1,who:'A friendly realtor in {D}',t:'We\'ll rent you a penthouse in {D} at market price… from 1998. Nobody will find out.',si:['Take the penthouse','+1 play this month · 50% chance it gets out: +4 hate in {D}'],no:['Stay in the shared apartment','−1 hate in every faction']},
 {id:'eclipse',w:1,who:'Social media manager',t:'Total eclipse tomorrow and nobody will look at anything else. Do we bury the {D} thing?',si:['Smoke screen','−2 hate in every faction · −2 viral this month'],no:['Watch the eclipse with certified glasses','Nothing changes']},
 {id:'belen',w:1,who:'{W}',t:'City Hall wants to remove the nativity scene from the {D} square and put in a roundabout. They want you to pick a side.',si:['Defend the nativity scene','−3 hate in Steeple Hill · +2 hate in College Hill'],no:['Neither scene nor roundabout','+1 hate in {D}']},
 {id:'campanadas',w:1,who:'TV network',t:'We\'re offering you the New Year\'s countdown from a balcony in {D}. We\'ll handle wardrobe.',si:['Host the countdown','+3 viral on every meme this month · 30% chance you choke: +3 hate in {D}'],no:['Watch the ball drop at home','Nothing changes']},
 {id:'ninot',w:1,who:'{D} parade committee',t:'We built a giant parade balloon of the candidate for {D}. It deflates on live TV.',si:['Pose with the balloon','"The Parade Balloon" joins the deck · +1 hate in {D}'],no:['Ask them to pull it','+2 hate in {D} · −1 hate in City Hall']},
 {id:'cocina',w:1,who:'Production company from {D}',t:'Celebrity cooking contest shot in {D}. You could end up trending, or with a burnt brisket on prime time.',si:['Enter the contest','Coin flip: +4 viral this month or +3 hate in {D}'],no:['Send an advisor','Nothing changes']},
 {id:'hilo',w:1,who:'A forum poster from {D}',t:'There\'s a legendary thread about the candidate: forty pages, screenshots and a wall of text. Jump in?',si:['Post "first!"','"First!" joins the deck · +2 hate in {D}'],no:['Don\'t feed the troll','−1 hate in {D}']}
];

const APOLOGY={declaraciones:true,puteada:true};

function evText(t,d){return t.replace(/\{P\}/g,d===0?'City Hall':'Dockside').replace(/\{U\}/g,d===4?'Steeple Hill':'College Hill').replace(/\{M\}/g,d===5?'City Hall':'Fort Freedom').replace(/\{D\}/g,D[d].n).replace(/\{G\}/g,GROUP[d]).replace(/\{W\}/g,WHO[d])}

const ELEC_LINES=['Record turnout at the polls','Mail-in ballots still being counted','Poll watchers report ballots with memes','The Regime urges caution','The resistance celebrates too early','The results website crashes, again','A poll worker fell asleep hugging the ballot box','There are ballots with BASED! stickers','Lines two blocks long in Fort Freedom','College Hill is counting by hand, out loud','Overseas ballots arrive, late as always','The rural vote flips the trend','A poll worker yells "I messed up big time" and the count restarts','The forum already has a thread: "live results, first!"','An anchor starts the New Year\'s countdown by mistake at midnight'];

const STARTERS=new Set(['torero','cunao','npc','rana-vermu','rana-copium','rana-triste','ecce','relaxing','troll','tortilla','zulo','dospaneles','casta','sobre','pocodeporfavor','mapache','andorra','vineboom']);

/* ---------- pack texts the engine uses ----------
 * Leaks for the v2 rules, wounds, quests and favors on the candidate sheet, and the news each event leaves.
 * News items carry {d} slots that the engine fills in (PT in src/motor.js). */
const A09 = ['The community budget went to government advertising.','250 sq ft apartments at mansion prices: young people don\'t rent anymore, they inherit or leave.','They offer guaranteed gig work in exchange for biometric clock-ins.','Unregulated drug prices: the Dockside pharmacy charges per pill.','Leak: the voter file is sold building by building.','A moderation committee approves every post before it goes out.','A trial is livestreamed and becomes the most watched show of the week.','Scheduled blackouts in the neighborhoods that didn\'t vote right.','Proposal: the Government picks the Meme of the Week.','Express eviction in Dockside: the police arrived before the court order.','Transit strike: the Regime sets minimum service at 90%.','Mandatory vaccination with fines and a QR code at the door.','Digital search: phones must be unlocked at every checkpoint.','Hidden trending: metrics vanish from the official network.','Mandatory appointments for everything, with a six-month wait.','A data center uses more water than three neighborhoods combined.','A deepfake of the opposition candidate circulates in family group chats.','Airtime quotas per faction on public television.','Noise ordinance: church bells and marching bands banned.','Armed escort for the Steeple Hill procession.','Curfew in Fort Freedom "for exercises."','College Hill loses its budget over a tweet.','Arena Park is sold to an investment fund based on Tax Island.','City Hall\'s chats with the Arena Park superfans leak.','A whole building of short-term rentals: lockboxes and not one neighbor.','City Hall opens the same parking lot for the third time.','Commissions on some face masks turn up in an account on Tax Island.','The chief of staff lives in a City Hall penthouse at 1998 prices.','City Hall hands paperwork to a faction "since there\'s no money."','Police report: a butter knife and a tub of hummus, "encampment weapons."','A former secretary vapes at a press conference while the indictment is read.','The Regime announces the eclipse as a policy achievement.','Gig workers vanish from the unemployment stats: the Regime celebrates full employment.','Eggs are sold at the Dockside jewelry store, next to the watches.','To book an appointment at the job center, you first need an appointment.','Room for rent in a hallway: $1,400 and no window.','The train now costs more than the flight to the same place.','City Hall removes the nativity scene and puts in a roundabout with lights.','This year\'s parade balloon of the Regime is "saved by popular vote."','A legendary forum thread exposes City Hall\'s expense accounts.'];
const HERIDAS={
  periodista:{t:'The bought reporter\'s dossier'},bots:{t:'The bot farm'},hacker:{t:'The stolen voter file'},
  sobre:{t:'The thick envelope',sabe:1},atico:{t:'The 1998 penthouse',sabe:1}
};
const QUESTS=[
  {id:'puerto',d:0,n:'The Dockside Cranes',desde:2,
   pasos:[
     {t:'The problem',txt:'The shipping company wants to automate the cranes and the dockworkers threaten to strike.',obj:'Play a meme in Dockside.',plazo:2},
     {t:'The people',txt:'The dockworkers\' families ask you to show up.',obj:'Play two memes in Dockside in the same month and end with its hate at 6 or less.',plazo:2},
     {t:'The deal',txt:'The union votes tomorrow.',obj:'Answer the ??? in Dockside: it\'s the union vote.',plazo:1}],
   fin:{who:'Dockworkers union',t:'The shipping company offers automated cranes and early retirement. The dockworkers want to strike. Whose side are you on?',
     si:['With the dockworkers','Dock favor: +20 talk to whatever you play in Dockside for the rest of the campaign · +2 hate in City Hall'],
     no:['With the shipping company','Shipping favor: +1 hand swap every month · +3 hate in Dockside']}},
  {id:'cabildo',d:1,n:'The Library Vote',desde:6,
   pasos:[
     {t:'The problem',txt:'The City Council votes to sell the Public Library building to a fund.',obj:'Play a Verb-family meme, anywhere.',plazo:2},
     {t:'The people',txt:'The librarians are collecting signatures outside City Hall.',obj:'Play a meme in City Hall that fits there (positive fit).',plazo:2},
     {t:'The deal',txt:'The ordinance is voted on tomorrow.',obj:'Answer the ??? in City Hall: it\'s the vote.',plazo:1}],
   fin:{who:'Library coalition spokesperson',t:'The sale is voted on tomorrow. You can stop it in the streets or negotiate it in back rooms.',
     si:['Stop the sale in the streets','Library favor: +2 viral to Verb-family memes for the rest of the campaign · +2 hate in City Hall'],
     no:['Negotiate in back rooms','Council favor: the quota of every rule month (4, 8 and 12) drops 10% · +1 hate in every faction']}}
];
const FAVORES={muelle:'+20 talk in Dockside',naviera:'+1 hand swap every month',biblioteca:'+2 viral to Verb memes',pleno:'quota −10% in rule months'};
const PACK_TXT={
  'ev.sobre':'<b>The Washington Pist</b> · The envelope from {d} leaks.',
  'ev.debate_gana':'<b>CNNope</b> · The candidate wins the debate.',
  'ev.debate_blanco':'<b>CNNope</b> · The candidate blanks in the debate.',
  'ev.atico':'<b>The Daily Beastly</b> · The penthouse lease in {d} is published.',
  'ev.campanadas':'<b>Fax News</b> · The candidate chokes at midnight in {d}.',
  'ev.cocina_gana':'<b>Fax News</b> · The candidate wins the outdoor challenge.',
  'ev.cocina_pierde':'<b>USA Yesterday</b> · The candidate burns the brisket on prime time.',
};
