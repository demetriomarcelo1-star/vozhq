#!/bin/bash
# Publica com todas as travas das normas. Uso: publicar.sh "mensagem" partes,pedidas
# Partes: hq livro doc biblia bitoca estante janelas nuvem voz seguranca guia
set -e; O=/home/user/VozHQ; D=/home/user/vozhq; N=$O/normas; MSG=$1; PARTES=$2; export NODE_PATH="${NODE_PATH:-$(npm root -g)}"
[ -n "$MSG" ] && [ -n "$PARTES" ] || { echo 'Uso: publicar.sh "mensagem" partes,pedidas  (ver normas/areas.json)'; exit 1; }
# 1. parte do que está no ar (outra sessão pode ter publicado depois)
git -C "$D" fetch -q origin main; AR=$(git -C "$D" rev-parse origin/main); [ "$AR" = "$(cat "$N/base.txt" 2>/dev/null)" ] || { echo "PARADO: há publicação mais nova que esta pasta não tem ($(git -C "$D" log -1 --format='%h %s' $AR)). Junte as duas antes: normas/NORMAS.md, 3.1."; exit 1; }
[ -z "$(git -C "$D" status --porcelain)" ] || { echo "PARADO: o repositório tem mudança não gravada"; git -C "$D" status --short | head; exit 1; }
# 2. versão de segurança: a que está no ar, se já passou um dia em uso; senão, fica a anterior
if [ ! -f "$O/web/segura/qual.json" ] || [ $(( $(date +%s) - $(git -C "$D" log -1 --format=%ct $AR) )) -gt 86400 ]; then python3 "$N/segura.py" "$D" "$AR" "$O/web"; fi
# 3. só as partes pedidas mudaram (na volta de emergência, a comparação é com a versão antiga)
CMP=${VOLTA:-$AR}; [ -n "$VOLTA" ] || python3 "$N/partes.py" "$D" "$AR" "$O/web" "$PARTES"; "$O/versao.sh"
# 4. espelho: o resto funciona igual ao que está no ar   5. portão: tudo o que existe continua funcionando
T=$(mktemp -d); trap 'kill $SV 2>/dev/null; rm -rf "$T"' EXIT; git -C "$D" archive "$CMP" | tar -x -C "$T"; (cd "$O/testes"; PORTA=8147 exec node servir.mjs "$T") & SV=$!
[ -n "$VOLTA" ] || "$N/portao.sh"; curl -sf -o /dev/null localhost:8123/ || { echo "servidor de teste parado"; exit 1; }; node "$N/espelho.cjs" http://localhost:8147/ http://localhost:8123/ "$PARTES"; [ -z "$ENSAIO" ] || { echo "ENSAIO COMPLETO: tudo passou, nada foi publicado"; exit 0; }
(cd "$N"; if [ -n "$VOLTA" ]; then node contrato.cjs --aceitar "$MSG"; else node contrato.cjs; fi)
# 6. publica
git -C "$D" fetch -q origin main; [ "$AR" = "$(git -C "$D" rev-parse origin/main)" ] || { echo "PARADO: outra sessão publicou enquanto eu testava. Junte e rode de novo."; exit 1; }
cd "$D"; git checkout -q main; git merge -q --ff-only origin/main
git ls-files | grep -vE '^(README\.md|\.nojekyll|licencas/|normas/|CLAUDE\.md)' | while read -r f; do [ -e "$O/web/$f" ] || git rm -q "$f"; done
cp -r "$O/web/." .; mkdir -p normas; cp "$N"/{NORMAS.md,areas.json,contrato.json,*.cjs,*.py,portao.sh} normas/; cp "$O"/{voltar.sh,publicar.sh,versao.sh} normas/; cp "$N/CLAUDE.md" CLAUDE.md; git add -A; git status --short | head -40
git commit -qm "$MSG

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01KZdpRQDpSDCaG546dwNf4U"; git push -q origin main; git log --oneline -1; git rev-parse HEAD > "$N/base.txt"
