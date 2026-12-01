// Formulário + resultado. Toda a lógica das regras está em src/lib/regras.js.
import { useEffect, useRef, useState } from "react";
import {
  ESPECIALIDADES, FORM_VAZIO, NOMES_ESTADO, RISCOS_ELEVADOS,
  avaliar, exemplo, prepararDados,
} from "../lib/regras.js";
import { Atestado, FichaEncaminhamento } from "./Documentos.jsx";

// Faz a avaliação a partir do formulário (texto) -> { d, r }
function calcular(form) {
  const d = prepararDados(form);
  return { d, r: avaliar(d) };
}

// ---------- Pequenos blocos de interface ----------

// Cartão com título numerado (cada secção do formulário)
function Cartao({ numero, titulo, children }) {
  return (
    <section className="cartao">
      <h2><span className="numero">{numero}</span>{titulo}</h2>
      {children}
    </section>
  );
}

// Rótulo + controlo (input/select/textarea). "largo" ocupa a linha toda.
function Campo({ rotulo, largo, children }) {
  return (
    <label className={largo ? "campo largo" : "campo"}>
      <span>{rotulo}</span>
      {children}
    </label>
  );
}

// Checkbox com texto ao lado
function Opcao({ texto, checked, onChange }) {
  return (
    <label className="opcao">
      <input type="checkbox" checked={checked} onChange={onChange} />
      <span>{texto}</span>
    </label>
  );
}

// ---------- Componente principal ----------

// exemploInicial vem do endereço (?exemplo=2) - útil para demonstrar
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
      <div className="exemplos">
        <span>Exemplos rápidos:</span>
        <button type="button" className="botao secundario" onClick={() => preencherExemplo(1)}>1 · Trabalhador apto</button>
        <button type="button" className="botao secundario" onClick={() => preencherExemplo(2)}>2 · Admissão com coisas em falta</button>
        <button type="button" className="botao secundario" onClick={() => preencherExemplo(3)}>3 · Retorno com queixas</button>
        <button type="button" className="botao ligacao" onClick={limpar}>Limpar</button>
      </div>

      <form onSubmit={verificar}>
        {/* 1. Identificação (campos das fichas GMST / SAÚDE 28 e do AAL) */}
        <Cartao numero="1" titulo="Identificação">
          <div className="campos">
            <Campo rotulo="Nome" largo><input type="text" value={form.nome} onChange={mudar("nome")} /></Campo>
            <Campo rotulo="Data de nascimento"><input type="date" value={form.nascimento} onChange={mudar("nascimento")} /></Campo>
            <Campo rotulo="N.º de empregado"><input type="text" value={form.numEmpregado} onChange={mudar("numEmpregado")} /></Campo>
            <Campo rotulo="Empresa"><input type="text" value={form.empresa} onChange={mudar("empresa")} /></Campo>
            <Campo rotulo="Função"><input type="text" value={form.funcao} onChange={mudar("funcao")} /></Campo>
            <Campo rotulo="Sector">
              <select value={form.sector} onChange={mudar("sector")}>
                <option value="industrial">Sector industrial</option>
                <option value="comercio">Sector do comércio e serviços</option>
                <option value="outro">Outro</option>
              </select>
            </Campo>
          </div>
        </Cartao>

        {/* 2. Modalidade do exame (art. 27.º) */}
        <Cartao numero="2" titulo="Modalidade do exame (art. 27.º)">
          <div className="campos">
            <Campo rotulo="Modalidade">
              <select value={mod} onChange={mudar("modalidade")}>
                <option value="admissao">Exame médico de admissão</option>
                <option value="periodico">Exame médico periódico</option>
                <option value="retorno">Exame médico de retorno ao trabalho</option>
                <option value="mudanca">Exame médico de mudança de função</option>
                <option value="demissao">Exame médico de demissão</option>
              </select>
            </Campo>
            <Campo rotulo="Data do último exame ocupacional">
              <input type="date" value={form.dataUltimoExame} onChange={mudar("dataUltimoExame")} />
            </Campo>

            {/* Campos que só aparecem para certas modalidades */}
            {mod === "admissao" && (
              <>
                <Campo rotulo="Data de início do trabalho"><input type="date" value={form.dataInicio} onChange={mudar("dataInicio")} /></Campo>
                <div className="campo alinhado">
                  <Opcao texto="Admissão urgente (exame até 15 dias úteis depois)" checked={form.urgente} onChange={mudar("urgente")} />
                </div>
              </>
            )}
            {mod === "retorno" && (
              <>
                <Campo rotulo="Dias de ausência"><input type="number" min="0" value={form.diasAusencia} onChange={mudar("diasAusencia")} /></Campo>
                <Campo rotulo="Motivo da ausência">
                  <select value={form.motivoAusencia} onChange={mudar("motivoAusencia")}>
                    <option value="doenca">Doença</option>
                    <option value="acidente">Acidente</option>
                    <option value="maternidade">Licença de maternidade</option>
                  </select>
                </Campo>
              </>
            )}
            {mod === "mudanca" && (
              <>
                <Campo rotulo="Data prevista da mudança"><input type="date" value={form.dataMudanca} onChange={mudar("dataMudanca")} /></Campo>
                <div className="campo alinhado">
                  <Opcao texto="A nova função tem risco diferente" checked={form.riscoDiferente} onChange={mudar("riscoDiferente")} />
                </div>
              </>
            )}
            {mod === "demissao" && (
              <Campo rotulo="Data do fim do contrato"><input type="date" value={form.dataFimContrato} onChange={mudar("dataFimContrato")} /></Campo>
            )}
          </div>
        </Cartao>

        {/* 3. Riscos elevados (Quadro 4 do Anexo I) */}
        <Cartao numero="3" titulo="Actividades de risco elevado (Quadro 4, Anexo I)">
          <div className="opcoes">
            {RISCOS_ELEVADOS.map((risco) => (
              <Opcao key={risco} texto={risco} checked={form.riscos.includes(risco)} onChange={() => alternar("riscos", risco)} />
            ))}
          </div>
          <div className="separador" />
          <Opcao texto="Portador de doença crónica" checked={form.doencaCronica} onChange={mudar("doencaCronica")} />
        </Cartao>

        {/* 4. Exames */}
        <Cartao numero="4" titulo="Exames">
          <div className="campos">
            <Campo rotulo="Exame clínico (Médico do Trabalho)">
              <select value={form.exameClinico} onChange={mudar("exameClinico")}>
                <option value="nao">Não realizado</option>
                <option value="sim">Realizado</option>
              </select>
            </Campo>
            <Campo rotulo="Data deste exame"><input type="date" value={form.dataExame} onChange={mudar("dataExame")} /></Campo>
            <Campo rotulo="Exames complementares (art. 27.º n.º 2)">
              <select value={form.complementares} onChange={mudar("complementares")}>
                <option value="naoNecessarios">Não necessários</option>
                <option value="pendentes">Pedidos mas pendentes</option>
                <option value="normais">Realizados — normais</option>
                <option value="alterados">Realizados — com alterações</option>
              </select>
            </Campo>
            <Campo rotulo="Quais (opcional)">
              <input type="text" placeholder="ex.: audiometria, espirometria, RX tórax"
                value={form.quaisComplementares} onChange={mudar("quaisComplementares")} />
            </Campo>
          </div>
        </Cartao>

        {/* 5. Queixas e encaminhamento (Fichas GMST e SAÚDE 28) */}
        <Cartao numero="5" titulo="Queixas / sintomas e encaminhamento">
          <div className="campos">
            <Campo rotulo="Queixas / sintomas apresentados" largo>
              <textarea rows={3} value={form.queixas} onChange={mudar("queixas")} />
            </Campo>
          </div>
          <p className="subtitulo">Encaminhar para consulta de:</p>
          <div className="opcoes tres">
            {ESPECIALIDADES.map((esp) => (
              <Opcao key={esp} texto={esp} checked={form.especialidades.includes(esp)}
                onChange={() => alternar("especialidades", esp)} />
            ))}
          </div>
        </Cartao>

        {/* 6. Parecer do médico */}
        <Cartao numero="6" titulo="Parecer do Médico do Trabalho">
          <div className="campos">
            <Campo rotulo="Parecer">
              <select value={form.parecer} onChange={mudar("parecer")}>
                <option value="">(ainda sem parecer)</option>
                <option value="apto">Apto(a) para exercer a função</option>
                <option value="restricoes">Apto(a) com restrições</option>
                <option value="inapto">Inapto(a) para exercer a função</option>
                <option value="reavaliar">Inapto(a) até nova avaliação clínica</option>
              </select>
            </Campo>
            <Campo rotulo="Restrições / recomendações à entidade patronal">
              <input type="text" value={form.recomendacoes} onChange={mudar("recomendacoes")} />
            </Campo>
            <Campo rotulo="Nome do médico"><input type="text" value={form.medico} onChange={mudar("medico")} /></Campo>
            <Campo rotulo="N.º OMA (Ordem dos Médicos de Angola)"><input type="text" value={form.oma} onChange={mudar("oma")} /></Campo>
          </div>
        </Cartao>

        <div className="accoes">
          <button type="submit" className="botao principal">Verificar Aptidão e O que Falta</button>
        </div>
      </form>

      {resultado && <Resultado {...resultado} refSecao={refResultado} />}
    </>
  );
}

// Imprime só um dos documentos ("aal" ou "encaminhamento").
// O atributo data-imprimir no <html> diz ao CSS de impressão o que esconder.
function imprimir(qual) {
  const raiz = document.documentElement;
  raiz.dataset.imprimir = qual;
  window.addEventListener("afterprint", () => delete raiz.dataset.imprimir, { once: true });
  window.print();
}

// Zona do resultado: estado, "O que falta", pré-visualização e impressão
function Resultado({ d, r, refSecao }) {
  // Ficha de Encaminhamento quando há queixas ou especialidade indicada
  const mostrarEncaminhamento = r.encaminhar || d.queixas;

  return (
    <section className="cartao resultado" ref={refSecao}>
      <h2>Resultado</h2>
      <div className={"estado estado-" + r.estado} role="status">
        <small>Estado de aptidão / prontidão</small>
        <strong>{NOMES_ESTADO[r.estado]}</strong>
      </div>

      <h3>O que falta {r.falta.length > 0 && <span className="contagem">{r.falta.length}</span>}</h3>
      <ul className="lista">
        {r.falta.length === 0 && <li className="ok">Nada em falta.</li>}
        {r.falta.map((f) => <li key={f} className="falta">{f}</li>)}
        {r.avisos.map((a) => <li key={a} className="aviso-item">{a}</li>)}
        {r.ok.map((o) => <li key={o} className="ok">{o}</li>)}
      </ul>

      {r.passos.length > 0 && (
        <>
          <h3>Depois de imprimir o AAL</h3>
          <ol className="passos">
            {r.passos.map((p) => <li key={p}>{p}</li>)}
          </ol>
        </>
      )}

      <h3>Pré-visualização do documento</h3>
      {mostrarEncaminhamento && <FichaEncaminhamento d={d} />}
      <Atestado d={d} r={r} />
      {/* Só aparece no papel se alguém tentar imprimir com Ctrl+P um AAL bloqueado */}
      {!r.podeImprimir && (
        <p className="so-impressao">AAL não disponível para impressão: {r.motivoBloqueio}.</p>
      )}

      {!r.podeImprimir && (
        <p className="bloqueio" role="note">
          <b>Impressão do AAL bloqueada:</b> {r.motivoBloqueio}. O atestado só pode ser impresso
          quando o trabalhador estiver apto e não faltar nada.
        </p>
      )}
      <div className="accoes">
        {mostrarEncaminhamento && (
          <button type="button" className="botao secundario" onClick={() => imprimir("encaminhamento")}>
            Imprimir Ficha de Encaminhamento
          </button>
        )}
        <button type="button" className="botao principal" disabled={!r.podeImprimir} onClick={() => imprimir("aal")}>
          Imprimir AAL
        </button>
      </div>
    </section>
  );
}
