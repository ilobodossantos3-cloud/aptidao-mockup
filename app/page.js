// Página principal. É um componente de servidor: só lê ?exemplo=N do endereço
// e passa ao formulário (que corre no browser, em components/Verificador.js).
import Verificador from "@/components/Verificador";

export default async function Pagina({ searchParams }) {
  const { exemplo } = await searchParams;
  const n = Number(exemplo);
  const exemploInicial = [1, 2, 3].includes(n) ? n : null;

  return (
    <main>
      <header>
        <h1>Verificação de Aptidão Laboral</h1>
        <p>Mockup de triagem baseado no Decreto Presidencial n.º 179/24 (SHST - Angola)</p>
        <p className="aviso">
          ⚠ Isto é só um mockup de apoio/triagem. <b>Não substitui</b> a avaliação presencial do
          Médico do Trabalho.
        </p>
      </header>

      {/* key: se o exemplo do endereço mudar, o formulário recomeça */}
      <Verificador key={exemploInicial ?? 0} exemploInicial={exemploInicial} />

      <footer>Mockup simples - os dados não são guardados em lado nenhum.</footer>
    </main>
  );
}
