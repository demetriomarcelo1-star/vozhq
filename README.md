# VozHQ Dublagem

Leitor de HQs, livros e PDFs que dubla em português do Brasil, com uma voz para cada personagem e um narrador. Funciona no navegador e, depois da primeira visita, também sem internet.

As revistas ficam no aparelho de quem usa ou no Google Drive da própria pessoa. Este repositório tem só o aplicativo e uma HQ curta de demonstração feita para ele.

## Créditos e licenças

| Componente | Licença |
| --- | --- |
| Vozes Supertonic 3 (Supertone), versão int8 | [OpenRAIL-M](https://huggingface.co/supertone-oss-archive/supertonic-3/blob/main/LICENSE), com restrições de uso que também valem para quem usa ou redistribui este app |
| Leitura de texto PP-OCR (PaddleOCR) | Apache 2.0 |
| Reconhecimento de personagens TinyCLIP (Microsoft) | MIT |
| Vocabulário wordfreq | Apache 2.0 (código) e CC BY-SA 4.0 (dados) |
| Biblioteca do Bitoca (`saber.json`): introduções de artigos da Wikipédia em português, encurtadas, com o endereço de cada uma no campo `u` | CC BY-SA 4.0 |
| Fichas de personagens (`saber.json`, campo `f`): FiveThirtyEight, a partir das wikis da Marvel e da DC | CC BY 4.0 |
| Lista de personagens da Marvel e da DC | [FiveThirtyEight](https://github.com/fivethirtyeight/data/tree/master/comic-characters), CC BY 4.0, traduzida e resumida |
| PDF.js, JSZip, node-unrar-js, libarchive.js, ONNX Runtime | Licenças próprias, nas pastas de `vendor` ou nos projetos originais |

Personagens e marcas citados pertencem aos seus donos. Este projeto não tem ligação com as editoras.
