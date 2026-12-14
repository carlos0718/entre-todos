# Publicar en AWS

| Pieza | Servicio |
|---|---|
| La web, la base de datos (PostgreSQL 17) y el ingreso con Google | **AWS Amplify**, plan Basic, gratuito |
| Fotos y videos | **Amazon S3**, con una función **Lambda** que controla quién los ve (`functions/files`) |

Región: **us-east-1 (Virginia)**, la más cercana a Perú de las que ofrecen base en Amplify. En São Paulo no hay.

## Lo que solo puede hacer el dueño de la cuenta

1. **Cuenta de AWS:** crearla en <https://aws.amazon.com> (pide una tarjeta), activar la verificación en dos pasos y poner una alerta de gastos de US$ 1 en **Billing → Budgets**, del tipo **Cost budget** (no el de IA, que solo cuenta Bedrock y similares). AWS pide verificar el correo que recibe el aviso.
2. **Entrar desde la terminal.** Abre el navegador; la contraseña se escribe ahí:

   ```bash
   aws configure set region us-east-1
   aws login
   ```

3. **GitHub:** aprobar la app de Amplify con **Only select repositories** → `entre-todos`, cuando el paso 1 dé el link.
4. **Google:** crear la credencial y cargar el secreto (paso 2).

## Paso 1. Crear la app y publicarla por primera vez

Desde la carpeta del proyecto. `<rama>` es la rama que se publica:

```bash
aws amplifygen3 create --git . --git-branch <rama>
aws amplifygen3 env edit --env preview --deploy-on-push disable --deploy-on-pull-request disable --deploy-on-fork-pull-request disable
aws amplifygen3 var set GOOGLE_CLIENT_SECRET --secret --scope BACKEND --env production
aws amplifygen3 deploy --env production
```

- `create` puede reescribir `amplify.jsonc`. Después, revisar con `git diff` que sigan `spa_fallback` y `env`.
- Si `create` avisa que GitHub no está conectado, se puede crear la app igual con `aws amplifygen3 create --name entre-todos` y conectarla después: `aws amplifygen3 app edit --app entre-todos --git . --git-branch <rama>`.
- `preview` queda apagado porque usaría otra base y gastaría las horas gratuitas.
- El secreto todavía no existe: esta primera vez escribir `pendiente`. Hace falta publicar para conocer la dirección de la base.

Anotar dos direcciones: la de la web, que muestra `deploy`, y la de la base:

```bash
aws amplifygen3 backend info --env production --output text --query BackendUrl
```

## Paso 2. Ingreso con Google

En <https://console.cloud.google.com>, con un proyecto nuevo:

1. **Google Auth Platform → Branding:** nombre de la app y correo de contacto.
2. **Audience:** tipo *External* y **Publish app**. Si queda en prueba, solo entran los correos cargados a mano.
3. **Clients → Create client**, tipo *Web application*. En **Authorized redirect URIs**: `<dirección de la base>/auth/callback/google`.
4. Pegar el **ID de cliente** en `amplify.jsonc`, donde dice `PEGAR-AQUI-EL-ID-DE-GOOGLE`. No es secreto.
5. Cargar el **secreto**. El comando lo pide sin mostrarlo. Nunca va en el código ni en un chat:

   ```bash
   aws amplifygen3 var set GOOGLE_CLIENT_SECRET --secret --scope BACKEND --env production
   ```

## Paso 3. Fotos y videos

```bash
./scripts/deploy-files.sh https://<dirección de la web>
```

Crea el espacio privado en S3 y la función, y le pasa sus direcciones a la web. Después hay que volver a publicar la web para que las use:

```bash
aws amplifygen3 deploy --env production
```

## Paso 4. Probar antes de compartir

- [ ] Entrar con Google y crear un evento
- [ ] Abrir el link de invitación con otra cuenta
- [ ] Reservar un regalo, avisar una transferencia y confirmarla
- [ ] Subir una foto, y un video desde un iPhone y un Android
- [ ] Abrir el link desde WhatsApp en un iPhone y un Android

## Para tener en cuenta

- **Cada push a la rama publicada** actualiza la web y aplica las migraciones nuevas, sin pedir confirmación.
- **Horas de base:** el plan gratuito da 100 por mes. La base se duerme tras 5 minutos sin visitas y no gasta. Si se agotan, la app **deja de funcionar hasta el mes siguiente**, o hasta pasar al plan Pro (US$ 20). Consumo: `aws amplifygen3 app get --app entre-todos`.
- **Pausa:** tras 7 días sin uso la base se pausa. Vuelve con `aws amplifygen3 backend resume --app entre-todos`.
- **S3 y Lambda van aparte del plan.** Con el uso de una familia son centavos, pero no tienen tope: por eso la alerta de gastos.
- **Copias:** el plan gratuito no guarda. Bajar una cada tanto: `aws amplifygen3 db dump --env production --output-file respaldo.sql`. No subirla a GitHub.
- **Encabezados:** Amplify no permite definirlos en una web estática. `noindex` y `no-referrer` van como etiquetas en `index.html`.
