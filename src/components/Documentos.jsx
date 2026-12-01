// Pré-visualizações em "papel": AAL (Anexo II) e Ficha de Encaminhamento
// (mistura das fichas GMST e Centro Médico SAÚDE 28).
import { ESPECIALIDADES, NOMES_MODALIDADE, formatar, hoje } from "../lib/regras.js";

// Caixa de seleção desenhada em texto: ☒ marcada, ☐ vazia
const caixa = (marcada) => (marcada ? "☒" : "☐");

// Mostra o valor ou uma linha pontilhada para preencher à mão
function Campo({ valor }) {
  return valor ? <b>{valor}</b> : <span className="linha" />;
}

// AAL. Se r.podeImprimir for false, aparece marcado como rascunho e
// fica de fora da impressão (ver @media print em index.css).
export function Atestado({ d, r }) {
  const bloqueado = !r.podeImprimir;
  return (
    <div className={bloqueado ? "papel aal bloqueado" : "papel aal"}>
      {bloqueado && <p className="marca-rascunho">RASCUNHO — não válido, impressão bloqueada</p>}
      <h4>ATESTADO DE APTIDÃO LABORAL</h4>
      <p>
        Atesto para os devidos efeitos, que o Sr.(a) <Campo valor={d.nome} />, empregado n.º{" "}
        <Campo valor={d.numEmpregado} />, de <b>{d.idade ?? "__"}</b> anos de idade, a exercer a
        actividade laboral como <Campo valor={d.funcao} />, a pedido da empresa{" "}
        <Campo valor={d.empresa} />, efectuou exame médico <b>{NOMES_MODALIDADE[d.modalidade]}</b>{" "}
        em {formatar(d.dataExame)}.
      </p>
      <p>Sendo considerado (a):</p>
      <p>
        {caixa(r.estado === "apto")} Apto (a) para exercer a função;<br />
        {caixa(r.estado === "restricoes")} Apto (a) para exercer a função com restrições;<br />
        {caixa(r.estado === "inapto")} Inapto(a) para exercer a função;<br />
        {caixa(r.estado === "reavaliar")} Inapto (a) até nova avaliação clínica
      </p>
      <p>Válido até {formatar(r.validade)}</p>
      <p>
        <i>Recomendações à entidade patronal:</i> {d.recomendacoes || "—"}
      </p>
      <div className="assinatura">
        Data: {formatar(hoje())}
        <br />
        <br />
        Médico do Trabalho: <Campo valor={d.medico} />
        <br />
        N.º OMA: <Campo valor={d.oma} />
      </div>
    </div>
  );
}

export function FichaEncaminhamento({ d }) {
  return (
    <div className="papel encaminhamento">
      <h4>FICHA DE ENCAMINHAMENTO DA MEDICINA DO TRABALHO</h4>
      <p>
        Nome: <Campo valor={d.nome} /> &nbsp; Idade: <b>{d.idade ?? "__"}</b>
        <br />
        Empresa: <Campo valor={d.empresa} /> &nbsp; Função: <Campo valor={d.funcao} />
        <br />
        Data de nascimento: {formatar(d.nascimento)}
      </p>
      <p>
        Após a avaliação médica no âmbito de Saúde Ocupacional onde apresentou as queixas/sintomas
        seguintes:
      </p>
      <p>
        <i>{d.queixas || "(sem queixas registadas)"}</i>
      </p>
      <p>Ser encaminhado para consulta de:</p>
      <p>
        {ESPECIALIDADES.map((e) => (
          <span key={e}>
            {caixa(d.especialidades.includes(e))} {e}
            <br />
          </span>
        ))}
      </p>
      <p>
        Sou a encaminhar o trabalhador para que seja observado visando um diagnóstico e eventual
        tratamento.
      </p>
      <div className="assinatura">
        Data: {formatar(hoje())}
        <br />
        <br />
        Médico(a): <Campo valor={d.medico} />
        <br />
        Ordem dos Médicos de Angola n.º <Campo valor={d.oma} />
      </div>
    </div>
  );
}
