// VozHQ · Elenco: dubladores (vozes) e personagens.
import { chave, conhecida } from './texto.js'
import { GENTE, GENIOS, MARCADOS } from './gente.js'
export { GENIOS }

// Estilos-base do Supertonic 3: F1–F5 = 0–4 · M1–M5 = 5–9. Misturar estilos cria timbres inéditos.
// mix: {estilo: peso} · tom: altura (muda também o "tamanho" da voz) · ritmo: velocidade natural
// Altura natural de cada voz (Hz), medida em frases neutras com testes/ancora.cjs: toda fala volta para ela.
const ALTURA = { augusto: 117, elias: 102, cecilia: 165, rafael: 115, bruno: 109, dante: 91, otavio: 98, ciro: 105, murilo: 124, heitor: 101, gael: 131, caio: 131, teo: 127, seu_nilo: 90, anselmo: 102, zeca: 120, trovao: 91, rochedo: 103, brutus: 91, tonhao: 90, lauro: 131, abismo: 89, mk7: 110, orion: 115, helena: 172, valentina: 170, bia: 195, duda: 199, lia: 208, marina: 184, dandara: 166, morgana: 174, dona_rosa: 166, zilda: 171, pipo: 190, juca: 185, nina: 214 }
const v = (id, nome, desc, genero, idade, mix, tom = 1, ritmo = 1, efeito = '') => ({ id, nome, desc, genero, idade, mix, tom, ritmo, efeito, altura: ALTURA[id] })
export const DUBLADORES = [
  v('augusto', 'Augusto', 'Narrador de cinema, grave e claro', 'm', 'adulto', { 8: 1 }, .98, .97),
  v('elias', 'Elias', 'Narrador da Bíblia, grave e firme', 'm', 'adulto', { 9: .5, 2: .5 }, .93, .95, 'profundo'), // metade da voz 2: as graves sozinhas chiam o S final, como em Portugal
  v('cecilia', 'Cecília', 'Narradora serena', 'f', 'adulto', { 4: 1 }, 1, .97),
  v('rafael', 'Rafael', 'Herói confiante', 'm', 'adulto', { 5: .7, 7: .3 }, 1, 1.02),
  v('bruno', 'Bruno', 'Galã, voz aveludada', 'm', 'adulto', { 5: .55, 9: .45 }, 1, .99),
  v('dante', 'Dante', 'Sombrio e contido', 'm', 'adulto', { 6: 1 }, .97, .95),
  v('otavio', 'Otávio', 'Nobre, imponente', 'm', 'adulto', { 9: .7, 7: .3 }, .95, .95, 'divino'),
  v('ciro', 'Ciro', 'Vilão astuto e irônico', 'm', 'adulto', { 7: .6, 5: .4 }, 1.04, .97),
  v('murilo', 'Murilo', 'Cientista, fala ágil', 'm', 'adulto', { 5: .6, 8: .4 }, 1.05, 1.06),
  v('heitor', 'Heitor', 'Comandante firme', 'm', 'adulto', { 7: 1 }, 1, 1.02),
  v('gael', 'Gael', 'Jovem, brincalhão', 'm', 'jovem', { 5: 1 }, 1.09, 1.08),
  v('caio', 'Caio', 'Adolescente animado', 'm', 'jovem', { 5: .75, 4: .25 }, 1.12, 1.07),
  v('teo', 'Téo', 'Adolescente, voz mudando', 'm', 'jovem', { 5: .6, 1: .4 }, 1.06, 1.05),
  v('seu_nilo', 'Seu Nilo', 'Senhor sábio', 'm', 'idoso', { 9: .6, 6: .4 }, .97, .87),
  v('anselmo', 'Seu Anselmo', 'Velhinho rabugento, voz trêmula', 'm', 'idoso', { 8: .6, 9: .4 }, 1.05, .88, 'velho'),
  v('zeca', 'Zeca', 'Homem do povo, bonachão', 'm', 'adulto', { 8: .5, 5: .5 }, .97, 1.05),
  v('trovao', 'Trovão', 'Deus guerreiro, voz de trovão', 'm', 'adulto', { 9: .7, 7: .3 }, .85, .96, 'titan'),
  v('rochedo', 'Rochedo', 'Gigante de pedra, rouco e ranzinza', 'm', 'adulto', { 8: .55, 6: .45 }, .78, 1, 'rocha'),
  v('brutus', 'Brutus', 'Gigante enfurecido', 'm', 'adulto', { 9: .8, 6: .2 }, .76, .93, 'monstro'),
  v('tonhao', 'Tonhão', 'Brutamontes, fala grossa', 'm', 'adulto', { 6: .6, 7: .4 }, .88, .98, 'bruto'),
  v('lauro', 'Lauro', 'Delicado, voz macia', 'm', 'adulto', { 5: .7, 4: .3 }, 1.03, .97),
  v('abismo', 'Abismo', 'Entidade maligna', 'm', 'adulto', { 6: .7, 9: .3 }, .86, .88, 'abismo'),
  v('mk7', 'MK-7', 'Herói de armadura', 'm', 'adulto', { 5: .5, 7: .5 }, 1, 1.03, 'armadura'),
  v('orion', 'Órion', 'Robô, inteligência artificial', 'm', 'adulto', { 8: 1 }, 1, .96, 'robo'),
  v('helena', 'Helena', 'Heroína decidida', 'f', 'adulto', { 2: 1 }, 1, 1.01),
  v('valentina', 'Valentina', 'Agente fria e sedutora', 'f', 'adulto', { 4: .65, 2: .35 }, .97, .96),
  v('bia', 'Bia', 'Jovem espirituosa', 'f', 'jovem', { 1: 1 }, 1, 1.06),
  v('duda', 'Duda', 'Adolescente esperta', 'f', 'jovem', { 1: .7, 0: .3 }, 1.08, 1.08),
  v('lia', 'Lia', 'Doce e curiosa', 'f', 'jovem', { 1: .5, 3: .5 }, 1.03, 1.02),
  v('marina', 'Marina', 'Repórter, articulada', 'f', 'adulto', { 0: 1 }, 1, 1.05),
  v('dandara', 'Dandara', 'Guerreira poderosa', 'f', 'adulto', { 2: .6, 4: .4 }, .97, .98, 'titan'),
  v('morgana', 'Morgana', 'Feiticeira, misteriosa', 'f', 'adulto', { 4: .6, 0: .4 }, .95, .92, 'divino'),
  v('dona_rosa', 'Dona Rosa', 'Vovó carinhosa', 'f', 'idoso', { 4: .7, 3: .3 }, .96, .86),
  v('zilda', 'Dona Zilda', 'Velhinha, voz trêmula', 'f', 'idoso', { 0: .5, 4: .5 }, 1.02, .87, 'velho'),
  v('pipo', 'Pipo', 'Menino levado', 'm', 'crianca', { 1: .6, 5: .4 }, 1.19, 1.05),
  v('juca', 'Juca', 'Garoto de uns dez anos', 'm', 'crianca', { 1: .6, 5: .4 }, 1.1, 1.04),
  v('nina', 'Nina', 'Menininha', 'f', 'crianca', { 1: .8, 3: .2 }, 1.18, 1.03),
]
export const dublador = id => DUBLADORES.find(d => d.id === id) || DUBLADORES[0]

// nome | outros nomes | dublador sugerido | pronúncias extras "a>b"
const FICHAS = `Thor|Deus do Trovão,Thor Odinson,Poderoso Thor|trovao
Don Blake|Dr. Blake,Dr. Don Blake,Blake,Donald Blake|murilo
Hulk|Incrível Hulk,Gigante Esmeralda|brutus
Bruce Banner|Dr. Banner,Banner|murilo
Loki|Deus da Mentira,Deus da Trapaça,Deus do Mal,Deus do mal|ciro
Odin|Pai de Todos|seu_nilo
Homem de Ferro|Iron Man,Ferroso,Latinha|mk7
Tony Stark|Stark,Tony,Anthony Stark|bruno
Capitão América|Capitão,Captain America|heitor
Steve Rogers|Steve,Rogers|heitor
Homem-Formiga|Ant-Man,Hank Pym,Hank,Henry Pym,Henry,Pym|murilo
Gigante|Golias|heitor
Vespa|Jan,Janet,Janet van Dyne,Wasp|bia
Betty Ross|Betty,Srta. Ross,Betty Banner|lia
Rick Jones|Rick|teo
Brigada Juvenil||caio
Freya|Lady Freya,Mãe-de-Todos|valentina
Malekith|Malekith o Maldito|dante
Balder|Balder o Bravo|rafael
Volstagg||tonhao
Fandral||ciro
Hogun||otavio
Lady Sif|Sif|dandara
Hildegarde||marina
Jane Foster|Lady Jane,Jane|cecilia
Mangog||abismo
Laufey||brutus
Ulik||rochedo
Encantor|Amora|morgana
Gwen Stacy||bia
Mary Jane|MJ,Mary Jane Watson|lia
Bobby||caio
Willie||zeca
Charlie||zeca
Namor|Príncipe Submarino|otavio
Kang|Kang o Conquistador|abismo
Magnum|Simon Williams,Wonder Man|rafael
Fantasma do Espaço|Space Phantom|ciro
Gavião Arqueiro|Clint Barton,Clint,Hawkeye|zeca
Viúva Negra|Natasha,Natasha Romanoff,Black Widow|valentina
Homem-Aranha|Aranha,Peter Parker,Peter,Spider-Man,Cabeça de Teia,Amigão da Vizinhança|gael
Mary Jane|MJ,Mary Jane Watson|bia
Tia May|May Parker|dona_rosa
J. Jonah Jameson|Jameson,JJJ|zeca
Duende Verde|Norman Osborn,Osborn|ciro
Doutor Octopus|Octopus,Otto Octavius,Doc Ock|ciro
Venom|Eddie Brock|abismo
Mysterio|Quentin Beck|ciro
Rei do Crime|Wilson Fisk,Fisk|dante
Demolidor|Matt Murdock,Murdock,Daredevil|dante
Feiticeira Escarlate|Wanda,Wanda Maximoff|morgana
Mercúrio|Pietro,Pietro Maximoff|gael
Visão|Vision|orion
Ultron||orion
Falcão|Sam Wilson|rafael
Soldado Invernal|Bucky,Bucky Barnes|dante
Doutor Estranho|Stephen Strange,Dr. Estranho,Strange|otavio
Pantera Negra|T'Challa|otavio
Thanos||trovao
Nick Fury|Fury|heitor
Wolverine|Logan|dante
Ciclope|Scott Summers|heitor
Jean Grey|Fênix|helena
Tempestade|Ororo|morgana
Professor X|Charles Xavier,Xavier|seu_nilo
Magneto|Erik,Magnus|otavio
Vampira|Rogue|valentina
Noturno|Kurt|gael
Fera|Hank McCoy|murilo
Gambit|Remy|bruno
Deadpool|Wade Wilson,Wade|gael
Justiceiro|Frank Castle|dante
Senhor Fantástico|Sr. Fantástico,Reed Richards,Reed|murilo
Mulher Invisível|Sue,Susan Storm,Sue Storm|helena
Tocha Humana|Johnny Storm,Johnny|gael
Coisa|Ben Grimm,Ben,O Coisa|rochedo
Doutor Destino|Victor von Doom,Dr. Destino,Destino|abismo
Galactus||abismo
Surfista Prateado|Norrin Radd|otavio
Capitã Marvel|Carol Danvers,Carol|helena
Mulher-Hulk|Jennifer Walters|dandara
Gwen Stacy|Gwen,Spider-Gwen,Gwen-Aranha|bia
Miles Morales|Miles|caio
Caveira Vermelha|Red Skull|abismo
Vigia|Uatu|otavio
Batman|Bruce Wayne,Homem-Morcego,Morcego,Cavaleiro das Trevas|dante
Superman|Super-Homem,Clark Kent,Clark,Kal-El,Homem de Aço|rafael
Mulher-Maravilha|Diana,Wonder Woman|dandara
Coringa|Joker|ciro
Arlequina|Harley Quinn,Harley|bia
Robin|Dick Grayson,Tim Drake,Damian|caio
Asa Noturna||gael
Alfred|Alfred Pennyworth|seu_nilo
Comissário Gordon|Gordon,Jim Gordon|zeca
Mulher-Gato|Selina,Selina Kyle|valentina
Lex Luthor|Luthor,Lex|ciro
Lois Lane|Lois|marina
Flash|Barry Allen,Barry,Wally West|gael
Lanterna Verde|Hal Jordan,John Stewart|rafael
Aquaman|Arthur Curry|otavio
Ciborgue|Victor Stone|mk7
Supergirl|Kara,Kara Zor-El|bia
Batgirl|Barbara Gordon,Oráculo|bia
John Constantine|Constantine,Hellblazer|bruno
Zatanna||morgana
Monstro do Pântano||brutus
Etrigan||abismo
Desafiador|Deadman|ciro
Darkseid||abismo
Pinguim|Oswald Cobblepot|ciro
Charada||ciro
Bane||tonhao
Sandman|Morpheus,Sonho|abismo
Spawn|Al Simmons|abismo
Hellboy||rochedo
Juiz Dredd|Dredd|dante
Mônica||nina
Cebolinha|Cebola|pipo
Cascão||pipo
Magali||nina
Chico Bento||pipo
Goku|Son Goku,Kakaroto|gael
Vegeta||ciro
Gohan||caio
Bulma||bia
Piccolo||dante
Naruto|Naruto Uzumaki|caio
Sasuke|Sasuke Uchiha|dante
Sakura||bia
Kakashi||bruno
Luffy|Monkey D. Luffy|pipo
Zoro||heitor
Nami||bia
Asterix||gael
Obelix||zeca
Tintim|Tintin|caio
Capitão Haddock|Haddock|zeca
Conan||tonhao
Tex|Tex Willer|heitor`.split('\n').map(l => { const [nome, al, voz] = l.split('|'); return { nome, outros: al ? al.split(',') : [], voz } })

// Junta o elenco grande (gente.js): nomes, vozes e temperamentos.
{
  const base = new Map(); for (const f of FICHAS) { const a = base.get(f.nome); if (a) f.fora = a.outros.push(...f.outros.filter(n => !a.outros.includes(n))) || 1; else base.set(f.nome, f) }
  for (let i = FICHAS.length; i--;) if (FICHAS[i].fora) FICHAS.splice(i, 1)
  for (const l of GENTE.trim().split('\n')) {
    const [, voz, genio, gente] = l.match(/^(\S+) (\w+): (.+)$/)
    for (const g of gente.split('; ')) {
      const [, nome, al] = g.match(/^([^(]+)(?:\((.+)\))?$/), outros = al ? al.split(',') : [], f = base.get(nome)
      if (f) { f.genio ||= genio; f.outros.push(...outros.filter(n => !f.outros.includes(n))) } else { const x = { nome, outros, voz: voz === '=' ? 'rafael' : voz, genio, novo: true }; base.set(nome, x); FICHAS.push(x) }
    }
  }
}
export const PERSONAGENS = FICHAS
const porNome = new Map()
for (const f of FICHAS) for (const n of [f.nome, ...f.outros]) if (!porNome.has(chave(n))) porNome.set(chave(n), f)
/** Os milhares de personagens menores da Marvel e da DC (mundo.txt): sexo, lado e identidade. */
const mundo = new Map(), grafia = []
let abrindo
export const carregarMundo = () => abrindo ||= fetch('./mundo.txt').then(r => { if (!r.ok) throw Error('elenco ausente'); return r.text() }).then(t => { for (const l of t.split('\n')) { const [n, real] = l.slice(2).split('|'), x = l.slice(0, 2); grafia.push(n); for (const k of [n, real]) if (k && !mundo.has(chave(k))) mundo.set(chave(k), x) } }).catch(e => { abrindo = null; console.warn('elenco', e.message) })
const doMundo = n => mundo.get(chave(n))
const sorte = n => { let h = 7; for (const c of chave(n)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h }
export const quantos = () => ({ principais: FICHAS.length, menores: grafia.length })
/** Cada um com sua altura: quem divide o mesmo dublador não fica com a voz idêntica. */
export const tomDe = n => { const f = porNome.get(chave(n)); return f ? f.novo ? .955 + sorte(n) % 10 / 100 : 1 : doMundo(n) ? .955 + sorte(n) % 10 / 100 : 1 }
export function sugerir(t) {
  const k = chave(t), a = [], b = []; if (k.length < 2) return []
  for (const f of FICHAS) for (const n of [f.nome, ...f.outros]) { const c = chave(n); if (c.startsWith(k)) { n === f.nome ? a.push(f.nome) : b.unshift(f.nome); break } if (c.includes(' ' + k)) { b.push(f.nome); break } }
  if (k.length > 2 && a.length + b.length < 12) for (const n of grafia) if (chave(n).startsWith(k)) { b.push(n); if (b.length > 14) break }
  return [...new Set([...a, ...b])].slice(0, 14)
}
export const reconhecer = n => porNome.get(chave(n)) || undefined
/** Nomes procurados no texto. Os novos que também são palavras comuns ("Magia", "Forja") só valem quando você os escreve. */
export const todosNomes = () => FICHAS.flatMap(f => [f.nome, ...f.outros].filter(n => !f.novo || n.length > 3 && (MARCADOS.includes(n) || !(/^\S+$/.test(n) && conhecida(n)))))
export const genioDe = n => { const f = porNome.get(chave(n)); if (f) return f.genio || ''; const m = doMundo(n); return m ? { h: ['her', 'ani', 'hon', 'mil'], v: ['vil', 'fer', 'fri'], n: ['hon', 'sar', 'som'] }[m[1]][sorte(n) % (m[1] === 'h' ? 4 : 3)] : '' }
// Só para grafia correta (não são personagens).
export const LUGARES = 'Vingadores,Nova York,X-Men,Liga da Justiça,Quarteto Fantástico,Defensores,Guardiões da Galáxia,Asgard,Midgard,Svartalfheim,Jotunheim,Niflheim,Muspelheim,Alfheim,Nidavellir,Vanaheim,Valhalla,Bifrost,Bronx,Brownstone,Mjolnir,Gotham,Metrópolis,Wakanda,Atlântida,Krypton,Terra,Marte,Nova Jersey,Brooklyn,Manhattan,Queens,Estados Unidos,Brasil,São Paulo,Rio de Janeiro,Homens-Lava,Mestres do Terror,Clarim Diário,Asilo Arkham,Marvel,Stan Lee,Jack Kirby,Deus,Natal'.split(',')

// Dicionário fonético: nomes estrangeiros escritos como um brasileiro lê.
export const PRONUNCIAS = `Bruce Banner>Bruce Banner;Don Blake>Don Blake;Gwen Stacy>Gwen Stacy;Jean Grey>Jean Grey;Matt Murdock>Matt Murdock;Nick Fury>Nick Fury;Sam Wilson>Sam Wilson;Bob Kane>Bob Kane;Moira MacTaggert>Moira MacTaggert;Bolivar Trask>Bolivar Trask;Lana Lang>Lana Lang;Hulk>Rúlqui;She-Hulk>Xí Rúlqui;Thor>Tór;Loki>Lóqui;Odin>Ôdin;Bruce>Brúci;Banner>Béner;Tony Stark>Tôni Istárqui;Tony>Tôni;Stark>Istárqui;Steve Rogers>Istív Ródjers;Hank Pym>Rénqui Pím;Henry Pym>Rénri Pím;Henry>Rénri;Hank>Rénqui;Pym>Pím;Janet>Djânet;Jan>Djén;Rick Jones>Ríqui Djôunz;Rick>Ríqui;Kang>Cangue;Clint Barton>Clínti Bárton;Hawkeye>Róc ai;Natasha>Natácha;Peter Parker>Píter Párquer;Peter>Píter;Parker>Párquer;Mary Jane>Méri Djêin;Aunt May>tia Mêi;May>Mêi;Jameson>Djêimeson;Norman Osborn>Nórman Ósborn;Osborn>Ósborn;Octopus>Óctopus;Venom>Vênom;Mysterio>Mistério;Wilson Fisk>Uílson Físqui;Fisk>Físqui;Murdock>Mârdoc;Wanda>Uânda;Ultron>Último trôn;Strange>Istrêindj;Thanos>Tânos;Fury>Fiúri;Wolverine>Uolverín;Logan>Lôgan;Xavier>Zêivier;Magneto>Magnéto;Gambit>Gâmbit;Wade>Uêid;Reed Richards>Ríd Ríchards;Reed>Ríd;Sue>Sú;Johnny>Djôni;Ben Grimm>Bén Grím;Doom>Dúm;Galactus>Galáctus;Miles>Máils;Batman>Bétmen;Bruce Wayne>Brúci Uêine;Superman>Supermén;Clark Kent>Clárqui Quént;Clark>Clárqui;Joker>Djôuquer;Robin>Róbin;Alfred>Álfred;Gordon>Górdon;Lex Luthor>Léquis Lútor;Luthor>Lútor;Lois Lane>Lôis Lêine;Flash>Fléxi;Barry Allen>Béri Álen;Hal Jordan>Rál Djórdan;Constantine>Cônstantin;John>Djón;Zatanna>Zatâna;Etrigan>Étrigan;Hellboy>Rél bói;Metropolis>Metrópolis;Arkham>Árcam;Asgard>Ásgard;Mjolnir>Miólnir;Avengers>Avêndjers;X-Men>Équis Mén;Marvel>Márvel;SHIELD>Xíld;S.H.I.E.L.D.>Xíld;Hydra>Ráidra;Stan Lee>Istén Lí;Jack Kirby>Djéc Quírbi;Jack>Djéc;New York>Nova Iórque;Nova York>Nova Iórque;Brooklyn>Brúclin;Queens>Cuíns;Manhattan>Manrrátan;Hello>Relôu;okay>oquêi;ok>oquêi;OK>oquêi;Mr.>míster;Mr>míster;Miss>míss;Bill>Bíl;Bob>Bób;Charlie>Tchárli;George>Djórdji;James>Djêimes;Joe>Djôu;Mike>Máique;Michael>Máicon;Kate>Quêiti;Harry>Réri;Jason>Djêison;Jessica>Jéssica;Smith>Ismíf;playboy>plêibói;laser>lêizer;design>dizáin;online>onláin;software>sóftuér;Goku>Gocú;Vegeta>Vedjíta;Naruto>Naruto;HQ>agá quê;HQs>agá quês;vs>versus;vs.>versus`.split(';').map(p => p.split('>'))
PRONUNCIAS.find(p => p[0] === 'Ultron')[1] = 'Últron'

const FEM = /^(?:ana|maria|bia|beatriz|clara|helena|l[úu]cia|sara|sofia|alice|lu[íi]sa|j[úu]lia|isabel|laura|joana|rosa|eva|lara|marina|luna|senhora|rainha|princesa|doutora|dra|sra|m[ãa]e|menina|garota|mo[çc]a|mulher|enfermeira|professora|av[óo]|vov[óo]|dona|tia|irm[ãa]|bruxa|feiticeira|ju[íi]za|lady|miss|mary|jane|kate|jessica|emma|betty|karen|susan|barbara)$/i
const MASC = /^(?:jo[ãa]o|jos[ée]|pedro|paulo|carlos|marcos|lucas|gabriel|miguel|bruno|rafael|ant[ôo]nio|senhor|rei|pr[íi]ncipe|bar[ãa]o|conde|garoto|menino|rapaz|pai|av[ôo]|vov[ôo]|tio|padre|general|coronel|sargento|john|peter|bob|bobby|jack|jim|joe|harry|charles|george|frank|sam|max|ben|bill|mike|steve|igor)$/i
const CRI = /^(?:menino|menina|garotinh[oa]|crian[çc]a|beb[êe]|filh[oa]|neto|neta|pivete)$/i, VELHO = /^(?:av[ôóo]|vov[ôóo]|velh[oa]|anci[ãa]o?|mestre|seu|dona|professor)$/i, MONS = /^(?:monstro|criatura|dem[ôo]nio|besta|ogro|drag[ãa]o|gigante|alien[íi]gena|fera)$/i, ROBO = /^(?:rob[ôo]|computador|androide|sistema|m[áa]quina|ia|alto-falante|r[áa]dio)$/i

/** Escolhe um dublador coerente e ainda não usado para o personagem. */
export function escalar(nome, { genero, idade, tipo, porte } = {}, usados = new Set()) {
  const f = reconhecer(nome); if (f) return f.voz
  const w = doMundo(nome); if (w && !idade && !tipo && !/^\S{1,4}$/.test(nome)) { const l = { mh: ['rafael', 'heitor', 'bruno', 'murilo', 'gael'], mv: ['ciro', 'dante', 'tonhao', 'heitor'], mn: ['zeca', 'dante', 'bruno', 'murilo'], fh: ['helena', 'marina', 'bia', 'lia'], fv: ['valentina', 'morgana', 'helena'], fn: ['marina', 'lia', 'valentina'] }[w], v = l.filter(x => !usados.has(x)); return (v.length ? v : l)[sorte(nome) % (v.length || l.length)] }
  if (/^narra/i.test(nome)) return 'augusto'
  const ps = nome.split(/[\s.-]+/)
  if (ps.some(p => FEM.test(p))) genero = 'f' // o nome vale mais que o desenho
  else if (/^(?:o |seu |sr|dr\b)/i.test(nome) || ps.some(p => MASC.test(p))) genero = 'm'
  if (!idade) idade = ps.some(p => CRI.test(p)) ? 'crianca' : ps.some(p => VELHO.test(p)) ? 'idoso' : ''
  if (!tipo) tipo = ps.some(p => MONS.test(p)) ? 'monstro' : ps.some(p => ROBO.test(p)) ? 'robo' : ''
  if (tipo === 'monstro') return genero === 'f' ? 'morgana' : ['brutus', 'rochedo', 'abismo'].find(x => !usados.has(x)) || 'brutus'
  if (tipo === 'robo') return 'orion'
  if (tipo === 'divino') return genero === 'f' ? 'morgana' : 'otavio'
  if (tipo === 'armadura') return 'mk7'
  if (porte === 'bruto' && genero !== 'f' && !idade && !usados.has('tonhao')) return 'tonhao'
  if (porte === 'fino' && genero !== 'f' && !idade && !usados.has('lauro')) return 'lauro'
  let h = 7; for (const c of nome) h = (h * 31 + c.charCodeAt(0)) >>> 0
  if (!genero) genero = 'm'
  let pool = DUBLADORES.filter(d => d.genero === genero && d.id !== 'augusto' && d.id !== 'cecilia' && d.id !== 'elias' && !['monstro', 'abismo', 'robo', 'armadura', 'titan', 'rocha', 'bruto', 'divino'].includes(d.efeito) && d.id !== 'lauro' && (idade ? d.idade === idade : d.idade === 'adulto'))
  if (!pool.length) pool = DUBLADORES.filter(d => d.genero === genero)
  const livres = pool.filter(d => !usados.has(d.id)); if (livres.length) pool = livres
  return pool[h % pool.length].id
}
export function generoDoTexto(t) {
  if (/(?<!\p{L})(?:obrigada|cansada|exausta|sozinha|apaixonada|preocupada|pronta|assustada|eu mesma|sou uma|estou louca|fui criada)(?!\p{L})/iu.test(t)) return 'f'
  if (/(?<!\p{L})(?:obrigado|cansado|exausto|sozinho|apaixonado|preocupado|eu mesmo|sou um|fui criado|assustado)(?!\p{L})/iu.test(t)) return 'm'
  return ''
}
