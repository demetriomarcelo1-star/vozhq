#!/bin/bash
# Volta o app publicado a uma versão anterior, com número novo. Uso: ./voltar.sh 4.5.6
set -e; O=$(cd "$(dirname "$0")"; pwd); D=${D:-/home/user/vozhq}; V=$1
# cada versão publicada fica no histórico; acha a última gravação daquele número
todas() { git -C "$D" log --format=%h -- versao.json | while read -r c; do echo "$(git -C "$D" show "$c:versao.json" | sed -n 's/.*"versao": *"\([^"]*\)".*/\1/p') $c"; done; }
[ -n "$V" ] || { echo "Diga a versão. Existem:"; todas | cut -d' ' -f1 | uniq | head -30; exit 1; }
C=$(todas | awk -v v="$V" '$1==v{print $2; exit}'); [ -n "$C" ] || { echo "Não existe a versão $V"; exit 1; }
A=$(sed -n "s/.*VERSAO = '\([^']*\)'.*/\1/p" "$O/web/js/guia.js"); N=${A%.*}.$((${A##*.}+1)); cp -r "$O/web" "$O/web-antes-de-voltar-$A"; T=$(mktemp -d); git -C "$D" archive "$C" | tar -x -C "$T"; rm -rf "$T/normas" "$T/CLAUDE.md" "$T/README.md" "$T/licencas" "$T/.nojekyll"
rm -rf "$O/web"; mv "$T" "$O/web"; chmod 755 "$O/web"; sed -i "s/VERSAO = '[^']*'/VERSAO = '$N'/; s|^export const NOVIDADES = \[|&\n  { v: '$N', t: 'Volta à versão $V', data: '$(date +%d/%m/%Y)', itens: ['O app voltou ao que era na versão $V. Suas leituras não mudaram'] },|" "$O/web/js/guia.js"
echo "Pronto: $V volta como $N. Agora: VOLTA=$(git -C "$D" rev-parse $C) ./publicar.sh \"Volta à versão $V\" guia"
