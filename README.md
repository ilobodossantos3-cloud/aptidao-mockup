# Mockup – Verificação de Aptidão Laboral (Angola)

Mockup muito simples (HTML + CSS + JavaScript, sem servidor nem bibliotecas) para fazer a triagem da aptidão laboral de um candidato ou trabalhador.

> ⚠ É só um mockup de apoio/triagem. **Não substitui** a avaliação presencial do Médico do Trabalho.

## Como abrir
Abra o `index.html` no browser (duplo clique). Não é preciso instalar nada.

## Como usar
1. Carregue num dos **exemplos rápidos** no topo, ou preencha o formulário à mão:
   - **1. Trabalhador apto:** exame periódico em dia e parecer "Apto".
   - **2. Admissão com coisas em falta:** zona mineira, 50 anos, ainda sem exame e com complementares pendentes.
   - **3. Retorno com queixas:** 40 dias de ausência, exames alterados e encaminhamento para especialidades.
2. Carregue em **"Verificar Aptidão e O que Falta"**.
3. Aparecem:
   - o **estado**: Apto / Apto com restrições / Inapto / Inapto até nova avaliação clínica / Pendente;
   - a lista **"O que falta"** (a verde, o que já está em ordem);
   - a **pré-visualização** do Atestado de Aptidão Laboral (Anexo II) e/ou da Ficha de Encaminhamento, que pode imprimir.

Atalho: `index.html#exemplo=2` abre o exemplo 2 já preenchido e verificado.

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
- `index.html`: formulário e zona de resultado
- `style.css`: estilo simples
- `script.js`: regras, exemplos e pré-visualizações
- `tirar-screenshots.sh`: tira screenshots dos 4 ecrãs para `screenshots/` (precisa do Google Chrome)
