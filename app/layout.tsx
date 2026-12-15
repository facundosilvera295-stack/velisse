import "./style.css";
import { introScript } from "./intro.mjs";
export const metadata = {
  title: "VÉLISSE · Moda femenina",
  description: "Descubrí vestidos, abrigos y sastrería femenina en Paraguay.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-PY" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: introScript() }} />
      </head>
      <body>
        <div className="intro" aria-hidden="true">
          <b>VÉLISSE</b>
        </div>
        {children}
      </body>
    </html>
  );
}
