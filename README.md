# Portal de RR. HH. — AndesCore Soluciones S.A.C.

Aplicación web estática (HTML, CSS y JavaScript puro, sin claves de API ni dependencias externas) para que el personal de una empresa peruana ficticia consulte políticas, procesos y reglamentos de Recursos Humanos, registre solicitudes validadas y realice el seguimiento en un tablero de estados.

> **Aviso sobre datos ficticios:** La empresa (*AndesCore Soluciones S.A.C.*, RUC ficticio `20999999001`), los colaboradores de ejemplo (`EMP-101` a `EMP-104`) y las solicitudes precargadas son **100 % ficticios**. Las referencias legales peruanas se incluyen con fines informativos y académicos.

## Funcionalidades principales

1. **Buscador de políticas, procesos y reglamentos**
   - Búsqueda insensible a tildes y mayúsculas sobre título, resumen, pasos y base legal.
   - Filtro por categoría (`Vacaciones`, `Permisos`, `Descanso médico`, `Licencias`, `Teletrabajo`, `Reglamento interno`).
   - Vista de detalle con alcance, reglas clave, pasos numerados del proceso, base legal peruana y acceso directo al formulario.

2. **Formulario de solicitud con validación contra cada política**
   - **Vacaciones** (D. Leg. N.° 713 y D. Leg. N.° 1405): mínimo 15 días calendario de anticipación, máximo 30 días y control contra saldo vacacional disponible.
   - **Permisos por horas** (D.S. N.° 003-97-TR / D.S. N.° 007-2002-TR): franja horaria laboral `08:00–19:00`, duración entre 1 y 8 horas en el mismo día, anticipación de 24 h (excepto cita médica) y motivo de al menos 10 caracteres.
   - **Descanso médico** (Ley N.° 26790 / D.S. N.° 009-97-SA): validación de certificado médico (`CMP`) o `CITT` para subsidio EsSalud a partir del día 21.
   - **Licencias** (Leyes N.° 29409, 26644, 31602, 30012 y licencia sin goce): validación automática de topes de días, anticipación y sustento según el subtipo.
   - **Teletrabajo** (Ley N.° 31572 / D.S. N.° 002-2023-TR): anticipación mínima de 5 días, máximo 90 días, dirección habitual obligatoria y declaración jurada de conectividad y seguridad.
   - Manejo claro de campos vacíos o inválidos con mensajes en línea y resumen superior accesible.

3. **Tablero de seguimiento de solicitudes**
   - Columnas por estado: **Recibida**, **En revisión**, **Aprobada** y **Rechazada**.
   - Contadores KPI, filtros por texto, estado y tipo, historial cronológico por solicitud y persistencia local mediante `localStorage`.

## Estructura del proyecto

```text
portal-rrhh-agente/
├── index.html               # Estructura de la aplicación web estática
├── styles.css               # Estilos responsivos y estados visuales
├── src/
│   ├── rrhh-logic.js        # Lógica pura (UMD: navegador y Node.js)
│   └── app.js               # Controlador de interfaz y localStorage
├── tests/
│   └── rrhh-logic.test.js   # Pruebas unitarias con node:test
└── README.md                # Instrucciones de ejecución y pruebas
```

## Instrucciones de ejecución

### 1. Abrir la aplicación web

No requiere instalación de paquetes ni servidor backend ni claves de API. Puedes ejecutarla de cualquiera de estas formas:

- **Opción A (directa):** Haz doble clic en `index.html` para abrirlo directamente en tu navegador web.
- **Opción B (servidor local con Python, recomendado):**
  ```powershell
  python -m http.server 8080
  ```
  Luego abre `http://localhost:8080` en el navegador.

### 2. Ejecutar las pruebas unitarias en Node.js

La lógica de negocio (`src/rrhh-logic.js`) está desacoplada del DOM y puede probarse directamente en Node.js (versión 18 o superior, sin dependencias externas):

```powershell
node --test tests/rrhh-logic.test.js
```
