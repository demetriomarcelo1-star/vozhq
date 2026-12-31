# Normas do VozHQ

Valem para toda mudança, de quem quer que seja. Se um pedido novo bater de frente com uma norma, pare e pergunte ao dono antes.

## 1. O que nunca pode acontecer
1. **Nenhuma função some.** Botão, comando do Bitoca, tópico do guia ou tela que já existe continua funcionando. Só sai se o dono pedir.
2. **Nada do usuário é apagado ou regravado sem ele pedir.** Isso inclui revistas, página, elenco, correções, dicionário e o que o Bitoca aprendeu. O banco `vozhq-dublagem` e suas cinco gavetas mantêm nome e formato; campo novo pode entrar, campo antigo não muda de sentido.
3. **As quatro leituras não se misturam:** HQ (elenco e narrador), livro (um narrador só), documento e Bitoca. Mudança em uma não altera as outras.
4. **Nada particular é publicado:** revistas, páginas, capas, lista de títulos, e-mail, senhas, chave de assinatura ou chave de IA.
5. **O app continua gratuito e abre sem internet.** IA e nuvem são ajuda: se falharem, a leitura segue sem elas.

## 2. Como mudar
1. Uma mudança por vez. Termine a anterior ou faça em paralelo, sem misturar assuntos.
2. Mexa só no que o pedido exige.
3. O que muda na estante é calculado na hora de mostrar, sem regravar as obras.
4. Toda espera tem limite de tempo e aviso na tela. Nada trava em silêncio.
5. Tem de servir no computador, no celular fraco e no tablete, com botões de 48 px ou mais.
6. Na dúvida, o Bitoca pergunta e não mexe em nada.
7. A cada versão, atualize o número, as novidades e o guia (o Bitoca lê dali).

## 3. Antes de publicar
`publicar.sh` chama `normas/portao.sh`. Se qualquer item falhar, **a versão não sai**:
- contrato: nada que existia sumiu (`normas/contrato.json`);
- dados: uma estante antiga abre igual, com página, vozes e correções;
- particular: nenhuma chave, e-mail ou arquivo de revista na pasta publicada;
- pesquisa: nome, acento, número com #, ano e erro de digitação;
- uso: conversa, toque no telefone, comandos, IA fora do ar, chave, voz do Android e as quatro leituras.

É proibido pular o portão ou afrouxar um teste para ele passar. Retirar algo de propósito exige o pedido do dono e `node normas/contrato.cjs --aceitar "motivo"`, que fica registrado.

## 4. Se algo escapar
Cada versão publicada fica guardada no histórico. `./voltar.sh 4.5.6` traz aquele app de volta com número novo, passa pelo mesmo portão e não toca nas leituras de ninguém. Depois, crie um teste que teria pego o erro.
