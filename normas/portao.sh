#!/bin/bash
# Portão das normas: se algo falhar, a versão não sai.
cd "$(dirname "$0")/.."; T=$PWD/testes; W=$PWD/web; R=$(mktemp -d); export NODE_PATH="${NODE_PATH:-$(npm root -g)}"
curl -sf -o /dev/null localhost:8123/ || { (cd "$T"; setsid nohup node servir.mjs >/dev/null 2>&1 &); sleep 2; }
# particular: chaves, e-mails e revistas
P=$( { grep -rnIoE 'AIza[0-9A-Za-z_-]{30,}|GOCSPX-[0-9A-Za-z_-]+|gh[pousr]_[0-9A-Za-z]{20,}|BEGIN [A-Z ]*PRIVATE KEY|[a-z0-9._%+-]+@(gmail|hotmail|outlook|yahoo)\.[a-z.]+' "$W" --exclude-dir=vendor --exclude-dir=modelos; find "$W" -type f \( -iname '*.cb?' ! -name 'a-farolinha.cbz' -o -iname '*.jks' -o -iname '*.pdf' ! -name 'guia-dos-fonemas.pdf' \); } )
[ -n "$P" ] && { echo "FALHOU particular na pasta publicada:"; echo "$P" | cut -c1-160; exit 1; }
for f in "$W"/js/*.js; do node --check "$f" 2>/dev/null || node --input-type=module --check < "$f" || { echo "FALHOU escrita de $f"; exit 1; }; done
cat > $R/l <<L
contrato|cd normas; node contrato.cjs --so-ver
dados|cd normas; node dados.cjs
busca|cd normas; node busca.cjs
biblia|cd normas; node biblia.cjs
segura|cd normas; node segura.cjs
falas|cd normas; node falas.cjs
conversa|cd testes; node conversa.cjs
toque|cd testes; node toque.cjs 'cel Android'
comandos|cd testes; node agente.cjs local
comandos-ia|cd testes; node agente.cjs ia
ia-muda|cd testes; node presa.cjs muda
chave|cd testes; node chave.cjs
android|cd testes; node nativo.cjs
leituras|cd testes; node leituras.cjs
literatura|cd testes; node literatura.cjs
provas|cd testes; node tribunal-provas.mjs
tribunal|cd testes; node tribunal.cjs
tribunal-voz|cd testes; node tribunalvoz.cjs
L
roda() { n=${1%%|*}; c=${1#*|}; for v in 1 2; do timeout 170 bash -c "$c" > "$2/$n" 2>&1; s=$?; if [ $s = 0 ] && ! grep -qE '^(PE|ERRO|FALHOU)' "$2/$n"; then echo "ok  $n"; return; fi; done; echo "FALHOU $n"; grep -E '^(PE|ERRO|FALHOU)|^  ' "$2/$n" | head -8; } # repete uma vez: máquina lenta não é defeito
export -f roda; xargs -P 3 -d '\n' -I{} bash -c 'roda "$1" "$2"' _ {} "$R" < $R/l | tee $R/fim
[ "$(grep -c '^ok ' $R/fim)" = "$(wc -l < $R/l)" ] && echo "PORTÃO ABERTO" || { echo "PORTÃO FECHADO: a versão não pode sair"; exit 1; }
