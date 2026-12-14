# Entre Todos

Web para equipar una casa entre familia y amigos. Cada evento tiene su lista de productos; la gente regala algo entero o pone lo que puede en un pozo común, con el que se compra lo que nadie regaló. El progreso se ve como un piso de losetas que se va pintando.

## Cómo funciona

- **Link del evento:** `/<evento>/<familia>?clave=<clave>`. La clave suma a la persona al evento y después desaparece de la dirección.
- **Regalo entre varios:** alguien reserva un producto y comparte su link; otros tocan «Me sumo» y se ven sus nombres. La plata la arreglan fuera de la app. El link de un producto lleva la clave del evento (cualquier miembro la obtiene con `get_invite_code`), así también entra quien todavía no estaba.
- **Plata:** la app no mueve dinero. Muestra los datos para transferir (Yape, Plin, CCI…), la persona transfiere por su cuenta y avisa; quien organiza confirma que llegó.
- **Pozo:** nadie pone plata en un producto puntual, así no queda atada a algo que no se completa. Quien organiza toca «Comprar con el pozo» y el producto queda conseguido. La página del pozo muestra para qué alcanza (`poolReach` en `src/lib/progress.ts`).
- **Pozo opcional:** se pone o se quita al crear el evento o en Organizar → Evento (`events.has_pool`). Sin pozo solo se regalan productos y no se pide a dónde transferir; la base también rechaza aportes nuevos. Si ya había plata, la página del pozo sigue visible y quien organiza puede confirmarla y usarla.
- **Contacto:** el inicio termina con a quién contactar. En Organizar → Personas se elige entre quienes ya entraron (`event_members.is_contact`), organicen o no, y salen con su nombre y foto de Google; el WhatsApp es opcional. Sin elegir a nadie aparecen quienes organizan (`contactsOf`). Lo ven solo los miembros de ese evento. Las mismas personas salen en la página de cada producto («¿Dudas sobre este producto?»), y ahí el mensaje de WhatsApp ya nombra el producto. El saludo de ese mensaje se cambia en Organizar → Personas (`events.contact_message`).
- **Precio:** es opcional. Un producto libre sin precio no dice nada del precio y no entra en la cuenta del pozo.
- **Arranque:** al crear un evento, Organizar muestra una guía (lista, precios, datos para transferir, link). Los pasos se deducen de los datos (`src/features/admin/setup.ts`) y la guía desaparece cuando hay lista y entró alguien más.
- **Página:** cada evento elige una plantilla (`src/lib/themes.ts`) que cambia colores, letra, dibujo de las losetas (`src/ui/Tile.tsx`), palabras, categorías y lista inicial. «Casa nueva» y «Casa para Navidad» (`casa` y `navidad`) comparten productos y palabras: se eligen como una sola plantilla con dos estilos (`ThemePicker.tsx`). En Organizar → Página también se cargan la portada, la galería y el mensaje, y se ordenan las secciones del inicio. El inicio va en una sola columna (`src/features/events/HomeCards.tsx`): arriba las fotos y videos, deslizables cuando hay más de uno (`src/ui/Carousel.tsx`; se prenden o apagan desde ahí), y abajo la cuadrícula de productos (`Mosaic.tsx`): en gris lo que falta y a color lo conseguido. En el inicio se ven 11 productos en el celular y 15 en la computadora (primero lo conseguido, después lo que quien organiza marcó con la estrella como importante, lo urgente y el resto); la flecha del último lugar lleva a la cuadrícula completa (`/cuadricula`). Lo que ya está cubierto (regalado, a cargo del pozo o comprado) lleva la etiqueta «¡Conseguido!» en la lista y tiene su sección en el inicio. Cada plantilla trae sus adornos (`src/ui/Decor.tsx`): guirnalda, dibujos en los bordes y una lluvia corta al abrir el inicio; se apagan desde ahí mismo y la lluvia respeta «reducir movimiento». «Ver como invitado» muestra el evento sin las herramientas de admin.
- **Imágenes de los productos:** en Organizar → Productos, tocar la miniatura permite subir una foto, pegarla o usar el link de una imagen (`src/lib/imageLink.ts`: guarda una copia si el sitio lo permite; si no, queda el link en `photo_url`) o elegir un dibujo (`src/features/items/itemIcon.ts`). «Elegir del catálogo» suma productos precargados de la plantilla (`starter` y `more` en `src/lib/themes.ts`).
- **Videos:** se convierten a MP4 de 720p en el teléfono antes de subirlos (`src/lib/video.ts`), hasta 50 MB y unos 5 minutos. Los más largos van por link de YouTube no listado. Suben videos solo los admins y cada archivo queda anotado en la tabla `files`.
- **Moneda:** cada evento elige la suya (`src/lib/currency.ts`), con sus separadores, centavos y nombre de los datos para transferir. Al cambiarla se pueden convertir los precios con el tipo de cambio que escriba el admin (`change_currency`); los aportes nunca se convierten, porque son plata ya transferida.
- **Buscador:** la lista y Organizar → Productos filtran por nombre, descripción y ambiente, sin importar tildes ni plurales, y entienden otras formas de decir lo mismo («heladera», «nevera»). Las palabras están en `src/features/items/search.ts`.
- **Privacidad:** todos ven quién aportó al pozo (con su foto de Google) y cuánto hay. A quien no organiza tampoco se le muestra cuánto falta confirmar, porque delataría el último aporte. El monto de cada uno, y para qué le gustaría que se use, lo ven solo esa persona y quienes organizan. Mientras haya aportado una sola persona, su monto se deduce del total.
- **Idioma:** español peruano: trato de «tú» y palabras de Perú (refrigeradora, sala, ropero). Las claves internas como `living` o `heladera` están guardadas en la base y no se cambian.

## Desarrollo

Hace falta Node 24 o superior, Docker y la herramienta de AWS (`brew install awscli`). No hace falta cuenta de AWS.

```bash
npm install
npm run dev:all       # base local de Amplify y web en http://localhost:5173
```

Las fotos y videos se guardan en `.files.local/`, en lugar de S3. Para entrar con dos personas a la vez, usar también `http://prueba.localhost:5173`.

En local hay botones para entrar como personas de prueba, sin Google. No existen en el build de producción.

| Comando | Qué hace |
|---|---|
| `npm test` | Pruebas unitarias |
| `npm run test:db` | Permisos, reglas y concurrencia contra la base local |
| `npm run lint` / `npm run build` | Revisión de código / build con chequeo de tipos |
| `npm run db:reset` | Recrea la base local desde las migraciones |
| `npm run db:types` | Regenera `src/lib/database.types.ts` |

## Estructura

- `migrations/`: tablas, permisos (RLS) y funciones. **Las reglas viven aquí**, no en las pantallas.
- `src/features/`: `auth`, `events`, `items`, `contributions`, `works` y `admin`.
- `src/lib/`: cálculos de progreso, formato, errores y fotos. `src/ui/`: componentes compartidos.
- `functions/files/`: función que firma los links de fotos y videos en S3. No tiene permisos sobre la base: consulta con la sesión de cada persona.
- `tests/db/`: pruebas contra la base y contra esa función.

## Puesta en producción

La web, la base y el ingreso van en AWS Amplify; las fotos y videos, en S3. El paso a paso está en [docs/publicar-en-aws.md](docs/publicar-en-aws.md).

## Fotos del catálogo

Los productos precargados muestran una foto de `public/catalogo/`, que se reconoce por el nombre del producto (`src/features/items/catalogPhoto.ts`). Si alguien sube su propia foto o elige un dibujo, eso gana. Las fotos son de Pixabay, guardadas como copia; la página de origen de cada una está en `catalogPhotos.json`. Para sumar una: agregar la búsqueda en `scripts/catalog-queries.json` y usar `scripts/catalog-photos.mjs`.
