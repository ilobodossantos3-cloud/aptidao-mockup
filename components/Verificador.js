"use client";
// Verificação de aptidão: formulário à esquerda, resultado ao vivo à direita.
// As regras estão em lib/regras.js; aqui só se mostra e guarda.
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ESPECIALIDADES, FORM_VAZIO, NOMES_MODALIDADE, RISCOS_ELEVADOS, avaliar, exemplo, formatar, prepararDados, somarDiasUteis,
} from "@/lib/regras";
import { formDoTrabalhador, mesmoTrabalhador, ultimoConcluido } from "@/lib/dados";
import { emitirAAL, guardarVerificacao, useArmazem } from "@/lib/armazem";
import { Atestado } from "@/components/Papeis";
import { Campo, Chips, Contador, Modal, Nota, Segmentado } from "@/components/ui";

const MODALIDADES = [["admissao", "Admissão"], ["periodico", "Periódico"], ["retorno", "Retorno"], ["mudanca", "Mudança de função"], ["demissao", "Demissão"]];
const COMPLEMENTARES = [["naoNecessarios", "Não necessários"], ["pendentes", "Pendentes"], ["normais", "Normais"], ["alterados", "Com alterações"]];
const PARECERES = [["apto", "Apto"], ["restricoes", "Apto com restrições"], ["inapto", "Inapto"], ["reavaliar", "Inapto até nova avaliação"]];
const SECCOES = { trabalhador: "Trabalhador", modalidade: "Modalidade", riscos: "Riscos", exames: "Exames", queixas: "Queixas", parecer: "Parecer" };
const TITULO_ESTADO = {
  apto: "Apto para exercer a função", restricoes: "Apto com restrições", inapto: "Inapto para exercer a função",
  reavaliar: "Inapto até nova avaliação clínica", pendente: "Pendente",
};
const EXEMPLOS = [[1, "Trabalhador apto"], [2, "Admissão com pendências"], [3, "Retorno com encaminhamento"]];
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

// Formulário inicial: rascunho a continuar, trabalhador escolhido, exemplo ou vazio
function formInicial(dados, { exameId, trabalhadorId, exemploN }) {
  const rascunho = exameId && dados.exames.find((e) => e.id === exameId);
  if (rascunho) return { form: { ...FORM_VAZIO, ...rascunho.form }, ids: { trabalhadorId: rascunho.trabalhadorId, exameId } };
  const t = trabalhadorId && dados.trabalhadores.find((x) => x.id === trabalhadorId);
  if (t) {
    const anterior = ultimoConcluido(t.id, dados.exames);
    const form = { ...formDoTrabalhador(t), modalidade: anterior ? "periodico" : "admissao", dataUltimoExame: anterior?.data ?? "" };
    return { form, ids: { trabalhadorId: t.id } };
  }
  if (exemploN) {
    const form = exemplo(exemploN);
    const t = mesmoTrabalhador(dados.trabalhadores, form);
    return { form, ids: t ? { trabalhadorId: t.id } : {} };
  }
  return { form: FORM_VAZIO, ids: {} };
}

export default function Verificador({ exameId, trabalhadorId, exemploN }) {
  const dados = useArmazem();
  const router = useRouter();
  const [inicio] = useState(() => formInicial(dados, { exameId, trabalhadorId, exemploN }));
  const [form, setForm] = useState(inicio.form);
  const [ids, setIds] = useState(inicio.ids);
  const [rascunhoAberto, setRascunhoAberto] = useState(false);
  const [guardadoAs, setGuardadoAs] = useState(null);

  const d = prepararDados(form);
  const r = avaliar(d);
  const bloqueado = r.bloqueios.length > 0;
  const mod = form.modalidade;

  const mudar = (campo) => (e) => {
    const v = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [campo]: v }));
  };
  const definir = (campo) => (v) => setForm((f) => ({ ...f, [campo]: v }));
  const alternar = (campo) => (item) =>
    setForm((f) => ({ ...f, [campo]: f[campo].includes(item) ? f[campo].filter((x) => x !== item) : [...f[campo], item] }));

  const escolherTrabalhador = (id) => {
    const t = dados.trabalhadores.find((x) => x.id === id);
    if (!t) {
      setIds({});
      setForm((f) => ({ ...f, nome: "", nascimento: "", numEmpregado: "", empresa: "", funcao: "", riscos: [], doencaCronica: false }));
      return;
    }
    const anterior = ultimoConcluido(t.id, dados.exames);
    setIds({ trabalhadorId: t.id });
    setForm((f) => ({ ...f, ...formDoTrabalhador(t), modalidade: f.modalidade, dataUltimoExame: anterior?.data ?? f.dataUltimoExame }));
  };

  const carregarExemplo = (n) => {
    const f = exemplo(n);
    const t = mesmoTrabalhador(dados.trabalhadores, f);
    setForm(f);
    setIds(t ? { trabalhadorId: t.id } : {});
    setGuardadoAs(null);
  };

  const guardar = () => {
    setIds(guardarVerificacao(form, ids));
    setGuardadoAs(new Date().toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" }));
  };
  const emitir = () => router.push(`/documentos/${emitirAAL(form, ids)}`);

  // Itens do painel, agrupados
  const grupo = (tipo) => r.itens.filter((i) => i.tipo === tipo);
  const bloqueios = grupo("bloqueia"), tratar = grupo("tratar"), passos = grupo("passo"), ok = grupo("ok");
  const resumo =
    r.estado === "pendente"
      ? bloqueado ? `${plural(r.bloqueios.length, "pendência bloqueia", "pendências bloqueiam")} o parecer` : "Falta o parecer do médico"
      : r.estado === "reavaliar" && form.especialidades.length
        ? `Encaminhado para ${plural(form.especialidades.length, "especialidade", "especialidades")}`
        : tratar.length ? `${plural(tratar.length, "ponto", "pontos")} a tratar` : "Sem pendências";
  const exameRascunho = { form, estado: r.estado === "pendente" ? "" : r.estado, validade: r.validade ? formatarISO(r.validade) : null, data: form.dataExame };
  const trabalhadorRascunho = { nome: d.nome, numEmpregado: form.numEmpregado, funcao: d.funcao, empresa: d.empresa, nascimento: form.nascimento };
  const sugestao = !bloqueado && r.estado !== "pendente" && form.parecer !== r.estado ? TITULO_ESTADO[r.estado] : null;

  return (
    <div className="pagina">
      <div className="cabecalho">
        <div className="titulo">
          <span className="sobretitulo">
            Exame {NOMES_MODALIDADE[mod].toLowerCase()}{d.empresa && ` · ${d.empresa}`}
          </span>
          <h1>{d.nome || "Nova verificação"}</h1>
        </div>
        <details className="menu">
          <summary className="botao">Carregar exemplo ▾</summary>
          <ul>
            {EXEMPLOS.map(([n, t]) => (
              <li key={n}><button type="button" onClick={(e) => { carregarExemplo(n); e.currentTarget.closest("details").open = false; }}>{n} · {t}</button></li>
            ))}
          </ul>
        </details>
        <div className="nota aviso aviso-legal"><span>Triagem de apoio. Não substitui a avaliação presencial do Médico do Trabalho.</span></div>
      </div>

      <div className="colunas largo">
        <form className="coluna" onSubmit={(e) => e.preventDefault()}>
          {/* 1. Trabalhador */}
          <section className="cartao" id="sec-trabalhador">
            <Topo n={1} titulo="Trabalhador" resumo={ids.trabalhadorId ? <Link href={`/trabalhadores/${ids.trabalhadorId}`}>Abrir ficha</Link> : "Novo registo"} />
            <Campo rotulo="Trabalhador registado">
              <select value={ids.trabalhadorId ?? ""} onChange={(e) => escolherTrabalhador(e.target.value)}>
                <option value="">Novo trabalhador</option>
                {[...dados.trabalhadores].sort((a, b) => a.nome.localeCompare(b.nome)).map((t) => (
                  <option key={t.id} value={t.id}>{t.nome} · N.º {t.numEmpregado} · {t.empresa}</option>
                ))}
              </select>
            </Campo>
            <div className="linha l-3-2-1">
              <Campo rotulo="Nome"><input type="text" value={form.nome} onChange={mudar("nome")} /></Campo>
              <Campo rotulo={d.idade !== null ? `Data de nascimento · ${d.idade} anos` : "Data de nascimento"}>
                <input type="date" value={form.nascimento} onChange={mudar("nascimento")} />
              </Campo>
              <Campo rotulo="N.º de empregado"><input type="text" value={form.numEmpregado} onChange={mudar("numEmpregado")} /></Campo>
            </div>
            <div className="linha l-3-2-1">
              <Campo rotulo="Empresa"><input type="text" value={form.empresa} onChange={mudar("empresa")} list="empresas" /></Campo>
              <Campo rotulo="Função"><input type="text" value={form.funcao} onChange={mudar("funcao")} /></Campo>
              <Campo rotulo="Sector">
                <select value={form.sector} onChange={mudar("sector")}>
                  <option value="industrial">Industrial</option>
                  <option value="comercio">Comércio e serviços</option>
                  <option value="outro">Outro</option>
                </select>
              </Campo>
            </div>
            <datalist id="empresas">{[...new Set(dados.trabalhadores.map((t) => t.empresa))].map((e) => <option key={e} value={e} />)}</datalist>
          </section>

          {/* 2. Modalidade (art. 27.º) */}
          <section className="cartao" id="sec-modalidade">
            <Topo n={2} titulo="Modalidade do exame" resumo="Art. 27.º" />
            <Segmentado rotulo="Modalidade" cheio opcoes={MODALIDADES} valor={mod} onChange={definir("modalidade")} />
            <div className="linha">
              {mod === "admissao" && <>
                <Campo rotulo="Data de início do trabalho"><input type="date" value={form.dataInicio} onChange={mudar("dataInicio")} /></Campo>
                <Campo rotulo="Admissão urgente">
                  <select value={form.urgente ? "sim" : "nao"} onChange={(e) => definir("urgente")(e.target.value === "sim")}>
                    <option value="nao">Não</option><option value="sim">Sim · exame até 15 dias úteis depois</option>
                  </select>
                </Campo>
              </>}
              {mod === "retorno" && <>
                <Campo rotulo="Dias de ausência"><input type="number" min="0" value={form.diasAusencia} onChange={mudar("diasAusencia")} /></Campo>
                <Campo rotulo="Motivo">
                  <select value={form.motivoAusencia} onChange={mudar("motivoAusencia")}>
                    <option value="doenca">Doença</option><option value="acidente">Acidente</option><option value="maternidade">Licença de maternidade</option>
                  </select>
                </Campo>
              </>}
              {mod === "mudanca" && <>
                <Campo rotulo="Data prevista da mudança"><input type="date" value={form.dataMudanca} onChange={mudar("dataMudanca")} /></Campo>
                <Campo rotulo="A nova função tem risco diferente">
                  <select value={form.riscoDiferente ? "sim" : "nao"} onChange={(e) => definir("riscoDiferente")(e.target.value === "sim")}>
                    <option value="nao">Não</option><option value="sim">Sim</option>
                  </select>
                </Campo>
              </>}
              {mod === "demissao" && (
                <Campo rotulo="Data do fim do contrato"><input type="date" value={form.dataFimContrato} onChange={mudar("dataFimContrato")} /></Campo>
              )}
              <Campo rotulo="Último exame ocupacional"><input type="date" value={form.dataUltimoExame} onChange={mudar("dataUltimoExame")} /></Campo>
            </div>
            {mod === "admissao" && d.dataInicio && (
              <Nota>
                Prazo do exame de admissão: até {formatar(form.urgente ? somarDiasUteis(d.dataInicio, 15) : d.dataInicio)}
                {form.urgente ? " (15 dias úteis após o início)." : ", antes do início do trabalho."}
              </Nota>
            )}
            {mod === "retorno" && d.diasAusencia !== null && (
              <Nota>{d.diasAusencia >= 30
                ? `Ausência de ${d.diasAusencia} dias (≥ 30): exame de retorno obrigatório no 1.º dia útil do regresso.`
                : `Ausência de ${d.diasAusencia} dias (< 30): exame de retorno não obrigatório.`}</Nota>
            )}
          </section>

          {/* 3. Riscos elevados (Quadro 4, Anexo I) */}
          <section className="cartao" id="sec-riscos">
            <Topo n={3} titulo="Riscos elevados" resumo={`${form.riscos.length ? plural(form.riscos.length, "seleccionado", "seleccionados") : "Nenhum seleccionado"} · Quadro 4, Anexo I`} />
            <div className="grelha">
              {RISCOS_ELEVADOS.map((risco) => (
                <label key={risco} className="caixa">
                  <input type="checkbox" checked={form.riscos.includes(risco)} onChange={() => alternar("riscos")(risco)} /> {risco}
                </label>
              ))}
              <label className="caixa">
                <input type="checkbox" checked={form.doencaCronica} onChange={mudar("doencaCronica")} /> Portador de doença crónica
              </label>
            </div>
            {(form.riscos.length > 0 || form.doencaCronica) && <Nota>Com risco elevado, o exame periódico passa a anual (art. 28.º d)).</Nota>}
          </section>

          {/* 4. Exames */}
          <section className="cartao" id="sec-exames">
            <Topo n={4} titulo="Exames" resumo={form.exameClinico === "sim" ? (form.dataExame ? `Realizado a ${formatar(d.dataExame)}` : "Realizado") : "Exame clínico em falta"} />
            <div className="grupo">
              <span className="rotulo">Exame clínico (Médico do Trabalho)</span>
              <Segmentado rotulo="Exame clínico" opcoes={[["nao", "Não realizado"], ["sim", "Realizado"]]} valor={form.exameClinico} onChange={definir("exameClinico")} />
            </div>
            <div className="grupo">
              <span className="rotulo">Exames complementares (art. 27.º n.º 2)</span>
              <Segmentado rotulo="Exames complementares" opcoes={COMPLEMENTARES} valor={form.complementares} onChange={definir("complementares")} />
            </div>
            <div className="linha l-2-1">
              <Campo rotulo="Quais"><input type="text" value={form.quaisComplementares} onChange={mudar("quaisComplementares")} /></Campo>
              <Campo rotulo="Data do exame clínico">
                <input type="date" value={form.dataExame} onChange={mudar("dataExame")} disabled={form.exameClinico !== "sim"} />
              </Campo>
            </div>
            {form.complementares === "alterados" && <Nota tipo="aviso">Exames com alterações: reavaliação clínica necessária.</Nota>}
          </section>

          {/* 5. Queixas e encaminhamento */}
          <section className="cartao" id="sec-queixas">
            <Topo n={5} titulo="Queixas e encaminhamento" resumo={form.especialidades.length ? plural(form.especialidades.length, "especialidade", "especialidades") : "Sem encaminhamento"} />
            <Campo rotulo="Queixas / sintomas"><textarea value={form.queixas} onChange={mudar("queixas")} /></Campo>
            <div className="grupo">
              <span className="rotulo">Encaminhar para consulta de</span>
              <Chips rotulo="Especialidades" opcoes={ESPECIALIDADES} valores={form.especialidades} onToggle={alternar("especialidades")} />
            </div>
          </section>

          {/* 6. Parecer */}
          <section className="cartao" id="sec-parecer">
            <Topo n={6} titulo="Parecer do Médico do Trabalho" resumo={bloqueado ? "Bloqueado" : form.parecer ? PARECERES.find(([v]) => v === form.parecer)[1] : "Por indicar"} />
            {bloqueado && <Nota tipo="bloqueio">Parecer bloqueado: {plural(r.bloqueios.length, "pendência", "pendências")} por resolver.</Nota>}
            {sugestao && <Nota>Pelas regras: {sugestao}.</Nota>}
            <Segmentado rotulo="Parecer" cheio desactivado={bloqueado} opcoes={PARECERES} valor={form.parecer} onChange={(v) => definir("parecer")(form.parecer === v ? "" : v)} />
            <Campo rotulo="Restrições / recomendações à entidade patronal"><input type="text" value={form.recomendacoes} onChange={mudar("recomendacoes")} /></Campo>
            <div className="linha l-2-1">
              <Campo rotulo="Médico do Trabalho"><input type="text" value={form.medico} onChange={mudar("medico")} /></Campo>
              <Campo rotulo="N.º OMA"><input type="text" value={form.oma} onChange={mudar("oma")} /></Campo>
            </div>
          </section>
        </form>

        {/* Resultado ao vivo */}
        <aside className="cartao fixo" aria-live="polite">
          <span className="rotulo" style={{ letterSpacing: "0.06em" }}>RESULTADO</span>
          <div className={"estado-grande " + r.estado}>
            <b>{TITULO_ESTADO[r.estado]}</b>
            <span>{resumo}</span>
          </div>
          <div className="factos">
            <div className="facto"><span>Idade</span><b>{d.idade !== null ? `${d.idade} anos` : "—"}</b></div>
            <div className="facto"><span>Periodicidade</span><b>{d.idade === null ? "—" : r.meses === 12 ? "Anual" : "2 em 2 anos"}</b></div>
            <div className="facto"><span>Válido até</span><b>{r.validade ? formatar(r.validade) : "—"}</b></div>
          </div>
          <Grupo titulo="Bloqueia o parecer" cor="vermelho" itens={bloqueios} />
          <Grupo titulo="A tratar" cor="amarelo" itens={tratar} />
          <Grupo titulo="Próximos passos" itens={passos} />
          <Grupo titulo="Em ordem" cor="verde" itens={ok} />

          <div className="grupo">
            <span style={{ fontWeight: 600 }}>Documentos</span>
            <div className="doc-linha">
              <div className="texto">
                <span>Atestado de Aptidão Laboral</span>
                <small>{r.estado === "pendente" ? "Rascunho · só é emitido sem pendências" : `Pronto · ${TITULO_ESTADO[r.estado]}`}</small>
              </div>
              <button type="button" className="botao pequeno" onClick={() => setRascunhoAberto(true)}>
                {r.estado === "pendente" ? "Ver rascunho" : "Pré-visualizar"}
              </button>
            </div>
            <div className={"doc-linha" + (form.especialidades.length ? "" : " off")}>
              <div className="texto">
                <span>Ficha de Encaminhamento</span>
                <small>{form.especialidades.length ? `Criada ao emitir · ${plural(form.especialidades.length, "especialidade", "especialidades")}` : "Sem especialidade indicada"}</small>
              </div>
            </div>
          </div>

          <div style={{ display: "flex", gap: 8 }}>
            <button type="button" className="botao" onClick={guardar}>Guardar</button>
            <button type="button" className="botao primario cheio" disabled={r.estado === "pendente"} onClick={emitir}>
              {form.especialidades.length ? "Emitir AAL e Ficha" : "Emitir AAL"}
            </button>
          </div>
          {r.estado === "pendente" && <Nota tipo="bloqueio">Emitir AAL fica disponível sem pendências.</Nota>}
          {guardadoAs && <Nota tipo="verde">Guardado às {guardadoAs}. Fica em «Por concluir» no Início enquanto estiver pendente.</Nota>}
        </aside>
      </div>

      {rascunhoAberto && (
        <Modal largo titulo="Atestado de Aptidão Laboral" sub={r.estado === "pendente" ? "Rascunho · não pode ser emitido com pendências" : "Pré-visualização"}
          onFechar={() => setRascunhoAberto(false)}
          accoes={<button type="button" className="botao" onClick={() => setRascunhoAberto(false)}>Fechar</button>}>
          <div className="mesa"><Atestado t={trabalhadorRascunho} exame={exameRascunho} rascunho={r.estado === "pendente"} /></div>
        </Modal>
      )}
    </div>
  );
}

function formatarISO(d) {
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function Topo({ n, titulo, resumo }) {
  return (
    <div className="cartao-topo">
      <span className="seccao-num">{n}</span>
      <h2>{titulo}</h2>
      <span className="espaco" />
      <span className="resumo">{resumo}</span>
    </div>
  );
}

const SIMBOLO = { bloqueia: "✕", tratar: "!", ok: "✓", passo: "" };

function Grupo({ titulo, cor, itens }) {
  if (!itens.length) return null;
  return (
    <div className="itens">
      <h3>{titulo} <Contador cor={cor}>{itens.length}</Contador></h3>
      {itens.map((i) => (
        <div key={i.texto} className={"item " + i.tipo}>
          <i aria-hidden="true">{SIMBOLO[i.tipo]}</i>
          <div>
            <p>{i.texto}</p>
            {i.seccao && i.tipo !== "ok" && <a href={`#sec-${i.seccao}`}>Ir para {SECCOES[i.seccao]} →</a>}
          </div>
        </div>
      ))}
    </div>
  );
}
