// Testes dos dados (validade, numeração, importação, encaminhamentos) — correr com: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { avaliar, exemplo, prepararDados } from "../lib/regras.js";
import {
  dadosIniciais, estadoAAL, estadoEncaminhamento, lerCSV, mesmoTrabalhador, proximoNumero, rascunhoDe, situacao,
} from "../lib/dados.js";

const H = new Date(2026, 11, 1); // 01/12/2026
const D = dadosIniciais(H);
const sit = (num) => situacao("t" + num, D.exames, H);

test("situação do AAL: válido, a vencer (≤ 30 dias), vencido, sem AAL e em reavaliação", () => {
  assert.equal(sit("412").codigo, "valido");
  assert.equal(sit("640").codigo, "aVencer");
  assert.equal(sit("640").dias, 4);
  assert.equal(sit("522").codigo, "vencido");
  assert.equal(sit("961").codigo, "semAAL");
  assert.equal(sit("205").codigo, "reavaliar");
});

test("um rascunho pendente não conta para a validade, mas aparece como por concluir", () => {
  assert.equal(sit("233").codigo, "valido");
  assert.ok(rascunhoDe("t233", D.exames));
  assert.equal(rascunhoDe("t412", D.exames), null);
});

test("cada exame concluído tem um AAL; quem tem especialidades tem Ficha de Encaminhamento", () => {
  const concluidos = D.exames.filter((e) => e.estado !== "pendente");
  assert.equal(D.documentos.filter((d) => d.tipo === "aal").length, concluidos.length);
  const encs = D.documentos.filter((d) => d.tipo === "enc").map((d) => d.trabalhadorId).sort();
  assert.deepEqual(encs, ["t205", "t615"]);
});

test("numeração dos documentos por tipo e ano", () => {
  const docs = [{ id: "AAL-2026-0007" }, { id: "AAL-2025-0099" }, { id: "ENC-2026-0002" }];
  assert.equal(proximoNumero(docs, "aal", 2026), "AAL-2026-0008");
  assert.equal(proximoNumero(docs, "enc", 2026), "ENC-2026-0003");
  assert.equal(proximoNumero(docs, "aal", 2027), "AAL-2027-0001");
});

test("estado do encaminhamento: sem resposta, parcial e respondida", () => {
  const doc = { especialidades: ["Ortopedia", "Oftalmologia"], outras: [""], observadas: [], resposta: null };
  assert.equal(estadoEncaminhamento(doc).codigo, "semResposta");
  assert.equal(estadoEncaminhamento({ ...doc, observadas: ["Ortopedia"] }).codigo, "parcial");
  assert.equal(estadoEncaminhamento({ ...doc, observadas: ["Ortopedia", "Oftalmologia"], resposta: { data: "2026-12-08", completa: true } }).codigo, "respondida");
});

test("estado da homologação do AAL", () => {
  assert.equal(estadoAAL({ homologacao: "porSubmeter" }).codigo, "porSubmeter");
  assert.equal(estadoAAL({ homologacao: "submetido", submetidoEm: "2026-11-28" }).texto, "Submetido a 28/11");
});

test("importação CSV: cabeçalho ignorado, ';' ou ',' e datas dd/mm/aaaa", () => {
  const lista = lerCSV("Nome;Nascimento;N.º;Empresa;Função\nAna Silva;05/03/1990;77;Kwanza Logística, Lda.;Motorista\n\n");
  assert.deepEqual(lista, [{ nome: "Ana Silva", nascimento: "1990-03-05", numEmpregado: "77", empresa: "Kwanza Logística, Lda.", funcao: "Motorista" }]);
  assert.equal(lerCSV("Rui,1985-01-02,8,Empresa,Função")[0].nascimento, "1985-01-02");
});

test("os itens do resultado trazem tipo e secção do formulário", () => {
  const r = avaliar(prepararDados(exemplo(2)));
  assert.ok(r.itens.length > 0);
  assert.ok(r.itens.filter((i) => i.tipo === "bloqueia").every((i) => i.seccao));
  assert.equal(r.itens.filter((i) => i.tipo === "bloqueia").length, r.bloqueios.length);
});

test("mesmo n.º de empregado na mesma empresa é o mesmo trabalhador", () => {
  assert.equal(mesmoTrabalhador(D.trabalhadores, exemplo(2))?.id, "t961");
  assert.equal(mesmoTrabalhador(D.trabalhadores, { numEmpregado: "961", empresa: "Outra" }), null);
  assert.equal(mesmoTrabalhador(D.trabalhadores, { numEmpregado: "", empresa: "Mineira do Leste, S.A." }), null);
});
