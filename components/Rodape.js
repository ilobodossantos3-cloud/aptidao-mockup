"use client";
// Rodapé: lembra que é um mockup e permite voltar aos dados de exemplo
import { reporDadosDeExemplo } from "@/lib/armazem";

export default function Rodape() {
  const repor = () => {
    if (confirm("Apagar tudo o que foi registado neste browser e voltar aos dados de exemplo?")) reporDadosDeExemplo();
  };
  return (
    <footer className="rodape-app">
      Mockup: os dados ficam só neste browser. <button type="button" onClick={repor}>Repor dados de exemplo</button>
    </footer>
  );
}
