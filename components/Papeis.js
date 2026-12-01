// Documentos em "papel": AAL (Anexo II, em 2 vias) e Ficha de Encaminhamento
// nos dois modelos que a clínica usa hoje (GMST, meia folha; Saúde 28, folha inteira).
import { ESPECIALIDADES, NOMES_MODALIDADE, calcularIdade, lerData } from "@/lib/regras";
import { dataCurta } from "@/lib/dados";

const MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
const porExtenso = (iso) => {
  const d = lerData(iso);
  return `${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}`;
};
const idadeDe = (t) => calcularIdade(lerData(t.nascimento)) ?? "__";
const V = ({ v }) => (v ? <b>{v}</b> : <span className="vazio-linha" />);

const PARECERES = [
  ["apto", "Apto(a) para exercer a função"],
  ["restricoes", "Apto(a) para exercer a função com restrições"],
  ["inapto", "Inapto(a) para exercer a função"],
  ["reavaliar", "Inapto(a) até nova avaliação clínica"],
];

// via: 1 (RH) ou 2 (trabalhador). rascunho: mostra marca de água em texto.
export function Atestado({ t, exame, via = 1, rascunho }) {
  const f = exame.form;
  return (
    <div className="papel">
      <div className="via">{rascunho ? "RASCUNHO · não válido" : via === 1 ? "1.ª via · Recursos Humanos" : "2.ª via · Trabalhador"}</div>
      <h4>ATESTADO DE APTIDÃO LABORAL</h4>
      <p>
        Atesto para os devidos efeitos, que o Sr.(a) <V v={t.nome} />, empregado n.º <V v={t.numEmpregado} />,
        de <b>{idadeDe(t)}</b> anos de idade, a exercer a actividade laboral como <V v={t.funcao} />, a pedido da
        empresa <V v={t.empresa} />, efectuou exame médico <b>{NOMES_MODALIDADE[f.modalidade]}</b> em <b>{dataCurta(f.dataExame)}</b>.
      </p>
      <p>Sendo considerado(a):</p>
      <div className="caixas">
        {PARECERES.map(([k, txt]) => <span key={k} className={exame.estado === k ? "x" : ""}>{txt}</span>)}
      </div>
      <p>Válido até <b>{dataCurta(exame.validade)}</b></p>
      <p><span className="subtitulo">Recomendações à entidade patronal:</span> {f.recomendacoes || "—"}</p>
      <div className="assinatura">
        <span>Data: {dataCurta(exame.data)}</span>
        <div>
          <hr />
          Médico do Trabalho: <V v={f.medico} /><br />
          <span className="subtitulo">N.º OMA <V v={f.oma} /></span>
        </div>
      </div>
    </div>
  );
}

const especialidadesDe = (doc) => [...doc.especialidades, ...doc.outras.filter(Boolean)];

function MeiaGMST({ t, doc }) {
  const esp = especialidadesDe(doc);
  return (
    <div className="meia">
      <div className="topo-doc">
        <span className="logo-sitio">Logótipo GMST</span>
        <em className="titulo-doc">Licença CSST n.º 0020/2022</em>
      </div>
      <h4>FICHA DE ENCAMINHAMENTO DA MEDICINA DO TRABALHO</h4>
      <div className="campos-doc"><span>Nome: <V v={t.nome} /></span><span>Idade: <b>{idadeDe(t)}</b></span></div>
      <div className="campos-doc"><span>Empresa: <V v={t.empresa} /></span><span>Função: <V v={t.funcao} /></span></div>
      <p><i>Após a avaliação médica no âmbito de Saúde Ocupacional onde apresentou as queixas/sintomas seguintes:</i></p>
      <p><b>{doc.queixas || "—"}</b></p>
      {esp.length > 0 && <p>Ser encaminhado para consulta de: <b>{esp.join(", ")}</b>.</p>}
      <p><i>Sou a encaminhar o trabalhador para que seja observado visando um diagnóstico e eventual tratamento.</i></p>
      <div className="assinatura">
        <i>Dia {porExtenso(doc.data)}.</i>
        <div><hr /><i>Médico(a) <V v={doc.medico} /><br />Ordem dos Médicos de Angola n.º <V v={doc.oma} /></i></div>
      </div>
    </div>
  );
}

// GMST: duas vias na mesma folha, com linha de corte
export function FichaGMST({ t, doc }) {
  return (
    <div className="papel a4">
      <MeiaGMST t={t} doc={doc} />
      <div className="corte"><span>2.ª via</span></div>
      <MeiaGMST t={t} doc={doc} />
    </div>
  );
}

// Saúde 28: lista de especialidades com caixas + 3 linhas em branco para "outras"
export function FichaSaude28({ t, doc }) {
  const outras = [...doc.outras.filter(Boolean), "", "", ""].slice(0, Math.max(3, doc.outras.filter(Boolean).length));
  return (
    <div className="papel a4">
      <div className="topo-doc">
        <span className="logo-sitio">Logótipo Saúde 28</span>
        <em className="titulo-doc">FICHA DE ENCAMINHAMENTO</em>
      </div>
      <p><b><i>IDENTIFICAÇÃO</i></b></p>
      <div className="campos-doc"><span>Empresa: <V v={t.empresa} /></span></div>
      <div className="campos-doc"><span>Nome do Paciente: <V v={t.nome} /></span><span>Função: <V v={t.funcao} /></span></div>
      <div className="campos-doc"><span>Data de Nascimento: <b>{dataCurta(t.nascimento)}</b></span><span>Idade: <b>{idadeDe(t)}</b></span></div>
      <p>Após avaliação médica deve:</p>
      <p><b>Ser encaminhado para consulta de:</b></p>
      <div className="caixas" style={{ paddingLeft: 48 }}>
        {ESPECIALIDADES.map((e) => <span key={e} className={doc.especialidades.includes(e) ? "x" : ""}>{e}</span>)}
        {outras.map((o, i) => <span key={i} className={o ? "x" : ""}>{o || <span className="vazio-linha" style={{ minWidth: 260 }} />}</span>)}
      </div>
      <p style={{ textAlign: "center" }}>Dia {porExtenso(doc.data)}</p>
      <div className="assinatura" style={{ justifyContent: "flex-end" }}>
        <div><hr /><i>(Médico(a) Responsável) <V v={doc.medico} /> · OMA <V v={doc.oma} /></i></div>
      </div>
      <p className="subtitulo" style={{ textAlign: "center", borderTop: "1px solid", paddingTop: 8, fontSize: 10 }}>
        <i>Rodapé da clínica: morada · email · NIF · telemóvel</i>
      </p>
    </div>
  );
}
