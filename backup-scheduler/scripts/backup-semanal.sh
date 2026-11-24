#!/bin/sh
set -u
umask 077
LOCK=/backups/backup-semanal.lock
LOG_FILE=/var/log/cron-respaldos.log
BACKUP_LOG=/backups/cron-respaldos.log

# Crear directorio de logs si no existe
mkdir -p /var/log /backups

log() {
  echo "$1"
  echo "$1" >> "$LOG_FILE" 2>/dev/null || true
  echo "$1" >> "$BACKUP_LOG" 2>/dev/null || true
}

if ! mkdir "$LOCK" 2>/dev/null; then
  log "ERROR: respaldo en curso o bloqueo pendiente"
  exit 1
fi
trap 'rmdir "$LOCK"' EXIT

ERRORES=0
log "======================================================================"
log "INICIO RESPALDO PROGRAMADO: $(date '+%Y-%m-%d %H:%M:%S %Z')"
log "======================================================================"

ejecutar() {
  NOMBRE="$1"; SCRIPT="$2"
  log "--> Ejecutando respaldo de: $NOMBRE"
  if SALIDA=$(/bin/sh "$SCRIPT" 2>&1); then
    log "$SALIDA"
    log "CORRECTO: $NOMBRE"
  else
    log "$SALIDA"
    log "ERROR: $NOMBRE"
    ERRORES=$((ERRORES + 1))
  fi
}

ejecutar MongoDB /scripts/backup-mongodb.sh
ejecutar SQLServer /scripts/backup-sqlserver.sh

log "----------------------------------------------------------------------"
log "FIN RESPALDO: $(date '+%Y-%m-%d %H:%M:%S %Z'); errores=$ERRORES"
log "======================================================================"

[ "$ERRORES" -eq 0 ]
