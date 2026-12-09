# La Casa de la Empanada

Landing de una casa de empanadas argentinas. El sitio usa Next.js App Router; el punto de entrada de Vite reutiliza los mismos componentes para la vista previa de Make.

- `pnpm dev:site`: desarrollo en Next.js.
- `pnpm build:site` y `pnpm start:site`: compilación y ejecución del sitio Next.js.
- `pnpm verify`: comprueba tipos y compila ambos puntos de entrada.

## Antes de publicar

Completá `src/data/restaurant.ts` con la dirección, el horario, el teléfono, el perfil de Instagram y el número comercial de WhatsApp (formato internacional, solo dígitos). Actualizá el menú y sus precios, y cambiá `referencePrices` a `false` si los precios publicados son definitivos. Con una dirección configurada, el mapa apunta al local y aparece el enlace de indicaciones.

La selección vive en la sesión de página. No hay cuentas, pagos, ni pedidos almacenados; el usuario revisa y envía el mensaje en WhatsApp. Sin un número comercial, WhatsApp abre el selector de destinatario. La portada, el catálogo y las escenas de la bandeja, el horno y la mesa usan las fotos aportadas. El catálogo comparte una foto por cocción, sin atribuirla a un relleno específico. No se usan testimonios de ejemplo.

## Experiencia 3D

La primera pantalla es un recorrido 3D continuo con el scroll (Three.js + React Three Fiber + GSAP ScrollTrigger): la empanada protagonista sobre la foto de cardones del norte, viaje por el paisaje, primer plano con empanada abierta, ingredientes flotantes, preparación artesanal y presentación de variedades. El canvas es único, se carga diferido (con la foto como fallback) y se pausa fuera de pantalla. Con `prefers-reduced-motion` se muestra una versión estática equivalente. Las líneas de cerros, cardones, río y camino se dibujan a medida que se scrollea.

El logotipo es una empanada mordida; el mismo isotipo se usa como favicon (`public/logo-mordida.svg`).

## Deploy en GitHub Pages

El sitio se publica desde la rama `gh-pages` (build de Vite):

```powershell
$env:BASE_PATH = '/La-casa-de-la-emapanda/'
npm run build   # genera dist/ con rutas bajo ese subpath
```

Para actualizar: build nuevo, copiar el contenido de `dist/` a la rama `gh-pages` y pushear esa rama. Verificar la URL publicada antes de dar el deploy por hecho.
