"use client";
// Documentos emitidos: AAL (homologação) e Fichas de Encaminhamento (resposta)
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { hoje, lerData } from "@/lib/regras";
import { dataCurta, diasEntre, estadoAAL, estadoEncaminhamento } from "@/lib/dados";
import { marcarAAL, useArmazem } from "@/lib/armazem";
import { Campo, Etiqueta, Segmentado } from "@/components/ui";

const POR_PAGINA = 10;
const PERIODOS = [["30", "Últimos 30 dias"], ["90", "Últimos 90 dias"], ["365", "Último ano"], ["", "Tudo"]];

export default function ListaDocumentos() {
  const { documentos, trabalhadores } = useArmazem();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [empresa, setEmpresa] = useState("");
  const [periodo, setPeriodo] = useState("90");
  const [tipo, setTipo] = useState("todos");
  const [porTratar, setPorTratar] = useState("");
  const [pagina, setPagina] = useState(0);
  const h = hoje();

  const termo = q.trim().toLowerCase();
  const linhas = documentos
    .map((d) => {
      const t = trabalhadores.find((x) => x.id === d.trabalhadorId);
      const est = d.tipo === "aal" ? estadoAAL(d) : estadoEncaminhamento(d);
      return { d, t, est };
    })
    .sort((a, b) => b.d.data.localeCompare(a.d.data) || b.d.id.localeCompare(a.d.id));
  const noPeriodo = linhas.filter(({ d, t }) =>
    (!periodo || diasEntre(lerData(d.data), h) <= Number(periodo)) && (!empresa || t.empresa === empresa));
  const contar = (c) => noPeriodo.filter((x) => x.est.codigo === c).length;
  const filtrados = noPeriodo.filter(({ d, t, est }) =>
    (tipo === "todos" || d.tipo === tipo)
    && (!porTratar || (porTratar === "enc" ? d.tipo === "enc" && est.codigo !== "respondida" : est.codigo === porTratar))
    && (!termo || t.nome.toLowerCase().includes(termo) || d.id.toLowerCase().includes(termo)));
  const paginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA));
  const p = Math.min(pagina, paginas - 1);
  const visiveis = filtrados.slice(p * POR_PAGINA, (p + 1) * POR_PAGINA);
  const empresas = [...new Set(trabalhadores.map((t) => t.empresa))].sort();
  const reset = (set) => (v) => { set(v?.target ? v.target.value : v); setPagina(0); };

  const nAAL = documentos.filter((d) => d.tipo === "aal").length;
  const nENC = documentos.length - nAAL;
  const encAbertos = noPeriodo.filter((x) => x.d.tipo === "enc" && x.est.codigo !== "respondida").length;
  const atalhos = [["porSubmeter", "amarelo", `Por submeter à homologação (${contar("porSubmeter")})`],
    ["submetido", "azul", `Submetidos, à espera (${contar("submetido")})`],
    ["enc", "amarelo", `Encaminhamentos sem resposta (${encAbertos})`]];

  const exportar = () => {
    const csv = ["N.º;Tipo;Trabalhador;Empresa;Data;Médico;OMA;Estado",
      ...filtrados.map(({ d, t, est }) => [d.id, d.tipo === "aal" ? "AAL" : "Encaminhamento", t.nome, t.empresa, dataCurta(d.data), d.medico, d.oma, est.texto].join(";"))].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv" }));
    a.download = "documentos.csv";
    a.click();
  };

  return (
    <div className="pagina">
      <div className="cabecalho">
        <div className="titulo">
          <span className="sobretitulo">{nAAL} atestados · {nENC} fichas de encaminhamento</span>
          <h1>Documentos</h1>
        </div>
        <button type="button" className="botao" onClick={exportar}>Exportar lista (CSV)</button>
      </div>

      <div className="filtros">
        <Campo rotulo="Pesquisar" className="largo"><input type="search" placeholder="Nome ou n.º do documento" value={q} onChange={reset(setQ)} /></Campo>
        <Campo rotulo="Empresa">
          <select value={empresa} onChange={reset(setEmpresa)}><option value="">Todas</option>{empresas.map((e) => <option key={e}>{e}</option>)}</select>
        </Campo>
        <Campo rotulo="Período">
          <select value={periodo} onChange={reset(setPeriodo)}>{PERIODOS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
        </Campo>
        <Segmentado rotulo="Tipo" valor={tipo} onChange={reset(setTipo)} opcoes={[["todos", "Todos"], ["aal", "Atestados"], ["enc", "Encaminhamentos"]]} />
      </div>
      <div className="chips" style={{ alignItems: "center", marginBottom: 16 }}>
        <span className="rotulo">Por tratar:</span>
        {atalhos.map(([c, cor, txt]) => (
          <button key={c} type="button" className={"etiqueta " + cor} aria-pressed={porTratar === c}
            style={{ cursor: "pointer", border: `1.5px solid ${porTratar === c ? "currentColor" : "transparent"}` }}
            onClick={() => reset(setPorTratar)(porTratar === c ? "" : c)}>
            {txt}
          </button>
        ))}
      </div>

      <section className="cartao sem-padding">
        <div className="tabela-rolar">
          <table className="tabela">
            <thead><tr><th>N.º</th><th>Tipo</th><th>Trabalhador</th><th>Data</th><th>Médico</th><th>Estado</th><th /></tr></thead>
            <tbody>
              {visiveis.map(({ d, t, est }) => (
                <tr key={d.id} className="clicavel" onClick={() => router.push(`/documentos/${d.id}`)}>
                  <td className="forte" style={{ whiteSpace: "nowrap" }}>{d.id}</td>
                  <td>{d.tipo === "aal" ? "Atestado (AAL)" : "Ficha de encaminhamento"}</td>
                  <td><span className="forte">{t.nome}</span><small>{t.empresa}</small></td>
                  <td>{dataCurta(d.data)}</td>
                  <td>{d.medico}<small>OMA {d.oma}</small></td>
                  <td><Etiqueta cor={est.cor}>{d.tipo === "enc" && est.codigo === "semResposta" ? `Sem resposta · ${d.especialidades.length} esp.` : est.texto}</Etiqueta></td>
                  <td className="accao" onClick={(e) => e.stopPropagation()}>
                    {est.codigo === "porSubmeter" && <button type="button" className="botao pequeno" onClick={() => marcarAAL(d.id, "submetido")}>Marcar submetido</button>}
                    {est.codigo === "submetido" && <button type="button" className="botao pequeno" onClick={() => marcarAAL(d.id, "homologado")}>Marcar homologado</button>}
                    {d.tipo === "enc" && est.codigo !== "respondida" && <Link className="botao pequeno" href={`/trabalhadores/${t.id}?resposta=${d.id}`}>Registar resposta</Link>}
                    {(est.codigo === "homologado" || est.codigo === "respondida") && <Link className="botao pequeno" href={`/documentos/${d.id}`}>Reimprimir</Link>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {visiveis.length === 0 && <p className="vazio">Nenhum documento com estes filtros.</p>}
        </div>
        <div className="rodape-tabela">
          <span>{filtrados.length ? `${p * POR_PAGINA + 1}–${p * POR_PAGINA + visiveis.length} de ${filtrados.length}` : "0"}</span>
          <span className="espaco" />
          <button type="button" className="botao pequeno" disabled={p === 0} onClick={() => setPagina(p - 1)}>‹ Anterior</button>
          <span>Página {p + 1} de {paginas}</span>
          <button type="button" className="botao pequeno" disabled={p >= paginas - 1} onClick={() => setPagina(p + 1)}>Seguinte ›</button>
        </div>
      </section>
    </div>
  );
}
