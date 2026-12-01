// =====================================================================
// Dados do mockup: trabalhadores, verificações (exames) e documentos.
// JavaScript puro (sem React), para poder ser testado com node --test.
// As datas dos exemplos são calculadas a partir de hoje, para não ficarem velhas.
// =====================================================================
import {
  FORM_VAZIO, RISCOS_ELEVADOS, avaliar, hoje, lerData, paraInput, prepararDados, somarDias,
} from "./regras.js";

export const EMPRESAS = ["Global Construções, Lda.", "Kwanza Logística, Lda.", "Mineira do Leste, S.A."];

export const MEDICOS = [
  { nome: "Dr. António Kiala", oma: "1234" },
  { nome: "Dra. Isabel Ngola", oma: "5678" },
];

export const NOMES_SITUACAO = {
  valido: "Válido",
  aVencer: "A vencer",
  vencido: "Vencido",
  semAAL: "Sem AAL",
  reavaliar: "Até reavaliação",
  inapto: "Inapto",
};

export const NOMES_AAL = { porSubmeter: "Por submeter à homologação", submetido: "Submetido", homologado: "Homologado" };

// Quantos dias antes do fim da validade um AAL passa a "a vencer"
export const DIAS_AVISO = 30;

// ---------- Datas ----------
export const diasEntre = (a, b) => Math.round((b - a) / 86400000);

// "há 3 dias" / "hoje" / "em 4 dias"
export function relativo(dias) {
  if (dias === 0) return "hoje";
  if (dias === 1) return "amanhã";
  if (dias === -1) return "ontem";
  return dias < 0 ? `há ${-dias} dias` : `em ${dias} dias`;
}

// "2026-12-01" -> "01/12/2026"; vazio -> "—"
export function dataCurta(iso) {
  return iso ? lerData(iso).toLocaleDateString("pt-PT") : "—";
}

// ---------- Situação de cada trabalhador ----------
// Último exame concluído (estado diferente de "pendente"), o mais recente primeiro
export function ultimoConcluido(trabalhadorId, exames) {
  return exames
    .filter((e) => e.trabalhadorId === trabalhadorId && e.estado !== "pendente")
    .sort((a, b) => b.data.localeCompare(a.data))[0] ?? null;
}

// { codigo, texto, validade, dias, exame } — códigos em NOMES_SITUACAO
export function situacao(trabalhadorId, exames, h = hoje()) {
  const exame = ultimoConcluido(trabalhadorId, exames);
  if (!exame) return { codigo: "semAAL", texto: NOMES_SITUACAO.semAAL, validade: null, dias: null, exame: null };
  if (exame.estado === "inapto" || exame.estado === "reavaliar") {
    return { codigo: exame.estado, texto: NOMES_SITUACAO[exame.estado], validade: null, dias: null, exame };
  }
  const dias = diasEntre(h, lerData(exame.validade));
  const codigo = dias < 0 ? "vencido" : dias <= DIAS_AVISO ? "aVencer" : "valido";
  return { codigo, texto: NOMES_SITUACAO[codigo], validade: exame.validade, dias, exame };
}

// Verificação por concluir (rascunho) mais recente de um trabalhador, se houver
export function rascunhoDe(trabalhadorId, exames) {
  return exames
    .filter((e) => e.trabalhadorId === trabalhadorId && e.estado === "pendente")
    .sort((a, b) => b.data.localeCompare(a.data))[0] ?? null;
}

// N.º seguinte de um documento: AAL-2026-0001 / ENC-2026-0001
export function proximoNumero(documentos, tipo, ano = hoje().getFullYear()) {
  const prefixo = `${tipo === "aal" ? "AAL" : "ENC"}-${ano}-`;
  const max = documentos
    .filter((d) => d.id.startsWith(prefixo))
    .reduce((m, d) => Math.max(m, Number(d.id.slice(prefixo.length))), 0);
  return prefixo + String(max + 1).padStart(4, "0");
}

// Avalia o formulário de uma verificação -> { estado, validade (ISO ou null), r }
export function resultadoDe(form) {
  const r = avaliar(prepararDados(form));
  return { estado: r.estado, validade: r.validade ? paraInput(r.validade) : null, r };
}

// Dados do trabalhador que vão para o formulário de verificação (secção 1 e riscos)
export function formDoTrabalhador(t) {
  return {
    ...FORM_VAZIO,
    nome: t.nome, nascimento: t.nascimento, numEmpregado: t.numEmpregado,
    empresa: t.empresa, funcao: t.funcao, sector: t.sector,
    riscos: [...t.riscos], doencaCronica: t.doencaCronica,
  };
}

// Trabalhador já registado com o mesmo n.º de empregado na mesma empresa (evita duplicados)
export function mesmoTrabalhador(trabalhadores, { numEmpregado, empresa }) {
  const num = numEmpregado?.trim();
  return num ? trabalhadores.find((t) => t.numEmpregado === num && t.empresa === empresa?.trim()) ?? null : null;
}

// ---------- Importação de uma lista (CSV exportado do Excel) ----------
// Colunas: Nome; Data de nascimento (dd/mm/aaaa ou aaaa-mm-dd); N.º; Empresa; Função
export function lerCSV(texto) {
  const linhas = texto.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const sep = linhas[0]?.includes(";") ? ";" : ",";
  const data = (v) => {
    const m = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
    return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : "";
  };
  const res = [];
  for (const l of linhas) {
    const [nome = "", nasc = "", num = "", empresa = "", funcao = ""] = l.split(sep).map((c) => c.trim());
    if (!nome || /^nome$/i.test(nome)) continue; // salta o cabeçalho
    res.push({ nome, nascimento: data(nasc), numEmpregado: num, empresa, funcao });
  }
  return res;
}

// ---------- Dados de exemplo ----------
export function dadosIniciais(h = hoje()) {
  const dia = (x) => paraInput(somarDias(h, x)); // x < 0: no passado
  const anos = (a) => dia(-Math.round(a * 365.25) - 20);
  const R = RISCOS_ELEVADOS;
  const [kiala, ngola] = MEDICOS;

  const pessoas = [
    ["412", "Maria João Domingos", 30, 1, "Assistente Administrativa", "comercio", []],
    ["961", "Paulo Manuel Sebastião", 50, 2, "Mecânico Auto de Pesados", "industrial", [R[1], R[11]]],
    ["205", "Joaquim Lukeny Cassule", 38, 0, "Operador de Grua", "industrial", [R[0]]],
    ["522", "Domingos Afonso Neto", 52, 2, "Operador de Britadeira", "industrial", [R[1], R[11]]],
    ["351", "Teresa Mbala Cardoso", 47, 1, "Motorista de Pesados", "comercio", []],
    ["118", "Adão Kiluange Sousa", 39, 0, "Soldador", "industrial", [R[7]]],
    ["640", "Esperança Nzinga Lopes", 44, 2, "Técnica de Laboratório", "industrial", [R[3]]],
    ["377", "Manuel Tchipa Ferreira", 33, 0, "Electricista de Média Tensão", "industrial", [R[6]]],
    ["488", "Rosa Kalunga António", 28, 1, "Operadora de Empilhador", "comercio", []],
    ["590", "Francisco Lumbo Vieira", 55, 2, "Mecânico de Equipamento Pesado", "industrial", [R[1]]],
    ["264", "Luísa Ngueve Pinto", 29, 0, "Topógrafa", "industrial", [R[0]]],
    ["233", "Inês Kapapelo Dias", 41, 0, "Encarregada de Obra", "industrial", [R[0]]],
    ["307", "Carlos Muachissengue", 35, 1, "Motorista", "comercio", []],
    ["615", "Mateus Cahango Silva", 42, 2, "Operador de Perfuradora", "industrial", [R[1], R[11]]],
    ["129", "Beatriz Muondo Neves", 26, 1, "Rececionista", "comercio", []],
    ["443", "Alberto Cassoma Tavares", 48, 0, "Pedreiro", "industrial", [R[0]]],
  ];
  const trabalhadores = pessoas.map(([num, nome, idade, emp, funcao, sector, riscos]) => ({
    id: "t" + num, numEmpregado: num, nome, nascimento: anos(idade), empresa: EMPRESAS[emp],
    funcao, sector, riscos, doencaCronica: false,
  }));
  const porNum = Object.fromEntries(trabalhadores.map((t) => [t.numEmpregado, t]));

  const exames = [];
  // Cria uma verificação: d = há quantos dias foi o exame; extra = campos do formulário
  const exame = (num, d, extra, medico = kiala) => {
    const form = {
      ...formDoTrabalhador(porNum[num]), modalidade: "periodico",
      exameClinico: "sim", dataExame: dia(-d), complementares: "normais",
      parecer: "apto", medico: medico.nome, oma: medico.oma, ...extra,
    };
    const { estado, validade } = resultadoDe(form);
    const e = { id: `e${exames.length + 1}`, trabalhadorId: "t" + num, data: form.dataExame || dia(-d), form, estado, validade };
    exames.push(e);
    return e;
  };

  exame("412", 2, { dataUltimoExame: dia(-700), quaisComplementares: "Rastreio da visão, análises de rotina" });
  exame("205", 300, {}, ngola);
  exame("205", 0, {
    modalidade: "retorno", dataUltimoExame: dia(-300), diasAusencia: "40", motivoAusencia: "acidente",
    complementares: "alterados", quaisComplementares: "RX coluna lombar",
    queixas: "Dor lombar persistente ao levantar pesos; formigueiro na perna esquerda; visão turva ao fim do dia.",
    especialidades: ["Ortopedia", "Medicina Física e de Reabilitação", "Oftalmologia"], parecer: "",
  }, ngola);
  exame("522", 413, { parecer: "restricoes", recomendacoes: "Uso obrigatório de protecção auditiva; evitar turnos nocturnos." });
  exame("351", 394, {});
  exame("118", 375, {}, ngola);
  exame("640", 361, {});
  exame("377", 357, {}, ngola);
  exame("488", 716, {});
  exame("590", 344, {});
  exame("264", 338, {}, ngola);
  exame("233", 258, {});
  exame("307", 758, {});
  const eMateus = exame("615", 19, {
    complementares: "alterados", quaisComplementares: "Acuidade visual",
    queixas: "Dificuldade em ler ao perto; dores de cabeça ao fim do turno.",
    especialidades: ["Oftalmologia"], parecer: "",
  }, ngola);
  exame("129", 60, { modalidade: "admissao", dataInicio: dia(-55) });
  exame("443", 120, {});

  // Verificações por concluir (rascunhos)
  const rascunho = (num, form) => {
    const f = { ...formDoTrabalhador(porNum[num]), ...form };
    const { estado, validade } = resultadoDe(f);
    exames.push({ id: `e${exames.length + 1}`, trabalhadorId: "t" + num, data: dia(0), form: f, estado, validade });
  };
  rascunho("961", {
    modalidade: "admissao", dataInicio: dia(7), complementares: "pendentes",
    quaisComplementares: "Audiometria, espirometria, RX tórax",
  });
  rascunho("307", {
    modalidade: "periodico", dataUltimoExame: dia(-758), complementares: "pendentes", quaisComplementares: "Audiometria",
  });
  rascunho("233", {
    modalidade: "mudanca", riscoDiferente: true, dataMudanca: dia(10), exameClinico: "sim", dataExame: dia(0),
    complementares: "normais", medico: kiala.nome, oma: kiala.oma,
  });

  // Documentos: um AAL por exame concluído (+ Ficha de Encaminhamento quando há especialidades)
  const documentos = [];
  const concluidos = exames.filter((e) => e.estado !== "pendente").sort((a, b) => a.data.localeCompare(b.data));
  for (const e of concluidos) {
    const idade = diasEntre(lerData(e.data), h);
    const aal = {
      id: proximoNumero(documentos, "aal", lerData(e.data).getFullYear()), tipo: "aal",
      trabalhadorId: e.trabalhadorId, exameId: e.id, data: e.data, medico: e.form.medico, oma: e.form.oma,
      homologacao: idade > 14 ? "homologado" : idade > 7 ? "submetido" : "porSubmeter",
      submetidoEm: idade > 7 ? paraInput(somarDias(lerData(e.data), 2)) : null,
      homologadoEm: idade > 14 ? paraInput(somarDias(lerData(e.data), 7)) : null,
    };
    if (e === eMateus) Object.assign(aal, { homologacao: "submetido", homologadoEm: null });
    documentos.push(aal);
    if (e.form.especialidades.length) {
      documentos.push({
        id: proximoNumero(documentos, "enc", lerData(e.data).getFullYear()), tipo: "enc",
        trabalhadorId: e.trabalhadorId, exameId: e.id, data: e.data, medico: e.form.medico, oma: e.form.oma,
        queixas: e.form.queixas, especialidades: [...e.form.especialidades], outras: [],
        modelo: "gmst", observadas: [], resposta: null,
      });
    }
  }
  return { versao: 1, trabalhadores, exames, documentos };
}

// ---------- Encaminhamentos ----------
// { codigo: semResposta | parcial | respondida, texto, cor }
export function estadoEncaminhamento(doc) {
  const todas = [...doc.especialidades, ...doc.outras.filter(Boolean)];
  const vistas = todas.filter((e) => doc.observadas.includes(e)).length;
  if (doc.resposta?.completa) return { codigo: "respondida", texto: `Respondida a ${dataCurta(doc.resposta.data).slice(0, 5)}`, cor: "verde" };
  if (vistas > 0) return { codigo: "parcial", texto: `Resposta parcial · ${vistas} de ${todas.length}`, cor: "azul" };
  return { codigo: "semResposta", texto: "Sem resposta", cor: "amarelo" };
}

// { codigo: porSubmeter | submetido | homologado, texto, cor }
export function estadoAAL(doc) {
  if (doc.homologacao === "homologado") return { codigo: "homologado", texto: `Homologado a ${dataCurta(doc.homologadoEm).slice(0, 5)}`, cor: "verde" };
  if (doc.homologacao === "submetido") return { codigo: "submetido", texto: `Submetido a ${dataCurta(doc.submetidoEm).slice(0, 5)}`, cor: "azul" };
  return { codigo: "porSubmeter", texto: NOMES_AAL.porSubmeter, cor: "amarelo" };
}
