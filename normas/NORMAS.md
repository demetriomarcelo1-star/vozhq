# Normas do VozHQ

Valem para toda mudança, de quem quer que seja. Se um pedido novo bater de frente com uma norma, pare e pergunte ao dono antes.

## 1. O que nunca pode acontecer
1. **Nenhuma função some.** Botão, comando do Bitoca, tópico do guia ou tela que já existe continua funcionando. Só sai se o dono pedir.
2. **Nada do usuário é apagado ou regravado sem ele pedir.** Isso inclui revistas, página, elenco, correções, dicionário e o que o Bitoca aprendeu. O banco `vozhq-dublagem` e suas cinco gavetas mantêm nome e formato; campo novo pode entrar, campo antigo não muda de sentido.
3. **As leituras não se misturam:** HQ (elenco e narrador), livro (um narrador só), documento, Bíblia e Bitoca. A Literatura é uma estante: o livro dela é lido como livro, a HQ dela como HQ, e nada dela muda as outras estantes. No Tribunal, citação só de obra em domínio público, sempre ao pé da letra; o arquivo de obra protegida nunca é publicado. Mudança em uma não altera as outras.
4. **Nada particular é publicado:** revistas, páginas, capas, lista de títulos, e-mail, senhas, chave de assinatura ou chave de IA.
5. **O app continua gratuito e abre sem internet.** IA e nuvem são ajuda: se falharem, a leitura segue sem elas.

## 2. Como mudar
0. **Regra de ouro: mexeu numa parte, as outras saem iguais.** O app é dividido em partes (`areas.json`): hq, livro, doc, biblia, bitoca, estante, literatura, jogo, janelas, nuvem, voz, seguranca e guia. Quem publica diz quais partes foram pedidas. O **espelho** usa o app do ar e o novo do mesmo jeito e compara falas, vozes, telas, janelas e respostas. Diferença em parte não pedida barra a publicação. Nunca declare uma parte só para o espelho passar: ou o dono pediu, ou é defeito.
1. Uma mudança por vez. Termine a anterior ou faça em paralelo, sem misturar assuntos.
2. Mexa só no que o pedido exige.
3. O que muda na estante é calculado na hora de mostrar, sem regravar as obras.
4. Toda espera tem limite de tempo e aviso na tela. Nada trava em silêncio.
5. Tem de servir no computador, no celular fraco e no tablete, com botões de 48 px ou mais.
6. Na dúvida, o Bitoca pergunta e não mexe em nada.
7. A cada versão, atualize o número, as novidades e o guia (o Bitoca lê dali).

## 3. Antes de publicar
### 3.1 Partir sempre do que está no ar
Mais de uma sessão mexe no VozHQ. Antes de começar **e** antes de publicar, busque a versão do repositório. Se ela for mais nova que a pasta de trabalho, junte as duas (`git merge`), confira que nenhuma linha da outra se perdeu e só então siga. `publicar.sh` recusa quando a base é antiga.
> Aconteceu em 31/12/2026: a 4.5.6 saiu de uma pasta parada na 4.5.5 e tirou o modo Bíblia do ar por alguns minutos. A 4.8.3 foi devolvida e esta norma nasceu daí.

### 3.2 O portão
`publicar.sh` chama `normas/portao.sh`. Se qualquer item falhar, **a versão não sai**:
- contrato: nenhum botão, tela, comando, tópico ou arquivo que existia sumiu (`normas/contrato.json`);
- dados: uma estante antiga abre igual, com página, vozes e correções;
- particular: nenhuma chave, e-mail ou arquivo de revista na pasta publicada;
- Bíblia: abre, lista os livros e mostra um capítulo;
- pesquisa: nome, acento, número com #, ano e erro de digitação;
- falas: narração é do narrador, fala de personagem não vira narração;
- segurança: a versão de segurança abre, lê e volta;
- espelho: partes não pedidas iguais às do ar;
- uso: conversa, toque no telefone, comandos, IA fora do ar, chave, voz do Android e as leituras separadas.

É proibido pular o portão ou afrouxar um teste para ele passar. Retirar algo de propósito exige o pedido do dono e `node normas/contrato.cjs --aceitar "motivo"`, que fica registrado.

## 4. Sempre uma versão de segurança
1. `segura/` guarda no site a versão anterior já aprovada pelo uso (um dia no ar, no mínimo). Usa a mesma estante e não apaga nada.
2. O dono chega nela pelo número da versão, no alto do app, em **Abrir a versão de segurança**. Se uma atualização impedir o app de abrir, a oferta aparece sozinha.
3. Toda publicação refaz e testa essa versão. Sem ela funcionando, nada sai.
4. Todas as versões ficam no histórico. `./voltar.sh 4.8.3` prepara a volta de qualquer uma, com número novo e sem tocar nas leituras.
5. Depois de um erro, crie um teste que teria pego o erro.

## 5. Se um defeito passar mesmo assim
Primeiro devolva a versão boa ao ar, depois procure a causa. Conte ao dono o que aconteceu, sem rodeios.
