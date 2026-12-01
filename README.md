# Mockup – Verificação de Aptidão Laboral (Angola)

Mockup simples em **React** (com **Vite**) para fazer a triagem da aptidão laboral de um candidato ou trabalhador.

> ⚠ É só um mockup de apoio/triagem. **Não substitui** a avaliação presencial do Médico do Trabalho.

## Como abrir
Precisa do Node.js 20.19 ou mais recente.

```bash
npm install
npm run dev        # abre em http://localhost:5173
```

Versão de produção: `npm run build` (gera a pasta `dist/`) e depois `npm run preview`.

## Como usar
1. Carregue num dos **exemplos rápidos** no topo, ou preencha o formulário à mão:
   - **1. Trabalhador apto:** exame periódico em dia e parecer "Apto".
   - **2. Admissão com coisas em falta:** zona mineira, 50 anos, ainda sem exame e com complementares pendentes.
   - **3. Retorno com queixas:** 40 dias de ausência, exames alterados e encaminhamento para especialidades.
2. Carregue em **"Verificar Aptidão e O que Falta"**.
3. Aparecem:
   - o **estado**: Apto / Apto com restrições / Inapto / Inapto até nova avaliação clínica / Pendente;
   - a lista **"O que falta"** (a verde, o que já está em ordem);
   - a **pré-visualização** do Atestado de Aptidão Laboral (Anexo II) e/ou da Ficha de Encaminhamento.
4. **Impressão:**
   - O **AAL só pode ser impresso se o trabalhador estiver apto** (com ou sem restrições) **e não faltar nada**.
   - Caso contrário, o botão "Imprimir AAL" fica desactivado, aparece o motivo e o atestado é marcado como rascunho. Também não sai com Ctrl+P.
   - Os avisos (ex.: "avaliar necessidade de exames complementares") não bloqueiam a impressão.
   - A **Ficha de Encaminhamento** pode sempre ser impressa, porque serve precisamente para os casos de queixas ou de trabalhador não apto.

Atalho: `http://localhost:5173/?exemplo=2` abre o exemplo 2 já preenchido e verificado.

## Verificar erros
```bash
npm run lint       # ESLint (JavaScript + React hooks)
npm test           # testes das regras e da interface (Vitest + jsdom)
npm run build      # build de produção
```

## Regras usadas (Decreto Presidencial n.º 179/24)
- **Modalidades (art. 27.º):** admissão, periódico, retorno, mudança de função e demissão.
- **Prazos (art. 28.º):**
  - Admissão: antes do início, ou até 15 dias úteis depois se for urgente.
  - Periódico: anual para menores, maiores de 45 anos, risco elevado ou doença crónica; de 2 em 2 anos dos 18 aos 45.
  - Retorno: obrigatório se a ausência for de 30 dias ou mais.
  - Mudança de função: antes da mudança, se o risco for diferente.
  - Demissão: até 10 dias úteis após o fim do contrato, se o último exame tiver mais de 90/135 dias.
- **Riscos elevados:** lista do Quadro 4 do Anexo I.
- **AAL (art. 30.º e Anexo II):**
  - É emitido em duplicado: 1.ª via para os RH, 2.ª via para o trabalhador.
  - É homologado pela entidade competente.
  - Leva o N.º OMA do Médico do Trabalho.
- **Ficha Clínica (art. 29.º):** guardada pelo menos 20 anos, sem dados de raça, nacionalidade ou etnia.
- **Encaminhamento:** campos das fichas da GMST e do Centro Médico SAÚDE 28.

Simplificações: os feriados não contam no cálculo dos dias úteis e os dados não são guardados.

## Ficheiros
- `index.html` e `src/main.jsx`: ponto de entrada do Vite/React
- `src/App.jsx`: página (cabeçalho, formulário, rodapé) e leitura do `?exemplo=N`
- `src/components/Verificador.jsx`: formulário e resultado
- `src/components/Documentos.jsx`: pré-visualização do AAL e da Ficha de Encaminhamento
- `src/lib/regras.js`: regras do decreto, listas e exemplos (JavaScript puro, sem React)
- `src/index.css`: estilo
- `tests/`: testes das regras (`regras.test.mjs`) e da interface (`app.test.jsx`)
