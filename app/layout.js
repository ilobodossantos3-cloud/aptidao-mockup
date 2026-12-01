// Layout base: carrega o CSS e define a língua da página
import "./globals.css";

export const metadata = {
  title: "Mockup - Verificação de Aptidão Laboral (Angola)",
  description: "Triagem de aptidão laboral baseada no Decreto Presidencial n.º 179/24 (SHST - Angola)",
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt">
      <body>{children}</body>
    </html>
  );
}
