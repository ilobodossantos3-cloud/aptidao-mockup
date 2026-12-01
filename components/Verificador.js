"use client";
// Formulário + resultado. Toda a lógica das regras está em lib/regras.js.
import { useEffect, useRef, useState } from "react";
import {
  ESPECIALIDADES, FORM_VAZIO, NOMES_ESTADO, RISCOS_ELEVADOS,
  avaliar, exemplo, prepararDados,
} from "@/lib/regras";
import { Atestado, FichaEncaminhamento } from "@/components/Documentos";

// Faz a avaliação a partir do formulário (texto) -> { d, r }
function calcular(form) {
  const d = prepararDados(form);
  return { d, r: avaliar(d) };
}

// exemploInicial vem do endereço (?exemplo=2) - útil para screenshots
export default function Verificador({ exemploInicial }) {
  const [form, setForm] = useState(() => (exemploInicial ? exemplo(exemploInicial) : FORM_VAZIO));
  const [resultado, setResultado] = useState(() => (exemploInicial ? calcular(form) : null));
  const refResultado = useRef(null);

  // Sempre que há um resultado novo, desliza até ele
  useEffect(() => {
    if (resultado) refResultado.current?.scrollIntoView({ behavior: "smooth" });
  }, [resultado]);

  // Actualiza um campo simples (texto, select ou checkbox)
  const mudar = (campo) => (e) => {
    const valor = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [campo]: valor }));
  };

  // Marca/desmarca um item numa lista (riscos, especialidades)
  const alternar = (campo, item) => {
    setForm((f) => ({
      ...f,
      [campo]: f[campo].includes(item) ? f[campo].filter((x) => x !== item) : [...f[campo], item],
    }));
  };

  const preencherExemplo = (n) => {
    setForm(exemplo(n));
    setResultado(null);
  };

  const limpar = () => {
    setForm(FORM_VAZIO);
    setResultado(null);
  };

  const verificar = (e) => {
    e.preventDefault();
    setResultado(calcular(form));
  };

  const mod = form.modalidade;

  return (
    <>
      {/* Botões de preenchimento rápido */}
      <section className="exemplos">
        <b>Exemplos rápidos:</b>
        <button type="button" onClick={() => preencherExemplo(1)}>1 - Trabalhador apto</button>
        <button type="button" onClick={() => preencherExemplo(2)}>2 - Admissão com coisas em falta</button>
        <button type="button" onClick={() => preencherExemplo(3)}>3 - Retorno com queixas (encaminhamento)</button>
        <button type="button" onClick={limpar}>Limpar</button>
      </section>

      <form onSubmit={verificar}>
        {/* 1. Identificação (campos das fichas GMST / SAÚDE 28 e do AAL) */}
        <fieldset>
          <legend>1. Identificação</legend>
          <label>Nome <input type="text" value={form.nome} onChange={mudar("nome")} /></label>
          <label>Data de nascimento <input type="date" value={form.nascimento} onChange={mudar("nascimento")} /></label>
          <label>N.º de empregado <input type="text" value={form.numEmpregado} onChange={mudar("numEmpregado")} /></label>
          <label>Empresa <input type="text" value={form.empresa} onChange={mudar("empresa")} /></label>
          <label>Função <input type="text" value={form.funcao} onChange={mudar("funcao")} /></label>
          <label>Sector
            <select value={form.sector} onChange={mudar("sector")}>
              <option value="industrial">Sector industrial</option>
              <option value="comercio">Sector do comércio e serviços</option>
              <option value="outro">Outro</option>
            </select>
          </label>
        </fieldset>

        {/* 2. Modalidade do exame (art. 27.º) */}
        <fieldset>
          <legend>2. Modalidade do exame (art. 27.º)</legend>
          <label>Modalidade
            <select value={mod} onChange={mudar("modalidade")}>
              <option value="admissao">Exame médico de admissão</option>
              <option value="periodico">Exame médico periódico</option>
              <option value="retorno">Exame médico de retorno ao trabalho</option>
              <option value="mudanca">Exame médico de mudança de função</option>
              <option value="demissao">Exame médico de demissão</option>
            </select>
          </label>
          <label>Data do último exame médico ocupacional
            <input type="date" value={form.dataUltimoExame} onChange={mudar("dataUltimoExame")} />
          </label>

          {/* Campos que só aparecem para certas modalidades */}
          {mod === "admissao" && (
            <div className="extra">
              <label>Data de início do trabalho <input type="date" value={form.dataInicio} onChange={mudar("dataInicio")} /></label>
              <label>
                <input type="checkbox" checked={form.urgente} onChange={mudar("urgente")} /> Admissão urgente
                (exame até 15 dias úteis depois)
              </label>
            </div>
          )}
          {mod === "retorno" && (
            <div className="extra">
              <label>Dias de ausência <input type="number" min="0" value={form.diasAusencia} onChange={mudar("diasAusencia")} /></label>
              <label>Motivo
                <select value={form.motivoAusencia} onChange={mudar("motivoAusencia")}>
                  <option value="doenca">Doença</option>
                  <option value="acidente">Acidente</option>
                  <option value="maternidade">Licença de maternidade</option>
                </select>
              </label>
            </div>
          )}
          {mod === "mudanca" && (
            <div className="extra">
              <label>Data prevista da mudança <input type="date" value={form.dataMudanca} onChange={mudar("dataMudanca")} /></label>
              <label>
                <input type="checkbox" checked={form.riscoDiferente} onChange={mudar("riscoDiferente")} /> A nova
                função tem risco diferente
              </label>
            </div>
          )}
          {mod === "demissao" && (
            <div className="extra">
              <label>Data do fim do contrato <input type="date" value={form.dataFimContrato} onChange={mudar("dataFimContrato")} /></label>
            </div>
          )}
        </fieldset>

        {/* 3. Riscos elevados (Quadro 4 do Anexo I) */}
        <fieldset>
          <legend>3. Actividades de risco elevado (Quadro 4, Anexo I)</legend>
          <div className="grelha">
            {RISCOS_ELEVADOS.map((risco) => (
              <label key={risco}>
                <input type="checkbox" checked={form.riscos.includes(risco)} onChange={() => alternar("riscos", risco)} /> {risco}
              </label>
            ))}
          </div>
          <label>
            <input type="checkbox" checked={form.doencaCronica} onChange={mudar("doencaCronica")} /> Portador de doença crónica
          </label>
        </fieldset>

        {/* 4. Exames */}
        <fieldset>
          <legend>4. Exames</legend>
          <label>Exame clínico (Médico do Trabalho)
            <select value={form.exameClinico} onChange={mudar("exameClinico")}>
              <option value="nao">Não realizado</option>
              <option value="sim">Realizado</option>
            </select>
          </label>
          <label>Data deste exame <input type="date" value={form.dataExame} onChange={mudar("dataExame")} /></label>
          <label>Exames complementares (art. 27.º n.º 2)
            <select value={form.complementares} onChange={mudar("complementares")}>
              <option value="naoNecessarios">Não necessários</option>
              <option value="pendentes">Pedidos mas pendentes</option>
              <option value="normais">Realizados - normais</option>
              <option value="alterados">Realizados - com alterações</option>
            </select>
          </label>
          <label>Quais (opcional)
            <input type="text" placeholder="ex.: audiometria, espirometria, RX tórax"
              value={form.quaisComplementares} onChange={mudar("quaisComplementares")} />
          </label>
        </fieldset>

        {/* 5. Queixas e encaminhamento (Fichas GMST e SAÚDE 28) */}
        <fieldset>
          <legend>5. Queixas / sintomas e encaminhamento</legend>
          <label>Queixas / sintomas apresentados
            <textarea rows={3} value={form.queixas} onChange={mudar("queixas")} />
          </label>
          <p>Encaminhar para consulta de:</p>
          <div className="grelha">
            {ESPECIALIDADES.map((esp) => (
              <label key={esp}>
                <input type="checkbox" checked={form.especialidades.includes(esp)}
                  onChange={() => alternar("especialidades", esp)} /> {esp}
              </label>
            ))}
          </div>
        </fieldset>

        {/* 6. Parecer do médico */}
        <fieldset>
          <legend>6. Parecer do Médico do Trabalho</legend>
          <label>Parecer
            <select value={form.parecer} onChange={mudar("parecer")}>
              <option value="">(ainda sem parecer)</option>
              <option value="apto">Apto(a) para exercer a função</option>
              <option value="restricoes">Apto(a) com restrições</option>
              <option value="inapto">Inapto(a) para exercer a função</option>
              <option value="reavaliar">Inapto(a) até nova avaliação clínica</option>
            </select>
          </label>
          <label>Restrições / recomendações à entidade patronal
            <input type="text" value={form.recomendacoes} onChange={mudar("recomendacoes")} />
          </label>
          <label>Nome do médico <input type="text" value={form.medico} onChange={mudar("medico")} /></label>
          <label>N.º OMA (Ordem dos Médicos de Angola) <input type="text" value={form.oma} onChange={mudar("oma")} /></label>
        </fieldset>

        <button type="submit" id="btnVerificar">Verificar Aptidão e O que Falta</button>
      </form>

      {resultado && <Resultado {...resultado} refSecao={refResultado} />}
    </>
  );
}

// Zona do resultado: estado, "O que falta" e pré-visualização do documento
function Resultado({ d, r, refSecao }) {
  // Ficha de Encaminhamento quando há queixas ou especialidade indicada
  const mostrarEncaminhamento = r.encaminhar || d.queixas;
  const pendente = r.estado === "pendente";

  return (
    <section id="resultado" ref={refSecao}>
      <h2>Resultado</h2>
      <div id="estado" className={"est-" + r.estado}>{NOMES_ESTADO[r.estado]}</div>

      <h3>O que falta</h3>
      <ul id="falta">
        {r.falta.length === 0 && <li>Nada em falta.</li>}
        {r.falta.map((f) => <li key={f}>{f}</li>)}
        {r.ok.map((o) => <li key={o} className="ok">{o}</li>)}
      </ul>

      <h3>Pré-visualização do documento</h3>
      {mostrarEncaminhamento && <FichaEncaminhamento d={d} />}
      {pendente && <p><i>O AAL só pode ser emitido quando não houver pendências. Rascunho:</i></p>}
      <Atestado d={d} r={r} />

      <button type="button" onClick={() => window.print()}>Imprimir</button>
    </section>
  );
}
