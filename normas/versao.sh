#!/bin/bash
# Gera versao.json (lista do app para o botão Atualizar) e arquivos.txt (conferência usada pelo VozHQ.exe).
cd "$(dirname "$0")/web" && python3 - <<'P'
import os,re,json,hashlib
v=re.search(r"VERSAO = '([^']+)'",open('js/guia.js').read()).group(1); t=[]
for d,_,fs in os.walk('.'):
    for f in fs:
        p=os.path.join(d,f)[2:]
        if p in('versao.json','arquivos.txt') or p.startswith(('biblia/','literatura/')): continue # a Bíblia (37 MB) vem do site uma vez só, nunca a cada atualização
        t.append(p)
t.sort(); json.dump({'versao':v,'casca':2,'arquivos':[p for p in t if not re.match(r'(modelos|vendor|fontes|demo|biblia|literatura)/',p)]},open('versao.json','w'),ensure_ascii=False)
open('arquivos.txt','w').write(v+'\n'+''.join(hashlib.sha256(open(p,'rb').read()).hexdigest()+' '+p+'\n' for p in t)); print(v,len(t))
P
