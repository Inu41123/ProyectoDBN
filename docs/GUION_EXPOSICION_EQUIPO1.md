# 🎙️ Guión Oficial de Exposición: Equipo 1 (CampusCloud)
### Basado en la Lista de Cotejo de Evaluación — Unidad 3 (60%)

> **Duración total sugerida:** 6 a 8 minutos  
> **Integrantes y Roles:**
> * **Héctor:** Infraestructura Docker y Gateway NGINX *(Secciones A y B)*
> * **Cristian:** API Central FastAPI y Persistencia en BD *(Secciones C, D y E)*
> * **Elan:** Almacenamiento SILO S3 y Automatización Cron *(Secciones F y G)*
> * **Todos:** Preguntas Individuales *(Sección H)*

---

## 🖥️ Preparativos antes de pasar al frente (1 Minuto)

Tengan listas únicamente **2 ventanas** en la computadora:
1. **Ventana 1 (Navegador):** Abierta en `http://localhost:8080/` con las pestañas de la aplicación.
2. **Ventana 2 (Consola o la pestaña Terminal Cloud):** Lista para mostrar los comandos sin titubear.

---

## 🎬 PARTE 1: Infraestructura Docker y Gateway NGINX
**👤 Expone:** **HÉCTOR** *(Secciones A y B — 20 Puntos)*

### 1.1 Introducción y Docker (Sección A)
* **Qué mostrar en pantalla:** La terminal con el comando `docker compose ps` (o la pestaña *Terminal Cloud* de la web).
* **Qué decir:**
  > *"Buenas tardes, profesor. Nuestro proyecto es **CampusCloud**, desarrollado por el Equipo 1. Implementamos una arquitectura contenerizada en Docker Compose bajo una red privada interna tipo bridge llamada `DoubleCloud-net`. Como puede observar en la tabla, tenemos 6 microservicios en estado activo: NGINX como proxy perimetral, la API central en Python, los motores asignados a nuestro equipo (SQL Server 2025 y MongoDB 8), el almacenamiento de objetos SILO compatible con S3 y nuestro agente de respaldos programados. Todos los datos sensibles residen en volúmenes persistentes gestionados por Docker para evitar pérdida de información ante cualquier reinicio."*

### 1.2 Demostración del Criterio B.4 (Sin Acceso Directo a la API)
* **Qué mostrar en pantalla:**
  1. Abre una pestaña nueva en el navegador y escribe: `http://localhost:8000/`.  
     *(Muestra que la pantalla dice: "No se puede conectar / Conexión rechazada")*.
  2. Luego regresa a `http://localhost:8080/` y dale clic a **"Swagger API"** (`:8080/docs`).  
     *(Muestra que a través de NGINX sí responde de inmediato)*.
* **Qué decir:**
  > *"Para cumplir estrictamente con el Criterio B.4 de seguridad perimetral, nuestra API no tiene puertos expuestos hacia el exterior. Si intentamos ingresar directamente por el puerto 8000 la conexión es rechazada. Todo el tráfico web, la documentación OpenAPI y el consumo de endpoints pasan obligatoriamente a través de nuestro Gateway NGINX en el puerto 8080 con un límite de subida configurado de 100 Megabytes."*

---

## 🎬 PARTE 2: API Central y Persistencia Políglota
**👤 Expone:** **CRISTIAN** *(Secciones C, D y E — 45 Puntos)*

### 2.1 Conexión Políglota y Métricas (Secciones C y D)
* **Qué mostrar en pantalla:** Pestaña principal de la web `http://localhost:8080/`. Muestra las tarjetas superiores de KPIs y dale clic al botón verde superior **"🟢 Estado Nube"**.
* **Qué decir:**
  > *"Nuestra API central fue desarrollada en Python con FastAPI y modelos estrictos de validación con Pydantic. Diseñamos un esquema de persistencia políglota para aprovechar lo mejor de ambos paradigmas: SQL Server 2025 para el modelo relacional transaccional y MongoDB 8 para la capa documental no estructurada. En el panel superior integramos un monitor de salud que mide la latencia de respuesta en milisegundos hacia ambos motores y hacia el almacenamiento S3, confirmando disponibilidad del 100%."*

### 2.2 Demostración del CRUD (Sección E)
* **Qué mostrar en pantalla:**
  1. **En SQL Server (Pestaña 1):** Muestra la tabla de usuarios con Héctor, Cristian y Elan. Dale a **"Nuevo Usuario"**, crea uno rápido (ej. `Pedro`, `pedro@test.com`, Docente) y muestra cómo se agrega a la tabla.
  2. **En MongoDB (Pestaña 2):** Dale a **"Subir Archivos Reales"**, selecciona cualquier PDF o imagen. Muestra cómo se genera su hash MD5, tamaño y fecha, y dale clic a **"Ver Documento"** para que se abra en el visor integrado del navegador.
* **Qué decir:**
  > *"El CRUD está completamente operativo mediante endpoints REST estándar: en SQL Server gestionamos altas, bajas, consultas y modificaciones de usuarios con integridad referencial. En MongoDB gestionamos el almacenamiento físico de ficheros y el registro de metadatos, permitiendo previsualizar los archivos reales directamente en el navegador."*

---

## 🎬 PARTE 3: Almacenamiento S3 y Automatización Cron
**👤 Expone:** **ELAN** *(Secciones F y G — 25 Puntos)*

### 3.1 Almacenamiento SILO S3 (Sección F)
* **Qué mostrar en pantalla:** Abre la pestaña de la consola SILO en `http://localhost:9001` (o en la web dale clic al botón superior azul *SILO S3*). Entra al bucket `respaldosbd`.
* **Qué decir:**
  > *"Para el almacenamiento en la nube utilizamos SILO, un servidor compatible con el protocolo Amazon S3 que opera en el puerto 9000 para API y 9001 para consola web. En nuestro bucket `respaldosbd` mantenemos organizadas las carpetas de respaldos para MongoDB y SQL Server con políticas de lectura y escritura seguras."*

### 3.2 Agente Scheduler y Demostración en Vivo (Sección G)
* **Qué mostrar en pantalla:** Entra a la pestaña **"Respaldos Cloud"** (o a la pestaña **"Terminal Cloud"**) de la web.
* **Pasos a ejecutar:**
  1. Dale clic al botón rápido **`[ 📋 Regla Cron ]`** (o muestra la tarjeta de programación):
     > *"Aquí se comprueba nuestra regla del demonio crond en Linux: `0 2 * * 0`, configurada para ejecutarse automáticamente cada domingo a las 2:00 AM en zona horaria America/Mexico_City."*
  2. Dale clic al botón amarillo **"⚡ Ejecutar Respaldo Manual Ahora"** (o al atajo `[ ⚡ Backup Ahora ]`):
     *(Deja que corra 2 segundos y termine con `CORRECTO: MongoDB`, `CORRECTO: SQLServer`, `errores=0`)*.
     > *"Al activarse el respaldo, el orquestador ejecuta los scripts secuencialmente: en MongoDB genera un volcado binario comprimido con `mongodump`, y en SQL Server ejecuta `BACKUP DATABASE WITH CHECKSUM`, validando la integridad del archivo `.bak` con `RESTORE VERIFYONLY` antes de transferirlo a SILO S3 mediante el cliente oficial AWS CLI v2."*
  3. Dale clic al botón de **Descarga (📥)** en la tabla de la web:
     > *"Demostramos recuperación ante desastres descargando el artefacto generado directamente a nuestra estación de trabajo."*
  4. Muestra los logs dándole clic a **`[ 📄 Logs Auditoría ]`**:
     > *"Y en cumplimiento del Criterio G.9, se mantiene el historial de auditoría con fecha y hora en `/var/log/cron-respaldos.log`."*

---

## 🎯 PARTE 4: Banco de Respuestas a Preguntas Individuales
**👤 Para los 3:** *(Sección H — 10 Puntos)*

Si el profesor les hace preguntas individuales, respondan con estas claves exactas:

### Si le preguntan a HÉCTOR (Infraestructura / NGINX):
* **Pregunta:** *"¿Por qué usaron NGINX en lugar de abrir la API directo al puerto 8000?"*
* **Respuesta:**
  > *"Por seguridad perimetral y arquitectura desacoplada. Exponer la API directamente expone el servidor de aplicaciones a ataques. NGINX actúa como Reverse Proxy: gestiona encabezados de seguridad, filtra peticiones no deseadas, aplica límites de carga de 100MB (`client_max_body_size`) y permite en el futuro agregar balanceo o certificados SSL/TLS sin tocar el código fuente."*

### Si le preguntan a CRISTIAN (Bases de Datos / API):
* **Pregunta:** *"¿Cómo maneja la API las conexiones hacia SQL Server y MongoDB al arrancar?"*
* **Respuesta:**
  > *"FastAPI utiliza un gestor de ciclo de vida (`lifespan`) en `database.py`. Al arrancar los contenedores, la función `init_databases()` aplica un algoritmo de reintentos con espera exponencial para aguardar a que los motores de base de datos completen su inicialización interna antes de aceptar peticiones HTTP, evitando caídas por condición de carrera."*

### Si le preguntan a ELAN (Respaldos / S3 / Cron):
* **Pregunta:** *"¿Por qué crearon un contenedor `backup-scheduler` separado en vez de respaldar adentro de cada base de datos?"*
* **Respuesta:**
  > *"Por el principio de Responsabilidad Única (Separation of Concerns). Las imágenes de base de datos deben ser limpias e inmutables. Instalar herramientas de AWS CLI, scripts y demonios de cron dentro de los contenedores de base de datos consumiría memoria innecesaria y aumentaría la superficie de vulnerabilidades. El contenedor scheduler centraliza todas las políticas de respaldo de forma desacoplada y portable."*

---

## 🛑 Las 2 Reglas Sagradas para NO Equivocarse
1. **Nunca escribir:** `docker compose down -v` ❌ *(borra las bases de datos).*
2. **Si algo no se ve actualizado en la web:** Presionar **`Ctrl + F5`** *(fuerza al navegador a limpiar la caché).*
