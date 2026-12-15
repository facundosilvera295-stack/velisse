# VÉLISSE

Boutique de demostración en español de Paraguay. El archivo Velisse.html se puede abrir directamente en Chrome. La interfaz en Next.js incluye también las rutas de servidor y administración. El HTML funciona sin servidor, no envía pedidos y usa almacenamiento local para la bolsa y favoritos. Cupón de prueba VELISSE10.

## Ejecutar en Windows
Usá Node 22 o 24. Abrí PowerShell en la carpeta descomprimida.

```powershell
npm.cmd ci
npm.cmd run dev
```

Abrí http://localhost:3000. Para probar producción cerrá el servidor con Ctrl+C y ejecutá lo siguiente.

```powershell
npm.cmd test
npm.cmd run build
npm.cmd start
```

El HTML incluye la vista previa de la tienda. La administración se abre desde la ruta /admin de Next.js y requiere acceso autorizado en Supabase.

## Supabase

El esquema velisse ya se creó en motrox_garage. No vuelvas a ejecutar la migración allí. En una base nueva de Supabase se aplica el archivo supabase/migrations/001_velisse.sql completo en una sola transacción. No requiere exponer el esquema en la API. La conexión SQL es exclusiva del servidor. Las consultas usan nombres calificados o un search_path local de transacción. Las tablas tienen RLS y el acceso directo de clientes está denegado.

La separación es lógica. Servidor, límites, copias, propietarios y servicio de autenticación pertenecen al mismo proyecto. No se configuraron usuarios, roles globales, políticas de Storage ni claves en el proyecto compartido. No se deben reutilizar credenciales del sitio MOTORX.

1. Copiá .env.example como .env.local. En Supabase, Connect muestra la URL del proyecto y las opciones de conexión. Settings → API Keys muestra la clave publicable. Usá exclusivamente una conexión PostgreSQL de servidor con TLS restringida a velisse. Pedí al administrador una cuenta exclusiva con USAGE en velisse, acceso de lectura a admin_users, permisos de aplicación sobre las demás tablas de velisse y uso de sus secuencias. Debe tener políticas RLS específicas para esa cuenta de servidor. No uses el propietario global ni pongas DATABASE_URL en variables públicas. Este aprovisionamiento sigue pendiente.
2. Para habilitar /admin se necesita una identidad de Supabase Auth autorizada exclusivamente para la tienda. Un administrador de base puede agregar su UUID a velisse.admin_users. No asignes acceso por email. Si se requiere Auth independiente, usá un proyecto Auth separado para las dos variables NEXT_PUBLIC_SUPABASE. No hay registro público en la tienda.
3. Sin DATABASE_URL, la web usa los 61 ejemplos locales de app/data.ts. Configurar la conexión los retira automáticamente. El catálogo real arranca vacío. En Administración → Productos → Nuevo producto completá cada variante, usando una URL HTTPS por foto o varias separadas por comas. Se pueden usar enlaces públicos de un bucket dedicado de Supabase Storage. La carga directa desde el panel queda pendiente. Evitá cambiar el color o talle de una variante que tenga pedidos.
4. En Configuración, completá WhatsApp con el número comercial real +5959XXXXXXXX. La compra real queda deshabilitada sin número. Los pedidos se registran pendientes y la confirmación manual descuenta el inventario. La cancelación posterior devuelve unidades. El costo de envío se acuerda aparte. Antes de habilitar ventas, probá el ciclo con datos de prueba en un entorno aislado.
5. El catálogo de demostración combina fotografías ilustrativas de Unsplash e imágenes generadas para VÉLISSE. Fotos.txt identifica las fuentes. Cada prenda tiene una imagen distinta. Sus talles y colores de demostración comparten la imagen de la prenda. Los materiales, precios, talles y existencias son ficticios. Sustituí estas imágenes por fotos propias o con autorizaciones comprobadas antes del uso comercial.

## Repositorio y despliegue futuro

El proyecto está versionado localmente. Para un repositorio privado vacío, en GitHub elegí New repository, nombre velisse, Private y Create repository. Sin README inicial, el repositorio local se puede vincular con git remote add origin seguido del enlace. No hay despliegue configurado. Cuando decidas publicar, en Vercel elegí Add New → Project, importá el repositorio, elegí Next.js, configurá las cuatro variables y revisá el entorno antes de Deploy. SITE_URL debe llevar https y no terminar en barra.

## Alcance de pruebas

test.mjs ejecuta la migración en PostgreSQL local con PGlite y comprueba confirmación, cancelación, idempotencia y denegación anónima. No usa la base remota. Quedan pendientes las pruebas de Auth y pedidos reales, auditoría de permisos de la cuenta definitiva, Lighthouse, pruebas en dispositivos físicos, carga de fotos, edición avanzada de banners, guía interactiva de medidas y revisión completa de botones y animaciones. La vista previa usa un empaquetador independiente y el mismo componente de tienda.
