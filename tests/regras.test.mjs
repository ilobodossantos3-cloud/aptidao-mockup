// Testes das regras (correr com: npm test)
import { test } from "vitest";
import assert from "node:assert/strict";
import {
  FORM_VAZIO, avaliar, exemplo, hoje, paraInput, periodicidadeMeses, prepararDados, somarDias,
} from "../src/lib/regras.js";

// Avalia um formulário (em texto, como vem dos inputs)
const avaliarForm = (f) => avaliar(prepararDados({ ...FORM_VAZIO, ...f }));
const diasAtras = (x) => paraInput(somarDias(hoje(), -x));
const anosAtras = (a) => diasAtras(Math.round(a * 365.25));
const BASE = { nome: "Teste", empresa: "Empresa", funcao: "Função", medico: "Dr. X", oma: "1" };

test("os 3 exemplos dão os estados esperados", () => {
  assert.equal(avaliar(prepararDados(exemplo(1))).estado, "apto");
  assert.equal(avaliar(prepararDados(exemplo(2))).estado, "pendente");
  assert.equal(avaliar(prepararDados(exemplo(3))).estado, "reavaliar");
});

test("periodicidade (art. 28.º): anual < 18, > 45 ou com risco; 2 anos dos 18 aos 45", () => {
  assert.equal(periodicidadeMeses(16, false), 12);
  assert.equal(periodicidadeMeses(30, false), 24);
  assert.equal(periodicidadeMeses(46, false), 12);
  assert.equal(periodicidadeMeses(30, true), 12);
});

test("paraInput usa a data local (não volta um dia atrás por causa do UTC)", () => {
  assert.equal(paraInput(new Date(2026, 0, 5)), "2026-01-05");
});

test("periódico fora de prazo fica pendente", () => {
  const r = avaliarForm({ ...BASE, nascimento: anosAtras(50), modalidade: "periodico", dataUltimoExame: diasAtras(400) });
  assert.equal(r.estado, "pendente");
  assert.ok(r.falta.some((f) => f.includes("FORA DE PRAZO")));
});

test("periódico dentro do prazo mas sem exame feito NÃO dá apto, mesmo com parecer apto", () => {
  const r = avaliarForm({ ...BASE, nascimento: anosAtras(30), modalidade: "periodico", dataUltimoExame: diasAtras(100), parecer: "apto" });
  assert.equal(r.estado, "pendente");
});

test("retorno: < 30 dias de ausência não exige exame; ≥ 30 exige", () => {
  const curto = avaliarForm({ ...BASE, nascimento: anosAtras(30), modalidade: "retorno", diasAusencia: "10", parecer: "apto" });
  assert.equal(curto.estado, "apto");
  const longo = avaliarForm({ ...BASE, nascimento: anosAtras(30), modalidade: "retorno", diasAusencia: "30", parecer: "apto" });
  assert.equal(longo.estado, "pendente");
});

test("admissão urgente: exame até 15 dias úteis depois do início é aceite", () => {
  const r = avaliarForm({
    ...BASE, nascimento: anosAtras(30), modalidade: "admissao", urgente: true,
    dataInicio: diasAtras(7), exameClinico: "sim", dataExame: diasAtras(0), parecer: "apto",
  });
  assert.equal(r.estado, "apto");
  const semUrgencia = avaliarForm({
    ...BASE, nascimento: anosAtras(30), modalidade: "admissao",
    dataInicio: diasAtras(7), exameClinico: "sim", dataExame: diasAtras(0), parecer: "apto",
  });
  assert.equal(semUrgencia.estado, "pendente");
});

test("demissão: exame dispensado se o último tiver ≤ 90 dias (18-45 anos)", () => {
  const r = avaliarForm({
    ...BASE, nascimento: anosAtras(30), modalidade: "demissao",
    dataUltimoExame: diasAtras(60), dataFimContrato: diasAtras(0), parecer: "apto",
  });
  assert.equal(r.estado, "apto");
  assert.ok(r.ok.some((o) => o.includes("não obrigatório")));
});

test("parecer apto com especialidade indicada passa a 'até nova avaliação' e avisa", () => {
  const r = avaliarForm({
    ...BASE, nascimento: anosAtras(30), modalidade: "retorno", diasAusencia: "5",
    especialidades: ["Cardiologia"], parecer: "apto",
  });
  assert.equal(r.estado, "reavaliar");
  assert.ok(r.falta.some((f) => f.startsWith("Atenção")));
});

test("apto com restrições sem recomendações pede para as descrever", () => {
  const r = avaliarForm({ ...BASE, nascimento: anosAtras(30), modalidade: "retorno", diasAusencia: "5", parecer: "restricoes" });
  assert.equal(r.estado, "restricoes");
  assert.ok(r.falta.some((f) => f.includes("restrições")));
});

test("formulário vazio fica pendente e não rebenta", () => {
  const r = avaliarForm({});
  assert.equal(r.estado, "pendente");
  assert.ok(r.falta.length > 0);
});

// ---------- Impressão do AAL: só apto e sem nada em falta ----------

test("exemplo 1 (apto, tudo preenchido) pode imprimir; exemplos 2 e 3 não", () => {
  const r1 = avaliar(prepararDados(exemplo(1)));
  assert.equal(r1.podeImprimir, true);
  assert.equal(r1.falta.length, 0);
  assert.equal(r1.passos.length, 3); // duplicado, homologação, ficha clínica
  for (const n of [2, 3]) {
    const r = avaliar(prepararDados(exemplo(n)));
    assert.equal(r.podeImprimir, false);
    assert.equal(r.passos.length, 0);
    assert.equal(r.motivoBloqueio, "o trabalhador não está apto");
  }
});

test("inapto (parecer do médico) não pode imprimir", () => {
  const r = avaliarForm({ ...BASE, nascimento: anosAtras(30), modalidade: "retorno", diasAusencia: "5", parecer: "inapto" });
  assert.equal(r.estado, "inapto");
  assert.equal(r.podeImprimir, false);
});

test("apto mas sem n.º OMA não pode imprimir (documento em falta)", () => {
  const r = avaliarForm({ ...BASE, oma: "", nascimento: anosAtras(30), modalidade: "retorno", diasAusencia: "5", parecer: "apto" });
  assert.equal(r.estado, "apto");
  assert.equal(r.podeImprimir, false);
  assert.equal(r.motivoBloqueio, "há 1 item em falta");
});

test("apto com restrições: só imprime depois de descrever as restrições", () => {
  const sem = avaliarForm({ ...BASE, nascimento: anosAtras(30), modalidade: "retorno", diasAusencia: "5", parecer: "restricoes" });
  assert.equal(sem.podeImprimir, false);
  const com = avaliarForm({ ...BASE, nascimento: anosAtras(30), modalidade: "retorno", diasAusencia: "5", parecer: "restricoes", recomendacoes: "Evitar trabalho em altura" });
  assert.equal(com.podeImprimir, true);
});

test("avisos (risco elevado sem complementares) não bloqueiam a impressão", () => {
  const r = avaliarForm({
    ...BASE, nascimento: anosAtras(30), modalidade: "retorno", diasAusencia: "5", parecer: "apto",
    riscos: ["Trabalho hiperbárico"], complementares: "naoNecessarios",
  });
  assert.equal(r.avisos.length, 1);
  assert.equal(r.podeImprimir, true);
});
