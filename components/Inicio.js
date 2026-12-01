"use client";
// Início: o que precisa de atenção hoje (vencidos, a vencer, por concluir, encaminhamentos)
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { avaliar, hoje, prepararDados } from "@/lib/regras";
import { dataCurta, estadoEncaminhamento, rascunhoDe, relativo, situacao } from "@/lib/dados";
import { useArmazem } from "@/lib/armazem";
import { Contador, EtiquetaSituacao, Etiqueta, Segmentado } from "@/components/ui";

const DIAS_SEMANA = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

export default function Inicio() {
  const { trabalhadores, exames, documentos } = useArmazem();
  const router = useRouter();
  const [empresa, setEmpresa] = useState("");
  const [janela, setJanela] = useState("todos");
  const h = hoje();

  const doFiltro = trabalhadores.filter((t) => !empresa || t.empresa === empresa);
  const comSituacao = doFiltro.map((t) => ({ t, s: situacao(t.id, exames, h) }));
  const vencidos = comSituacao.filter((x) => x.s.codigo === "vencido");
  const dentro = (n) => comSituacao.filter((x) => x.s.dias !== null && x.s.dias >= 0 && x.s.dias <= n);
  const listas = { todos: [...vencidos, ...dentro(30)], vencidos, d30: dentro(30), d60: dentro(60), d90: dentro(90) };
  const linhas = listas[janela].sort((a, b) => a.s.dias - b.s.dias);

  const ids = new Set(doFiltro.map((t) => t.id));
  const porConcluir = doFiltro.map((t) => ({ t, e: rascunhoDe(t.id, exames) })).filter((x) => x.e);
  const encs = documentos
    .filter((d) => d.tipo === "enc" && ids.has(d.trabalhadorId))
    .map((d) => ({ d, t: trabalhadores.find((t) => t.id === d.trabalhadorId), est: estadoEncaminhamento(d), s: situacao(d.trabalhadorId, exames, h) }))
    .filter((x) => x.est.codigo !== "respondida" || x.s.codigo === "reavaliar")
    .sort((a, b) => b.d.data.localeCompare(a.d.data));
  const semResposta = encs.filter((x) => x.est.codigo !== "respondida");
  const empresas = [...new Set(trabalhadores.map((t) => t.empresa))].sort();

  return (
    <div className="pagina">
      <div className="cabecalho">
        <div className="titulo">
          <span className="sobretitulo">{DIAS_SEMANA[h.getDay()]}, {h.getDate()} de {MESES[h.getMonth()]} de {h.getFullYear()}</span>
          <h1>Início</h1>
        </div>
        <label className="campo" style={{ width: 260 }}>
          <span>Empresa</span>
          <select value={empresa} onChange={(e) => setEmpresa(e.target.value)}>
            <option value="">Todas ({empresas.length})</option>
            {empresas.map((e) => <option key={e}>{e}</option>)}
          </select>
        </label>
      </div>

      <div className="contagens">
        <button type="button" className="contagem vermelho" aria-pressed={janela === "vencidos"} onClick={() => setJanela(janela === "vencidos" ? "todos" : "vencidos")}>
          <i /><b>{vencidos.length}</b><span>AAL vencidos</span>
        </button>
        <button type="button" className="contagem amarelo" aria-pressed={janela === "d30"} onClick={() => setJanela(janela === "d30" ? "todos" : "d30")}>
          <i /><b>{dentro(30).length}</b><span>AAL a vencer em 30 dias</span>
        </button>
        <a href="#por-concluir" className="contagem"><i /><b>{porConcluir.length}</b><span>Verificações por concluir</span></a>
        <a href="#encaminhamentos" className="contagem azul"><i /><b>{semResposta.length}</b><span>Encaminhamentos sem resposta</span></a>
      </div>

      <div className="colunas">
        <section className="cartao sem-padding">
          <div className="cartao-topo">
            <h2>A vencer e vencidos</h2>
            <span className="espaco" />
            <Segmentado rotulo="Janela" valor={janela} onChange={setJanela} opcoes={[
              ["todos", `Todos (${listas.todos.length})`], ["vencidos", `Vencidos (${vencidos.length})`],
              ["d30", `30 dias (${listas.d30.length})`], ["d60", "60 dias"], ["d90", "90 dias"],
            ]} />
          </div>
          <div className="tabela-rolar">
            <table className="tabela">
              <thead><tr><th>Trabalhador</th><th>Função</th><th>Válido até</th><th>Estado</th><th /></tr></thead>
              <tbody>
                {linhas.map(({ t, s }) => (
                  <tr key={t.id} className="clicavel" onClick={() => router.push(`/trabalhadores/${t.id}`)}>
                    <td><span className="forte">{t.nome}</span><small>{t.empresa}</small></td>
                    <td>{t.funcao}</td>
                    <td>{dataCurta(s.validade)}<small>{relativo(s.dias)}</small></td>
                    <td><EtiquetaSituacao s={s} /></td>
                    <td className="accao">
                      <Link className="botao pequeno" href={`/verificacao?trabalhador=${t.id}`} onClick={(e) => e.stopPropagation()}>Verificar</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {linhas.length === 0 && <p className="vazio">Nada nesta janela.</p>}
          </div>
          <div className="rodape-tabela">
            <span>{linhas.length} {linhas.length === 1 ? "trabalhador" : "trabalhadores"}</span>
            <span className="espaco" />
            <Link href="/trabalhadores">Ver todos em Trabalhadores →</Link>
          </div>
        </section>

        <div className="coluna" style={{ gap: 24 }}>
          <section className="cartao" id="por-concluir">
            <div className="cartao-topo"><h2>Verificações por concluir</h2><Contador>{porConcluir.length}</Contador></div>
            <div className="lista">
              {porConcluir.length === 0 && <p className="vazio">Nenhuma.</p>}
              {porConcluir.map(({ t, e }) => {
                const r = avaliar(prepararDados(e.form));
                const motivo = r.itens.find((i) => i.tipo === "bloqueia") ?? r.itens.find((i) => i.tipo === "tratar");
                return (
                  <Link key={e.id} href={`/verificacao?exame=${e.id}`} className="item-lista">
                    <span className="texto">
                      <b>{t.nome}</b>
                      <small>{t.empresa} · guardada a {dataCurta(e.data)}</small>
                      <span style={{ color: "var(--vermelho-texto)", fontSize: 13 }}>{motivo?.texto}</span>
                    </span>
                    <span aria-hidden="true">›</span>
                  </Link>
                );
              })}
            </div>
          </section>

          <section className="cartao" id="encaminhamentos">
            <div className="cartao-topo"><h2>Encaminhamentos sem resposta</h2><Contador cor="azul">{semResposta.length}</Contador></div>
            <div className="lista">
              {encs.length === 0 && <p className="vazio">Nenhum.</p>}
              {encs.map(({ d, t, est }) => (
                <div key={d.id}>
                  <span className="texto">
                    <b>{t.nome}</b>
                    <small>{t.empresa} · enviado a {dataCurta(d.data)}</small>
                    <span style={{ fontSize: 13 }}>{[...d.especialidades, ...d.outras.filter(Boolean)].join(", ")}</span>
                    {est.codigo !== "semResposta" && <span><Etiqueta cor={est.cor}>{est.codigo === "respondida" ? "Pronto para reavaliação" : est.texto}</Etiqueta></span>}
                  </span>
                  {est.codigo === "respondida"
                    ? <Link href={`/verificacao?trabalhador=${t.id}`}>Nova verificação</Link>
                    : <Link href={`/trabalhadores/${t.id}?resposta=${d.id}`}>Registar resposta</Link>}
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
