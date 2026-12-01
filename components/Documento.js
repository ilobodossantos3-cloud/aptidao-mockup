"use client";
// Um documento emitido: AAL (vias + homologação) ou Ficha de Encaminhamento (editar + imprimir)
import { useState } from "react";
import Link from "next/link";
import { ESPECIALIDADES } from "@/lib/regras";
import { dataCurta, estadoAAL, estadoEncaminhamento } from "@/lib/dados";
import { guardarEncaminhamento, marcarAAL, useArmazem } from "@/lib/armazem";
import { Atestado, FichaGMST, FichaSaude28 } from "@/components/Papeis";
import { Campo, Chips, Etiqueta, Nota, Segmentado } from "@/components/ui";
import Impressao from "@/components/Impressao";

export default function Documento({ id }) {
  const { documentos, trabalhadores, exames } = useArmazem();
  const doc = documentos.find((d) => d.id === id);
  if (!doc) {
    return (
      <div className="pagina">
        <div className="cabecalho"><div className="titulo"><h1>Documento não encontrado</h1></div></div>
        <Link href="/documentos">← Voltar a Documentos</Link>
      </div>
    );
  }
  const t = trabalhadores.find((x) => x.id === doc.trabalhadorId);
  const exame = exames.find((e) => e.id === doc.exameId);
  return doc.tipo === "aal"
    ? <VerAAL doc={doc} t={t} exame={exame} />
    : <EditarEncaminhamento key={doc.id} doc={doc} t={t} exame={exame} />;
}

function Migalhas({ t, doc }) {
  return (
    <span className="sobretitulo">
      <Link href={`/trabalhadores/${t.id}`}>{t.nome}</Link>  /  {doc.id} · {dataCurta(doc.data)}
    </span>
  );
}

function VerAAL({ doc, t, exame }) {
  const [via, setVia] = useState(1);
  const est = estadoAAL(doc);
  return (
    <div className="pagina">
      <div className="cabecalho">
        <div className="titulo">
          <Migalhas t={t} doc={doc} />
          <h1>Atestado de Aptidão Laboral</h1>
          <span><Etiqueta cor={est.cor}>{est.texto}</Etiqueta></span>
        </div>
        {est.codigo === "porSubmeter" && <button type="button" className="botao" onClick={() => marcarAAL(doc.id, "submetido")}>Marcar submetido</button>}
        {est.codigo === "submetido" && <button type="button" className="botao" onClick={() => marcarAAL(doc.id, "homologado")}>Marcar homologado</button>}
        <button type="button" className="botao primario" onClick={() => window.print()}>Imprimir 2 vias</button>
      </div>

      <section className="cartao sem-padding" style={{ maxWidth: 920 }}>
        <div className="cartao-topo">
          <span className="rotulo">Via</span>
          <Segmentado rotulo="Via" valor={via} onChange={setVia} opcoes={[[1, "1.ª · RH"], [2, "2.ª · Trabalhador"]]} />
          <span className="espaco" />
          <span className="resumo">Art. 30.º: duplicado, 1.ª via para os RH e 2.ª via ao trabalhador (com protocolo)</span>
        </div>
        <div className="mesa"><Atestado t={t} exame={exame} via={via} /></div>
        <Impressao>{[1, 2].map((v) => <Atestado key={v} t={t} exame={exame} via={v} />)}</Impressao>
      </section>
    </div>
  );
}

function EditarEncaminhamento({ doc, t, exame }) {
  const [f, setF] = useState({
    queixas: doc.queixas, especialidades: doc.especialidades, outras: doc.outras.length ? doc.outras : [""],
    medico: doc.medico, oma: doc.oma, data: doc.data, modelo: doc.modelo,
  });
  const [guardado, setGuardado] = useState(false);
  const mudar = (c) => (e) => { setF({ ...f, [c]: e.target.value }); setGuardado(false); };
  const definir = (c) => (v) => { setF({ ...f, [c]: v }); setGuardado(false); };
  const alternar = (e) => definir("especialidades")(f.especialidades.includes(e) ? f.especialidades.filter((x) => x !== e) : [...f.especialidades, e]);
  const outra = (i) => (e) => definir("outras")(f.outras.map((o, j) => (j === i ? e.target.value : o)));
  const est = estadoEncaminhamento(doc);
  const vista = { ...doc, ...f, outras: f.outras.filter((o) => o.trim()) };
  const total = vista.especialidades.length + vista.outras.length;
  const papel = f.modelo === "gmst" ? <FichaGMST t={t} doc={vista} /> : <FichaSaude28 t={t} doc={vista} />;

  const guardar = () => {
    guardarEncaminhamento(doc.id, { ...f, outras: f.outras.map((o) => o.trim()).filter(Boolean) });
    setGuardado(true);
  };
  const guardarEImprimir = () => {
    guardar();
    setTimeout(() => window.print(), 0);
  };

  return (
    <div className="pagina">
      <div className="cabecalho">
        <div className="titulo">
          <Migalhas t={t} doc={doc} />
          <h1>Ficha de Encaminhamento</h1>
          <span><Etiqueta cor={est.cor}>{est.texto}</Etiqueta></span>
        </div>
        <Link className="botao" href={`/trabalhadores/${t.id}${est.codigo === "respondida" ? "" : `?resposta=${doc.id}`}`}>
          {est.codigo === "respondida" ? "Ver ficha do trabalhador" : "Registar resposta"}
        </Link>
        <button type="button" className="botao" onClick={guardar}>Guardar</button>
        <button type="button" className="botao primario" onClick={guardarEImprimir}>Guardar e imprimir</button>
      </div>

      <div className="colunas encaminhamento">
        <div className="coluna">
          {guardado && <Nota tipo="verde">Guardado.</Nota>}
          <section className="cartao">
            <div className="cartao-topo">
              <h2>Trabalhador</h2><span className="espaco" />
              <span className="resumo">Vem da ficha · <Link href={`/trabalhadores/${t.id}`}>Editar</Link></span>
            </div>
            <dl className="dados">
              <dt>Nome</dt><dd>{t.nome}</dd>
              <dt>Empresa</dt><dd>{t.empresa}</dd>
              <dt>Função</dt><dd>{t.funcao}</dd>
              <dt>Data de nascimento</dt><dd>{dataCurta(t.nascimento)}</dd>
            </dl>
          </section>
          <section className="cartao">
            <div className="cartao-topo"><h2>Queixas / sintomas</h2></div>
            <Campo rotulo="Apresentadas na avaliação"><textarea value={f.queixas} onChange={mudar("queixas")} /></Campo>
          </section>
          <section className="cartao">
            <div className="cartao-topo"><h2>Encaminhar para consulta de</h2><span className="espaco" /><span className="resumo">{total} seleccionada(s)</span></div>
            <Chips rotulo="Especialidades" opcoes={ESPECIALIDADES} valores={f.especialidades} onToggle={alternar} />
            {f.outras.map((o, i) => (
              <Campo key={i} rotulo={i === 0 ? "Outra especialidade" : `Outra especialidade (${i + 1})`}>
                <input type="text" value={o} onChange={outra(i)} />
              </Campo>
            ))}
            {f.outras.length < 3 && (
              <button type="button" className="ligacao" onClick={() => definir("outras")([...f.outras, ""])}>+ Adicionar outra</button>
            )}
          </section>
          <section className="cartao">
            <div className="cartao-topo"><h2>Médico e data</h2></div>
            <div className="linha l-3-2-1">
              <Campo rotulo="Médico(a)"><input type="text" value={f.medico} onChange={mudar("medico")} /></Campo>
              <Campo rotulo="N.º OMA"><input type="text" value={f.oma} onChange={mudar("oma")} /></Campo>
              <Campo rotulo="Data"><input type="date" value={f.data} onChange={mudar("data")} /></Campo>
            </div>
          </section>
          {exame && <span className="subtitulo">Criada na verificação de {dataCurta(exame.data)}.</span>}
        </div>

        <section className="cartao sem-padding fixo">
          <div className="cartao-topo">
            <span className="rotulo">Modelo</span>
            <Segmentado rotulo="Modelo" valor={f.modelo} onChange={definir("modelo")} opcoes={[["gmst", "GMST · meia folha, 2 vias"], ["saude28", "Saúde 28 · folha inteira"]]} />
          </div>
          <div style={{ padding: "0 20px 12px" }}>
            <Nota>
              {f.modelo === "gmst"
                ? "O modelo GMST não tem lista de especialidades: as escolhidas saem numa linha própria."
                : "O modelo Saúde 28 não tem campo de queixas: as queixas ficam só no registo."}
            </Nota>
          </div>
          <div className="mesa">{papel}</div>
          <Impressao>{papel}</Impressao>
          <div className="rodape-tabela">
            <span>{doc.id}</span><span className="espaco" />
            <button type="button" className="botao pequeno" onClick={() => window.print()}>Imprimir / guardar PDF</button>
          </div>
        </section>
      </div>
    </div>
  );
}
