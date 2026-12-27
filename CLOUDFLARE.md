# Athlew — Workers Static Assets

El proyecto sirve archivos HTML, CSS, JavaScript e imágenes. Los archivos publicables se enumeran en `scripts/public-assets.json`. El build copia y verifica únicamente esa lista en `dist/`; al incorporar recursos visuales nuevos, añade también su ruta al manifiesto.

## Validación local

Con Node.js 24 y npm instalados:

```sh
npm ci --ignore-scripts
npm run dry-run
```

El comando valida la preparación de recursos y realiza una simulación de despliegue con `cf`. La prueba de navegador se puede ejecutar con Firefox instalado:

```sh
node scripts/browser-smoke.mjs
```

## Workers Builds

Una vez aprobada la publicación y conectado el repositorio en Cloudflare, configurar los campos siguientes:

| Campo | Valor |
| --- | --- |
| Nombre del Worker | `athlew-web` |
| Directorio raíz | `/` |
| Rama de producción definitiva | `main` (tras aprobar e integrar la migración) |
| Variable de build `SKIP_DEPENDENCY_INSTALL` | `1` |
| Build command | `npm ci --ignore-scripts && npm run check` |
| Deploy command | `npm exec -- cf deploy ./dist` |
| Preview command | `npm exec -- cf previews deploy ./dist` |
| Preview builds | Opcional, tras aprobar vistas previas accesibles por URL |

La versión de Node se especifica en `.node-version`. Workers Builds utiliza su propio token de despliegue, administrado en Cloudflare. La aplicación no necesita secretos, bases de datos ni funciones de servidor. Mantener el plan Workers Free.

Documentación oficial: [configuración de Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/), [CLI para recursos estáticos](https://developers.cloudflare.com/cf/projects/#deploy-a-static-assets-directory) y [límites de Static Assets](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/).
