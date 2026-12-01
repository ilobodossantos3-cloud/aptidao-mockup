"use client";
// Ficha do trabalhador: estado actual, histórico de exames, encaminhamentos e dados
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { NOMES_MODALIDADE, calcularIdade, hoje, lerData, paraInput } from "@/lib/regras";
import { dataCurta, estadoEncaminhamento, rascunhoDe, relativo, situacao } from "@/lib/dados";
import { guardarTrabalhador, registarResposta, useArmazem } from "@/lib/armazem";
import { Campo, Contador, Etiqueta, EtiquetaSituacao, Modal, Nota, Segmentado } from "@/components/ui";
import { FormTrabalhador, NOMES_PARECER, capital } from "@/components/ListaTrabalhadores";

const SECTORES = { industrial: "Industrial", comercio: "Comércio e serviços", outro: "Outro" };

export default function FichaTrabalhador({ id, respostaId }) {
  const { trabalhadores, exames, documentos } = useArmazem();
  const router = useRouter();
  const [editar, setEditar] = useState(null);
  const [resposta, setResposta] = useState(respostaId ?? null);
  const t = trabalhadores.find((x) => x.id === id);

  if (!t) {
    return (
      <div className="pagina">
        <div className="cabecalho"><div className="titulo"><h1>Trabalhador não encontrado</h1></div></div>
        <Link href="/trabalhadores">← Voltar a Trabalhadores</Link>
      </div>
    );
  }

  const s = situacao(t.id, exames, hoje());
  const rascunho = rascunhoDe(t.id, exames);
  const idade = calcularIdade(lerData(t.nascimento));
  const historico = exames.filter((e) => e.trabalhadorId === t.id).sort((a, b) => b.data.localeCompare(a.data));
  const docs = documentos.filter((d) => d.trabalhadorId === t.id);
  const encs = docs.filter((d) => d.tipo === "enc").sort((a, b) => b.data.localeCompare(a.data)).map((d) => ({ d, est: estadoEncaminhamento(d) }));
  const encAberto = encs.find((x) => x.est.codigo !== "respondida");
  const periodicidade = s.exame ? (t.riscos.length || t.doencaCronica || idade < 18 || idade > 45 ? "Anual" : "2 em 2 anos") : "—";
  const docResposta = resposta && docs.find((d) => d.id === resposta);

  return (
    <div className="pagina">
      <div className="cabecalho">
        <div className="titulo">
          <span className="sobretitulo"><Link href="/trabalhadores">Trabalhadores</Link>  /  N.º {t.numEmpregado || "—"}</span>
          <h1>{t.nome}</h1>
          <span className="subtitulo">{t.empresa} · {t.funcao}{idade !== null && ` · ${idade} anos`}</span>
        </div>
        <button type="button" className="botao" onClick={() => setEditar({ ...t })}>Editar dados</button>
        {rascunho
          ? <Link className="botao primario" href={`/verificacao?exame=${rascunho.id}`}>Continuar verificação</Link>
          : <Link className="botao primario" href={`/verificacao?trabalhador=${t.id}`}>Nova verificação</Link>}
      </div>

      <div className="colunas">
        <div className="coluna" style={{ gap: 24 }}>
          <section className="cartao">
            <div className="cartao-topo"><h2>Estado actual</h2><span className="espaco" /><EtiquetaSituacao s={s} /></div>
            <div className="factos">
              <div className="facto"><span>Último parecer</span><b>{s.exame ? NOMES_PARECER[s.exame.estado] : "—"}</b></div>
              <div className="facto"><span>AAL válido até</span><b>{dataCurta(s.validade)}{s.dias !== null && <small className="subtitulo" style={{ fontWeight: 400 }}> · {relativo(s.dias)}</small>}</b></div>
              <div className="facto"><span>Periodicidade</span><b>{periodicidade}</b></div>
              <div className="facto"><span>Último exame</span><b>{s.exame ? `${dataCurta(s.exame.data)} · ${capital(NOMES_MODALIDADE[s.exame.form.modalidade])}` : "—"}</b></div>
            </div>
            {rascunho && <Nota tipo="bloqueio">Verificação {NOMES_MODALIDADE[rascunho.form.modalidade].toLowerCase()} por concluir, guardada a {dataCurta(rascunho.data)}.</Nota>}
            {s.codigo === "reavaliar" && encAberto && (
              <div className="nota laranja">
                <span>Em reavaliação: encaminhado a {dataCurta(encAberto.d.data)} para {encAberto.d.especialidades.length} especialidade(s), {encAberto.est.texto.toLowerCase()}.</span>
                <button type="button" className="ligacao" onClick={() => setResposta(encAberto.d.id)}>Registar resposta</button>
              </div>
            )}
            {s.codigo === "reavaliar" && !encAberto && <Nota tipo="verde">Resposta do encaminhamento completa: pronto para nova verificação.</Nota>}
            {s.codigo === "vencido" && <Nota tipo="laranja">AAL vencido {relativo(s.dias)}. O trabalhador não deve operar sem nova verificação.</Nota>}
          </section>

          <section className="cartao sem-padding">
            <div className="cartao-topo"><h2>Histórico de exames</h2><Contador>{historico.length}</Contador></div>
            <div className="tabela-rolar">
              <table className="tabela">
                <thead><tr><th>Data</th><th>Modalidade</th><th>Parecer</th><th>Médico</th><th>Documentos</th></tr></thead>
                <tbody>
                  {historico.map((e) => (
                    <tr key={e.id}>
                      <td>{dataCurta(e.data)}</td>
                      <td>{capital(NOMES_MODALIDADE[e.form.modalidade])}<small>{detalhe(e.form)}</small></td>
                      <td>{e.estado === "pendente" ? <Etiqueta>Por concluir</Etiqueta> : <span className={e.estado === "apto" ? "" : "forte"}>{NOMES_PARECER[e.estado]}</span>}</td>
                      <td>{e.form.medico || "—"}<small>{e.form.oma && `OMA ${e.form.oma}`}</small></td>
                      <td>
                        {e.estado === "pendente"
                          ? <Link href={`/verificacao?exame=${e.id}`}>Continuar →</Link>
                          : docs.filter((d) => d.exameId === e.id).map((d) => <Link key={d.id} href={`/documentos/${d.id}`} style={{ display: "block" }}>{d.id}</Link>)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {historico.length === 0 && <p className="vazio">Sem exames registados.</p>}
            </div>
          </section>

          <section className="cartao">
            <div className="cartao-topo"><h2>Encaminhamentos</h2><Contador>{encs.length}</Contador></div>
            <div className="lista">
              {encs.length === 0 && <p className="vazio">Sem encaminhamentos.</p>}
              {encs.map(({ d, est }) => (
                <div key={d.id}>
                  <span style={{ width: 96 }}>{dataCurta(d.data)}</span>
                  <span className="texto">
                    <span className="chips">{[...d.especialidades, ...d.outras.filter(Boolean)].map((e) => (
                      <span key={e} className="chip estatico">{d.observadas.includes(e) && "✓ "}{e}</span>
                    ))}</span>
                    {d.resposta?.conclusao && <small>{d.resposta.conclusao}</small>}
                  </span>
                  <Etiqueta cor={est.cor}>{est.texto}</Etiqueta>
                  {est.codigo !== "respondida" && <button type="button" className="botao pequeno" onClick={() => setResposta(d.id)}>Registar resposta</button>}
                  <Link href={`/documentos/${d.id}`}>{d.id}</Link>
                </div>
              ))}
            </div>
          </section>
        </div>

        <section className="cartao">
          <div className="cartao-topo"><h2>Dados</h2></div>
          <dl className="dados">
            <dt>N.º de empregado</dt><dd>{t.numEmpregado || "—"}</dd>
            <dt>Data de nascimento</dt><dd>{dataCurta(t.nascimento)}{idade !== null && ` · ${idade} anos`}</dd>
            <dt>Empresa</dt><dd>{t.empresa}</dd>
            <dt>Função</dt><dd>{t.funcao}</dd>
            <dt>Sector</dt><dd>{SECTORES[t.sector]}</dd>
            <dt>Doença crónica</dt><dd>{t.doencaCronica ? "Sim" : "Não"}</dd>
          </dl>
          <div className="grupo">
            <span className="rotulo">Riscos elevados ({t.riscos.length})</span>
            {t.riscos.length === 0 && <span className="subtitulo">Nenhum</span>}
            {t.riscos.map((r) => <div key={r} className="nota aviso"><span>{r}</span></div>)}
          </div>
        </section>
      </div>

      {editar && (
        <Modal titulo="Editar dados" sub={t.nome} onFechar={() => setEditar(null)} accoes={<>
          <button type="button" className="botao" onClick={() => setEditar(null)}>Cancelar</button>
          <button type="button" className="botao primario" onClick={() => { guardarTrabalhador(editar, t.id); setEditar(null); }}>Guardar</button>
        </>}>
          <FormTrabalhador valor={editar} onChange={setEditar} empresas={[...new Set(trabalhadores.map((x) => x.empresa))]} />
        </Modal>
      )}

      {docResposta && (
        <RegistarResposta doc={docResposta} t={t} onFechar={() => { setResposta(null); router.replace(`/trabalhadores/${t.id}`); }} />
      )}
    </div>
  );
}

function detalhe(f) {
  if (f.modalidade === "retorno" && f.diasAusencia) return `${f.diasAusencia} dias de ausência`;
  if (f.modalidade === "admissao" && f.dataInicio) return `Início a ${dataCurta(f.dataInicio)}`;
  return "";
}

function RegistarResposta({ doc, t, onFechar }) {
  const todas = [...doc.especialidades, ...doc.outras.filter(Boolean)];
  const [observadas, setObservadas] = useState(doc.observadas);
  const [data, setData] = useState(doc.resposta?.data ?? paraInput(hoje()));
  const [conclusao, setConclusao] = useState(doc.resposta?.conclusao ?? "");
  const [anexos, setAnexos] = useState(doc.resposta?.anexos ?? []);
  const faltam = todas.filter((e) => !observadas.includes(e));
  const marcar = (e) => (v) => setObservadas((o) => (v === "sim" ? [...o.filter((x) => x !== e), e] : o.filter((x) => x !== e)));

  const guardar = () => {
    registarResposta(doc.id, { observadas, data, conclusao, anexos });
    onFechar();
  };

  return (
    <Modal titulo="Registar resposta" sub={`${doc.id} · ${t.nome} · enviado a ${dataCurta(doc.data)}`} onFechar={onFechar} accoes={<>
      <button type="button" className="botao" onClick={onFechar}>Cancelar</button>
      <button type="button" className="botao primario" onClick={guardar}>Guardar resposta</button>
    </>}>
      <div className="modal-corpo">
        <div className="grupo">
          <span className="rotulo">Especialidades</span>
          <div className="cartao sem-padding lista" style={{ padding: "0 12px" }}>
            {todas.map((e) => (
              <div key={e}>
                <span className="texto">{e}</span>
                <Segmentado rotulo={e} valor={observadas.includes(e) ? "sim" : "nao"} onChange={marcar(e)} opcoes={[["nao", "Por observar"], ["sim", "Observado"]]} />
              </div>
            ))}
          </div>
        </div>
        <Campo rotulo="Data da resposta"><input type="date" value={data} onChange={(e) => setData(e.target.value)} style={{ width: 200 }} /></Campo>
        <Campo rotulo="Conclusão dos especialistas"><textarea value={conclusao} onChange={(e) => setConclusao(e.target.value)} /></Campo>
        <div className="chips" style={{ alignItems: "center" }}>
          {anexos.map((a) => <span key={a} className="chip estatico">📎 {a}</span>)}
          <label className="botao pequeno">
            Anexar relatório
            <input type="file" hidden multiple onChange={(e) => setAnexos((x) => [...x, ...[...e.target.files].map((f) => f.name)])} />
          </label>
        </div>
        <Nota tipo={faltam.length ? "" : "verde"}>
          {faltam.length
            ? `Falta ${faltam.join(", ")}. Com todas observadas, o trabalhador fica pronto para nova verificação.`
            : "Todas observadas: o trabalhador fica pronto para nova verificação."}
        </Nota>
      </div>
    </Modal>
  );
}
