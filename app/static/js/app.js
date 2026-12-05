// =========================================================================
// GESTIÓN DE NOTIFICACIONES (TOAST)
// =========================================================================
function showToast(message, isError = false) {
    const toastEl = document.getElementById('liveToast');
    const toastBody = document.getElementById('toastMessage');
    toastBody.textContent = message;
    toastEl.className = `toast align-items-center text-white border-0 ${isError ? 'bg-danger' : 'bg-success'}`;
    const toast = new bootstrap.Toast(toastEl, { delay: 3500 });
    toast.show();
}

// =========================================================================
// MÓDULO SQL SERVER: USUARIOS
// =========================================================================
let modalUsuarioInstance = null;

function abrirModalUsuario(usuario = null) {
    if (!modalUsuarioInstance) {
        modalUsuarioInstance = new bootstrap.Modal(document.getElementById('modalUsuario'));
    }
    const form = document.getElementById('formUsuario');
    form.reset();
    if (usuario) {
        document.getElementById('modalUsuarioTitulo').textContent = 'Editar Usuario';
        document.getElementById('usuarioId').value = usuario.id;
        document.getElementById('usuarioNombre').value = usuario.nombre;
        document.getElementById('usuarioEmail').value = usuario.email;
        document.getElementById('usuarioRol').value = usuario.rol;
        document.getElementById('usuarioDepartamento').value = usuario.departamento || '';
    } else {
        document.getElementById('modalUsuarioTitulo').textContent = 'Nuevo Usuario';
        document.getElementById('usuarioId').value = '';
    }
    modalUsuarioInstance.show();
}

async function cargarUsuarios() {
    const tbody = document.getElementById('tablaUsuariosBody');
    const filtroRol = document.getElementById('filtroRolSql').value;
    try {
        let url = '/api/sql/usuarios';
        if (filtroRol) url += `?rol=${encodeURIComponent(filtroRol)}`;
        const res = await fetch(url);
        const data = await res.json();
        
        if (!data || data.length === 0) {
            tbody.innerHTML = `<tr><td colspan="7" class="text-center py-4 text-secondary">No se encontraron usuarios registrados.</td></tr>`;
            return;
        }

        tbody.innerHTML = data.map(u => {
            let badgeClass = 'badge-role-estudiante';
            if (u.rol === 'Administrador') badgeClass = 'badge-role-admin';
            else if (u.rol === 'Docente') badgeClass = 'badge-role-docente';

            return `
                <tr>
                    <td class="fw-bold text-secondary">#${u.id}</td>
                    <td class="fw-semibold text-white">${u.nombre}</td>
                    <td><a href="mailto:${u.email}" class="text-decoration-none text-info small">${u.email}</a></td>
                    <td><span class="badge ${badgeClass} px-2 py-1">${u.rol}</span></td>
                    <td class="text-light small">${u.departamento || 'Sin asignar'}</td>
                    <td class="text-secondary small">${u.fecha_registro || '-'}</td>
                    <td class="text-end">
                        <button class="btn btn-sm btn-outline-primary me-1" onclick='abrirModalUsuario(${JSON.stringify(u)})' title="Editar">
                            <i class="bi bi-pencil"></i>
                        </button>
                        <button class="btn btn-sm btn-outline-danger" onclick="eliminarUsuario(${u.id})" title="Eliminar">
                            <i class="bi bi-trash"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    } catch (err) {
        tbody.innerHTML = `<tr><td colspan="7" class="text-center text-danger py-4">Error al cargar usuarios desde SQL Server: ${err.message}</td></tr>`;
    }
}

async function guardarUsuario(e) {
    e.preventDefault();
    const id = document.getElementById('usuarioId').value;
    const payload = {
        nombre: document.getElementById('usuarioNombre').value.trim(),
        email: document.getElementById('usuarioEmail').value.trim(),
        rol: document.getElementById('usuarioRol').value,
        departamento: document.getElementById('usuarioDepartamento').value.trim()
    };

    try {
        let res;
        if (id) {
            res = await fetch(`/api/sql/usuarios/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
        } else {
            res = await fetch('/api/sql/usuarios', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
        }

        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || 'Error en la operación');

        showToast(id ? 'Usuario actualizado exitosamente' : 'Usuario creado exitosamente');
        modalUsuarioInstance.hide();
        cargarUsuarios();
    } catch (err) {
        showToast(err.message, true);
    }
}

async function eliminarUsuario(id) {
    if (!confirm('¿Estás seguro de eliminar este usuario de SQL Server?')) return;
    try {
        const res = await fetch(`/api/sql/usuarios/${id}`, { method: 'DELETE' });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || 'Error al eliminar');
        showToast('Usuario eliminado de SQL Server');
        cargarUsuarios();
    } catch (err) {
        showToast(err.message, true);
    }
}

// =========================================================================
// MÓDULO MONGODB: SUBIDA Y VISUALIZACIÓN DE FICHEROS
// =========================================================================
let modalSubidaInstance = null;
let modalEditarDocInstance = null;

function abrirModalSubida() {
    if (!modalSubidaInstance) {
        modalSubidaInstance = new bootstrap.Modal(document.getElementById('modalSubida'));
    }
    document.getElementById('formSubida').reset();
    document.getElementById('subidaAutor').value = 'hector@campuscloud.edu.mx';
    modalSubidaInstance.show();
}

function abrirModalEditarDocumento(doc) {
    if (!modalEditarDocInstance) {
        modalEditarDocInstance = new bootstrap.Modal(document.getElementById('modalEditarDocumento'));
    }
    document.getElementById('editDocId').value = doc.id;
    document.getElementById('editDocTitulo').value = doc.titulo;
    document.getElementById('editDocCategoria').value = doc.categoria || 'Académico';
    document.getElementById('editDocAutor').value = doc.autor_email;
    document.getElementById('editDocDescripcion').value = doc.descripcion || '';
    modalEditarDocInstance.show();
}

async function actualizarDocumentoMongo(e) {
    e.preventDefault();
    const id = document.getElementById('editDocId').value;
    const payload = {
        titulo: document.getElementById('editDocTitulo').value.trim(),
        categoria: document.getElementById('editDocCategoria').value,
        autor_email: document.getElementById('editDocAutor').value.trim(),
        descripcion: document.getElementById('editDocDescripcion').value.trim()
    };

    try {
        const res = await fetch(`/api/mongo/documentos/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || 'Error al actualizar documento');

        showToast('Metadatos de documento actualizados en MongoDB');
        modalEditarDocInstance.hide();
        cargarDocumentos();
    } catch (err) {
        showToast(err.message, true);
    }
}

async function cargarDocumentos() {
    const tbody = document.getElementById('tablaDocumentosBody');
    try {
        const res = await fetch('/api/mongo/documentos');
        const data = await res.json();

        if (!data || data.length === 0) {
            tbody.innerHTML = `<tr><td colspan="8" class="text-center py-4 text-secondary">No hay documentos registrados en MongoDB.</td></tr>`;
            return;
        }

        tbody.innerHTML = data.map(d => {
            let iconClass = 'bi-file-earmark-text text-light';
            if (d.tipo_archivo === 'PDF') iconClass = 'bi-file-earmark-pdf-fill text-danger';
            else if (d.tipo_archivo === 'Excel') iconClass = 'bi-file-earmark-excel-fill text-success';
            else if (d.tipo_archivo === 'Word') iconClass = 'bi-file-earmark-word-fill text-primary';
            else if (d.tipo_archivo === 'Imagen') iconClass = 'bi-file-earmark-image-fill text-warning';
            else if (d.tipo_archivo === 'Código/Texto') iconClass = 'bi-file-earmark-code-fill text-info';

            // Botón de visualización si tiene archivo físico
            let btnVer = '';
            if (d.file_url) {
                btnVer = `
                    <a href="${d.file_url}" target="_blank" class="btn btn-sm btn-outline-info me-1" title="Ver / Descargar archivo">
                        <i class="bi bi-eye-fill"></i> Ver
                    </a>
                `;
            }

            return `
                <tr>
                    <td>
                        <div class="d-flex align-items-center gap-2">
                            <i class="bi ${iconClass} fs-5"></i>
                            <span class="fw-semibold text-white">${d.titulo}</span>
                        </div>
                    </td>
                    <td><span class="badge bg-secondary-subtle text-light border px-2 py-1">${d.tipo_archivo}</span></td>
                    <td><span class="badge bg-info-subtle text-info border border-info-subtle px-2 py-1">${d.categoria}</span></td>
                    <td class="text-secondary small">${d.autor_email}</td>
                    <td class="text-light small text-truncate" style="max-width: 220px;" title="${d.descripcion || ''}">${d.descripcion || '-'}</td>
                    <td class="text-white small">${d.tamanio_kb} KB</td>
                    <td class="text-secondary small">${d.fecha_subida || '-'}</td>
                    <td class="text-end">
                        ${btnVer}
                        <button class="btn btn-sm btn-outline-warning me-1" onclick='abrirModalEditarDocumento(${JSON.stringify(d)})' title="Editar metadatos">
                            <i class="bi bi-pencil"></i>
                        </button>
                        <button class="btn btn-sm btn-outline-danger" onclick="eliminarDocumento('${d.id}')" title="Eliminar">
                            <i class="bi bi-trash"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    } catch (err) {
        tbody.innerHTML = `<tr><td colspan="8" class="text-center text-danger py-4">Error al cargar documentos desde MongoDB: ${err.message}</td></tr>`;
    }
}

async function subirArchivosReales(e) {
    e.preventDefault();
    const inputArchivos = document.getElementById('inputArchivos');
    if (!inputArchivos.files || inputArchivos.files.length === 0) {
        showToast('Selecciona al menos un archivo para subir', true);
        return;
    }

    const btn = document.getElementById('btnSubir');
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner-border spinner-border-sm me-1"></span> Subiendo...`;

    const formData = new FormData();
    for (const file of inputArchivos.files) {
        formData.append('files', file);
    }
    formData.append('categoria', document.getElementById('subidaCategoria').value);
    formData.append('autor_email', document.getElementById('subidaAutor').value.trim());
    formData.append('descripcion', document.getElementById('subidaDescripcion').value.trim());

    try {
        const res = await fetch('/api/mongo/upload', {
            method: 'POST',
            body: formData
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || 'Error al subir los archivos');

        showToast(data.message || 'Archivos subidos exitosamente a MongoDB');
        modalSubidaInstance.hide();
        cargarDocumentos();
    } catch (err) {
        showToast(err.message, true);
    } finally {
        btn.disabled = false;
        btn.innerHTML = `<i class="bi bi-upload me-1"></i> Subir Archivos`;
    }
}

async function eliminarDocumento(id) {
    if (!confirm('¿Estás seguro de eliminar este documento y su archivo físico de MongoDB?')) return;
    try {
        const res = await fetch(`/api/mongo/documentos/${id}`, { method: 'DELETE' });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || 'Error al eliminar');
        showToast('Documento y archivo eliminados de MongoDB');
        cargarDocumentos();
    } catch (err) {
        showToast(err.message, true);
    }
}

// =========================================================================
// MÓDULO RESPALDOS CLOUD (SILO S3 & SCHEDULER)
// =========================================================================
async function cargarRespaldos() {
    const tbody = document.getElementById('tablaRespaldosBody');
    if (!tbody) return;
    try {
        const res = await fetch('/api/backups');
        const data = await res.json();

        if (!data.files || data.files.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" class="text-center py-4 text-secondary">No hay respaldos almacenados en SILO S3 todavía.</td></tr>`;
            return;
        }

        tbody.innerHTML = data.files.map(f => {
            const isSql = f.engine.includes('SQL Server');
            const badgeClass = isSql ? 'bg-primary-subtle text-primary border border-primary-subtle' : 'bg-success-subtle text-success border border-success-subtle';
            const iconClass = isSql ? 'bi-database' : 'bi-hdd-stack';

            return `
                <tr>
                    <td class="fw-semibold text-white">
                        <i class="bi bi-file-earmark-zip text-warning me-2"></i>${f.filename}
                    </td>
                    <td>
                        <span class="badge ${badgeClass} px-2 py-1">
                            <i class="bi ${iconClass} me-1"></i>${f.engine}
                        </span>
                    </td>
                    <td class="text-info font-monospace small">${f.size_human}</td>
                    <td class="text-secondary small">${f.timestamp}</td>
                    <td><code class="text-secondary small">${f.key}</code></td>
                    <td>
                        <span class="badge bg-success-subtle text-success border border-success-subtle px-2 py-1">
                            <i class="bi bi-check2-circle me-1"></i>En S3
                        </span>
                    </td>
                    <td class="text-end">
                        <a href="/api/backups/download/${encodeURIComponent(f.key)}" class="btn btn-sm btn-outline-info" title="Descargar Artefacto (.bak / .archive.gz)" download>
                            <i class="bi bi-download"></i>
                        </a>
                    </td>
                </tr>
            `;
        }).join('');
        cargarEstadisticas();
    } catch (err) {
        tbody.innerHTML = `<tr><td colspan="7" class="text-center text-danger py-4">Error al consultar SILO S3: ${err.message}</td></tr>`;
    }
}

async function dispararRespaldoManual() {
    const btn = document.getElementById('btnEjecutarBackup');
    const terminalContainer = document.getElementById('terminalContainer');
    const terminalLog = document.getElementById('terminalLog');

    btn.disabled = true;
    btn.innerHTML = `<span class="spinner-border spinner-border-sm me-1"></span> Ejecutando respaldo en el agente...`;
    
    terminalContainer.style.display = 'block';
    terminalLog.textContent = 'Iniciando respaldo en contenedor backup-scheduler...\nEjecutando /scripts/backup-semanal.sh...\nEsperando conexión y subida a SILO S3...';

    try {
        const res = await fetch('/api/backups/manual', { method: 'POST' });
        const data = await res.json();

        if (data.success) {
            terminalLog.textContent = data.output || 'Respaldo ejecutado con éxito.';
            showToast('¡Respaldo de SQL Server y MongoDB completado y subido a S3!');
        } else {
            terminalLog.textContent = (data.output || '') + '\n' + (data.error || 'Error al ejecutar el respaldo');
            showToast('Hubo un error al ejecutar el respaldo.', true);
        }
        await cargarRespaldos();
    } catch (err) {
        terminalLog.textContent += `\nError de red: ${err.message}`;
        showToast(`Error al contactar con la API: ${err.message}`, true);
    } finally {
        btn.disabled = false;
        btn.innerHTML = `<i class="bi bi-lightning-charge-fill me-1"></i> Ejecutar Respaldo Manual Ahora`;
    }
}

async function mostrarLogsCron() {
    const terminalContainer = document.getElementById('terminalContainer');
    const terminalLog = document.getElementById('terminalLog');

    terminalContainer.style.display = 'block';
    terminalLog.textContent = 'Consultando registros históricos en /var/log/cron-respaldos.log...';

    try {
        const res = await fetch('/api/backups/logs');
        const data = await res.json();
        terminalLog.textContent = data.logs || 'No hay registros de log disponibles.';
    } catch (err) {
        terminalLog.textContent = `Error al obtener logs del cron: ${err.message}`;
    }
}

// =========================================================================
// MÓDULO DE MÉTRICAS GLOBALES (KPIS)
// =========================================================================
async function cargarEstadisticas() {
    try {
        const res = await fetch('/api/stats');
        if (!res.ok) return;
        const data = await res.json();
        
        const elUsuarios = document.getElementById('kpiUsuarios');
        const elDocumentos = document.getElementById('kpiDocumentos');
        const elRespaldos = document.getElementById('kpiRespaldos');
        const elTamano = document.getElementById('kpiTamano');

        if (elUsuarios) elUsuarios.textContent = data.total_usuarios ?? 0;
        if (elDocumentos) elDocumentos.textContent = data.total_documentos ?? 0;
        if (elRespaldos) elRespaldos.textContent = data.total_respaldos ?? 0;
        if (elTamano) elTamano.textContent = `${data.total_tamano_mb ?? 0} MB`;
    } catch (e) {
        console.warn('No se pudieron actualizar los KPIs:', e);
    }
}

// =========================================================================
// MÓDULO DE MONITOR DE SALUD DE SERVICIOS CLOUD
// =========================================================================
let modalHealthInstance = null;

function abrirModalHealth() {
    if (!modalHealthInstance) {
        modalHealthInstance = new bootstrap.Modal(document.getElementById('modalHealth'));
    }
    modalHealthInstance.show();
    consultarSaludNube();
}

async function consultarSaludNube() {
    const container = document.getElementById('healthContent');
    const lastCheck = document.getElementById('healthLastCheck');
    if (!container) return;

    container.innerHTML = `
        <div class="col-12 text-center py-4 text-secondary">
            <div class="spinner-border text-primary spinner-border-sm me-2"></div>
            Midiendo latencias y disponibilidad de los contenedores...
        </div>
    `;

    try {
        const res = await fetch('/api/health/detailed');
        const data = await res.json();

        if (lastCheck) {
            lastCheck.textContent = `Última verificación: ${new Date(data.timestamp).toLocaleTimeString()}`;
        }

        container.innerHTML = data.servicios.map(s => {
            const isOnline = s.status === 'online';
            const badgeClass = isOnline ? 'bg-success-subtle text-success border border-success-subtle' : 'bg-danger-subtle text-danger border border-danger-subtle';
            const statusIcon = isOnline ? 'bi-check-circle-fill text-success' : 'bi-x-circle-fill text-danger';

            return `
                <div class="col-md-6">
                    <div class="card p-3 border-secondary h-100 bg-dark">
                        <div class="d-flex justify-content-between align-items-start mb-2">
                            <div>
                                <h6 class="fw-bold mb-0 text-white">${s.name}</h6>
                                <small class="text-secondary">${s.tipo} (${s.puerto})</small>
                            </div>
                            <span class="badge ${badgeClass} px-2 py-1">
                                <i class="bi ${statusIcon} me-1"></i>${isOnline ? 'ONLINE' : 'ERROR'}
                            </span>
                        </div>
                        <p class="small text-light mb-2">${s.detalles}</p>
                        <div class="d-flex justify-content-between align-items-center mt-auto pt-2 border-top border-secondary-subtle">
                            <small class="text-secondary">Latencia de respuesta:</small>
                            <span class="badge bg-secondary font-monospace">${s.latencia_ms >= 0 ? s.latencia_ms + ' ms' : 'N/A'}</span>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    } catch (err) {
        container.innerHTML = `
            <div class="col-12 alert alert-danger py-3">
                <i class="bi bi-exclamation-triangle-fill me-2"></i>Error al consultar el monitor de salud: ${err.message}
            </div>
        `;
    }
}

// =========================================================================
// MÓDULO TERMINAL CLOUD INTERACTIVA (CLOUDSHELL)
// =========================================================================
const terminalHistory = [];
let terminalHistoryIndex = -1;

function limpiarTerminal() {
    const screen = document.getElementById('terminalScreen');
    if (screen) {
        screen.innerHTML = `<span class="text-info fw-bold">======================================================================
  DoubleCloud Linux CloudShell v1.0 — Consola de Diagnóstico Cloud
  Entorno: Oracle Linux 9 / RHEL9 | Contenedor: DoubleCloud-backup-scheduler
  Herramientas integradas: AWS CLI v2, sqlcmd 18, mongodump 8, crond
======================================================================</span>
Escribe un comando o presiona un botón de atajo superior.
Escribe <span class="text-warning">help</span> para ver la lista de comandos disponibles.\n\n`;
    }
}

function ejecutarComandoRapido(cmd) {
    const input = document.getElementById('terminalInput');
    if (input) {
        input.value = cmd;
        enviarComandoTerminal();
    }
}

async function enviarComandoTerminal(e) {
    if (e) e.preventDefault();
    const input = document.getElementById('terminalInput');
    const screen = document.getElementById('terminalScreen');
    const btn = document.getElementById('btnEnviarComando');
    if (!input || !screen) return;

    const cmd = input.value.trim();
    if (!cmd) return;

    // Guardar en historial
    terminalHistory.push(cmd);
    terminalHistoryIndex = terminalHistory.length;
    input.value = '';

    // Manejo de comandos locales
    if (cmd.toLowerCase() === 'clear') {
        limpiarTerminal();
        return;
    }

    if (cmd.toLowerCase() === 'help') {
        screen.innerHTML += `<span class="text-success fw-bold">root@scheduler:~$</span> ${cmd}\n`;
        screen.innerHTML += `<span class="text-warning">Comandos recomendados para la evaluación:</span>
  • <span class="text-info">cat /etc/cron.d/respaldos</span>
    -> Ver la regla del Cron (Cada domingo a las 02:00 AM CST)
  • <span class="text-info">cat /var/log/cron-respaldos.log</span>
    -> Ver el historial de auditoría y ejecución de los respaldos
  • <span class="text-info">aws --endpoint-url http://minio:9000 s3 ls s3://respaldosbd/ --recursive --human-readable</span>
    -> Listar todos los archivos almacenados en la nube SILO S3
  • <span class="text-info">sh /scripts/backup-semanal.sh</span>
    -> Disparar el respaldo secuencial inmediato (Mongo + SQL Server)
  • <span class="text-info">sh /scripts/ejecutar-cron.sh</span>
    -> Simular exactamente el disparador del Cron (carga entorno y ejecuta el respaldo)
  • <span class="text-info">mongosh --host mongodb --port 27017 -u "$MONGO_INITDB_ROOT_USERNAME" -p "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin --eval "db.adminCommand('ping')"</span>
    -> Probar conectividad y ping con MongoDB CLI
  • <span class="text-info">mongosh --host mongodb --port 27017 -u "$MONGO_INITDB_ROOT_USERNAME" -p "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin --eval "use campuscloud; db.documentos.find()"</span>
    -> Consultar colecciones y documentos de MongoDB por CLI
  • <span class="text-info">/opt/mssql-tools18/bin/sqlcmd -S sqlserver -U sa -P "$MSSQL_SA_PASSWORD" -C -Q "SELECT id, nombre, email, rol FROM CampusCloudDB.dbo.Usuarios;"</span>
    -> Consultar usuarios en SQL Server por CLI
  • <span class="text-info">df -h /backups</span>
    -> Ver espacio libre en el volumen persistente de respaldos
  • <span class="text-info">date</span>
    -> Ver fecha, hora y zona horaria actual del servidor
  • <span class="text-info">clear</span>
    -> Limpiar la pantalla de la terminal\n\n`;
        screen.scrollTop = screen.scrollHeight;
        return;
    }

    // Imprimir comando en pantalla
    screen.innerHTML += `<span class="text-success fw-bold">root@scheduler:~$</span> ${cmd}\n`;
    screen.scrollTop = screen.scrollHeight;

    if (btn) btn.disabled = true;

    try {
        const res = await fetch('/api/terminal/exec', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ command: cmd })
        });
        const data = await res.json();
        
        const isOk = data.returncode === 0;
        const colorClass = isOk ? 'text-light' : 'text-danger';
        screen.innerHTML += `<span class="${colorClass}">${data.output || ''}</span>\n`;
    } catch (err) {
        screen.innerHTML += `<span class="text-danger">Error de comunicación con la terminal: ${err.message}</span>\n\n`;
    } finally {
        if (btn) btn.disabled = false;
        screen.scrollTop = screen.scrollHeight;
        input.focus();
    }
}

// =========================================================================
// INICIALIZACIÓN AL CARGAR LA PÁGINA
// =========================================================================
document.addEventListener('DOMContentLoaded', () => {
    cargarUsuarios();
    cargarDocumentos();
    cargarRespaldos();
    cargarEstadisticas();

    // Recargar tabla de respaldos automáticamente al cambiar a la pestaña de Respaldos
    const backupTab = document.getElementById('backup-tab');
    if (backupTab) {
        backupTab.addEventListener('shown.bs.tab', () => {
            cargarRespaldos();
            cargarEstadisticas();
        });
    }

    // Terminal Input Keyboard Shortcuts (Historial con flechas arriba/abajo)
    const termInput = document.getElementById('terminalInput');
    if (termInput) {
        termInput.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowUp') {
                e.preventDefault();
                if (terminalHistoryIndex > 0) {
                    terminalHistoryIndex--;
                    termInput.value = terminalHistory[terminalHistoryIndex];
                }
            } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                if (terminalHistoryIndex < terminalHistory.length - 1) {
                    terminalHistoryIndex++;
                    termInput.value = terminalHistory[terminalHistoryIndex];
                } else {
                    terminalHistoryIndex = terminalHistory.length;
                    termInput.value = '';
                }
            }
        });
    }

    const termTab = document.getElementById('terminal-tab');
    if (termTab) {
        termTab.addEventListener('shown.bs.tab', () => {
            const input = document.getElementById('terminalInput');
            if (input) input.focus();
        });
    }
});
