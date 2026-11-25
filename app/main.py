import os
import time
import requests
from pydantic import BaseModel
from fastapi import FastAPI, HTTPException, Request, Query, UploadFile, File, Form
from fastapi.responses import HTMLResponse, JSONResponse, FileResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from contextlib import asynccontextmanager
from typing import List, Optional
from bson import ObjectId
from datetime import datetime

from database import init_databases, get_sql_connection, get_mongo_collection
from models import (
    UsuarioCreate, UsuarioUpdate, UsuarioOut,
    DocumentoCreate, DocumentoUpdate, DocumentoOut
)

# Asegurar existencia del directorio de uploads
os.makedirs("uploads", exist_ok=True)

@asynccontextmanager
async def lifespan(app: FastAPI):
    print("🚀 Iniciando CampusCloud API y verificando bases de datos...")
    init_databases()
    yield
    print("🛑 Deteniendo CampusCloud API...")

app = FastAPI(
    title="CampusCloud API (Equipo 1)",
    description="API Central Multi-Gestor con SQL Server 2025 y MongoDB 8",
    version="1.0.0",
    lifespan=lifespan
)

# Montaje de archivos estáticos, uploads y plantillas
app.mount("/static", StaticFiles(directory="static"), name="static")
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")
templates = Jinja2Templates(directory="templates")

# =========================================================================
# VISTA PRINCIPAL (FRONTEND HTML)
# =========================================================================
@app.get("/", response_class=HTMLResponse)
async def read_root(request: Request):
    return templates.TemplateResponse(request=request, name="index.html")

@app.get("/api/health")
def health():
    return {
        "status": "healthy",
        "timestamp": datetime.now().isoformat(),
        "gestores": ["SQL Server 2025", "MongoDB 8"],
        "equipo": ["Héctor", "Cristian", "Elan"]
    }

# =========================================================================
# ENDPOINTS CRUD: SQL SERVER (USUARIOS Y ROLES)
# =========================================================================
@app.get("/api/sql/usuarios", response_model=List[UsuarioOut])
def listar_usuarios(rol: Optional[str] = Query(None, description="Filtrar por rol")):
    try:
        conn = get_sql_connection()
        cursor = conn.cursor()
        if rol:
            cursor.execute("SELECT id, nombre, email, rol, departamento, CONVERT(VARCHAR, fecha_registro, 120) as fecha_registro FROM Usuarios WHERE rol = %s ORDER BY id DESC", (rol,))
        else:
            cursor.execute("SELECT id, nombre, email, rol, departamento, CONVERT(VARCHAR, fecha_registro, 120) as fecha_registro FROM Usuarios ORDER BY id DESC")
        
        rows = cursor.fetchall()
        conn.close()
        return rows
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error en SQL Server: {str(e)}")

@app.get("/api/sql/usuarios/{usuario_id}", response_model=UsuarioOut)
def obtener_usuario(usuario_id: int):
    try:
        conn = get_sql_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT id, nombre, email, rol, departamento, CONVERT(VARCHAR, fecha_registro, 120) as fecha_registro FROM Usuarios WHERE id = %s", (usuario_id,))
        row = cursor.fetchone()
        conn.close()
        if not row:
            raise HTTPException(status_code=404, detail="Usuario no encontrado en SQL Server")
        return row
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error en SQL Server: {str(e)}")

@app.post("/api/sql/usuarios", response_model=UsuarioOut, status_code=201)
def crear_usuario(usuario: UsuarioCreate):
    try:
        conn = get_sql_connection()
        cursor = conn.cursor()
        
        cursor.execute("SELECT id FROM Usuarios WHERE email = %s", (usuario.email,))
        if cursor.fetchone():
            conn.close()
            raise HTTPException(status_code=400, detail="El correo ya se encuentra registrado.")

        cursor.execute("""
            INSERT INTO Usuarios (nombre, email, rol, departamento)
            OUTPUT INSERTED.id, INSERTED.nombre, INSERTED.email, INSERTED.rol, INSERTED.departamento, CONVERT(VARCHAR, INSERTED.fecha_registro, 120) as fecha_registro
            VALUES (%s, %s, %s, %s)
        """, (usuario.nombre, usuario.email, usuario.rol, usuario.departamento))
        
        created = cursor.fetchone()
        conn.close()
        return created
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al insertar en SQL Server: {str(e)}")

@app.put("/api/sql/usuarios/{usuario_id}", response_model=UsuarioOut)
def actualizar_usuario(usuario_id: int, datos: UsuarioUpdate):
    try:
        conn = get_sql_connection()
        cursor = conn.cursor()

        cursor.execute("SELECT id FROM Usuarios WHERE id = %s", (usuario_id,))
        if not cursor.fetchone():
            conn.close()
            raise HTTPException(status_code=404, detail="Usuario no encontrado")

        updates = []
        params = []
        if datos.nombre is not None:
            updates.append("nombre = %s")
            params.append(datos.nombre)
        if datos.email is not None:
            updates.append("email = %s")
            params.append(datos.email)
        if datos.rol is not None:
            updates.append("rol = %s")
            params.append(datos.rol)
        if datos.departamento is not None:
            updates.append("departamento = %s")
            params.append(datos.departamento)

        if not updates:
            conn.close()
            raise HTTPException(status_code=400, detail="No se enviaron campos para actualizar")

        query = f"""
            UPDATE Usuarios
            SET {', '.join(updates)}
            OUTPUT INSERTED.id, INSERTED.nombre, INSERTED.email, INSERTED.rol, INSERTED.departamento, CONVERT(VARCHAR, INSERTED.fecha_registro, 120) as fecha_registro
            WHERE id = %s
        """
        params.append(usuario_id)
        cursor.execute(query, tuple(params))
        updated = cursor.fetchone()
        conn.close()
        return updated
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al actualizar en SQL Server: {str(e)}")

@app.delete("/api/sql/usuarios/{usuario_id}")
def eliminar_usuario(usuario_id: int):
    try:
        conn = get_sql_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT id FROM Usuarios WHERE id = %s", (usuario_id,))
        if not cursor.fetchone():
            conn.close()
            raise HTTPException(status_code=404, detail="Usuario no encontrado")

        cursor.execute("DELETE FROM Usuarios WHERE id = %s", (usuario_id,))
        conn.close()
        return {"message": f"Usuario con ID {usuario_id} eliminado exitosamente de SQL Server"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al eliminar en SQL Server: {str(e)}")

# =========================================================================
# ENDPOINTS CRUD Y SUBIDA: MONGODB (DOCUMENTOS Y FICHEROS REALES)
# =========================================================================
def doc_to_dict(doc) -> dict:
    return {
        "id": str(doc["_id"]),
        "titulo": doc.get("titulo", ""),
        "tipo_archivo": doc.get("tipo_archivo", ""),
        "categoria": doc.get("categoria", ""),
        "autor_email": doc.get("autor_email", ""),
        "descripcion": doc.get("descripcion", ""),
        "tamanio_kb": doc.get("tamanio_kb", 0.0),
        "file_url": doc.get("file_url", ""),
        "filename": doc.get("filename", ""),
        "fecha_subida": doc.get("fecha_subida", "")
    }

@app.get("/api/mongo/documentos", response_model=List[DocumentoOut])
def listar_documentos(categoria: Optional[str] = Query(None)):
    try:
        col = get_mongo_collection()
        filtro = {"categoria": categoria} if categoria else {}
        cursor = col.find(filtro).sort("_id", -1)
        return [doc_to_dict(d) for d in cursor]
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error en MongoDB: {str(e)}")

@app.get("/api/mongo/documentos/{doc_id}", response_model=DocumentoOut)
def obtener_documento(doc_id: str):
    try:
        if not ObjectId.is_valid(doc_id):
            raise HTTPException(status_code=400, detail="ID de documento MongoDB inválido")
        col = get_mongo_collection()
        doc = col.find_one({"_id": ObjectId(doc_id)})
        if not doc:
            raise HTTPException(status_code=404, detail="Documento no encontrado en MongoDB")
        return doc_to_dict(doc)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error en MongoDB: {str(e)}")

@app.post("/api/mongo/upload")
async def subir_archivos_mongo(
    files: List[UploadFile] = File(...),
    categoria: str = Form("Académico"),
    autor_email: str = Form("hector@campuscloud.edu.mx"),
    descripcion: str = Form("")
):
    try:
        col = get_mongo_collection()
        insertados = []
        for file in files:
            safe_name = os.path.basename(file.filename)
            timestamp = int(datetime.now().timestamp())
            saved_filename = f"{timestamp}_{safe_name}"
            file_path = os.path.join("uploads", saved_filename)

            content = await file.read()
            with open(file_path, "wb") as f:
                f.write(content)

            size_kb = round(len(content) / 1024.0, 2)

            ext = safe_name.split(".")[-1].lower() if "." in safe_name else ""
            if ext in ["pdf"]:
                tipo = "PDF"
            elif ext in ["xlsx", "xls", "csv"]:
                tipo = "Excel"
            elif ext in ["docx", "doc"]:
                tipo = "Word"
            elif ext in ["png", "jpg", "jpeg", "gif", "webp", "svg"]:
                tipo = "Imagen"
            elif ext in ["py", "js", "html", "css", "json", "sql", "sh", "txt"]:
                tipo = "Código/Texto"
            else:
                tipo = "Documento"

            doc_data = {
                "titulo": safe_name,
                "filename": saved_filename,
                "file_url": f"/uploads/{saved_filename}",
                "tipo_archivo": tipo,
                "categoria": categoria,
                "autor_email": autor_email,
                "descripcion": descripcion or f"Archivo real {safe_name} cargado al sistema.",
                "tamanio_kb": size_kb,
                "fecha_subida": datetime.now().strftime("%Y-%m-%d %H:%M:%S")
            }
            res = col.insert_one(doc_data)
            doc_data["_id"] = res.inserted_id
            insertados.append(doc_to_dict(doc_data))

        return {
            "message": f"{len(insertados)} archivo(s) procesado(s) y guardado(s) exitosamente en MongoDB.",
            "documentos": insertados
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al subir archivo a MongoDB: {str(e)}")

@app.post("/api/mongo/documentos", response_model=DocumentoOut, status_code=201)
def crear_documento(doc: DocumentoCreate):
    try:
        col = get_mongo_collection()
        doc_data = doc.model_dump()
        doc_data["fecha_subida"] = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        res = col.insert_one(doc_data)
        doc_data["_id"] = res.inserted_id
        return doc_to_dict(doc_data)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al insertar en MongoDB: {str(e)}")

@app.put("/api/mongo/documentos/{doc_id}", response_model=DocumentoOut)
def actualizar_documento(doc_id: str, datos: DocumentoUpdate):
    try:
        if not ObjectId.is_valid(doc_id):
            raise HTTPException(status_code=400, detail="ID de documento MongoDB inválido")
        
        updates = {k: v for k, v in datos.model_dump().items() if v is not None}
        if not updates:
            raise HTTPException(status_code=400, detail="No se enviaron campos para actualizar")

        col = get_mongo_collection()
        res = col.find_one_and_update(
            {"_id": ObjectId(doc_id)},
            {"$set": updates},
            return_document=True
        )
        if not res:
            raise HTTPException(status_code=404, detail="Documento no encontrado en MongoDB")
        return doc_to_dict(res)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al actualizar en MongoDB: {str(e)}")

@app.delete("/api/mongo/documentos/{doc_id}")
def eliminar_documento(doc_id: str):
    try:
        if not ObjectId.is_valid(doc_id):
            raise HTTPException(status_code=400, detail="ID de documento MongoDB inválido")
        col = get_mongo_collection()
        doc = col.find_one({"_id": ObjectId(doc_id)})
        if not doc:
            raise HTTPException(status_code=404, detail="Documento no encontrado en MongoDB")
        
        # Eliminar archivo físico si existe
        if doc.get("filename"):
            local_path = os.path.join("uploads", doc["filename"])
            if os.path.exists(local_path):
                try:
                    os.remove(local_path)
                except Exception:
                    pass

        col.delete_one({"_id": ObjectId(doc_id)})
        return {"message": f"Documento {doc_id} y archivo físico eliminados exitosamente de MongoDB"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al eliminar en MongoDB: {str(e)}")

# =========================================================================
# GESTIÓN Y AUTOMATIZACIÓN DE RESPALDOS CLOUD (S3 / SCHEDULER)
# =========================================================================
@app.get("/api/backups")
def listar_respaldos():
    """Consulta la lista de respaldos almacenados en el bucket S3 (SILO)."""
    try:
        resp = requests.get("http://backup-scheduler:8088/list", timeout=15)
        if resp.status_code == 200:
            return resp.json()
        raise HTTPException(status_code=resp.status_code, detail="Error al consultar el agente de respaldos")
    except requests.exceptions.RequestException as e:
        raise HTTPException(status_code=503, detail=f"No se pudo conectar con el agente backup-scheduler: {str(e)}")

@app.post("/api/backups/manual")
def ejecutar_respaldo_manual():
    """Dispara inmediatamente la ejecución del script de respaldo semanal hacia S3."""
    try:
        resp = requests.post("http://backup-scheduler:8088/run", timeout=120)
        return resp.json()
    except requests.exceptions.RequestException as e:
        raise HTTPException(status_code=503, detail=f"Error de comunicación con el agente backup-scheduler: {str(e)}")

@app.get("/api/backups/download/{key:path}")
def descargar_respaldo(key: str):
    """Descarga directamente un archivo de respaldo desde SILO S3."""
    try:
        url = f"http://backup-scheduler:8088/download?key={key}"
        req = requests.get(url, stream=True, timeout=60)
        if req.status_code != 200:
            raise HTTPException(status_code=req.status_code, detail="No se pudo obtener el archivo del almacenamiento S3")
        
        filename = os.path.basename(key)
        return StreamingResponse(
            req.iter_content(chunk_size=65536),
            media_type="application/octet-stream",
            headers={"Content-Disposition": f"attachment; filename={filename}"}
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al descargar respaldo: {str(e)}")

@app.get("/api/backups/logs")
def obtener_logs_cron():
    """Retorna el historial de ejecuciones y logs registrados por el demonio crond."""
    try:
        resp = requests.get("http://backup-scheduler:8088/cron-logs", timeout=5)
        if resp.status_code == 200:
            return resp.json()
        raise HTTPException(status_code=resp.status_code, detail="Error al consultar logs del scheduler")
    except requests.exceptions.RequestException:
        # Fallback local al archivo de backups si el scheduler no responde
        log_file = os.path.join("..", "backups", "cron-respaldos.log")
        if os.path.exists(log_file):
            with open(log_file, "r", encoding="utf-8") as f:
                return {"logs": f.read()}
        return {"logs": "No se pudo conectar con el agente para leer los logs."}

# =========================================================================
# MONITOR DE SALUD DETALLADO Y MÉTRICAS (KPIS)
# =========================================================================
@app.get("/api/stats")
def obtener_estadisticas():
    """Retorna las métricas y conteos en vivo de todos los motores para los KPIs."""
    total_usuarios = 0
    total_documentos = 0
    total_respaldos = 0
    total_tamano_bytes = 0

    # 1. Conteo SQL Server
    try:
        conn = get_sql_connection()
        with conn.cursor() as cursor:
            cursor.execute("SELECT COUNT(*) AS total FROM Usuarios;")
            row = cursor.fetchone()
            if row and "total" in row:
                total_usuarios = row["total"]
        conn.close()
    except Exception:
        pass

    # 2. Conteo MongoDB
    try:
        col = get_mongo_collection()
        total_documentos = col.count_documents({})
    except Exception:
        pass

    # 3. Conteo S3 Respaldos
    try:
        resp = requests.get("http://backup-scheduler:8088/list", timeout=5)
        if resp.status_code == 200:
            data = resp.json()
            files = data.get("files", [])
            total_respaldos = len(files)
            total_tamano_bytes = sum(f.get("size_bytes", 0) for f in files)
    except Exception:
        pass

    tamano_mb = round(total_tamano_bytes / (1024 * 1024), 2)
    return {
        "total_usuarios": total_usuarios,
        "total_documentos": total_documentos,
        "total_respaldos": total_respaldos,
        "total_tamano_mb": tamano_mb,
        "timestamp": datetime.now().isoformat()
    }

@app.get("/api/health/detailed")
def health_detailed():
    """Monitorea la latencia y disponibilidad en tiempo real de los 4 pilares de la nube."""
    servicios = []

    # 1. SQL Server 2025
    t0 = time.time()
    try:
        conn = get_sql_connection()
        with conn.cursor() as cur:
            cur.execute("SELECT 1 AS ok;")
            cur.fetchone()
        conn.close()
        lat = round((time.time() - t0) * 1000, 1)
        servicios.append({
            "name": "Microsoft SQL Server 2025",
            "tipo": "Relacional (Transaccional)",
            "puerto": "1434:1433",
            "status": "online",
            "latencia_ms": lat,
            "detalles": "Base CampusCloudDB activa y autenticada"
        })
    except Exception as e:
        servicios.append({
            "name": "Microsoft SQL Server 2025",
            "tipo": "Relacional (Transaccional)",
            "puerto": "1434:1433",
            "status": "error",
            "latencia_ms": -1,
            "detalles": str(e)
        })

    # 2. MongoDB 8
    t0 = time.time()
    try:
        col = get_mongo_collection()
        col.database.command("ping")
        lat = round((time.time() - t0) * 1000, 1)
        servicios.append({
            "name": "MongoDB 8 Community",
            "tipo": "NoSQL Documental",
            "puerto": "27018:27017",
            "status": "online",
            "latencia_ms": lat,
            "detalles": "WiredTiger Engine activo con colección documentos"
        })
    except Exception as e:
        servicios.append({
            "name": "MongoDB 8 Community",
            "tipo": "NoSQL Documental",
            "puerto": "27018:27017",
            "status": "error",
            "latencia_ms": -1,
            "detalles": str(e)
        })

    # 3. SILO S3
    t0 = time.time()
    try:
        r = requests.get("http://minio:9000/minio/health/live", timeout=3)
        lat = round((time.time() - t0) * 1000, 1)
        servicios.append({
            "name": "SILO S3 Storage",
            "tipo": "Almacenamiento de Objetos",
            "puerto": "9000 (API) / 9001 (Web)",
            "status": "online" if r.status_code == 200 else "warning",
            "latencia_ms": lat,
            "detalles": "Bucket 'respaldosbd' operativo con API S3"
        })
    except Exception as e:
        servicios.append({
            "name": "SILO S3 Storage",
            "tipo": "Almacenamiento de Objetos",
            "puerto": "9000 (API) / 9001 (Web)",
            "status": "error",
            "latencia_ms": -1,
            "detalles": str(e)
        })

    # 4. Backup Scheduler
    t0 = time.time()
    try:
        r = requests.get("http://backup-scheduler:8088/health", timeout=3)
        lat = round((time.time() - t0) * 1000, 1)
        servicios.append({
            "name": "Backup Scheduler Agent",
            "tipo": "Automatización y Cron",
            "puerto": "Interno :8088",
            "status": "online" if r.status_code == 200 else "warning",
            "latencia_ms": lat,
            "detalles": "Cronie activo (Dom 02:00 AM CST) y AWS CLI v2"
        })
    except Exception as e:
        servicios.append({
            "name": "Backup Scheduler Agent",
            "tipo": "Automatización y Cron",
            "puerto": "Interno :8088",
            "status": "error",
            "latencia_ms": -1,
            "detalles": str(e)
        })

    todos_online = all(s["status"] == "online" for s in servicios)
    return {
        "status": "healthy" if todos_online else "degraded",
        "timestamp": datetime.now().isoformat(),
        "servicios": servicios
    }

# =========================================================================
# CONSOLA WEB CLOUDSHELL INTERACTIVA (TERMINAL)
# =========================================================================
class TerminalPayload(BaseModel):
    command: str

@app.post("/api/terminal/exec")
def ejecutar_comando_terminal(payload: TerminalPayload):
    """Ejecuta un comando en el agente scheduler y retorna la salida de terminal."""
    try:
        resp = requests.post(
            "http://backup-scheduler:8088/exec",
            json={"command": payload.command},
            timeout=25
        )
        if resp.status_code in (200, 403):
            return resp.json()
        raise HTTPException(status_code=resp.status_code, detail="Error al ejecutar comando en el scheduler")
    except requests.exceptions.RequestException as e:
        raise HTTPException(status_code=503, detail=f"No se pudo conectar con el agente terminal: {str(e)}")
