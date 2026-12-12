# Entre Todos

Web para equipar una casa entre familia y amigos. Cada evento tiene su lista de productos; la gente regala algo entero, pone una parte o aporta a un pozo común. El progreso se ve como un piso de baldosas que se va pintando.

## Cómo funciona

- **Link del evento:** `/<evento>/<familia>?clave=<clave>`. La clave suma a la persona al evento y después desaparece de la dirección.
- **Plata:** la app no mueve dinero. Muestra el alias, la persona transfiere por su cuenta y avisa; quien organiza confirma que llegó.
- **Privacidad:** todos ven quién colaboró y cuánto se juntó. El monto de cada uno lo ven solo esa persona y quienes organizan. Si en un producto aportó una sola persona, su monto se deduce del total.

## Desarrollo

Hace falta Node 22 o superior y Docker.

```bash
npm install
npm run db:start      # Supabase local; muestra la URL y la clave publicable
cp .env.example .env.local   # completar con esos valores
npm run dev           # http://localhost:5173
```

En local hay botones para entrar como personas de prueba, sin Google. No existen en el build de producción.

| Comando | Qué hace |
|---|---|
| `npm test` | Pruebas unitarias |
| `npm run test:db` | Permisos, reglas y concurrencia contra la base local |
| `npm run lint` / `npm run build` | Revisión de código / build con chequeo de tipos |
| `npm run db:reset` | Recrea la base local desde las migraciones |
| `npm run db:types` | Regenera `src/lib/database.types.ts` |

## Estructura

- `supabase/migrations/`: tablas, permisos (RLS) y funciones. **Las reglas viven acá**, no en las pantallas.
- `src/features/`: `auth`, `events`, `items`, `contributions`, `works` y `admin`.
- `src/lib/`: cálculos de progreso, formato, errores y fotos. `src/ui/`: componentes compartidos.
- `tests/db/`: pruebas contra la base.

## Puesta en producción

1. **Google Cloud → APIs y servicios.** Configurar la pantalla de consentimiento (tipo *Externo*) y publicarla «En producción»; si queda en prueba, solo entran los correos cargados a mano. Crear un ID de cliente OAuth de tipo *Aplicación web* con este URI de redirección: `https://<ref-del-proyecto>.supabase.co/auth/v1/callback`.
2. **Supabase → Authentication → Sign In / Providers.** Activar Google con el ID y el secreto, y **desactivar Email**, para que nadie entre con un nombre inventado.
3. **Vercel.** Importar el repo y cargar `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY`.
4. **Supabase → Authentication → URL Configuration.** *Site URL*: el dominio de Vercel. *Redirect URLs*: `https://<dominio>/auth/callback`.
5. Abrir el link desde WhatsApp en un Android y un iPhone antes de mandarlo al grupo.

El plan gratuito de Supabase pausa los proyectos sin uso por alrededor de una semana. Se reactivan desde su panel.
