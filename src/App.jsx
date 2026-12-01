// Página: cabeçalho, formulário (Verificador) e rodapé
import Verificador from "./components/Verificador.jsx";

// Atalho: ?exemplo=2 no endereço abre o exemplo 2 já preenchido e verificado
function lerExemploDoEndereco() {
  const n = Number(new URLSearchParams(window.location.search).get("exemplo"));
  return [1, 2, 3].includes(n) ? n : null;
}

export default function App() {
  return (
    <>
      <header className="topo">
        <div className="contentor">
          <h1>Verificação de Aptidão Laboral</h1>
          <p>Triagem baseada no Decreto Presidencial n.º 179/24 — Segurança, Higiene e Saúde no Trabalho (Angola)</p>
        </div>
      </header>

      <main className="contentor">
        <p className="aviso">
          <b>Mockup de apoio/triagem.</b> Não substitui a avaliação presencial do Médico do Trabalho.
        </p>
        <Verificador exemploInicial={lerExemploDoEndereco()} />
      </main>

      <footer className="contentor rodape">Mockup simples — os dados não são guardados em lado nenhum.</footer>
    </>
  );
}
