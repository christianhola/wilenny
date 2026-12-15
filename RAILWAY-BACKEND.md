# Wilenny backend en Railway — Pieza 11a

Qué deja listo esta pieza:

- `Dockerfile` (raíz de `wilenny/`): construye el servidor Twenty en
  monorepo. El servidor importa paquetes del monorepo al arrancar
  (`twenty-shared`, `twenty-emails`, `twenty-client-sdk`, `twenty-sdk`,
  `twenty-ui`), por eso la imagen conserva el árbol completo con
  `node_modules`.
- `railway.json`: usa ese Dockerfile, ejecuta las migraciones al
  arrancar (`setup-db` + `run-instance-commands`) y luego levanta el
  servidor en el puerto que Railway pasa en `PORT`.
- Nada se ha subido a Railway, Vercel ni Supabase. No se ha tocado el
  servidor MCP actual de Railway.

## Cómo va el despliegue (lo hace Christian, pieza siguiente)

El backend va en el **mismo proyecto de Railway** que el servidor MCP
actual, como servicio **nuevo y separado** (el MCP se queda como está):

1. En el proyecto de Railway: **New → GitHub repo** (o vacío con la
   misma fuente) y crear un servicio `wilenny-backend`.
2. Ajustes del servicio:
   - **Root Directory**: raíz del repo (el `Dockerfile` y `railway.json`
     están en la raíz de `wilenny/`).
   - **Config-as-code / railway.json**: Railway lee `railway.json` solo.
   - Si Railway no lo detecta, poner en Settings:
     - Dockerfile Path: `./Dockerfile`
     - Start Command: el de `railway.json`.
3. Variables: pegar las de abajo (Settings → Variables del servicio).
4. Generar dominio público del servicio (`*.up.railway.app`) y usar esa
   URL como `SERVER_URL` en Railway y como
   `REACT_APP_SERVER_BASE_URL` en Vercel (siguiente pieza, frontend).
5. Crear un **segundo servicio** `wilenny-worker` con la **misma
   imagen** pero con otro comando de arranque (sin HTTP):
   `cd packages/twenty-server && node --enable-source-maps dist/queue-worker/queue-worker`
   y las **mismas variables** (sin `PORT`). No necesita dominio. Sin
   este worker, las colas (correos, flujos, sincronizaciones) no
   avanzan. Si el plan gratis no da para dos servicios, se puede
   arrancar sin worker y añadirlo después; la app sirve igual, pero
   las tareas en segundo plano no se ejecutan.

Ojo con las migraciones: se ejecutan **en cada arranque**. Si el
servicio `wilenny-backend` y el `wilenny-worker` arrancan a la vez, el
worker **no** debe correr migraciones (su comando de arriba no las
lleva). No crear réplicas del backend: dos copias migrando a la vez
pelearían. Una sola réplica del backend.

---

## Variables de entorno para Railway (servicio del backend)

### Obligatorias

| Variable | Para qué | Ejemplo / cómo se saca |
|---|---|---|
| `PG_DATABASE_URL` | Conexión a Postgres (Supabase). Sin esta el servidor no arranca. | En Supabase: **Project Settings → Database → Connection string** (URI). Usar la cadena **directa** (`db.<ref>.supabase.co:5432`), no la del pooler (6543): las migraciones hacen DDL y el pooler en modo transacción lo rompe. Formato: `postgresql://postgres:<PASSWORD>@db.<ref>.supabase.co:5432/postgres` |
| `APP_SECRET` | Secreto principal de la app (firma y cifra). Debe ser estable: si cambia, se pierden las sesiones y lo cifrado con el secreto anterior. | Inventado por Christian: cadena larga al azar, p. ej. generada con un gestor de contraseñas. **No** reutilizar el `APP_SECRET` de local. |
| `FRONTEND_URL` | URL pública del frontend en Vercel. La usa el servidor para CORS, cookies y enlaces de correo. | La URL de Vercel cuando exista, p. ej. `https://wilenny.vercel.app` o el dominio de Cloudflare. Sin `https://` no vale. |
| `SERVER_URL` | URL pública de este backend. La usan los enlaces de correo y los callbacks. | Al generar el dominio de Railway: `https://TU-SERVICIO.up.railway.app`. |
| `REDIS_URL` | Cola y caché. Obligatoria en el código (`@IsUrl(...)` sin optional). | Ver la nota de abajo: hace falta un Redis. |

#### Sobre Redis (no lo puedo saber; no lo he inventado)

El código exige `REDIS_URL` válida. Opciones en Railway, todas de pago
salvo que ya vayan incluidas en los créditos del plan gratis:

1. **Servicio Redis de Railway** en el mismo proyecto (plantilla
   oficial «Redis»): crea `REDIS_URL` sola, sin pegar nada.
2. **Upstash** (plan gratis): crear base Redis y copiar su URL
   (`rediss://...`).

Lo que **no** se sabe todavía: si el plan gratis de la cuenta de
Railway da créditos para un servicio Redis. Lo comprueba Christian al
crear el servicio. Si no se pone Redis, el backend no arranca.

#### Sobre el almacenamiento de archivos

No hace falta al principio. Por defecto el servidor guarda archivos en
disco local (`STORAGE_TYPE=local`, ruta `.local-storage`). En Railway
ese disco es **efímero**: los archivos se pierden en cada despliegue.
Dos opciones cuando se necesiten:

- Adjuntar un **Volume** de Railway y poner
  `STORAGE_LOCAL_PATH=/data/storage` (el `Dockerfile` ya crea esa
  carpeta). Los volumes de Railway se pagan por tamaño; en plan
  gratis probablemente no entran.
- Fuera del alcance gratis: S3 (Supabase Storage o Cloudflare R2) con
  `STORAGE_TYPE=S3` + `STORAGE_S3_NAME`, `STORAGE_S3_REGION`,
  `STORAGE_S3_ENDPOINT`, `STORAGE_S3_ACCESS_KEY_ID`,
  `STORAGE_S3_SECRET_ACCESS_KEY`. Dejar para otra pieza.

### Opcionales (con su valor por defecto si se omiten)

| Variable | Para qué | Valor en Railway |
|---|---|---|
| `NODE_ENV` | Entorno. Por defecto `production` en el código. | No poner nada (o `production`). |
| `PORT` | Puerto que Railway asigna. **No se pega a mano**: lo pone Railway y el comando de arranque lo pasa a `NODE_PORT`. | La pone Railway automáticamente. |
| `NODE_PORT` | Puerto interno del servidor (defecto 3000). | No poner: el comando de arranque lo copia de `PORT`. |
| `ENCRYPTION_KEY` | Clave de cifrado en reposo. Si se omite, usa `APP_SECRET`. | Omitir. |
| `AUTH_COOKIE_ALLOWED_ORIGINS` | Orígenes extra permitidos para cookies con credenciales cuando frontend y backend van en dominios distintos (nuestro caso: Vercel + Railway). | Valor: la URL del frontend en Vercel, p. ej. `https://wilenny.vercel.app`. Si el frontend va detrás del dominio de Cloudflare, ese dominio. |
| `AUTH_COOKIE_SAME_SITE` | Política de cookie de sesión. Por defecto `lax`. Con dominios distintos (Vercel/Railway) puede hacer falta `none` (exige HTTPS, que Railway ya da). | Probar primero sin poner (defecto). Si las sesiones no se mantienen entre frontend y backend, poner `none`. |
| `TRUST_PROXY` | Confianza en el proxy de Railway. Por defecto ya confía en loopback y redes privadas, que es donde vive Railway. | Omitir. |
| `IS_BILLING_ENABLED` | Pagos. En plan gratis y sin Enterprise: apagado. | `false` (o omitir). |
| `AUTH_PASSWORD_ENABLED` | Login con contraseña. Por defecto activo. | Omitir. |
| `SIGN_IN_PREFILLED` | Rellena el login en local. En producción debe ir apagado. | `false`. |
| `IS_WORKSPACE_CREATION_LIMITED_TO_SERVER_ADMINS` | Limita quién crea espacios. | `false` (o omitir) para poder crear el primer espacio. |
| `EMAIL_DRIVER` | Driver de correo. Por defecto `LOGGER` (solo escribe en el registro, no envía). | Omitir hasta tener servidor de correo. |
| `LOG_LEVELS` | Nivel de registro. | Omitir (defecto del código). |
| `PG_POOL_MAX_CONNECTIONS` | Conexiones del pool. Por defecto 10. En Supabase gratis el límite de conexiones directas es bajo: si el backend da «too many clients», bajar a 5. | Omitir al principio. |

### Lo que NO se pone (a propósito)

- `ENTERPRISE_KEY`: no hay Enterprise. SSO apagado, como se pidió.
- API keys de IA (`OPENAI_API_KEY`, etc.): opcionales; sin ellas el
  servidor arranca igual. Se ponen cuando se quieran funciones de IA.
- `STORAGE_TYPE=S3` y sus variables: ver nota de almacenamiento arriba.
- Nada de `twenty.com`: ningún dominio de Twenty en las variables.

---

## Qué falta que haga Christian (resumen)

1. Crear el proyecto/servicio en Railway (mismo proyecto que el MCP,
   servicio nuevo) y, si el plan lo permite, el servicio Redis y el
   servicio worker de la misma imagen.
2. Pegar las variables obligatorias de arriba. La de Supabase sale de
   **Project Settings → Database → Connection string** (directa, no
   pooler). `APP_SECRET` lo inventa él, larga y estable.
3. Generar el dominio de Railway y pasarlo como `SERVER_URL`.
4. Dar la URL del frontend (Vercel) para `FRONTEND_URL` y
   `AUTH_COOKIE_ALLOWED_ORIGINS`.
5. Confirmar si el plan gratis incluye Redis; si no, decidir (Upstash
   gratis o pagar el servicio Redis de Railway).
6. Cuando se quiera guardar archivos de forma permanente: Volume o S3
   (otra pieza).

## No verificado (sin inventar)

- No hay Docker en esta VM: la imagen **no** se ha construido aquí. Se
  ha verificado el equivalente en local: el comando de arranque de la
  imagen (migraciones idempotentes sobre la base local ya migrada +
  servidor) levanta y `/healthz` responde 200. La primera construcción
  real es la de Railway; si algo falla ahí, el registro del despliegue
  dirá en qué paso.
- No se ha probado contra Supabase (no hay acceso a esa base desde
  aquí). Riesgos conocidos: el pooler en modo transacción rompe las
  migraciones (por eso la cadena directa) y el plan gratis limita
  conexiones directas (puede hacer falta bajar
  `PG_POOL_MAX_CONNECTIONS`).
- Cuotas exactas del plan gratis de Railway (créditos, si incluye
  Redis/Volume, horas): no lo puedo saber desde aquí; se comprueba en
  la cuenta de Railway.
- El orden de construcción con Nx dentro del contenedor sigue el
  grafo del proyecto (`twenty-shared`, `twenty-emails`,
  `twenty-client-sdk`, `twenty-sdk`, `twenty-ui`, `twenty-server`);
  no se ha ejecutado el `nx run-many` completo aquí por tiempo/memoria
  (el build ya existía en la VM).
