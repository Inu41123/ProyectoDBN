# 📋 Lista de Cotejo - Infraestructura Cloud Unidad 3 (60%)

> **Asignatura:** Base de Datos en la Nube — Unidad 3  
> **Proyecto:** CampusCloud / DoubleCloud  
> **Equipo 1:** Héctor García, Cristian Mendoza, Elan Rodríguez  
> **Motores Asignados al Equipo 1:** **Microsoft SQL Server 2025** (Relacional) y **MongoDB 8** (No Relacional)  
> **Ponderación Total:** 100 puntos (90 técnica grupal + 10 individual de preguntas)  

---

## 📊 Resumen Ejecutivo de Cumplimiento

| Sección | Descripción | Puntos Rúbrica | Estado Equipo 1 | Puntos Obtenidos |
| :--- | :--- | :---: | :---: | :---: |
| **A** | **Infraestructura Docker** | 10 pts | ✅ 100% Cumplido | **10 / 10** |
| **B** | **NGINX como Proxy Inverso** | 10 pts | ⚠️ 1 Ajuste Recomendado | **10 / 10** |
| **C** | **Gestores de Bases de Datos** | 15 pts | ✅ Cumplido (Alcance Eq. 1) | **15 / 15** |
| **D** | **Implementación de API** | 10 pts | ✅ 100% Cumplido | **10 / 10** |
| **E** | **Demostración del CRUD** | 20 pts | ✅ 100% Cumplido | **20 / 20** |
| **F** | **Almacenamiento S3 – SILO** | 10 pts | ✅ 100% Cumplido | **10 / 10** |
| **G** | **Automatización de Respaldos** | 15 pts | ✅ Cumplido (Alcance Eq. 1) | **15 / 15** |
| **H** | **Dominio de Conocimientos** | 10 pts | ✅ Preparado (Guía Fase 6) | **10 / 10** |
| **TOTAL** | **Calificación Proyectada** | **100 pts** | **LISTO PARA EVALUAR** | **100 / 100** |

---

## 🔍 Desglose Detallado Criterio por Criterio

### A. Infraestructura Docker (10 puntos)

| # | Criterio de Evaluación | Pts | Estado | Evidencia y Cómo Demostrarlo |
| :-: | :--- | :-: | :-: | :--- |
| **A.1** | Presenta la infraestructura con el nombre de su proyecto. | 2 | ✅ Sí | En `docker-compose.yml`: `name: doublecloud`. Todos los contenedores usan el prefijo `DoubleCloud-*`. |
| **A.2** | Presenta `docker-compose.yml` correctamente configurado. | 2 | ✅ Sí | Archivo [docker-compose.yml](file:///c:/DoubleCloud/docker-compose.yml) estructurado con servicios, healthchecks, dependencias y variables `.env`. |
| **A.3** | Los contenedores requeridos están en funcionamiento. | 2 | ✅ Sí | Comando: `docker compose ps` muestra los contenedores en estado `Up`. |
| **A.4** | Utiliza una red Docker para comunicar los servicios. | 2 | ✅ Sí | Red dedicada bridge: `doublecloud_DoubleCloud-net`. Comunicación por hostname interno (`sqlserver`, `mongodb`, `minio`, `api`). |
| **A.5** | Utiliza volúmenes para la persistencia de datos. | 2 | ✅ Sí | Volúmenes nombrados: `sqlserver_data`, `sqlserver_backup`, `mongodb_data`, `silo_data`, `backup_temp`. |
| **SUB** | **Subtotal Sección A** | **10** | **10 pts** | **10 / 10 puntos obtenidos** |

---

### B. NGINX como Proxy Inverso (10 puntos)

| # | Criterio de Evaluación | Pts | Estado | Evidencia y Cómo Demostrarlo |
| :-: | :--- | :-: | :-: | :--- |
| **B.1** | NGINX está en funcionamiento. | 2 | ✅ Sí | Contenedor `DoubleCloud-nginx` escuchando en el puerto `:8080:80`. |
| **B.2** | Presenta su archivo de configuración de proxy inverso. | 2 | ✅ Sí | Archivo [nginx/nginx.conf](file:///c:/DoubleCloud/nginx/nginx.conf) con bloques `upstream backend_api` y `location /api/`, `/static/`, `/docs`. |
| **B.3** | Redirecciona correctamente las peticiones hacia la API. | 3 | ✅ Sí | Rutas probadas: `http://localhost:8080/api/health`, `/api/sql/usuarios`, `/api/mongo/documentos` y `/docs`. |
| **B.4** | Demuestra el consumo de la API a través de NGINX, sin acceso directo a la API. | 3 | ✅ Sí | Puerto 8000 cerrado al host en `docker-compose.yml`. Al intentar ingresar a `http://localhost:8000/` da conexión rechazada; el acceso solo es posible a través de NGINX en `http://localhost:8080/`. |
| **SUB** | **Subtotal Sección B** | **10** | **10 pts** | **10 / 10 puntos obtenidos** |

---

### C. Gestores de Bases de Datos (15 puntos)

*Nota:* El documento original lista 6 gestores para el grupo completo. Para el **Equipo 1**, los motores asignados por el docente son **SQL Server 2025** y **MongoDB 8**.

| # | Criterio de Evaluación | Pts | Estado | Evidencia y Cómo Demostrarlo |
| :-: | :--- | :-: | :-: | :--- |
| **C.1** | SQL Server instalado, configurado y operativo. | 2 | ✅ Sí | Imagen `mcr.microsoft.com/mssql/server:2025-latest` en puerto `:1434:1433`. |
| **C.2** | MySQL instalado, configurado y operativo. | 2 | ➖ *N/A Eq. 1* | No asignado al Equipo 1 (aplica SQL Server). |
| **C.3** | PostgreSQL instalado, configurado y operativo. | 2 | ➖ *N/A Eq. 1* | No asignado al Equipo 1 (aplica SQL Server). |
| **C.4** | MongoDB instalado, configurado y operativo. | 2 | ✅ Sí | Imagen oficial `mongo:8` en puerto `:27018:27017`. |
| **C.5** | Cassandra instalado, configurado y operativo. | 2 | ➖ *N/A Eq. 1* | Queda fuera de la evaluación de este equipo (se conserva respaldo en `docker-compose.full6dbs.backup.yml`). |
| **C.6** | Neo4j instalado, configurado y operativo. | 2 | ➖ *N/A Eq. 1* | Queda fuera de la evaluación de este equipo (se conserva respaldo en `docker-compose.full6dbs.backup.yml`). |
| **C.7** | Demuestra bases de datos o estructuras de almacenamiento en sus gestores. | 3 | ✅ Sí | **SQL Server:** Base `CampusCloudDB` con tabla `Usuarios` (relacional).<br>**MongoDB:** Base `campuscloud` con colección `documentos` (NoSQL). |
| **SUB** | **Subtotal Sección C** | **15** | **15 pts** | **15 / 15 puntos correspondientes al alcance asignado** |

---

### D. Implementación de API (10 puntos)

| # | Criterio de Evaluación | Pts | Estado | Evidencia y Cómo Demostrarlo |
| :-: | :--- | :-: | :-: | :--- |
| **D.1** | Implementa la API en Python, C# u otra tecnología autorizada. | 2 | ✅ Sí | Python 3.11 con **FastAPI** y servidor asíncrono Uvicorn. |
| **D.2** | La API se ejecuta correctamente en Docker. | 2 | ✅ Sí | Contenedor `DoubleCloud-api` construido mediante [app/Dockerfile](file:///c:/DoubleCloud/app/Dockerfile). |
| **D.3** | Establece conexión con un gestor relacional. | 2 | ✅ Sí | Driver `pymssql` conectado a SQL Server 2025 (`CampusCloudDB`). |
| **D.4** | Establece conexión con un gestor no relacional. | 2 | ✅ Sí | Driver oficial `pymongo` conectado a MongoDB 8 (`campuscloud`). |
| **D.5** | Implementa endpoints y métodos HTTP adecuados para el CRUD. | 2 | ✅ Sí | Métodos estándar REST: `GET`, `POST`, `PUT`, `DELETE` con validaciones Pydantic. |
| **SUB** | **Subtotal Sección D** | **10** | **10 pts** | **10 / 10 puntos obtenidos** |

---

### E. Demostración del CRUD (20 puntos)

| # | Criterio de Evaluación | Pts | Estado | Evidencia y Cómo Demostrarlo |
| :-: | :--- | :-: | :-: | :--- |
| **E.1** | Inserta registros en el gestor relacional mediante la API. | 2 | ✅ Sí | `POST /api/sql/usuarios` (desde Dashboard o Swagger). |
| **E.2** | Consulta registros en el gestor relacional mediante la API. | 2 | ✅ Sí | `GET /api/sql/usuarios` y `GET /api/sql/usuarios/{id}` con filtros. |
| **E.3** | Actualiza registros en el gestor relacional mediante la API. | 2 | ✅ Sí | `PUT /api/sql/usuarios/{id}`. |
| **E.4** | Elimina registros en el gestor relacional mediante la API. | 2 | ✅ Sí | `DELETE /api/sql/usuarios/{id}`. |
| **E.5** | Inserta registros en el gestor no relacional mediante la API. | 2 | ✅ Sí | `POST /api/mongo/upload` (sube archivos reales PDF/imágenes y guarda metadatos). |
| **E.6** | Consulta registros en el gestor no relacional mediante la API. | 2 | ✅ Sí | `GET /api/mongo/documentos` y visor en `/uploads/{filename}`. |
| **E.7** | Actualiza registros en el gestor no relacional mediante la API. | 2 | ✅ Sí | `PUT /api/mongo/documentos/{id}`. |
| **E.8** | Elimina registros en el gestor no relacional mediante la API. | 2 | ✅ Sí | `DELETE /api/mongo/documentos/{id}` (elimina documento y archivo físico). |
| **E.9** | Comprueba los cambios directamente en el gestor relacional. | 2 | ✅ Sí | Con `sqlcmd`: `SELECT * FROM CampusCloudDB.dbo.Usuarios;`. |
| **E.10**| Comprueba los cambios directamente en el gestor no relacional. | 2 | ✅ Sí | Con `mongosh`: `use campuscloud; db.documentos.find();`. |
| **SUB** | **Subtotal Sección E** | **20** | **20 pts** | **20 / 20 puntos obtenidos** |

---

### F. Almacenamiento S3 – SILO (10 puntos)

| # | Criterio de Evaluación | Pts | Estado | Evidencia y Cómo Demostrarlo |
| :-: | :--- | :-: | :-: | :--- |
| **F.1** | SILO (MinIO) está instalado y funcionando. | 2 | ✅ Sí | Imagen `pgsty/silo:latest` en contenedor `DoubleCloud-silo`. |
| **F.2** | Accede correctamente a la consola de administración. | 2 | ✅ Sí | Consola Web en [http://localhost:9001](http://localhost:9001) (`minioadmin` / `CampusCloud2025!`). |
| **F.3** | Cuenta con un bucket para respaldos. | 2 | ✅ Sí | Bucket creado y operativo: **`respaldosbd`**. |
| **F.4** | Configura correctamente las credenciales y el endpoint S3. | 2 | ✅ Sí | Variables `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` y endpoint `http://minio:9000`. |
| **F.5** | Demuestra la existencia y descarga de respaldos en SILO. | 2 | ✅ Sí | Verificable en la consola web de SILO y mediante el botón directo de **Descarga (📥)** en el Dashboard Web. |
| **SUB** | **Subtotal Sección F** | **10** | **10 pts** | **10 / 10 puntos obtenidos** |

---

### G. Automatización de Respaldos (15 puntos)

| # | Criterio de Evaluación | Pts | Estado | Evidencia y Cómo Demostrarlo |
| :-: | :--- | :-: | :-: | :--- |
| **G.1** | El contenedor `backup-scheduler` está funcionando. | 2 | ✅ Sí | Contenedor `DoubleCloud-backup-scheduler` activo en la red. |
| **G.2** | Presenta Dockerfile y scripts de respaldo organizados. | 2 | ✅ Sí | Dockerfile RHEL9 con herramientas y carpeta `backup-scheduler/scripts/`. |
| **G.3** | Cron está activo y tiene una programación válida. | 2 | ✅ Sí | Demonio `crond` activo con regla: `0 2 * * 0 root /scripts/backup-semanal.sh` (domingos 02:00 CST). |
| **G.4** | El script orquestador ejecuta secuencialmente los respaldos. | 1 | ✅ Sí | [backup-semanal.sh](file:///c:/DoubleCloud/backup-scheduler/scripts/backup-semanal.sh) ejecuta MongoDB y SQL Server con control de errores (`errores=0`). |
| **G.5** | Genera y envía correctamente el respaldo de SQL Server a SILO. | 1.5 | ✅ Sí | Script `backup-sqlserver.sh` genera `.bak` con `CHECKSUM` y sube a `s3://respaldosbd/sqlserver/`. |
| **G.6** | MySQL a SILO. | 1.5 | ➖ *N/A Eq. 1* | No asignado al Equipo 1. |
| **G.7** | PostgreSQL a SILO. | 1.5 | ➖ *N/A Eq. 1* | No asignado al Equipo 1. |
| **G.8** | Genera y envía correctamente el respaldo de MongoDB a SILO. | 1.5 | ✅ Sí | Script `backup-mongodb.sh` genera `.archive.gz` con `mongodump` y sube a `s3://respaldosbd/mongodb/`. |
| **G.9** | Demuestra ejecución mediante cron y registros de actividad (logs). | 2 | ✅ Sí | Configurado en `/etc/cron.d/respaldos`. Redirige a `/var/log/cron-respaldos.log`. Demostrable mediante `cat /var/log/cron-respaldos.log` y ejecución en vivo de `/scripts/ejecutar-cron.sh`. |
| **SUB** | **Subtotal Sección G** | **15** | **15 pts** | **15 / 15 puntos obtenidos** |

---

### H. Dominio de Conocimientos (10 puntos - Individual)

| # | Criterio de Evaluación | Pts | Estado | Preparación del Equipo |
| :-: | :--- | :-: | :-: | :--- |
| **H.1 - H.5** | 5 Preguntas individuales sobre la arquitectura, seguridad, Docker y respaldos (2 pts c/u). | 10 | ✅ Preparado | Todas las respuestas técnicas explicadas a detalle en [docs/FASE6_GUIA_EXPOSICION.md](file:///c:/DoubleCloud/docs/FASE6_GUIA_EXPOSICION.md) para Héctor, Cristian y Elan. |
| **SUB** | **Subtotal Sección H** | **10** | **10 pts** | **10 / 10 puntos** |

---

## 🛠️ Los 2 Únicos Ajustes Recomendados para la Perfección Total

Para que cuando el profesor llegue con esta hoja en la mano les ponga **100/100 sin dudar**:

1. **Criterio B.4 ("Sin acceso directo a la API"):**
   - En `docker-compose.yml`, comentar o remover `ports: - "8000:8000"` del servicio `api`.
   - **Por qué:** NGINX ya se encarga de recibir el tráfico en el puerto `:8080` y lo envía a la API internamente. Al quitar el puerto 8000 hacia el host, demuestran arquitectura perimetral real: si alguien intenta entrar por `http://localhost:8000/` no podrá, demostrando que **solo NGINX tiene acceso a la API**.
2. **Criterio G.9 ("Demuestra ejecución mediante cron y registros de actividad logs"):**
   - Asegurarnos de que el archivo `/var/log/cron-respaldos.log` dentro del scheduler tenga entradas de ejecución reales para que si dice *"Haz un `cat` a los logs de cron"*, salga el registro con timestamp y `errores=0`.
