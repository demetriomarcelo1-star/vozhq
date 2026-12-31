// VozHQ · Data de capa das séries longas: número da edição e mês em que saiu. Entre dois marcos, a data é calculada.
// expressão (sobre nome, série e pasta, sem acento) = número:ano-mês … Vale a primeira linha que combinar e cobrir o número.
const TABELA = `
2014 (?:o )?(?:espetacular|espantoso) homem aranha|amazing spider man 2014 = 1:2014-06 9:2015-01 18:2015-08
ultimate 0 5(?: |$) = 0:2002-03
homem aranha ultimate super especial|ultimate spider man super special = *:2002-07
ultimate comics homem aranha|ultimate comics spider man = 1:2009-10 7:2010-04 9:2010-06 15:2010-12
(?:ultimate )?homem aranha ultimate|ultimate spider man = 1:2000-10 2:2000-12 7:2001-05 13:2001-11 33:2003-02 40:2003-07 52:2004-03 58:2004-07 72:2005-04 86:2006-01 97:2006-10 111:2007-09 123:2008-08 128:2009-01 133:2009-06
homem aranha superior|superior spider man = 1:2013-03 3:2013-04 14:2013-09 16:2013-10 20:2013-12 22:2014-01 29:2014-05 31:2014-06
2004 marvel knights homem aranha|marvel knights spider man 2004 = 1:2004-06 12:2005-05 22:2006-03
2013 marvel knights homem aranha|marvel knights spider man 2013 = 1:2013-12 5:2014-04
2005 (?:o )?amigao da vizinhanca|friendly neighborhood spider man 2005 = 1:2005-12 24:2007-11
2019 (?:o )?amigao da vizinhanca|friendly neighborhood spider man 2019 = 1:2019-03 7:2019-08 14:2020-02
homem aranha e tocha humana|spider man human torch = 1:2005-03 5:2005-07
mal no coracao dos homens|evil that men do = 1:2002-08 3:2002-10 4:2006-02 6:2006-04
homem aranha azul|spider man blue = 1:2002-07 6:2003-04
2007 o reino|spider man reign = 1:2007-02 4:2007-05
2003 wolverine e homem aranha = 1:2003-08 4:2003-11
reuniao dos cinco|gathering of five = 1:1998-10 5:1998-11
manifesto de mysterio|mysterio manifesto = 1:2001-01 3:2001-03
2012 homens aranha|spider men 2012 = 1:2012-08 5:2012-11
2006 espetacular homem aranha|sensational spider man 2006 = 23:2006-04 37:2007-06 41:2007-12
guerra civil 2 i$ = 1:2006-07 3:2006-09 4:2006-11 5:2007-01 7:2007-03
ESPETACULAR = 1:1963-03 2:1963-05 3:1963-07 4:1963-09 5:1963-10 304:1988-09 307:1988-10 309:1988-11 310:1988-12 319:1989-09 321:1989-10 324:1989-11 326:1989-12 328:1990-01 330:1990-03 333:1990-06 335:1990-07 337:1990-08 339:1990-09 342:1990-12 352:1991-10 354:1991-11 356:1991-12 358:1992-01 367:1992-10 369:1992-11 371:1992-12 373:1993-01 406:1995-10 407:1996-01 424:1997-06 425:1997-08 438:1998-09 440:1998-10 441:1998-11 442:1999-01 477:2001-12 500:2003-12 507:2004-07 509:2004-08 532:2006-07 538:2007-02 539:2007-04 544:2007-11 546:2008-02 568:2008-10 583:2009-03 594:2009-07 600:2009-09 612:2010-01 634:2010-08 648:2011-01 655:2011-04 666:2011-09 700:2013-02
amazing fantasy = 15:1962-08
tales of suspense = 1:1959-01 39:1963-03 99:1968-03
fantastic four 1961|1961 (?:o )?quarteto fantastico = 1:1961-11 6:1962-09 7:1962-10 100:1970-07 200:1978-11 300:1987-03 400:1995-05 416:1996-09
(?:incrivel hulk|incredible hulk).*1962|1962 .*incrivel hulk = 1:1962-05 6:1963-03 102:1968-04 181:1974-11 300:1984-10 400:1992-12 474:1999-03
daredevil 1964|1964 demolidor = 1:1964-04 6:1965-02 7:1965-04 100:1973-06 181:1982-04 227:1986-02 300:1992-01 380:1998-10
avengers 1963|1963 (?:os )?vingadores = 1:1963-09 6:1964-07 8:1964-09 100:1972-06 200:1980-10 300:1989-02 402:1996-09
uncanny x men|fabulosos x men 1963|x men 1963 = 1:1963-09 94:1975-08 100:1976-08 137:1980-09 200:1985-12 300:1993-05 400:2001-12 500:2008-09 544:2011-12
x men 1991 = 1:1991-10 114:2001-07 126:2002-07 133:2002-12 138:2003-05 154:2004-05 207:2008-03
x men 2019 = 1:2019-12 9:2020-05 10:2020-09 14:2021-01 16:2021-02 18:2021-04 20:2021-07 21:2021-08
x men lendas 2021|x men legends 2021 = 1:2021-04 6:2021-10 9:2022-01 12:2022-05
imortais x men|immortal x men = 1:2022-05 4:2022-09 10:2023-03 18:2024-02
x men origens(?! homem)(?!.*peter parker)|x men origins = 1:2008-09 4:2009-04 6:2009-08 11:2010-09
x men massacre = 1:1996-06 7:1996-08 8:1996-08 12:1996-09 15:1996-10 20:1996-11
terra sem nome um tempo sem fim|nameless land = 1:1965-03 17:1966-07
strange tales = 110:1963-07 130:1965-03 168:1968-05
doutor estranho v1|doctor strange 1968 = 169:1968-06 183:1969-11
doutor estranho v2|doctor strange 1974 = 1:1974-06 24:1977-08 81:1987-02
morte do capitao marvel|death of captain marvel = *:1982-04
secret war 0|secret war 1|secret war 2004|guerra secreta(?!s) = 1:2004-04 2:2004-07 3:2004-10 4:2005-05 5:2005-12
novos vingadores revolucao = 1:2013-03 4:2013-05 6:2013-07 12:2014-01 21:2014-08 28:2015-02 33:2015-06
vingadores sombrios ares|dark avengers ares = 1:2009-12 3:2010-02
vingadores sombrios(?! ares)|dark avengers(?! ares) = 1:2009-03 11:2010-01 16:2010-06
mighty avengers|poderosos vingadores = 1:2007-05 7:2008-02 12:2008-06 20:2009-02 30:2009-12 36:2010-06
(?:young avengers|jovens vingadores).*cruzada das criancas|children s crusade = 1:2010-09 3:2011-01 9:2012-05
(?:young avengers|jovens vingadores) (?:v|vol|volume) 2|young avengers 2013 = 1:2013-03 15:2014-03
jovens vingadores|young avengers = 1:2005-04 6:2005-09 9:2006-02 12:2006-08
(?:vingadores|avengers) (?:vs|versus) x men consequencias.* = 1:2012-12 5:2013-01
(?:vingadores|avengers) (?:vs|versus) x men(?! consequencias)(?!.*consequencias) = 1:2012-06 12:2012-12
imperio secreto|secret empire = 0:2017-06 1:2017-07 9:2017-10 10:2017-10
asgardianos da galaxia|asgardians of the galaxy = 1:2018-11 7:2019-05 10:2019-08
guerra dos reinos|war of the realms = 1:2019-06 6:2019-08
batman damned = 1:2018-11 3:2019-08
supremos v 2|supremos v2|supremos ii(?: |$)|ultimates 2 = 1:2005-02 9:2006-01 13:2007-05
supremos v 1|supremos i(?: |$)|the ultimates = 1:2002-03 12:2003-11 13:2004-04
`
const mes = s => { const [a, m] = s.split('-').map(Number); return a * 12 + m - 1 }
const ESP = '(?:espantoso|espetacular) homem aranha|amazing spider man'
const LISTA = TABELA.trim().split('\n').map(l => { const i = l.lastIndexOf(' = '), re = l.slice(0, i), ps = l.slice(i + 3).split(' ').map(p => { const [n, d] = p.split(':'); return [n === '*' ? null : +n, mes(d)] }); return { asm: re === 'ESPETACULAR', re: new RegExp('(?:^| )(?:' + (re === 'ESPETACULAR' ? ESP : re) + ')'), ps } })
/** nome: arquivo e título; tudo: com série e pasta. Devolve "AAAA-MM" ou "". */
export function dataDaSerie(nome, tudo, n) {
  for (const { asm, re, ps } of LISTA) {
    if (!re.test(asm ? nome : tudo) || asm && (/spectacular|peter parker/.test(nome) || /(?:^| )(?:19[7-9]|20)\d\d(?: |$)/.test(tudo.replace(/anos \d+/g, ' ')))) continue
    if (ps[0][0] === null) return texto(ps[0][1])
    if (n == null || n < ps[0][0] || n > ps.at(-1)[0]) continue
    const j = ps.findIndex(p => p[0] >= n), b = ps[j], a = ps[Math.max(0, j - 1)]; return texto(b[0] === n ? b[1] : Math.round(a[1] + (b[1] - a[1]) * (n - a[0]) / (b[0] - a[0])))
  }
  return ''
}
const texto = t => Math.floor(t / 12) + '-' + String(t % 12 + 1).padStart(2, '0')
