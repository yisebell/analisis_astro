"""
Servidor de producción FastAPI para Astro Analytics Pro.
- Respaldado por Supabase (PostgreSQL + Auth + RLS)
- Todos los endpoints de datos y acciones exigen JWT válido de Supabase
- Compresión GZIP, cabeceras de seguridad HTTP, CORS estricto y Rate Limiting
- Sirve la SPA estática desde /web
"""
import os
import json
import datetime
from typing import List, Optional
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException, Query, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address

from api.security import (
    AuthenticatedUser,
    require_active_user,
    require_admin_user,
    verify_cron_secret,
)
from core.data_exporter import construir_dataset_memoria
from core.db import (
    actualizar_fecha_jugadas_lote,
    actualizar_jugada_permanente,
    actualizar_jugada_usuario,
    actualizar_sorteo,
    actualizar_valor_jugadas_lote,
    copiar_jugadas_usuario,
    crear_jugada_usuario,
    crear_jugadas_lote,
    crear_jugadas_permanentes_lote,
    eliminar_jugada_permanente,
    eliminar_jugada_usuario,
    eliminar_jugadas_lote,
    eliminar_jugadas_permanentes_lote,
    eliminar_sorteo,
    get_status,
    get_supabase_publishable_key,
    get_supabase_url,
    guardar_lista_usuario,
    listar_jugadas_permanentes,
    listar_jugadas_usuario,
    obtener_lista_usuario,
)
from core.export_excel import generar_excel_bytes
from core.quant_engine import ejecutar_analisis_cuantitativo
from core.scraper import actualizar_todas

load_dotenv()

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WEB_DIR = os.path.join(ROOT_DIR, "web")

limiter = Limiter(key_func=get_remote_address)

app = FastAPI(
    title="Astro Analytics Pro API",
    version="2.0.0",
    docs_url=None,
    redoc_url=None,
    openapi_url=None,
)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# CORS estricto (normaliza barras finales para evitar fallos por URLs como https://app.onrender.com/)
raw_origins = os.getenv("ALLOWED_ORIGINS", "http://localhost:8000,http://127.0.0.1:8000")
allowed_origins = [o.strip().rstrip("/") for o in raw_origins.split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-Cron-Secret"],
)
app.add_middleware(GZipMiddleware, minimum_size=1024)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "geolocation=(), microphone=(), camera=()"
    if request.url.path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate"
    elif (
        request.url.path == "/"
        or request.url.path.startswith("/js/")
        or request.url.path.startswith("/css/")
    ):
        response.headers["Cache-Control"] = "no-cache, must-revalidate"
    return response


class ListaUsuarioPayload(BaseModel):
    numeros: List[str] = Field(default_factory=list, max_length=2000)


class JugadaCreatePayload(BaseModel):
    loteria: str = Field(..., pattern="^(luna|sol)$")
    fecha_sorteo: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    numero: str = Field(..., pattern=r"^\d{4}$")
    signo: str = Field(default="TODOS", min_length=2, max_length=20)
    valor: int = Field(default=1000, ge=100, le=10_000_000)
    origen: str = Field(default="Manual", max_length=80)


class JugadaUpdatePayload(BaseModel):
    numero: str = Field(..., pattern=r"^\d{4}$")
    signo: str = Field(..., min_length=2, max_length=20)
    valor: int = Field(..., ge=100, le=10_000_000)


class JugadasCopiarPayload(BaseModel):
    ids: List[str] = Field(..., min_length=1, max_length=200)
    fecha_destino: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    loteria: Optional[str] = Field(default=None, pattern="^(luna|sol)$")
    signo: Optional[str] = Field(default=None, min_length=2, max_length=20)
    valor: Optional[int] = Field(default=None, ge=100, le=10_000_000)


class JugadasValorLotePayload(BaseModel):
    ids: List[str] = Field(..., min_length=1, max_length=500)
    valor: int = Field(..., ge=100, le=10_000_000)


class JugadasFechaLotePayload(BaseModel):
    ids: List[str] = Field(..., min_length=1, max_length=500)
    fecha_destino: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")


class JugadasDeletePayload(BaseModel):
    ids: List[str] = Field(default_factory=list, max_length=500)


class JugadasLoteCreatePayload(BaseModel):
    jugadas: List[JugadaCreatePayload] = Field(..., min_length=1, max_length=100)


class JugadaPermanenteItemPayload(BaseModel):
    loteria: str = Field(..., pattern="^(luna|sol)$")
    numero: str = Field(..., pattern=r"^\d{4}$")
    signo: str = Field(default="TODOS", min_length=2, max_length=20)
    valor: int = Field(default=1000, ge=100, le=10_000_000)


class JugadasPermanentesLotePayload(BaseModel):
    jugadas: List[JugadaPermanenteItemPayload] = Field(..., min_length=1, max_length=100)


class JugadaPermanenteUpdatePayload(BaseModel):
    loteria: Optional[str] = Field(default=None, pattern="^(luna|sol)$")
    numero: str = Field(..., pattern=r"^\d{4}$")
    signo: str = Field(..., min_length=2, max_length=20)
    valor: int = Field(..., ge=100, le=10_000_000)


class SorteoUpdatePayload(BaseModel):
    numero: str = Field(..., pattern=r"^\d{4}$")
    signo: str = Field(..., min_length=3, max_length=20)
    nueva_fecha: Optional[str] = Field(default=None, pattern=r"^\d{4}-\d{2}-\d{2}$")


# =============================================================================
# ENDPOINTS PÚBLICOS MÍNIMOS (SIN DATOS PRIVADOS)
# =============================================================================

@app.get("/health")
def health_check():
    return {"ok": True, "service": "astro-analytics-pro"}


@app.get("/api/config")
def public_auth_config():
    """Entrega únicamente la URL pública y la publishable key para inicializar Supabase Auth en el navegador."""
    return {
        "supabaseUrl": get_supabase_url(),
        "supabaseKey": get_supabase_publishable_key(),
    }


# =============================================================================
# ENDPOINTS PROTEGIDOS (EXIGEN SESIÓN ACTIVA DE SUPABASE AUTH)
# =============================================================================

@app.get("/api/me")
def get_current_user_info(user: AuthenticatedUser = Depends(require_active_user)):
    return {
        "id": user.id,
        "email": user.email,
        "role": user.role,
        "active": user.active,
    }


@app.get("/api/status")
def api_status(user: AuthenticatedUser = Depends(require_active_user)):
    return get_status()


@app.get("/api/datos")
@limiter.limit("30/minute")
def api_datos(
    request: Request,
    user: AuthenticatedUser = Depends(require_active_user),
):
    _, raw_bytes, _ = construir_dataset_memoria()
    return Response(content=raw_bytes, media_type="application/json; charset=utf-8")


def _json_default(obj):
    if hasattr(obj, "item"):
        return obj.item()
    return str(obj)


@app.get("/api/quant")
@limiter.limit("20/minute")
def api_quant(
    request: Request,
    loteria: str = Query(default="luna", pattern="^(luna|sol|combinados)$"),
    window: int = Query(default=300, ge=50, le=1000),
    modo: str = Query(default="numeros", pattern="^(numeros|base10)$"),
    target_idx: int = Query(default=0, ge=0, le=99),
    user: AuthenticatedUser = Depends(require_active_user),
):
    resultado = ejecutar_analisis_cuantitativo(
        loteria=loteria,
        eval_window=window,
        modo=modo,
        target_idx=target_idx,
    )
    raw = json.dumps(resultado, default=_json_default, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    return Response(content=raw, media_type="application/json; charset=utf-8")


@app.get("/api/lista_usuario")
def api_get_lista_usuario(user: AuthenticatedUser = Depends(require_active_user)):
    numeros = obtener_lista_usuario(user.id)
    return {"ok": True, "numeros": numeros}


@app.put("/api/lista_usuario")
@limiter.limit("30/minute")
def api_put_lista_usuario(
    request: Request,
    payload: ListaUsuarioPayload,
    user: AuthenticatedUser = Depends(require_active_user),
):
    guardados = guardar_lista_usuario(user.id, payload.numeros)
    return {"ok": True, "numeros": guardados, "total": len(guardados)}


@app.get("/api/jugadas")
@limiter.limit("60/minute")
def api_get_jugadas(
    request: Request,
    fecha_desde: Optional[str] = Query(default=None, pattern=r"^\d{4}-\d{2}-\d{2}$"),
    fecha_hasta: Optional[str] = Query(default=None, pattern=r"^\d{4}-\d{2}-\d{2}$"),
    loteria: Optional[str] = Query(default=None, pattern="^(luna|sol)$"),
    user: AuthenticatedUser = Depends(require_active_user),
):
    jugadas = listar_jugadas_usuario(
        user.id,
        fecha_desde=fecha_desde,
        fecha_hasta=fecha_hasta,
        loteria=loteria,
    )
    return {"ok": True, "jugadas": jugadas, "total": len(jugadas)}


@app.post("/api/jugadas")
@limiter.limit("60/minute")
def api_post_jugada(
    request: Request,
    payload: JugadaCreatePayload,
    user: AuthenticatedUser = Depends(require_active_user),
):
    try:
        creada = crear_jugada_usuario(
            user_id=user.id,
            loteria=payload.loteria,
            fecha_sorteo=payload.fecha_sorteo,
            numero=payload.numero,
            signo=payload.signo,
            valor=payload.valor,
            origen=payload.origen,
        )
        duplicada = bool(creada.pop("duplicada", False))
        return {"ok": True, "jugada": creada, "duplicada": duplicada}
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))


@app.post("/api/jugadas/lote")
@limiter.limit("30/minute")
def api_post_jugadas_lote(
    request: Request,
    payload: JugadasLoteCreatePayload,
    user: AuthenticatedUser = Depends(require_active_user),
):
    try:
        items = [j.model_dump() for j in payload.jugadas]
        creadas = crear_jugadas_lote(user.id, items)
        omitidas = max(0, len(items) - len(creadas))
        return {"ok": True, "jugadas": creadas, "total": len(creadas), "omitidas": omitidas}
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))


@app.post("/api/jugadas/copiar")
@limiter.limit("30/minute")
def api_post_copiar_jugadas(
    request: Request,
    payload: JugadasCopiarPayload,
    user: AuthenticatedUser = Depends(require_active_user),
):
    try:
        copiadas = copiar_jugadas_usuario(
            user_id=user.id,
            ids=payload.ids,
            fecha_destino=payload.fecha_destino,
            loteria=payload.loteria,
            signo=payload.signo,
            valor=payload.valor,
        )
        ids_unicos = len({str(i).strip() for i in payload.ids if str(i).strip()})
        omitidas = max(0, ids_unicos - len(copiadas))
        return {"ok": True, "jugadas": copiadas, "total": len(copiadas), "omitidas": omitidas}
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))


@app.post("/api/jugadas/actualizar_valor_lote")
@limiter.limit("30/minute")
def api_post_actualizar_valor_lote(
    request: Request,
    payload: JugadasValorLotePayload,
    user: AuthenticatedUser = Depends(require_active_user),
):
    try:
        actualizadas, omitidas = actualizar_valor_jugadas_lote(
            user_id=user.id,
            ids=payload.ids,
            valor=payload.valor,
        )
        return {
            "ok": True,
            "jugadas": actualizadas,
            "total": len(actualizadas),
            "omitidas": omitidas,
        }
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))


@app.post("/api/jugadas/actualizar_fecha_lote")
@limiter.limit("30/minute")
def api_post_actualizar_fecha_lote(
    request: Request,
    payload: JugadasFechaLotePayload,
    user: AuthenticatedUser = Depends(require_active_user),
):
    try:
        actualizadas, omitidas_pasadas, omitidas_duplicadas = actualizar_fecha_jugadas_lote(
            user_id=user.id,
            ids=payload.ids,
            fecha_destino=payload.fecha_destino,
        )
        return {
            "ok": True,
            "jugadas": actualizadas,
            "total": len(actualizadas),
            "omitidas": omitidas_pasadas,
            "duplicadas": omitidas_duplicadas,
        }
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))


@app.put("/api/jugadas/{jugada_id}")
@limiter.limit("60/minute")
def api_put_jugada(
    request: Request,
    jugada_id: str,
    payload: JugadaUpdatePayload,
    user: AuthenticatedUser = Depends(require_active_user),
):
    try:
        actualizada = actualizar_jugada_usuario(
            user_id=user.id,
            jugada_id=jugada_id,
            numero=payload.numero,
            signo=payload.signo,
            valor=payload.valor,
        )
        return {"ok": True, "jugada": actualizada}
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))


@app.delete("/api/jugadas/{jugada_id}")
@limiter.limit("60/minute")
def api_delete_jugada(
    request: Request,
    jugada_id: str,
    user: AuthenticatedUser = Depends(require_active_user),
):
    eliminados = eliminar_jugada_usuario(user.id, jugada_id)
    return {"ok": True, "eliminados": eliminados}


@app.post("/api/jugadas/eliminar_lote")
@limiter.limit("30/minute")
def api_delete_jugadas_lote(
    request: Request,
    payload: JugadasDeletePayload,
    user: AuthenticatedUser = Depends(require_active_user),
):
    eliminados = eliminar_jugadas_lote(user.id, payload.ids)
    return {"ok": True, "eliminados": eliminados}


@app.get("/api/jugadas_permanentes")
@limiter.limit("60/minute")
def api_get_jugadas_permanentes(
    request: Request,
    loteria: Optional[str] = Query(default=None, pattern="^(luna|sol)$"),
    user: AuthenticatedUser = Depends(require_active_user),
):
    jugadas = listar_jugadas_permanentes(user.id, loteria=loteria)
    return {"ok": True, "jugadas": jugadas, "total": len(jugadas)}


@app.post("/api/jugadas_permanentes/lote")
@limiter.limit("60/minute")
def api_post_jugadas_permanentes_lote(
    request: Request,
    payload: JugadasPermanentesLotePayload,
    user: AuthenticatedUser = Depends(require_active_user),
):
    try:
        items = [j.model_dump() for j in payload.jugadas]
        creadas = crear_jugadas_permanentes_lote(user.id, items)
        omitidas = max(0, len(items) - len(creadas))
        return {"ok": True, "jugadas": creadas, "total": len(creadas), "omitidas": omitidas}
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))


@app.put("/api/jugadas_permanentes/{perm_id}")
@limiter.limit("60/minute")
def api_put_jugada_permanente(
    request: Request,
    perm_id: str,
    payload: JugadaPermanenteUpdatePayload,
    user: AuthenticatedUser = Depends(require_active_user),
):
    try:
        actualizada = actualizar_jugada_permanente(
            user_id=user.id,
            perm_id=perm_id,
            loteria=payload.loteria,
            numero=payload.numero,
            signo=payload.signo,
            valor=payload.valor,
        )
        return {"ok": True, "jugada": actualizada}
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))


@app.delete("/api/jugadas_permanentes/{perm_id}")
@limiter.limit("60/minute")
def api_delete_jugada_permanente(
    request: Request,
    perm_id: str,
    user: AuthenticatedUser = Depends(require_active_user),
):
    eliminados = eliminar_jugada_permanente(user.id, perm_id)
    return {"ok": True, "eliminados": eliminados}


@app.post("/api/jugadas_permanentes/eliminar_lote")
@limiter.limit("30/minute")
def api_delete_jugadas_permanentes_lote(
    request: Request,
    payload: JugadasDeletePayload,
    user: AuthenticatedUser = Depends(require_active_user),
):
    eliminados = eliminar_jugadas_permanentes_lote(user.id, payload.ids)
    return {"ok": True, "eliminados": eliminados}


@app.get("/api/exportar_excel")
@limiter.limit("10/minute")
def api_exportar_excel(
    request: Request,
    loteria: str = Query(default="all", pattern="^(all|luna|sol|combinados)$"),
    user: AuthenticatedUser = Depends(require_active_user),
):
    xlsx_bytes = generar_excel_bytes(loteria=loteria)
    fecha = datetime.date.today().isoformat()
    filename = f"astro_resultados_{loteria}_{fecha}.xlsx"
    return Response(
        content=xlsx_bytes,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


# =============================================================================
# ENDPOINTS PRIVILEGIADOS (SOLO ADMIN O CRON SECRET)
# =============================================================================

@app.post("/api/actualizar")
@limiter.limit("2/minute")
def api_actualizar(
    request: Request,
    admin: AuthenticatedUser = Depends(require_admin_user),
):
    res_sc = actualizar_todas()
    payload, _, _ = construir_dataset_memoria(forzar=True)
    return {
        "ok": res_sc.get("ok", False),
        "resultado": res_sc,
        "metadata": payload.get("metadata"),
    }


@app.put("/api/admin/sorteos/{loteria}/{fecha}")
@limiter.limit("30/minute")
def api_admin_actualizar_sorteo(
    request: Request,
    loteria: str,
    fecha: str,
    payload: SorteoUpdatePayload,
    admin: AuthenticatedUser = Depends(require_admin_user),
):
    try:
        actualizado = actualizar_sorteo(
            loteria=loteria,
            fecha=fecha,
            numero=payload.numero,
            signo=payload.signo,
            nueva_fecha=payload.nueva_fecha,
        )
        dataset, _, _ = construir_dataset_memoria(forzar=True)
        return {
            "ok": True,
            "sorteo": actualizado,
            "metadata": dataset.get("metadata"),
        }
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))


@app.delete("/api/admin/sorteos/{loteria}/{fecha}")
@limiter.limit("30/minute")
def api_admin_eliminar_sorteo(
    request: Request,
    loteria: str,
    fecha: str,
    admin: AuthenticatedUser = Depends(require_admin_user),
):
    try:
        eliminados = eliminar_sorteo(loteria=loteria, fecha=fecha)
        dataset, _, _ = construir_dataset_memoria(forzar=True)
        return {
            "ok": True,
            "eliminados": eliminados,
            "metadata": dataset.get("metadata"),
        }
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))


@app.post("/api/cron/sync")
@limiter.limit("5/minute")
def api_cron_sync(
    request: Request,
    _: bool = Depends(verify_cron_secret),
):
    res_sc = actualizar_todas()
    payload, _, _ = construir_dataset_memoria(forzar=True)
    return {
        "ok": res_sc.get("ok", False),
        "total_insertados": res_sc.get("total_insertados", 0),
        "metadata": {
            "total_luna": payload["metadata"]["total_luna"],
            "total_sol": payload["metadata"]["total_sol"],
            "generado_el": payload["metadata"]["generado_el"],
        },
    }


# =============================================================================
# ARCHIVOS ESTÁTICOS DE LA SPA (SIN EXPONER ARCHIVOS LEGACY NI /data)
# =============================================================================

app.mount("/css", StaticFiles(directory=os.path.join(WEB_DIR, "css")), name="css")
app.mount("/js", StaticFiles(directory=os.path.join(WEB_DIR, "js")), name="js")


@app.get("/favicon.ico", include_in_schema=False)
def serve_favicon_ico():
    return FileResponse(
        os.path.join(WEB_DIR, "favicon.ico"),
        media_type="image/x-icon",
        headers={"Cache-Control": "public, max-age=86400"},
    )


@app.get("/favicon.svg", include_in_schema=False)
def serve_favicon_svg():
    return FileResponse(
        os.path.join(WEB_DIR, "favicon.svg"),
        media_type="image/svg+xml",
        headers={"Cache-Control": "public, max-age=86400"},
    )


@app.get("/apple-touch-icon.png", include_in_schema=False)
def serve_apple_touch_icon():
    return FileResponse(
        os.path.join(WEB_DIR, "apple-touch-icon.png"),
        media_type="image/png",
        headers={"Cache-Control": "public, max-age=86400"},
    )


@app.get("/")
def serve_index():
    return FileResponse(os.path.join(WEB_DIR, "index.html"))
