# Generador de tarjetas

Crea los SVG de `../assets` que usa el README del perfil, en inglés (`en/`) y español (`es/`), con versión normal y versión para celular (`-m.svg`).

## Uso

```bash
npm install
npm run build
```

## Qué editar

Todo está en `gen.js`:

- **Textos** (portada, resumen, sobre mí, títulos, trayectoria): objeto `L`, con `L.en` y `L.es`.
- **Habilidades**: `L.en.skills` y `L.es.skills`.
- **Cifras de trayectoria**: `TYPES`, `MONTHS` y `PARTIAL`, y las tarjetas `kpi` dentro de `L`.
- **Íconos** de Lenguajes y herramientas: `GRID`. Chips del Tech Stack: `TECH`.
- **Paleta**: `C`.

El texto se convierte en contornos con las fuentes Press Start 2P y VT323 (licencia OFL), así que se ve igual en cualquier navegador. Los íconos vienen de Simple Icons.
