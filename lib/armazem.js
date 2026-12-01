// Armazém dos dados no browser (localStorage). Não há servidor: é um mockup.
// As páginas lêem com useArmazem() e alteram com as funções exportadas abaixo.
import { useSyncExternalStore } from "react";
import { FORM_VAZIO, hoje, paraInput } from "./regras.js";
import { dadosIniciais, mesmoTrabalhador, proximoNumero, resultadoDe } from "./dados.js";

const CHAVE = "aptidao-laboral-v1";
const DO_SERVIDOR = dadosIniciais(); // o que o servidor desenha antes de o browser ler o localStorage
const ouvintes = new Set();
let atual = null;

function ler() {
  if (atual) return atual;
  try {
    const guardado = localStorage.getItem(CHAVE);
    atual = guardado ? JSON.parse(guardado) : dadosIniciais();
  } catch {
    atual = dadosIniciais();
  }
  return atual;
}

function gravar(novo) {
  atual = novo;
  try {
    localStorage.setItem(CHAVE, JSON.stringify(novo));
  } catch {
    // sem localStorage (modo privado): fica só em memória
  }
  ouvintes.forEach((f) => f());
}

function subscrever(f) {
  ouvintes.add(f);
  return () => ouvintes.delete(f);
}

export function useArmazem() {
  return useSyncExternalStore(subscrever, ler, () => DO_SERVIDOR);
}

const alterar = (fn) => {
  const d = structuredClone(ler());
  const res = fn(d);
  gravar(d);
  return res;
};
const hojeISO = () => paraInput(hoje());

// ---------- Trabalhadores ----------
const CAMPOS_TRABALHADOR = ["nome", "nascimento", "numEmpregado", "empresa", "funcao", "sector", "riscos", "doencaCronica"];

function gravarTrabalhador(d, dados, id) {
  let t = id && d.trabalhadores.find((x) => x.id === id);
  if (!t) {
    t = { id: "t" + Date.now().toString(36), sector: "industrial", riscos: [], doencaCronica: false };
    d.trabalhadores.push(t);
  }
  for (const c of CAMPOS_TRABALHADOR) if (dados[c] !== undefined) t[c] = Array.isArray(dados[c]) ? [...dados[c]] : dados[c];
  return t.id;
}

export function guardarTrabalhador(dados, id) {
  return alterar((d) => gravarTrabalhador(d, dados, id));
}

export function importarTrabalhadores(lista) {
  return alterar((d) => {
    let novos = 0;
    for (const t of lista) {
      const existe = d.trabalhadores.find((x) => t.numEmpregado && x.numEmpregado === t.numEmpregado && x.empresa === t.empresa);
      gravarTrabalhador(d, t, existe?.id);
      if (!existe) novos++;
    }
    return { novos, actualizados: lista.length - novos };
  });
}

// ---------- Verificações ----------
// Guarda o formulário (rascunho ou concluído). Devolve { trabalhadorId, exameId }.
function gravarVerificacao(d, form, { trabalhadorId, exameId } = {}) {
  const tid = gravarTrabalhador(d, form, trabalhadorId ?? mesmoTrabalhador(d.trabalhadores, form)?.id);
  const { estado, validade } = resultadoDe(form);
  let e = exameId && d.exames.find((x) => x.id === exameId);
  if (!e) {
    e = { id: "e" + Date.now().toString(36) };
    d.exames.push(e);
  }
  Object.assign(e, { trabalhadorId: tid, data: form.dataExame || hojeISO(), form: { ...FORM_VAZIO, ...form }, estado, validade });
  return { trabalhadorId: tid, exameId: e.id };
}

export function guardarVerificacao(form, ids) {
  return alterar((d) => gravarVerificacao(d, form, ids));
}

// Guarda e emite o AAL (+ Ficha de Encaminhamento se houver especialidades). Devolve o n.º do AAL.
export function emitirAAL(form, ids) {
  return alterar((d) => {
    const { trabalhadorId, exameId } = gravarVerificacao(d, form, ids);
    const e = d.exames.find((x) => x.id === exameId);
    if (e.estado === "pendente") throw new Error("Há pendências: o AAL não pode ser emitido.");
    const base = { trabalhadorId, exameId, data: e.data, medico: form.medico, oma: form.oma };
    // Reemitir a mesma verificação actualiza o documento em vez de criar outro
    let aal = d.documentos.find((x) => x.tipo === "aal" && x.exameId === exameId);
    if (!aal) {
      aal = { id: proximoNumero(d.documentos, "aal"), tipo: "aal", homologacao: "porSubmeter", submetidoEm: null, homologadoEm: null };
      d.documentos.push(aal);
    }
    Object.assign(aal, base);
    if (form.especialidades.length && !d.documentos.some((x) => x.tipo === "enc" && x.exameId === exameId)) {
      d.documentos.push({
        id: proximoNumero(d.documentos, "enc"), tipo: "enc", ...base, queixas: form.queixas,
        especialidades: [...form.especialidades], outras: [], modelo: "gmst", observadas: [], resposta: null,
      });
    }
    return aal.id;
  });
}

// ---------- Documentos ----------
export function marcarAAL(id, passo) {
  alterar((d) => {
    const doc = d.documentos.find((x) => x.id === id);
    if (passo === "submetido") Object.assign(doc, { homologacao: "submetido", submetidoEm: hojeISO() });
    if (passo === "homologado") Object.assign(doc, { homologacao: "homologado", homologadoEm: hojeISO() });
  });
}

export function guardarEncaminhamento(id, campos) {
  alterar((d) => Object.assign(d.documentos.find((x) => x.id === id), campos));
}

// observadas: especialidades já vistas; a resposta só fica "completa" quando estão todas
export function registarResposta(id, { observadas, data, conclusao, anexos }) {
  alterar((d) => {
    const doc = d.documentos.find((x) => x.id === id);
    const todas = [...doc.especialidades, ...doc.outras];
    doc.observadas = observadas.filter((o) => todas.includes(o));
    doc.resposta = { data, conclusao, anexos, completa: todas.every((e) => doc.observadas.includes(e)) };
  });
}

export function reporDadosDeExemplo() {
  gravar(dadosIniciais());
}
