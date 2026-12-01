import Verificador from "@/components/Verificador";

export const metadata = { title: "Verificação · Aptidão Laboral" };

// ?exame=… continua um rascunho; ?trabalhador=… começa com os dados dele; ?exemplo=1|2|3 carrega um exemplo
export default async function Pagina({ searchParams }) {
  const { exame, trabalhador, exemplo } = await searchParams;
  const n = Number(exemplo);
  const exemploN = [1, 2, 3].includes(n) ? n : null;
  return <Verificador key={[exame, trabalhador, exemploN].join("|")} exameId={exame} trabalhadorId={trabalhador} exemploN={exemploN} />;
}
