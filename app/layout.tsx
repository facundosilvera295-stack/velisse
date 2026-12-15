import "./style.css";
export const metadata = {
  title: "VÉLISSE · Moda femenina",
  description: "Descubrí vestidos, abrigos y sastrería femenina en Paraguay.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-PY">
      <body>{children}</body>
    </html>
  );
}
