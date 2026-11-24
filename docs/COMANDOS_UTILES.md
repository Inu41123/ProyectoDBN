# 🛠️ Acordeón Maestro de Comandos Útiles (CampusCloud - Equipo 1)

> **Materia:** Base de Datos en la Nube  
> **Integrantes:** Héctor García, Cristian Mendoza, Elan Rodríguez  
> **Motores Evaluados:** **SQL Server 2025** y **MongoDB 8**  
> **Tips de Oro:** 
> - Abre la terminal en `C:\DoubleCloud` (escribe `powershell` en la barra de direcciones de la carpeta y presiona Enter).
> - ⛔ **NUNCA ejecutar:** `docker compose down -v` (la bandera `-v` borra las bases de datos).

---

## 🚦 1. Diagnóstico y Estado General

| Qué quieres ver | Comando exacto en PowerShell | Qué debe salir / Explicación |
| :--- | :--- | :--- |
| **Ver todos los contenedores activos** | `docker compose ps` | Los 6 contenedores (`DoubleCloud-nginx`, `api`, `sqlserver`, `mongodb`, `silo`, `backup-scheduler`) en estado `Up`. |
| **Levantar todo el laboratorio** | `docker compose up -d` | Inicia todos los servicios en segundo plano. |
| **Reiniciar un servicio específico** | `docker compose restart <nombre_servicio>` | Ejemplo: `docker compose restart api` o `docker compose restart nginx`. |
| **Ver logs del proxy NGINX** | `docker logs --tail 25 DoubleCloud-nginx` | Muestra las últimas peticiones HTTP procesadas con código `200 OK`. |
| **Ver logs de la API central** | `docker logs --tail 25 DoubleCloud-api` | Muestra el log de inicio de FastAPI y conexiones a las bases de datos. |

---

## 🔒 2. Criterio B.4: Demostrar "Sin Acceso Directo a la API"

Si el profesor pide: *"Demuéstrame que no hay acceso directo a la API y que NGINX es el único punto de entrada"*:

```powershell
# 1. Probar acceso directo a la API en el puerto 8000 (DEBE FALLAR / CONEXIÓN RECHAZADA)
curl.exe -i http://localhost:8000/
# Salida esperada: "Failed to connect to localhost port 8000: Connection refused"

# 2. Probar acceso a través de NGINX en el puerto 8080 (DEBE FUNCIONAR)
curl.exe -i http://localhost:8080/api/health
# Salida esperada: HTTP/1.1 200 OK con JSON de estado {"status":"healthy",...}
```

> **Qué decir:**  
> *"Profesor, la API no expone ningún puerto al exterior; vive exclusivamente en la red privada de Docker. Al intentar acceder al puerto 8000 se rechaza la conexión, demostrando que NGINX en el puerto 8080 es el único gateway perimetral autorizado."*

---

## ⏱️ 3. Criterio G.9: Tarea Programada Cron y Registros de Logs

Si el profesor pide: *"Muéstrame la tarea programada del cron y sus registros de auditoría (logs)"*:

```powershell
# 1. Ver la regla del Cron (Cada domingo a las 02:00 AM CST)
docker exec DoubleCloud-backup-scheduler cat /etc/cron.d/respaldos
# Salida: 0 2 * * 0 root /bin/sh /scripts/ejecutar-cron.sh >> /var/log/cron-respaldos.log 2>&1

# 2. Ver el historial de auditoría y ejecución de los respaldos (LOGS)
docker exec DoubleCloud-backup-scheduler cat /var/log/cron-respaldos.log
# Salida: Bloques con "INICIO RESPALDO PROGRAMADO", volcados de Mongo y SQL Server y "FIN RESPALDO ... errores=0"

# 3. Ejecutar un ciclo manual inmediato del cron desde la terminal
docker exec DoubleCloud-backup-scheduler sh /scripts/backup-semanal.sh
```

> **Ver los logs desde Windows:**  
> Abre el archivo `C:\DoubleCloud\backups\cron-respaldos.log` directamente con el **Bloc de Notas**.

---

## ☁️ 4. Criterio F: Almacenamiento S3 (SILO)

Si el profesor pide: *"Muéstrame los respaldos en la nube S3 desde la consola"* (sin abrir el navegador):

```powershell
# 1. Listar los archivos guardados en el bucket respaldosbd con tamaño legible
docker exec DoubleCloud-backup-scheduler aws --endpoint-url http://minio:9000 s3 ls s3://respaldosbd/ --recursive --human-readable

# 2. Listar solo la carpeta de MongoDB en S3
docker exec DoubleCloud-backup-scheduler aws --endpoint-url http://minio:9000 s3 ls s3://respaldosbd/mongodb/

# 3. Listar solo la carpeta de SQL Server en S3
docker exec DoubleCloud-backup-scheduler aws --endpoint-url http://minio:9000 s3 ls s3://respaldosbd/sqlserver/
```

> **Consola Web de SILO:**  
> [http://localhost:9001](http://localhost:9001) | Usuario: `minioadmin` | Contraseña: `CampusCloud2025!`

---

## 🗄️ 5. Consultas por Consola a las Bases de Datos (CRUD Directo)

Si el profesor pide: *"A ver, entra a la base de datos por terminal y demuéstrame que los datos están ahí"*:

### 🍃 MongoDB 8 (NoSQL Documental):
```powershell
# Entrar a la consola interactiva de mongosh:
docker exec -it DoubleCloud-mongodb mongosh -u admin -p Mongo123 --authenticationDatabase admin

# Comandos adentro de MongoDB:
use campuscloud
db.documentos.find()
exit
```

### 🗄️ Microsoft SQL Server 2025 (Relacional Transaccional):
```powershell
# Ejecutar consulta SQL directa sin entrar a la shell interactiva:
docker exec -it DoubleCloud-sqlserver /opt/mssql-tools18/bin/sqlcmd -S localhost -U sa -P "SqlServer2025!Campus" -C -Q "SELECT id, nombre, email, rol, departamento FROM CampusCloudDB.dbo.Usuarios;"
```

---

## 🚑 6. Plan de Contingencia y Recuperación Rápida

| Problema en vivo | Causa probable | Solución inmediata en 5 segundos |
| :--- | :--- | :--- |
| **La página web en `:8080` no carga** | Docker se suspendió o el contenedor se reinició. | `docker compose restart api nginx` |
| **El respaldo dice "bloqueo pendiente"** | Quedó un lock de una ejecución previa cancelada. | `docker exec DoubleCloud-backup-scheduler rmdir /backups/backup-semanal.lock` |
| **La tabla de la web no muestra cambios** | Caché del navegador en Chrome / Edge. | Presiona `Ctrl + F5` para refresco forzado. |
