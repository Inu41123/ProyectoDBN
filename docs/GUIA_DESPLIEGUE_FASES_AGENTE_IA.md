# 🚀 Guía Maestra de Fases para Despliegue de Infraestructura Cloud (Prompt Playbook para Agentes de IA)

> **Materia:** Base de Datos en la Nube  
> **Objetivo:** Orquestar, desarrollar y validar de forma autónoma una arquitectura de infraestructura en la nube contenerizada que cumpla al 100% con la **Lista de Cotejo de Evaluación de Unidad 3**.  
> **Uso:** Copia este documento completo y proporciónaselo a tu Agente de IA (Antigravity, Cursor, Claude Code, ChatGPT, etc.) como especificación técnica paso a paso.

---

## 🤖 Prompt de Inicio para el Agente de IA

```text
Actúa como un Arquitecto de Infraestructura Cloud y Desarrollador Full-Stack Senior.
Tu objetivo es implementar y verificar la infraestructura para la materia "Base de Datos en la Nube" siguiendo estrictamente las 6 Fases descritas en este documento. 
Debes garantizar que cada fase quede probada antes de avanzar a la siguiente y que el proyecto cumpla todos los criterios de la Lista de Cotejo de la Unidad 3.
```

---

## 📐 1. Arquitectura General del Sistema

El sistema implementa una arquitectura desacoplada de microservicios con seguridad perimetral:

```
[ Cliente / Navegador ]
         │ (Único puerto público expuesto: :8080)
         ▼
┌────────────────────────────────────────────────────────┐
│               DoubleCloud-nginx (Gateway)              │
│       Reverse Proxy en :8080 con buffer de 100MB       │
└──────────────────────────┬─────────────────────────────┘
                           │ (Red Interna Docker Bridge)
                           ▼
┌────────────────────────────────────────────────────────┐
│               DoubleCloud-api (FastAPI)                │
│    Sin puertos expuestos al host (Criterio B.4)        │
│   Dashboard Web + OpenAPI Swagger en /docs + CRUD REST │
└──────────────┬───────────────────────────┬─────────────┘
               │                           │
               ▼ (Puerto 1433)             ▼ (Puerto 27017)
┌───────────────────────────┐ ┌──────────────────────────┐
│   Motor Relacional (SQL)  │ │ Motor NoSQL (Documental) │
│   (Ej: SQL Server 2025)   │ │      (Ej: MongoDB 8)     │
└──────────────┬────────────┘ └────────────┬─────────────┘
               │                           │
               │ (Volumen sql_backup)      │ (Stream mongodump)
               ▼                           ▼
┌────────────────────────────────────────────────────────┐
│        DoubleCloud-backup-scheduler (Agente)           │
│    Linux Crond (Dom 02:00 CST) + DB Clients + AWS CLI  │
│   Registra auditoría en /var/log/cron-respaldos.log    │
└──────────────────────────┬─────────────────────────────┘
                           │ (S3 API :9000 / Web :9001)
                           ▼
┌────────────────────────────────────────────────────────┐
│           DoubleCloud-silo (Almacenamiento S3)         │
│          Bucket de almacenamiento: respaldosbd         │
└────────────────────────────────────────────────────────┘
```

---

## 🛠️ 2. Especificación Técnica por Fases

---

### 🟢 FASE 1: Infraestructura Base y Orquestación Docker
**Criterios de Evaluación Cubiertos:** `A.1, A.2, A.3, A.4, A.5, C.1-C.7` (25 Puntos)

1. **Estructura de Directorios del Proyecto:**
   ```text
   mi-proyecto/
   ├── .env.example
   ├── .env
   ├── .gitignore
   ├── docker-compose.yml
   ├── app/
   │   ├── Dockerfile
   │   ├── requirements.txt
   │   ├── main.py
   │   ├── database.py
   │   ├── models.py
   │   ├── templates/index.html
   │   ├── static/js/app.js
   │   └── uploads/
   ├── nginx/
   │   └── nginx.conf
   ├── backup-scheduler/
   │   ├── Dockerfile
   │   └── scripts/
   │       ├── respaldos.cron
   │       ├── backup-semanal.sh
   │       ├── server.py
   │       └── scripts por motor...
   ├── backups/
   └── docs/
   ```

2. **Configuración de `docker-compose.yml`:**
   - Definir `name: <nombre_proyecto>`.
   - Crear una red bridge compartida: `DoubleCloud-net`.
   - Configurar volúmenes con nombre para cada motor y para SILO (`sql_data`, `mongo_data`, `silo_data`, `backup_temp`).
   - Usar un archivo [.env](file:///c:/DoubleCloud/.env) para no quemar contraseñas en el compose.
   - Contenedor SILO S3 usando la imagen oficial `pgsty/silo:latest` con puertos `:9000` (API) y `:9001` (Consola Web).

3. **Verificación de Fase 1:**
   ```powershell
   docker compose up -d
   docker compose ps
   ```
   *Condición de éxito:* Todos los contenedores deben reportar estado `Up`.

---

### 🟢 FASE 2: Backend API Políglota y Endpoints CRUD
**Criterios de Evaluación Cubiertos:** `D.1 a D.5` y `E.1 a E.10` (30 Puntos)

1. **Tecnología Recomendada:** Python 3.11 con **FastAPI** + **Uvicorn** + Jinja2 Templates.
2. **Conexiones a Bases de Datos (`database.py`):**
   - Motor Relacional: Driver nativo (ej. `pymssql` para SQL Server, `psycopg2` para Postgres, o `mysql-connector`).
   - Motor NoSQL: Driver oficial (ej. `pymongo` para MongoDB).
   - Incluir función `init_databases()` con reintentos para esperar a que los motores estén listos al arrancar.
3. **Endpoints CRUD Obligatorios:**
   - **Relacional (`/api/sql/...`):** Entidad de negocio (ej. `Usuarios` o `Alumnos`) con `GET`, `POST`, `PUT`, `DELETE`.
   - **No Relacional (`/api/mongo/...`):** Colección documental con subida real de ficheros (`POST /api/mongo/upload`) guardando metadatos (`filename`, `content_type`, `size`, `hash_md5`, `timestamp`) y permitiendo ver el documento físico con un visor en navegador (`/uploads/{filename}`).
4. **Validación con Pydantic:** Modelos estrictos para validar tipos de datos y evitar inyecciones.

5. **Verificación de Fase 2:**
   - Probar los 4 métodos HTTP en ambos motores.
   - Subir un archivo PDF o imagen real y verificar que se visualiza en el navegador.

---

### 🟢 FASE 3: Gateway NGINX y Seguridad Perimetral
**Criterios de Evaluación Cubiertos:** `B.1, B.2, B.3, B.4` (10 Puntos)

1. **Configuración de `nginx/nginx.conf`:**
   ```nginx
   events { worker_connections 1024; }
   http {
       include mime.types;
       client_max_body_size 100M; # Soporte para archivos pesados
       upstream backend_api { server api:8000; }
       server {
           listen 80;
           location /api/ { proxy_pass http://backend_api/api/; proxy_set_header Host $host; }
           location /docs { proxy_pass http://backend_api/docs; proxy_set_header Host $host; }
           location /openapi.json { proxy_pass http://backend_api/openapi.json; }
           location /uploads/ { proxy_pass http://backend_api/uploads/; }
           location /static/ {
               proxy_pass http://backend_api/static/;
               add_header Cache-Control "no-cache, no-store, must-revalidate";
           }
           location / { proxy_pass http://backend_api/; proxy_set_header Host $host; }
       }
   }
   ```
2. **REGLA DE ORO DE SEGURIDAD (Criterio B.4):**
   - **NO expongas el puerto 8000 de la API al host.** En `docker-compose.yml`, comenta la sección `ports:` del servicio `api`.
   - La API solo debe ser accesible internamente a través de NGINX en el puerto `:8080`.

3. **Verificación de Fase 3:**
   ```powershell
   # 1. Debe fallar (acceso directo bloqueado):
   curl.exe http://localhost:8000/
   # 2. Debe responder con éxito (a través del Gateway):
   curl.exe http://localhost:8080/api/health
   ```

---

### 🟢 FASE 4: Agente Scheduler de Respaldos (Crond + CLI)
**Criterios de Evaluación Cubiertos:** `G.1, G.2, G.3` (6 Puntos)

1. **Construcción del Contenedor `backup-scheduler` (Dockerfile):**
   - Usar imagen base Linux ligera pero compatible con herramientas corporativas (ej. Oracle Linux 9 / RHEL 9 o Debian).
   - Instalar:
     - Demonio de tareas programadas: `cronie`.
     - Clientes oficiales de base de datos según los motores asignados (`mongodump`, `sqlcmd`, `mysqldump`, `pg_dump`).
     - Cliente oficial **AWS CLI v2**.
     - Python 3 para microservicios internos.
2. **Configuración de Crond (`respaldos.cron`):**
   ```cron
   0 2 * * 0 root /scripts/backup-semanal.sh >> /var/log/cron-respaldos.log 2>&1
   ```
   *Frecuencia:* Domingos a las 02:00 AM CST con zona horaria configurada (`TZ=America/Mexico_City`).
3. **Volumen Compartido para SQL Server (Si aplica):**
   - Montar el volumen `sql_backup` tanto en el contenedor de SQL Server (`/var/opt/mssql/backup`) como en el scheduler (`/sqlserver-backups`) para que el scheduler pueda leer el archivo `.bak` generado y transferirlo a S3.

---

### 🟢 FASE 5: Pipeline a SILO S3 y Verificación de Integridad
**Criterios de Evaluación Cubiertos:** `F.1 a F.5` y `G.4 a G.9` (19 Puntos)

1. **Creación del Bucket:**
   - Asegurar que exista el bucket **`respaldosbd`** en SILO S3.
2. **Scripts Desacoplados de Respaldo:**
   - Cada motor tiene su propio script (ej. `backup-mongodb.sh`, `backup-sqlserver.sh`).
   - El respaldo de SQL Server debe generarse con `WITH CHECKSUM` y validarse con `RESTORE VERIFYONLY` antes de subirlo a S3.
   - El respaldo de MongoDB debe usar `mongodump --archive --gzip`.
   - Subir a S3 usando: `aws --endpoint-url http://minio:9000 s3 cp ... s3://respaldosbd/<motor>/`.
3. **Orquestador Central (`backup-semanal.sh`):**
   - Implementar control de concurrencia mediante mutex (`mkdir /backups/backup-semanal.lock`).
   - Ejecutar los scripts secuencialmente.
   - Retornar código de salida `0` si no hubo errores (`errores=0`).
4. **REGLA DE AUDITORÍA (Criterio G.9):**
   - Registrar la salida en `/var/log/cron-respaldos.log` y en `/backups/cron-respaldos.log`.
   - Mantener un historial fechado con timestamps para demostrar que el cron tiene registros históricos de actividad.

5. **Verificación de Fase 5:**
   ```powershell
   # Ejecutar respaldo manual:
   docker exec DoubleCloud-backup-scheduler sh /scripts/backup-semanal.sh
   # Listar objetos en S3:
   docker exec DoubleCloud-backup-scheduler aws --endpoint-url http://minio:9000 s3 ls s3://respaldosbd/ --recursive --human-readable
   # Ver logs históricos:
   docker exec DoubleCloud-backup-scheduler cat /var/log/cron-respaldos.log
   ```

---

### 🟢 FASE 6: Dashboard Web, Monitoreo y Verificación Visual
**Criterios de Evaluación Cubiertos:** `H.1 a H.5` y Excelencia Visual (10 Puntos)

1. **Interfaz Web Responsiva (Bootstrap 5 Dark Mode):**
   - **Pestaña 1 (Motor Relacional):** Tabla interactiva con filtro de roles, modales para nuevo usuario, edición y eliminación.
   - **Pestaña 2 (Motor NoSQL):** Cargador drag-and-drop con subida de archivos múltiples, tabla con metadatos y visor integrado.
   - **Pestaña 3 (Respaldos S3):**
     - Botón destacado: **"⚡ Ejecutar Respaldo Manual Ahora"** (con spinner de carga).
     - Consola estilo terminal integrada en la web que muestra la salida de `backup-semanal.sh` en vivo.
     - Botón: **"📄 Ver Logs de Cron"** para consultar el historial de `/var/log/cron-respaldos.log`.
     - Tabla interactiva de los respaldos existentes en SILO S3 con botón de **Descarga directa (📥)**.
2. **Tarjetas de Estadísticas (KPIs) en la Cabecera:**
   - Total de registros en BD Relacional.
   - Total de archivos en BD NoSQL.
   - Total de respaldos almacenados en SILO S3.
   - Espacio total ocupado en MB.
3. **Monitor de Salud en Vivo ("Estado Nube"):**
   - Endpoint `GET /api/health/detailed` que mide la latencia de respuesta (ms) y disponibilidad de cada contenedor.

---

## 📋 3. Matriz de Autoverificación contra la Lista de Cotejo

Antes de presentar el proyecto ante el docente, ejecuta este checklist:

- [ ] **A. Infraestructura Docker (10 pts):** `docker compose ps` muestra todos los contenedores activos en la red bridge.
- [ ] **B. NGINX Proxy Inverso (10 pts):** `http://localhost:8080/` responde, mientras que `http://localhost:8000/` da conexión rechazada (Criterio B.4).
- [ ] **C. Gestores de BD (15 pts):** Los motores asignados tienen sus bases de datos creadas y con datos de prueba.
- [ ] **D. Implementación API (10 pts):** FastAPI en Python corriendo en Docker con endpoints REST completos.
- [ ] **E. Demostración CRUD (20 pts):** Se pueden crear, leer, actualizar y borrar registros en ambos motores desde la web y por consola.
- [ ] **F. Almacenamiento S3 (10 pts):** Consola de SILO en `:9001` operativa, bucket `respaldosbd` creado y archivos descargables.
- [ ] **G. Automatización de Respaldos (15 pts):** `cat /etc/cron.d/respaldos` muestra la regla, `backup-semanal.sh` da `errores=0` y `cat /var/log/cron-respaldos.log` tiene registros históricos.
- [ ] **H. Dominio de Conocimientos (10 pts):** El equipo domina las respuestas a por qué se usó NGINX, cómo opera el scheduler y cómo se valida la integridad de los datos.
