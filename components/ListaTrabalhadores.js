"use client";
// Registo de trabalhadores: pesquisa, filtros, validade do AAL, novo trabalhador e importação
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { NOMES_MODALIDADE, RISCOS_ELEVADOS, hoje } from "@/lib/regras";
import { dataCurta, lerCSV, rascunhoDe, situacao } from "@/lib/dados";
import { guardarTrabalhador, importarTrabalhadores, useArmazem } from "@/lib/armazem";
import { Campo, EtiquetaSituacao, Modal, Nota, Segmentado } from "@/components/ui";

const POR_PAGINA = 10;
const NOMES_PARECER = { apto: "Apto", restricoes: "Apto com restrições", inapto: "Inapto", reavaliar: "Inapto até nova avaliação" };
const NOVO = { nome: "", nascimento: "", numEmpregado: "", empresa: "", funcao: "", sector: "industrial", riscos: [], doencaCronica: false };

export default function ListaTrabalhadores() {
  const { trabalhadores, exames } = useArmazem();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [empresa, setEmpresa] = useState("");
  const [funcao, setFuncao] = useState("");
  const [validade, setValidade] = useState("todos");
  const [pagina, setPagina] = useState(0);
  const [novo, setNovo] = useState(null);
  const [importado, setImportado] = useState(null);
  const ficheiro = useRef(null);
  const h = hoje();

  const termo = q.trim().toLowerCase();
  const base = trabalhadores
    .filter((t) => (!termo || t.nome.toLowerCase().includes(termo) || t.numEmpregado.includes(termo))
      && (!empresa || t.empresa === empresa) && (!funcao || t.funcao === funcao))
    .map((t) => ({ t, s: situacao(t.id, exames, h), rascunho: rascunhoDe(t.id, exames) }))
    .sort((a, b) => a.t.nome.localeCompare(b.t.nome));
  const grupo = (x) => (x.s.codigo === "reavaliar" || x.s.codigo === "inapto" ? "semAAL" : x.s.codigo);
  const contar = (c) => base.filter((x) => grupo(x) === c).length;
  const filtrados = validade === "todos" ? base : base.filter((x) => grupo(x) === validade);
  const paginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA));
  const p = Math.min(pagina, paginas - 1);
  const visiveis = filtrados.slice(p * POR_PAGINA, (p + 1) * POR_PAGINA);

  const empresas = [...new Set(trabalhadores.map((t) => t.empresa))].sort();
  const funcoes = [...new Set(trabalhadores.filter((t) => !empresa || t.empresa === empresa).map((t) => t.funcao))].sort();
  const filtro = (set) => (e) => { set(e.target.value); setPagina(0); };

  const importar = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const lista = lerCSV(await f.text());
    setImportado(lista.length ? importarTrabalhadores(lista) : { erro: true });
    e.target.value = "";
  };

  const gravarNovo = () => {
    const id = guardarTrabalhador(novo);
    setNovo(null);
    router.push(`/trabalhadores/${id}`);
  };
  const novoCompleto = novo && novo.nome.trim() && novo.nascimento && novo.empresa.trim() && novo.funcao.trim();

  return (
    <div className="pagina">
      <div className="cabecalho">
        <div className="titulo">
          <span className="sobretitulo">{trabalhadores.length} trabalhadores · {empresas.length} empresas</span>
          <h1>Trabalhadores</h1>
        </div>
        <input ref={ficheiro} type="file" accept=".csv,text/csv" hidden onChange={importar} />
        <button type="button" className="botao" onClick={() => ficheiro.current.click()}>Importar lista (CSV)</button>
        <button type="button" className="botao primario" onClick={() => setNovo(NOVO)}>Novo trabalhador</button>
      </div>

      {importado && (
        <div style={{ marginBottom: 16 }}>
          {importado.erro
            ? <Nota tipo="aviso">O ficheiro não tem linhas válidas. Colunas: Nome; Data de nascimento; N.º; Empresa; Função.</Nota>
            : <Nota tipo="verde">Importados: {importado.novos} novos, {importado.actualizados} actualizados (mesmo n.º e empresa).</Nota>}
        </div>
      )}

      <div className="filtros">
        <Campo rotulo="Pesquisar" className="largo">
          <input type="search" placeholder="Nome ou n.º de empregado" value={q} onChange={filtro(setQ)} />
        </Campo>
        <Campo rotulo="Empresa">
          <select value={empresa} onChange={(e) => { setEmpresa(e.target.value); setFuncao(""); setPagina(0); }}>
            <option value="">Todas</option>{empresas.map((e) => <option key={e}>{e}</option>)}
          </select>
        </Campo>
        <Campo rotulo="Função">
          <select value={funcao} onChange={filtro(setFuncao)}>
            <option value="">Todas</option>{funcoes.map((f) => <option key={f}>{f}</option>)}
          </select>
        </Campo>
        <Segmentado rotulo="Validade" valor={validade} onChange={(v) => { setValidade(v); setPagina(0); }} opcoes={[
          ["todos", `Todos (${base.length})`], ["valido", `Válido (${contar("valido")})`], ["aVencer", `A vencer (${contar("aVencer")})`],
          ["vencido", `Vencido (${contar("vencido")})`], ["semAAL", `Sem AAL válido (${contar("semAAL")})`],
        ]} />
      </div>

      <section className="cartao sem-padding">
        <div className="tabela-rolar">
          <table className="tabela">
            <thead>
              <tr><th>Trabalhador</th><th>Empresa</th><th>Função</th><th>Último exame</th><th>Parecer</th><th>Válido até</th><th>Validade</th></tr>
            </thead>
            <tbody>
              {visiveis.map(({ t, s, rascunho }) => (
                <tr key={t.id} className="clicavel" onClick={() => router.push(`/trabalhadores/${t.id}`)}>
                  <td><span className="forte">{t.nome}</span><small>N.º {t.numEmpregado || "—"}</small></td>
                  <td>{t.empresa}</td>
                  <td>{t.funcao}</td>
                  <td>
                    {s.exame ? dataCurta(s.exame.data) : "—"}
                    <small>{rascunho ? `${capital(NOMES_MODALIDADE[rascunho.form.modalidade])} por concluir` : s.exame ? capital(NOMES_MODALIDADE[s.exame.form.modalidade]) : "Sem exames"}</small>
                  </td>
                  <td>{s.exame ? NOMES_PARECER[s.exame.estado] : "—"}</td>
                  <td>{dataCurta(s.validade)}</td>
                  <td><EtiquetaSituacao s={s.codigo === "semAAL" && rascunho ? { codigo: "semAAL", texto: "Por concluir" } : s} /></td>
                </tr>
              ))}
            </tbody>
          </table>
          {visiveis.length === 0 && <p className="vazio">Nenhum trabalhador com estes filtros.</p>}
        </div>
        <div className="rodape-tabela">
          <span>{filtrados.length ? `${p * POR_PAGINA + 1}–${p * POR_PAGINA + visiveis.length} de ${filtrados.length}` : "0"}</span>
          <span className="espaco" />
          <button type="button" className="botao pequeno" disabled={p === 0} onClick={() => setPagina(p - 1)}>‹ Anterior</button>
          <span>Página {p + 1} de {paginas}</span>
          <button type="button" className="botao pequeno" disabled={p >= paginas - 1} onClick={() => setPagina(p + 1)}>Seguinte ›</button>
        </div>
      </section>

      {novo && (
        <Modal titulo="Novo trabalhador" onFechar={() => setNovo(null)} accoes={<>
          <button type="button" className="botao" onClick={() => setNovo(null)}>Cancelar</button>
          <button type="button" className="botao primario" disabled={!novoCompleto} onClick={gravarNovo}>Guardar</button>
        </>}>
          <FormTrabalhador valor={novo} onChange={setNovo} empresas={empresas} />
        </Modal>
      )}
    </div>
  );
}

const capital = (s) => s.replace(/^de /, "").replace(/^./, (c) => c.toUpperCase());

// Também usado na ficha do trabalhador (editar dados)
export function FormTrabalhador({ valor, onChange, empresas }) {
  const mudar = (c) => (e) => onChange({ ...valor, [c]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  const alternar = (r) => onChange({ ...valor, riscos: valor.riscos.includes(r) ? valor.riscos.filter((x) => x !== r) : [...valor.riscos, r] });
  return (
    <div className="modal-corpo">
      <div className="linha l-2-1">
        <Campo rotulo="Nome"><input type="text" value={valor.nome} onChange={mudar("nome")} autoFocus /></Campo>
        <Campo rotulo="N.º de empregado"><input type="text" value={valor.numEmpregado} onChange={mudar("numEmpregado")} /></Campo>
      </div>
      <div className="linha l-2-1">
        <Campo rotulo="Empresa">
          <input type="text" value={valor.empresa} onChange={mudar("empresa")} list="empresas-novo" />
          <datalist id="empresas-novo">{empresas.map((e) => <option key={e} value={e} />)}</datalist>
        </Campo>
        <Campo rotulo="Data de nascimento"><input type="date" value={valor.nascimento} onChange={mudar("nascimento")} /></Campo>
      </div>
      <div className="linha l-2-1">
        <Campo rotulo="Função"><input type="text" value={valor.funcao} onChange={mudar("funcao")} /></Campo>
        <Campo rotulo="Sector">
          <select value={valor.sector} onChange={mudar("sector")}>
            <option value="industrial">Industrial</option><option value="comercio">Comércio e serviços</option><option value="outro">Outro</option>
          </select>
        </Campo>
      </div>
      <details>
        <summary className="rotulo" style={{ cursor: "pointer" }}>Riscos elevados da função ({valor.riscos.length}) · Quadro 4, Anexo I</summary>
        <div className="grelha" style={{ marginTop: 8 }}>
          {RISCOS_ELEVADOS.map((r) => (
            <label key={r} className="caixa"><input type="checkbox" checked={valor.riscos.includes(r)} onChange={() => alternar(r)} /> {r}</label>
          ))}
          <label className="caixa"><input type="checkbox" checked={valor.doencaCronica} onChange={mudar("doencaCronica")} /> Portador de doença crónica</label>
        </div>
      </details>
    </div>
  );
}

export { NOMES_PARECER, capital };
