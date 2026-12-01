import FichaTrabalhador from "@/components/FichaTrabalhador";

// ?resposta=ENC-… abre logo o "Registar resposta" desse encaminhamento
export default async function Pagina({ params, searchParams }) {
  const { id } = await params;
  const { resposta } = await searchParams;
  return <FichaTrabalhador key={id + (resposta ?? "")} id={id} respostaId={resposta} />;
}
