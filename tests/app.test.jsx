// Testes da interface (React) num browser simulado (jsdom). Correr com: npm test
import { afterEach, beforeAll, expect, test } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import App from "../src/App.jsx";

// O jsdom não tem scrollIntoView; num browser real existe
beforeAll(() => {
  Element.prototype.scrollIntoView = () => {};
});
afterEach(() => {
  cleanup();
  window.history.replaceState({}, "", "/");
});

const clicar = (nome) => fireEvent.click(screen.getByRole("button", { name: nome }));
const verificar = () => clicar("Verificar Aptidão e O que Falta");

test("abre com o formulário e sem resultado", () => {
  render(<App />);
  expect(screen.getByRole("heading", { name: "Verificação de Aptidão Laboral" })).toBeTruthy();
  expect(screen.queryByRole("status")).toBeNull();
});

test.each([
  [/^1 ·/, "APTO(A) para exercer a função", false],
  [/^2 ·/, "PENDENTE POR FALTA DE REQUISITOS", false],
  [/^3 ·/, "INAPTO(A) ATÉ NOVA AVALIAÇÃO CLÍNICA", true],
])("exemplo %s + Verificar mostra o estado certo", (botao, estado, temFicha) => {
  render(<App />);
  clicar(botao);
  verificar();
  expect(screen.getByRole("status").textContent).toContain(estado);
  expect(screen.getByText("ATESTADO DE APTIDÃO LABORAL")).toBeTruthy();
  expect(!!screen.queryByText("FICHA DE ENCAMINHAMENTO DA MEDICINA DO TRABALHO")).toBe(temFicha);
});

test("os campos extra mudam com a modalidade", () => {
  render(<App />);
  expect(screen.getByText("Data de início do trabalho")).toBeTruthy();
  fireEvent.change(screen.getByLabelText(/^Modalidade/), { target: { value: "retorno" } });
  expect(screen.queryByText("Data de início do trabalho")).toBeNull();
  expect(screen.getByText("Dias de ausência")).toBeTruthy();
});

test("preenchimento à mão: admissão sem exame fica pendente", () => {
  render(<App />);
  fireEvent.change(screen.getByLabelText("Nome"), { target: { value: "Ana" } });
  fireEvent.change(screen.getByLabelText("Data de nascimento"), { target: { value: "1990-05-10" } });
  fireEvent.change(screen.getByLabelText("Empresa"), { target: { value: "Empresa X" } });
  fireEvent.change(screen.getByLabelText("Função"), { target: { value: "Electricista" } });
  fireEvent.change(screen.getByLabelText("Data de início do trabalho"), { target: { value: "2030-01-07" } });
  fireEvent.click(screen.getByLabelText("Correntes eléctricas de média ou alta tensão"));
  verificar();
  expect(screen.getByRole("status").textContent).toContain("PENDENTE");
  expect(screen.getByText(/Exame médico de admissão em falta/)).toBeTruthy();
});

test("Limpar apaga o formulário e o resultado", () => {
  render(<App />);
  clicar(/^1 ·/);
  verificar();
  clicar("Limpar");
  expect(screen.queryByRole("status")).toBeNull();
  expect(screen.getByLabelText("Nome").value).toBe("");
});

test("?exemplo=3 no endereço abre já verificado", () => {
  window.history.replaceState({}, "", "/?exemplo=3");
  render(<App />);
  expect(screen.getByRole("status").textContent).toContain("ATÉ NOVA AVALIAÇÃO CLÍNICA");
});
