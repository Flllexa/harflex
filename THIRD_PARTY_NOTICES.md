# Avisos de terceiros

## Pi Agent Harness

Referência: [earendil-works/pi](https://github.com/earendil-works/pi), commit `d6af72e1857cfb10b41d8ff8e69f0d72b4cf6d31`.

Harflex é uma reimplementação em Go inspirada nos comportamentos e contratos públicos do Pi Agent Harness. Não inclui nem distribui um binário do Pi e não afirma compatibilidade integral. Atribuição e licença da referência são preservadas abaixo.

MIT License

Copyright (c) 2025 Mario Zechner

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## Dependências e fontes

Wails, seus templates, o runtime frontend e as demais dependências permanecem sujeitos às licenças e avisos fornecidos em seus módulos/pacotes. Este aviso não substitui nem remove essas licenças. Preserve os avisos de Wails e de fontes presentes nas dependências ao preparar uma distribuição. O painel de terminal usa [creack/pty](https://github.com/creack/pty) (MIT, Copyright (c) 2011 Keith Rarick) no backend e [xterm.js](https://github.com/xtermjs/xterm.js) com o addon fit (MIT, Copyright (c) The xterm.js authors) no frontend; os textos das licenças acompanham os módulos. O fluxo da aba Atividade usa [React Flow](https://github.com/xyflow/xyflow) (`@xyflow/react`, MIT, Copyright (c) 2019-2025 webkid GmbH); o texto da licença acompanha o pacote. O fluxo da etapa Brainstorm é lido com [Mermaid](https://github.com/mermaid-js/mermaid) (MIT, Copyright (c) 2014 - 2022 Knut Sveidqvist), carregado só nessa tela e que traz [KaTeX](https://github.com/KaTeX/KaTeX) (MIT, Copyright (c) 2013-2020 Khan Academy and other contributors) entre suas dependências, disposto com [dagre](https://github.com/dagrejs/dagre) (`@dagrejs/dagre`, MIT, Copyright (c) 2012-2014 Chris Pettitt) e desenhado com o React Flow; os textos das licenças acompanham os pacotes.

A interface usa as fontes [Geist e Geist Mono](https://github.com/vercel/geist-font) (SIL Open Font License 1.1, Copyright 2024 The Geist Project Authors), empacotadas pelos módulos `@fontsource-variable/geist` e `@fontsource-variable/geist-mono`; o texto da licença acompanha os pacotes. Quando elas não carregam, valem as fontes do sistema.
