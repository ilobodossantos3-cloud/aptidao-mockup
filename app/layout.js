// Layout base: barra de navegação, conteúdo (desenhado no browser) e rodapé
import "./globals.css";
import Barra from "@/components/Barra";
import Rodape from "@/components/Rodape";
import SoNoBrowser from "@/components/SoNoBrowser";

export const metadata = {
  title: "Aptidão Laboral",
  description: "Registo e acompanhamento da aptidão laboral (Decreto Presidencial n.º 179/24, SHST - Angola)",
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt">
      <body>
        <Barra />
        <main><SoNoBrowser>{children}</SoNoBrowser></main>
        <Rodape />
      </body>
    </html>
  );
}
