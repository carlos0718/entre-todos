# Publicar en AWS

Dos piezas, las dos con plan gratuito:

| Pieza | Servicio | Qué hace |
|---|---|---|
| La web | **AWS Amplify** (plan Basic) | Toma el código de GitHub, lo compila y lo publica. Cada push a `main` la actualiza. |
| Base de datos, ingreso con Google, fotos y videos | **Supabase** (plan Free, región São Paulo) | PostgreSQL 17. Sus servidores también están en AWS. |

## Por qué Supabase y no una base propia de AWS

La app no tiene servidor: el navegador habla directo con la base, y los permisos están en PostgreSQL. Para eso necesita cuatro cosas juntas: PostgreSQL, API, ingreso con Google y archivos privados.

- **Supabase:** trae las cuatro. Funciona con el código como está.
- **Backend de Amplify (PostgreSQL 17, nuevo):** es parecido, pero no guarda archivos (habría que sumar S3 y un servidor que firme las subidas), usa otra librería de ingreso y sus identificadores de usuario son de otro tipo. Hay que adaptar tablas, permisos y pantallas. En el plan gratuito, además, la base se frena si agota las horas del mes.
- **RDS o Aurora:** solo dan la base. Habría que construir la API, el ingreso y los archivos, y se pagan por hora.
- **DynamoDB:** no es SQL. Habría que reescribir todas las reglas.

## Paso 1. Crear la base en Supabase

1. En <https://supabase.com/dashboard>, **New project**. Nombre `entre-todos`, región **South America (São Paulo)**. Guardar la contraseña de la base en un lugar seguro.
2. Crear las tablas desde la carpeta del proyecto. `<ref>` es el código que aparece en la dirección del panel:

   ```bash
   npx supabase login
   npx supabase link --project-ref <ref>
   npx supabase db push
   ```

3. Anotar de **Project Settings → API Keys** la URL (`https://<ref>.supabase.co`) y la clave **publishable**. La clave *secret* no se usa en ningún lado.

## Paso 2. Crear la credencial de Google

En <https://console.cloud.google.com>, con un proyecto nuevo:

1. **Google Auth Platform → Branding:** nombre de la app y correo de contacto.
2. **Audience:** tipo *External* y **Publish app**. Si queda en prueba, solo entran los correos cargados a mano.
3. **Clients → Create client**, tipo *Web application*. En **Authorized redirect URIs**: `https://<ref>.supabase.co/auth/v1/callback`.
4. En Supabase, **Authentication → Sign In / Providers**: activar **Google** con el ID y el secreto, y **desactivar Email**, para que nadie entre con un nombre inventado.

El secreto se pega solo en Supabase. Nunca en el código ni en AWS.

## Paso 3. Crear la cuenta de AWS

1. Crear la cuenta en <https://aws.amazon.com>. Pide una tarjeta aunque el plan sea gratuito.
2. Activar la verificación en dos pasos (MFA) del usuario raíz.
3. Crear una alerta de gastos en **Billing → Budgets**, por ejemplo de US$ 1.

## Paso 4. Publicar la web en Amplify

1. Entrar a <https://us-east-2.console.aws.amazon.com/amplifygen3/home> y elegir **Deploy from GitHub**.
2. Instalar Amplify en la cuenta de GitHub con **Only select repositories** → `entre-todos`.
3. Branch `main`, App name `entre-todos`, Root directory `./`. El resto sale de `amplify.jsonc`.
4. En las variables de entorno:

   | Variable | Valor |
   |---|---|
   | `VITE_SUPABASE_URL` | `https://<ref>.supabase.co` |
   | `VITE_SUPABASE_PUBLISHABLE_KEY` | la clave publishable |

5. Elegir el plan **Basic** si lo pregunta, y **Create and Deploy**.
6. Copiar la dirección que queda, del estilo `https://entre-todos.amplify.app`. Puede llevar un sufijo.

## Paso 5. Conectar las dos partes

1. En Supabase, **Authentication → URL Configuration**:
   - *Site URL*: `https://<dirección de Amplify>`
   - *Redirect URLs*: `https://<dirección de Amplify>/auth/callback`
2. En Amplify, **Environment variables**: agregar `SITE_URL` con `https://<dirección de Amplify>` y elegir **Redeploy** en `production`. Sirve para que WhatsApp muestre la imagen del link.

## Paso 6. Probar antes de compartir

- [ ] Entrar con Google y crear un evento
- [ ] Abrir el link de invitación con otra cuenta
- [ ] Reservar un regalo, avisar una transferencia y confirmarla
- [ ] Subir una foto, y un video desde un iPhone y un Android
- [ ] Abrir el link desde WhatsApp en un iPhone y un Android

## Para tener en cuenta

- **Cambios en la base:** Amplify publica solo la web. Las migraciones nuevas se aplican con `npx supabase db push`, antes del push a GitHub.
- **Pausa:** Supabase gratuito pausa el proyecto tras una semana sin uso. Se reactiva desde su panel.
- **Límites de Supabase Free:** 500 MB de base, 1 GB de archivos y 5 GB de descargas por mes. Los videos son lo que más gasta; los largos conviene pasarlos por YouTube.
- **Límites de Amplify Basic:** 100 GB de descargas y 1 millón de pedidos por mes. Al llegar al límite se frena; no cobra de más.
- **Copias:** el plan gratuito de Supabase no guarda copias automáticas. `npx supabase db dump --data-only -f respaldo.sql` baja una; no subirla a GitHub.
- **Encabezados:** Amplify no permite definir encabezados propios en una web estática. `noindex` y `no-referrer` van como etiquetas en `index.html`.
