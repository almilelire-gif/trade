# Motor de noticias 24/7 de Inversum

Servidor propio (Oracle Cloud Always Free) que vigila las fuentes de noticias sin parar, las guarda en PostgreSQL y se las sirve a la web de Vercel. El plan completo está en [`docs/plan-motor-noticias.md`](../docs/plan-motor-noticias.md).

## Crear el servidor e instalar todo (Cloud Shell de Oracle)

En la consola de Oracle, abre la **Cloud Shell** (icono `>_` arriba a la derecha) y pega:

```bash
curl -fsSL https://raw.githubusercontent.com/almilelire-gif/trade/claude/relaxed-feynman-1z95fj/engine/oci-create.sh | bash
```

Crea la red, la clave SSH y la máquina gratuita (ARM si hay hueco; si no, la AMD E2.1.Micro), e instala el motor. Al final indica los dos pasos que quedan: vincular Telegram y copiar las variables a Vercel.

## Instalación manual (si ya tienes la máquina)

```bash
curl -fsSL https://raw.githubusercontent.com/almilelire-gif/trade/main/engine/install.sh | sudo bash
```

El instalador:

1. Instala Docker y abre el puerto 443 en el cortafuegos de la máquina.
2. Descarga el código en `/opt/inversum`.
3. Pide el email de contacto para la SEC y el token del bot de Telegram (no se muestra al escribir).
4. Crea un certificado HTTPS propio para la IP del servidor.
5. Arranca PostgreSQL, el motor y las copias de seguridad diarias.
6. Activa las actualizaciones automáticas (cada 10 min comprueba la rama `main`).
7. Muestra las 3 variables que hay que poner en Vercel: `ENGINE_URL`, `ENGINE_TOKEN` y `ENGINE_CA`.

Se puede volver a ejecutar cuando se quiera: conserva la configuración y los datos.

## Uso diario

```bash
cd /opt/inversum/engine
sudo docker compose ps                         # estado de los servicios
sudo docker compose logs -f --tail 50 engine   # registro en directo
sudo docker compose exec engine npm run check-sources   # probar todas las fuentes
sudo cat vercel-env.txt                        # volver a ver las variables para Vercel
```

## Cómo está hecho

| Pieza | Archivo |
|---|---|
| Catálogo de fuentes (añadir una = añadir una línea) | `src/catalog.ts` |
| Planificador con frecuencia adaptativa y avisos de caída | `src/scheduler.ts` |
| Descarga educada (ETag, separación por dominio, User-Agent) | `src/fetcher.ts` |
| Lectura de RSS/Atom y suspensiones de Nasdaq | `src/parse.ts` |
| Normalización y análisis (reutiliza `src/services/nlp` de la web) | `src/normalize.ts` |
| API privada (`/health`, `/v1/news`, `/v1/sources`) | `src/api.ts` |
| Esquema de la base de datos | `migrations/*.sql` |

## Seguridad

- La API solo responde a peticiones con `Authorization: Bearer <ENGINE_TOKEN>` (salvo `/health`, que no da datos sensibles).
- HTTPS con certificado propio; Vercel solo acepta ese certificado (`ENGINE_CA`).
- PostgreSQL solo escucha en la propia máquina.
- `engine/.env`, `engine/certs` y `engine/backups` nunca se suben al repositorio.
