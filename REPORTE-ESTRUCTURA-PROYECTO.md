# Reporte de carpetas y archivos de PawSys

Este documento describe la estructura del proyecto y la responsabilidad de sus archivos principales. El inventario se enfoca en código fuente, configuración y documentación; excluye el contenido instalado o generado de `node_modules/` y `dist/`.

## 1. Vista general

PawSys se compone de una API REST, una aplicación web responsive y una base MySQL definida con Prisma:

| Ruta | Propósito |
|---|---|
| `backend/` | API NestJS, autenticación, permisos, reglas de negocio y persistencia |
| `frontend/` | Aplicación responsive React/TypeScript para los roles del sistema |
| `herramientas/` | Scripts auxiliares para el entorno de desarrollo |
| `README.md` | Descripción general e instrucciones de ejecución |
| `REPORTE-ESTRUCTURA-PROYECTO.md` | Este inventario |
| `GUIA-PRUEBAS-MANUALES.md` | Guía para probar a mano las rutas y roles; actualmente está excluida por `.gitignore`, por lo que puede existir solo en la copia local |

## 2. Archivos de la raíz

| Archivo | Para qué sirve |
|---|---|
| `.gitignore` | Indica a Git qué archivos y carpetas no debe incluir, como dependencias, compilaciones y la guía de pruebas manuales. |
| `package.json` | Define los comandos globales para instalar, preparar la base, compilar y arrancar frontend y backend. |
| `package-lock.json` | Fija versiones de dependencias resueltas por npm para instalaciones reproducibles desde la raíz. |
| `README.md` | Resume el producto, configuración, roles, ejecución local, pagos y límites funcionales. |

### `herramientas/`

- `iniciar-desarrollo.mjs`: arranca el backend y frontend como procesos hijos desde el comando `npm run iniciar`, muestra sus salidas y coordina su cierre con `Ctrl+C`.

## 3. Backend

### Archivos de configuración y documentación

| Archivo o carpeta | Para qué sirve |
|---|---|
| `backend/.env` | Configuración local sensible, por ejemplo URL de MySQL, secreto JWT, CORS y datos públicos de pago. No debe compartirse ni subirse al repositorio. |
| `backend/.env.example` | Plantilla sin credenciales reales para crear el archivo `.env`. |
| `backend/.gitignore` | Excluye dependencias, compilación, archivos de entorno, logs y datos temporales del backend. |
| `backend/package.json` | Dependencias y comandos del backend: Nest, Prisma, build, servidor, lint y Jest. |
| `backend/package-lock.json` | Bloquea las versiones instaladas del backend. |
| `backend/README.md` | Documenta la API, sus rutas, configuración y permisos. |
| `backend/REPORTE_BACKEND.md` | Resume capacidades integradas, estado de la API y límites/mejoras pendientes. |
| `backend/schema.prisma` | Modelo de datos MySQL: usuarios, roles, perfiles, mascotas, turnos, atención clínica, caja e ingresos/egresos. Prisma lo usa para generar el cliente y sincronizar el esquema. |
| `backend/nest-cli.json` | Configura la CLI de NestJS y el proceso de compilación. |
| `backend/tsconfig.json` | Configura TypeScript para el backend. |
| `backend/tsconfig.build.json` | Ajusta qué compila Nest para una salida de producción, excluyendo archivos que no forman parte del artefacto. |
| `backend/tsconfig.build.tsbuildinfo` | Caché incremental de TypeScript generada durante compilaciones; no es código de negocio. |
| `backend/jest.config.ts` | Configura Jest y `ts-jest` para las pruebas unitarias. |
| `backend/oxlint.json` | Reglas de lint utilizadas para analizar el código TypeScript. |
| `backend/.prettierrc` | Preferencias de formato para Prettier. |

### `backend/src/`

- `main.ts`: punto de entrada. Crea la aplicación Nest, habilita CORS según `FRONTEND_URL`, aplica validación global de DTOs y escucha en el puerto configurado.
- `app.module.ts`: módulo raíz que registra los módulos de cada dominio.
- `app.controller.ts`: expone `GET /`, la ruta básica de salud.
- `app.service.ts`: prepara el texto que devuelve la ruta de salud.

### Módulos de dominio

Los módulos siguen un patrón común: `*.controller.ts` declara endpoints HTTP, `*.service.ts` implementa la operación y sus reglas, `*.module.ts` conecta controladores/proveedores, `dto/` valida los datos de entrada y `entities/` contiene clases de representación del dominio. El modelo persistente definitivo está en `schema.prisma`.

| Carpeta | Responsabilidad |
|---|---|
| `src/auth/` | Registro de clientes, inicio de sesión, emisión/verificación JWT y autorización por rol. |
| `src/clientes/` | Perfiles de clientes, listado y consulta de mascotas pertenecientes al cliente autenticado. |
| `src/veterinarios/` | Perfiles veterinarios y listado mínimo de profesionales disponibles para reservar turnos. |
| `src/administradores/` | Perfiles administrativos. |
| `src/mascotas/` | Alta, consulta, edición y baja lógica de mascotas; valida relación con su responsable. |
| `src/agendas/` | Creación, consulta, edición y eliminación de horarios de atención. |
| `src/turnos/` | Solicitud, consulta, edición, cancelación, reprogramación y validación de conflictos/propiedad. |
| `src/historiales-clinicos/` | Fichas clínicas asociadas a mascotas. |
| `src/consultas/` | Registro y mantenimiento de consultas vinculadas a historias clínicas. |
| `src/vacunaciones/` | Registro y mantenimiento de vacunas vinculadas a historias clínicas. |
| `src/caja/` | Apertura, cierre, listado y reportes de caja; también contiene la configuración pública de pagos. |
| `src/ingresos/` | Registro y listado de ingresos relacionados con cajas. |
| `src/egresos/` | Registro y listado de egresos relacionados con cajas. |
| `src/prisma/` | Servicio de Prisma reutilizable para consultas a MySQL y su módulo de inyección. |

#### Archivos de autenticación: `src/auth/`

- `auth.controller.ts`: rutas públicas `POST /auth/register` y `POST /auth/login`.
- `usuarios.controller.ts`: `POST /auth/usuarios`, protegido para que administración cree cuentas de personal.
- `auth.service.ts`: registra usuarios, genera hashes de contraseña, inicia sesión y crea perfiles vinculados.
- `auth.module.ts`: configura JWT y registra servicios/controladores de autenticación.
- `jwt.strategy.ts`: extrae y valida el token JWT en solicitudes protegidas.
- `jwt-auth.guard.ts`: exige una sesión válida.
- `roles.decorator.ts`: declara metadatos de roles permitidos.
- `roles.guard.ts`: compara el rol autenticado con los roles requeridos por el endpoint.
- `dto/auth.dto.ts`: valida cuerpos de registro e inicio de sesión.
- `dto/create-staff.dto.ts`: valida la creación administrativa de veterinarios y administradores.

#### Archivos repetidos en los demás dominios

Cada uno de estos controladores y servicios atiende el recurso de la carpeta correspondiente:

- `administradores/`: `administradores.controller.ts`, `administradores.service.ts`, `administradores.module.ts`; DTOs `create-administradore.dto.ts` y `update-administradore.dto.ts`; representación `administradore.entity.ts`.
- `agendas/`: `agendas.controller.ts`, `agendas.service.ts`, `agendas.module.ts`; DTOs `create-agenda.dto.ts` y `update-agenda.dto.ts`; `agenda.entity.ts`.
- `clientes/`: `clientes.controller.ts`, `clientes.service.ts`, `clientes.module.ts`; DTOs `create-cliente.dto.ts` y `update-cliente.dto.ts`; `cliente.entity.ts`.
- `veterinarios/`: `veterinarios.controller.ts`, `veterinarios.service.ts`, `veterinarios.module.ts`; DTOs `create-veterinario.dto.ts` y `update-veterinario.dto.ts`; `veterinario.entity.ts`.
- `mascotas/`: `mascotas.controller.ts`, `mascotas.service.ts`, `mascotas.module.ts`; DTOs `create-mascota.dto.ts` y `update-mascota.dto.ts`; `mascota.entity.ts`.
- `turnos/`: `turnos.controller.ts`, `turnos.service.ts`, `turnos.module.ts`; DTOs `create-turno.dto.ts` y `update-turno.dto.ts`; `turno.entity.ts`.
- `historiales-clinicos/`: `historiales-clinicos.controller.ts`, `historiales-clinicos.service.ts`, `historiales-clinicos.module.ts`; DTOs `create-historiales-clinico.dto.ts` y `update-historiales-clinico.dto.ts`; `historiales-clinico.entity.ts`.
- `consultas/`: `consultas.controller.ts`, `consultas.service.ts`, `consultas.module.ts`; DTOs `create-consulta.dto.ts` y `update-consulta.dto.ts`; `consulta.entity.ts`.
- `vacunaciones/`: `vacunaciones.controller.ts`, `vacunaciones.service.ts`, `vacunaciones.module.ts`; DTOs `create-vacunacione.dto.ts` y `update-vacunacione.dto.ts`; `vacunacione.entity.ts`.
- `caja/`: `caja.controller.ts`, `caja.service.ts`, `caja.module.ts`; DTOs `create-caja.dto.ts` y `update-caja.dto.ts`; `caja.entity.ts`.
- `ingresos/`: `ingresos.controller.ts`, `ingresos.service.ts`, `ingresos.module.ts`; DTOs `create-ingreso.dto.ts` y `update-ingreso.dto.ts`; `ingreso.entity.ts`.
- `egresos/`: `egresos.controller.ts`, `egresos.service.ts`, `egresos.module.ts`; DTOs `create-egreso.dto.ts` y `update-egreso.dto.ts`; `egreso.entity.ts`.

Los nombres como `create-administradore.dto.ts` y `create-vacunacione.dto.ts` conservan la grafía que existe en el código, aunque suenen poco naturales; son nombres de archivo, no recursos adicionales.

#### Pruebas dentro de módulos

- `src/clientes/clientes.service.spec.ts`: prueba reglas del servicio de clientes, incluyendo desactivación de cuenta.
- `src/turnos/turnos.service.spec.ts`: prueba reglas de disponibilidad y conflictos de horarios.

### `backend/.agents/`, `backend/.claude/`, `backend/.cursor/` y `backend/.devin/`

Cada carpeta contiene guías `skills/` de Prisma para asistentes/herramientas de desarrollo:

- `skills/prisma-composer-core-concepts/SKILL.md`
- `skills/prisma-platform-core-concepts/SKILL.md`

Estas carpetas no forman parte de las rutas ni de la ejecución de PawSys. Son material auxiliar para herramientas compatibles. `backend/scripts/` está presente, pero actualmente no contiene scripts de aplicación.

## 4. Frontend (`frontend/`)

La entrada principal `index.html` carga la aplicación React. `ficha.html`
mantiene una entrada directa a la ficha clínica. Los módulos de interfaz se
encuentran en `src/aplicacion/`:

| Ruta | Responsabilidad |
|---|---|
| `App.tsx` | Rutas y controles de acceso por rol |
| `paginas/` | Inicio, agenda, pacientes, ficha, historias, propietarios, equipo, caja y pagos |
| `componentes/` | Navegación, formularios, tarjetas, estados y elementos visuales reutilizables |
| `hooks/` | Carga de datos, sesión y operaciones de pantalla |
| `contextos/` | Datos compartidos por las páginas autenticadas |
| `servicios/api.ts` | Solicitudes HTTP, sesión, errores y autorización por PIN |
| `tipos.ts` | Tipos de datos de la API y las pantallas |
| `tailwind.config.cjs` | Tokens visuales del sistema de diseño |
| `DESIGN.md` | Reglas visuales y alcance de la interfaz |

`package.json` define `build` para compilar la aplicación React y `start`
para servirla con Vite durante el desarrollo. Los artefactos en `dist/` se
regeneran y no deben editarse manualmente.

## 5. Carpetas generadas o locales

- `backend/node_modules/` y `frontend/node_modules/`: paquetes instalados por npm; se regeneran con la instalación.
- `backend/dist/` y `frontend/dist/`: salida compilada; no debe editarse a mano.
- `backend/.env`: archivo local ignorado por Git, con valores sensibles. Mantén su contenido privado y utiliza `.env.example` como plantilla.
- `GUIA-PRUEBAS-MANUALES.md`: está en el `.gitignore` de la raíz a petición del usuario. Git no la incluirá en commits mientras siga ignorada; el archivo puede seguir existiendo localmente.

## 6. Flujo entre piezas

1. `herramientas/iniciar-desarrollo.mjs` inicia el servidor Nest y el servidor estático del frontend.
2. `frontend/index.html` carga React y la configuración de Vite.
3. `App.tsx` resuelve la sesión y presenta rutas y pantallas permitidas por rol.
4. Los servicios frontend llaman a los controladores Nest con el token JWT en rutas privadas.
5. Los controladores dirigen la operación al servicio de dominio; los guardas verifican JWT/rol y los DTOs validan entradas.
6. `PrismaService` consulta MySQL conforme a los modelos definidos en `backend/schema.prisma`.
7. El estado compartido actualiza las pantallas después de una operación o recarga.

## 7. Archivos que normalmente no se editan para cambiar funcionalidades

- No edites `node_modules/`: son paquetes de terceros instalados por npm.
- No edites archivos de `dist/`: se regeneran al compilar.
- No reemplaces `package-lock.json` manualmente; npm lo actualiza al cambiar dependencias.
- No publiques `backend/.env`, tokens JWT, contraseñas ni datos bancarios privados.
- Cambia los modelos de base de datos en `backend/schema.prisma`, y luego genera el cliente Prisma y evalúa con cuidado cómo aplicar cambios a la base existente.

## Referencias

- [README general](./README.md)
- [README del backend](./backend/README.md)
- [README del frontend](./frontend/README.md)
- [Reporte del backend](./backend/REPORTE_BACKEND.md)
