"""Só os arquivos das partes pedidas podem mudar. partes.py <repo> <commit no ar> <pasta web> <partes>"""
import sys, subprocess, json, pathlib, hashlib
rep, ref, web, decl = sys.argv[1:5]; aqui = pathlib.Path(__file__).parent; areas = json.loads((aqui / 'areas.json').read_text()); areas.pop('_'); decl = [d for d in decl.split(',') if d]
if (ruim := [d for d in decl if d not in list(areas) + ['guia']]): sys.exit(f'PARADO: parte desconhecida {ruim}. Existem: {", ".join(areas)}, guia')
velho = {}
for l in subprocess.run(['git', '-C', rep, 'ls-tree', '-r', ref], check=True, capture_output=True, text=True).stdout.splitlines(): a, n = l.split('\t'); velho[n] = a.split()[2]
def sha(p): b = p.read_bytes(); return hashlib.sha1(b'blob %d\0' % len(b) + b).hexdigest()
novo = {str(p.relative_to(web)): sha(p) for p in pathlib.Path(web).rglob('*') if p.is_file()}
mud = [n for n in set(novo) | {v for v in velho if not v.startswith(('normas/', 'licencas/')) and v not in ('README.md', '.nojekyll', 'CLAUDE.md')} if novo.get(n) != velho.get(n) and not n.startswith('segura/') and n not in ('versao.json', 'arquivos.txt')]
mal = 0
for n in sorted(mud):
    donas = [k for k, l in areas.items() if any((n.startswith(x) or f'/{x}' in '/' + n) if x.endswith('/') else n == x or n == 'js/' + x for x in l)]
    if donas and not set(donas) & set(decl): mal += 1; print(f'FALHOU {n} é da parte {" ou ".join(donas)}, que não foi pedida')
    else: print('ok  mudou', n, f'({" ou ".join(donas)})' if donas else '(serve a várias partes: vigiado pelo espelho)')
sys.exit(1 if mal else 0)
