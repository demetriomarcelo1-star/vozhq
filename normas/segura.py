#!/usr/bin/env python3
"""Versão de segurança: cópia do app de uma versão publicada, em web/segura/, usando os mesmos modelos e a mesma estante.
Uso: segura.py <repositório> <commit> <pasta web>. Só copia o código (leve); modelos, letras e Bíblia são os do app principal."""
import re, subprocess, sys, shutil, pathlib, json
rep, ref, web = sys.argv[1:4]; dest = pathlib.Path(web) / 'segura'
git = lambda *a: subprocess.run(['git', '-C', rep, *a], check=True, capture_output=True).stdout
nomes = [n for n in git('ls-tree', '-r', '--name-only', ref).decode().split('\n') if re.match(r'(js/|css/|[^/]+\.(json|txt)$|index\.html$)', n) and n not in ('arquivos.txt', 'versao.json')]
v = json.loads(git('show', f'{ref}:versao.json'))['versao']; novo = dest.with_name('segura-nova'); shutil.rmtree(novo, ignore_errors=True)
FAIXA = '''<div id="faixaSegura" style="position:relative;z-index:9;display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px;padding:10px 16px;background:#2f9a63;color:#fff;font:600 16px/1.35 sans-serif">Versão de segurança VERSAO. Sua estante é a mesma.<a href="../index.html" style="color:#101214;background:#fff;border-radius:10px;padding:12px 16px;text-decoration:none">Voltar à versão atual</a></div>'''
def troca(s, de, para, minimo=0):
    s, n = re.subn(de, para, s); assert n >= minimo, (de, n); return s
for n in nomes:
    b = git('show', f'{ref}:{n}'); a = novo / n; a.parent.mkdir(parents=True, exist_ok=True)
    if n.startswith('js/') and n.endswith('.js'):
        s = b.decode()
        s = troca(s, r"(['\"`(])\.\./(vendor|modelos|fontes|icones|demo|biblia)/", r'\1../../\2/')            # a partir de js/
        s = troca(s, r"new URL\('\.\./', import\.meta\.url\)", "new URL('../../', import.meta.url)")          # base dos modelos e das atualizações
        s = troca(s, r"(['\"`(])\./(modelos|vendor|fontes|icones|demo|biblia)/", r'\1../\2/')                 # a partir da página
        s = s.replace("['./', SITE]", "['../', SITE]").replace(r"replace(/index\.html$/, '')", r"replace(/(?:segura\/)?(?:index\.html)?$/, '')")
        if n == 'js/app.js': s = troca(s, r"if \('serviceWorker' in navigator && ", "if (false && 'serviceWorker' in navigator && ", 1)  # quem cuida do uso sem internet é o app principal
        if n == 'js/voltaapk.js': s = s.replace("'./volta.html'", "'../volta.html'")
        b = s.encode()
    elif n.startswith('css/'): b = troca(b.decode(), r'\(\.\./(fontes|icones)/', r'(../../\1/').encode()
    elif n == 'index.html':
        s = troca(b.decode(), r'"\./(vendor|icones|modelos|manifest)', r'"../\1', 3); s = re.sub(r'<script id="vigia">.*?</script>\n?', '', s, flags=re.S); s = troca(s, r'<body>', '<body>\n' + FAIXA.replace('VERSAO', v).replace('\\', r'\\'), 1); b = s.encode()
    a.write_bytes(b)
(novo / 'qual.json').write_text(json.dumps({'versao': v, 'commit': git('rev-parse', ref).decode().strip()}))
shutil.rmtree(dest, ignore_errors=True); novo.rename(dest); print('versão de segurança:', v, len(nomes), 'arquivos')
