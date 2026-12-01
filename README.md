# Mockup – Aptidão Laboral (Angola)

Mockup em **Next.js** para registar e acompanhar a aptidão laboral dos trabalhadores: verificações, Atestados de Aptidão Laboral (AAL), Fichas de Encaminhamento, validades e homologação.

> ⚠ É um mockup de apoio/triagem. **Não substitui** a avaliação presencial do Médico do Trabalho.

## Como abrir
Precisa do Node.js 20.9 ou mais recente.

```bash
npm install
npm run dev        # abre em http://localhost:3000
```

Versão de produção: `npm run build` e depois `npm start`.

Os dados ficam só no browser (localStorage). Os dados de exemplo são calculados a partir de hoje. "Repor dados de exemplo", no rodapé, apaga o que foi registado.

## Ecrãs
- **Início** (`/`): AAL vencidos e a vencer (30/60/90 dias), verificações por concluir e encaminhamentos sem resposta. Pode filtrar por empresa.
- **Trabalhadores** (`/trabalhadores`): o registo de trabalhadores.
  - Pesquisa, filtros e separadores de validade (válido, a vencer, vencido, sem AAL válido).
  - Botão "Novo trabalhador".
  - Importação de uma lista CSV com as colunas `Nome;Data de nascimento;N.º;Empresa;Função`.
- **Ficha do trabalhador** (`/trabalhadores/[id]`): estado actual, histórico de exames com os documentos, encaminhamentos e dados.
  - "Registar resposta" marca as especialidades já observadas e guarda a conclusão e os anexos.
  - `?resposta=ENC-…` abre logo esse registo.
- **Verificação** (`/verificacao`): o formulário, com o resultado ao vivo ao lado.
  - O resultado separa o que bloqueia o parecer, o que há a tratar, os próximos passos e o que está em ordem.
  - "Guardar" guarda a verificação como rascunho; ela aparece em "Por concluir" no Início.
  - "Emitir AAL" só fica disponível sem pendências e cria o AAL (mais a Ficha de Encaminhamento, se houver especialidades).
  - Parâmetros: `?trabalhador=t205`, `?exame=…` (continuar um rascunho) ou `?exemplo=1|2|3`.
- **Documentos** (`/documentos`): os AAL e as fichas emitidos.
  - Homologação do AAL (por submeter → submetido → homologado, art. 30.º n.º 3) e estado da resposta das fichas.
  - Exportação da lista em CSV.
- **Documento** (`/documentos/[id]`):
  - AAL: escolhe-se a via (1.ª para os RH, 2.ª para o trabalhador); "Imprimir 2 vias" imprime uma folha por via.
  - Ficha de Encaminhamento: editável, imprime no modelo **GMST** (meia folha, 2 vias) ou **Saúde 28** (folha inteira).

## Verificar erros
```bash
npm run lint       # ESLint com as regras do Next.js
npm test           # testes das regras e dos dados (node --test)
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
Simplificações:
- Os feriados não contam no cálculo dos dias úteis.
- Os dados ficam só no browser.
- Dos anexos fica guardado apenas o nome do ficheiro.
- Os logótipos das fichas são marcadores, até haver os ficheiros da clínica.

## Ficheiros
- `lib/regras.js`: regras do decreto. Cada item do resultado tem um tipo e a secção do formulário a que pertence.
- `lib/dados.js`: dados de exemplo, validade (válido, a vencer, vencido), numeração dos documentos, importação CSV e estados.
- `lib/armazem.js`: os dados no localStorage e as acções (guardar, emitir, marcar homologação, registar resposta).
- `app/`: as páginas.
- `components/`:
  - `Verificador.js`, `Inicio.js`, `ListaTrabalhadores.js`, `FichaTrabalhador.js`, `ListaDocumentos.js`, `Documento.js`: um por ecrã.
  - `Papeis.js`: AAL e fichas em papel.
  - `ui.js`: peças comuns.
- Desenho: Figma "Aptidão Laboral · Ecrãs (agent/vision)".
