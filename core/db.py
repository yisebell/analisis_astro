"""
Módulo de base de datos para Lotería Astro (Sol y Luna) usando Supabase (PostgreSQL).
Gestiona el cliente singleton de servidor, paginación automática (>1,000 filas),
upsert idempotente, caché en memoria y listas de apuestas por usuario.
"""
import datetime
import os
import threading
import unicodedata
from typing import List, Dict, Any, Optional, Tuple
from dotenv import load_dotenv
from supabase import create_client, Client

load_dotenv()

DB_CONFIG = {
    'luna': {
        'loteria': 'luna',
        'display_name': 'Astro Luna'
    },
    'sol': {
        'loteria': 'sol',
        'display_name': 'Astro Sol'
    }
}

SIGNOS_CANONICOS = {
    'aries': 'Aries',
    'tauro': 'Tauro',
    'geminis': 'Geminis',
    'cancer': 'Cancer',
    'leo': 'Leo',
    'virgo': 'Virgo',
    'libra': 'Libra',
    'escorpion': 'Escorpion',
    'escorpio': 'Escorpion',
    'sagitario': 'Sagitario',
    'capricornio': 'Capricornio',
    'acuario': 'Acuario',
    'piscis': 'Piscis',
}

LISTA_DEFAULT_NUMEROS = [
    "0859", "0539", "8370", "3614", "5842", "4874", "0610", "7147", "5173",
    "9105", "0517", "1051", "9032", "8344", "3502", "8071", "1793", "8428",
    "0470", "4104", "8621", "9159", "9684", "0542", "6868", "6435", "8450",
    "8318", "8737", "0802", "0208", "5637", "9580", "8624", "8122", "0869",
    "5341", "5340", "8047", "8078", "8362", "8363", "8155", "2645"
]

_CLIENT_LOCK = threading.Lock()
_CACHE_LOCK = threading.Lock()
_SERVICE_CLIENT: Optional[Client] = None
_CACHE_VERSION: int = 1
_RESULTADOS_CACHE: Dict[Tuple[str, Optional[str]], List[Dict[str, Any]]] = {}


def normalizar_signo(signo: Optional[str]) -> str:
    """Normaliza tildes, espacios y capitalización de un signo zodiacal."""
    if not signo:
        return ''
    limpio = unicodedata.normalize('NFD', str(signo).strip())
    sin_tildes = ''.join(ch for ch in limpio if unicodedata.category(ch) != 'Mn')
    clave = sin_tildes.lower().strip()
    return SIGNOS_CANONICOS.get(clave, sin_tildes.strip().title())


def get_supabase_url() -> str:
    return (os.getenv("SUPABASE_URL") or "").strip()


def get_supabase_publishable_key() -> str:
    return (
        os.getenv("SUPABASE_PUBLISHABLE_KEY")
        or os.getenv("SUPABASE_ANON_KEY")
        or ""
    ).strip()


def get_supabase_secret_key() -> str:
    return (
        os.getenv("SUPABASE_SECRET_KEY")
        or os.getenv("SUPABASE_SERVICE_ROLE_KEY")
        or ""
    ).strip()


def get_client() -> Client:
    """Devuelve el cliente singleton de Supabase con clave de servidor (secret/service_role)."""
    global _SERVICE_CLIENT
    with _CLIENT_LOCK:
        if _SERVICE_CLIENT is None:
            url = get_supabase_url()
            key = get_supabase_secret_key()
            if not url or not key:
                raise RuntimeError(
                    "Faltan variables de entorno SUPABASE_URL y SUPABASE_SECRET_KEY "
                    "(o SUPABASE_SERVICE_ROLE_KEY)."
                )
            _SERVICE_CLIENT = create_client(url, key)
        return _SERVICE_CLIENT


def get_cache_version() -> int:
    return _CACHE_VERSION


def invalidar_cache() -> None:
    """Limpia la caché de resultados en memoria tras insertar o modificar sorteos."""
    global _CACHE_VERSION
    with _CACHE_LOCK:
        _RESULTADOS_CACHE.clear()
        _CACHE_VERSION += 1


def _fetch_all_rows(loteria: str, fecha_min: Optional[str] = None, page_size: int = 1000) -> List[Dict[str, Any]]:
    """Pagina automáticamente sobre PostgREST para traer todos los sorteos sin límite de 1,000 filas."""
    client = get_client()
    registros: List[Dict[str, Any]] = []
    start = 0

    while True:
        query = (
            client.table("sorteos")
            .select("fecha,numero,signo,loteria")
            .eq("loteria", loteria)
            .order("fecha", desc=True)
            .range(start, start + page_size - 1)
        )
        if fecha_min:
            query = query.gte("fecha", fecha_min)

        resp = query.execute()
        lote = resp.data or []
        if not lote:
            break

        for row in lote:
            registros.append({
                "fecha": str(row["fecha"]),
                "numero": str(row["numero"]).strip().zfill(4),
                "signo": normalizar_signo(row.get("signo", "")),
                "loteria": loteria,
            })

        if len(lote) < page_size:
            break
        start += page_size

    return registros


def obtener_resultados(tipo: str = 'luna', fecha_min: Optional[str] = None, usar_cache: bool = True) -> List[Dict[str, Any]]:
    """
    Obtiene los resultados de la lotería especificada ('luna', 'sol', o 'combinados')
    ordenados cronológicamente descendente (más reciente primero).
    """
    tipo = tipo.lower()

    if tipo in ('luna', 'sol'):
        cache_key = (tipo, fecha_min)
        if usar_cache:
            with _CACHE_LOCK:
                if cache_key in _RESULTADOS_CACHE:
                    return list(_RESULTADOS_CACHE[cache_key])

        registros = _fetch_all_rows(tipo, fecha_min=fecha_min)
        if usar_cache:
            with _CACHE_LOCK:
                _RESULTADOS_CACHE[cache_key] = registros
        return list(registros)

    if tipo in ('combinado', 'combinados', 'ambos'):
        luna = obtener_resultados('luna', fecha_min, usar_cache=usar_cache)
        sol = obtener_resultados('sol', fecha_min, usar_cache=usar_cache)
        todos = luna + sol
        todos.sort(key=lambda r: (r['fecha'], 2 if r['loteria'] == 'luna' else 1), reverse=True)
        return todos

    raise ValueError(f"Tipo de lotería no reconocido: {tipo}")


def insertar_sorteos(tipo: str, items: List[Dict[str, str]], batch_size: int = 500) -> Dict[str, Any]:
    """
    Inserta sorteos en Supabase de forma idempotente (ignora fechas ya existentes).
    Retorna cuántos registros nuevos se insertaron realmente.
    """
    tipo = tipo.lower()
    if tipo not in DB_CONFIG:
        raise ValueError(f"Lotería inválida: {tipo}")
    if not items:
        return {"insertados": 0, "nuevos": []}

    client = get_client()

    # Deduplicar por fecha dentro del mismo lote
    por_fecha: Dict[str, Dict[str, str]] = {}
    for item in items:
        fecha = str(item.get("fecha", "")).strip()
        numero = str(item.get("numero", "")).strip().zfill(4)
        signo = normalizar_signo(item.get("signo", ""))
        if fecha and len(numero) == 4 and numero.isdigit():
            por_fecha[fecha] = {
                "loteria": tipo,
                "fecha": fecha,
                "numero": numero,
                "signo": signo,
            }

    if not por_fecha:
        return {"insertados": 0, "nuevos": []}

    fechas = list(por_fecha.keys())
    existentes = set()
    for i in range(0, len(fechas), 200):
        chunk_fechas = fechas[i:i + 200]
        resp = (
            client.table("sorteos")
            .select("fecha")
            .eq("loteria", tipo)
            .in_("fecha", chunk_fechas)
            .execute()
        )
        for row in (resp.data or []):
            existentes.add(str(row["fecha"]))

    a_insertar = [por_fecha[f] for f in sorted(por_fecha.keys()) if f not in existentes]
    if not a_insertar:
        return {"insertados": 0, "nuevos": []}

    for i in range(0, len(a_insertar), batch_size):
        lote = a_insertar[i:i + batch_size]
        client.table("sorteos").upsert(
            lote,
            on_conflict="loteria,fecha",
            ignore_duplicates=True,
        ).execute()

    invalidar_cache()
    return {"insertados": len(a_insertar), "nuevos": a_insertar}


def _normalizar_signo_sorteo_estricto(signo: Optional[str]) -> str:
    """Valida y normaliza que el signo pertenezca a los 12 signos zodiacales canónicos."""
    if not signo or not str(signo).strip():
        raise ValueError("Debes indicar un signo zodiacal válido.")
    limpio = unicodedata.normalize('NFD', str(signo).strip())
    sin_tildes = ''.join(ch for ch in limpio if unicodedata.category(ch) != 'Mn')
    clave = sin_tildes.lower().strip()
    if clave not in SIGNOS_CANONICOS:
        raise ValueError(f"Signo zodiacal inválido: {signo}")
    return SIGNOS_CANONICOS[clave]


def actualizar_sorteo(
    loteria: str,
    fecha: str,
    numero: str,
    signo: str,
    nueva_fecha: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Actualiza un resultado oficial en public.sorteos (uso exclusivo administrador).
    Permite corregir número, signo y opcionalmente la fecha del sorteo.
    """
    lot = str(loteria or "").strip().lower()
    if lot not in DB_CONFIG:
        raise ValueError(f"Lotería inválida: {loteria}")

    fecha_orig = str(fecha or "").strip()
    try:
        datetime.date.fromisoformat(fecha_orig)
    except ValueError as exc:
        raise ValueError("La fecha original debe tener formato YYYY-MM-DD válido.") from exc

    fecha_final = fecha_orig
    if nueva_fecha is not None and str(nueva_fecha).strip():
        fecha_final = str(nueva_fecha).strip()
        try:
            datetime.date.fromisoformat(fecha_final)
        except ValueError as exc:
            raise ValueError("La nueva fecha debe tener formato YYYY-MM-DD válido.") from exc

    num = str(numero or "").strip()
    if len(num) != 4 or not num.isdigit():
        raise ValueError("El número debe tener exactamente 4 dígitos.")

    sig = _normalizar_signo_sorteo_estricto(signo)

    client = get_client()
    resp_actual = (
        client.table("sorteos")
        .select("id,loteria,fecha,numero,signo")
        .eq("loteria", lot)
        .eq("fecha", fecha_orig)
        .limit(1)
        .execute()
    )
    if not resp_actual.data:
        raise LookupError(f"No se encontró el sorteo de {lot} para la fecha {fecha_orig}.")

    if fecha_final != fecha_orig:
        resp_conflicto = (
            client.table("sorteos")
            .select("id")
            .eq("loteria", lot)
            .eq("fecha", fecha_final)
            .limit(1)
            .execute()
        )
        if resp_conflicto.data:
            raise ValueError(
                f"Ya existe un resultado registrado de {DB_CONFIG[lot]['display_name']} para la fecha {fecha_final}."
            )

    (
        client.table("sorteos")
        .update({
            "fecha": fecha_final,
            "numero": num,
            "signo": sig,
        })
        .eq("loteria", lot)
        .eq("fecha", fecha_orig)
        .execute()
    )
    invalidar_cache()
    return {
        "loteria": lot,
        "fecha": fecha_final,
        "numero": num,
        "signo": sig,
    }


def eliminar_sorteo(loteria: str, fecha: str) -> int:
    """
    Elimina un resultado oficial en public.sorteos (uso exclusivo administrador).
    """
    lot = str(loteria or "").strip().lower()
    if lot not in DB_CONFIG:
        raise ValueError(f"Lotería inválida: {loteria}")

    fecha_orig = str(fecha or "").strip()
    try:
        datetime.date.fromisoformat(fecha_orig)
    except ValueError as exc:
        raise ValueError("La fecha debe tener formato YYYY-MM-DD válido.") from exc

    client = get_client()
    resp = (
        client.table("sorteos")
        .delete()
        .eq("loteria", lot)
        .eq("fecha", fecha_orig)
        .execute()
    )
    eliminados = len(resp.data or [])
    if eliminados == 0:
        raise LookupError(f"No se encontró el sorteo de {lot} para la fecha {fecha_orig}.")

    invalidar_cache()
    return eliminados


def get_status() -> Dict[str, Any]:
    """Retorna el estado de conexión a Supabase y métricas de Luna y Sol."""
    try:
        client = get_client()
        estado: Dict[str, Any] = {
            'conectado': True,
            'motor': 'supabase',
            'loterias': {}
        }

        for k, cfg in DB_CONFIG.items():
            count_resp = (
                client.table("sorteos")
                .select("id", count="exact")
                .eq("loteria", k)
                .limit(1)
                .execute()
            )
            total = count_resp.count or 0

            latest_resp = (
                client.table("sorteos")
                .select("fecha,numero,signo")
                .eq("loteria", k)
                .order("fecha", desc=True)
                .limit(1)
                .execute()
            )
            oldest_resp = (
                client.table("sorteos")
                .select("fecha,numero,signo")
                .eq("loteria", k)
                .order("fecha", desc=False)
                .limit(1)
                .execute()
            )

            latest = latest_resp.data[0] if latest_resp.data else None
            oldest = oldest_resp.data[0] if oldest_resp.data else None
            if latest and 'signo' in latest:
                latest['signo'] = normalizar_signo(latest['signo'])
            if oldest and 'signo' in oldest:
                oldest['signo'] = normalizar_signo(oldest['signo'])

            estado['loterias'][k] = {
                'nombre': cfg['display_name'],
                'total': total,
                'ultimo': latest,
                'primero': oldest
            }

        return estado
    except Exception as e:
        return {
            'conectado': False,
            'motor': 'supabase',
            'error': str(e),
            'loterias': {}
        }


def obtener_perfil_usuario(user_id: str) -> Optional[Dict[str, Any]]:
    """Consulta el perfil (rol y estado activo) del usuario en public.profiles."""
    client = get_client()
    resp = (
        client.table("profiles")
        .select("id,email,role,active")
        .eq("id", user_id)
        .limit(1)
        .execute()
    )
    if resp.data:
        return resp.data[0]
    return None


def obtener_lista_usuario(user_id: str, nombre: str = "Principal") -> List[str]:
    """Obtiene la lista personalizada guardada por el usuario o la predeterminada."""
    client = get_client()
    resp = (
        client.table("listas_usuario")
        .select("numeros")
        .eq("user_id", user_id)
        .eq("nombre", nombre)
        .limit(1)
        .execute()
    )
    if resp.data and resp.data[0].get("numeros"):
        return list(resp.data[0]["numeros"])
    return list(LISTA_DEFAULT_NUMEROS)


def guardar_lista_usuario(user_id: str, numeros: List[str], nombre: str = "Principal") -> List[str]:
    """Guarda/actualiza la lista de números de 4 cifras del usuario en Supabase."""
    limpios: List[str] = []
    vistos = set()
    for n in numeros:
        val = str(n).strip()
        if len(val) == 4 and val.isdigit() and val not in vistos:
            vistos.add(val)
            limpios.append(val)

    client = get_client()
    client.table("listas_usuario").upsert(
        {
            "user_id": user_id,
            "nombre": nombre,
            "numeros": limpios,
        },
        on_conflict="user_id,nombre",
    ).execute()
    return limpios


SIGNOS_VALIDOS_JUGADA = {
    "TODOS", "Aries", "Tauro", "Geminis", "Cancer", "Leo", "Virgo",
    "Libra", "Escorpion", "Sagitario", "Capricornio", "Acuario", "Piscis",
}


def normalizar_signo_jugada(signo: Optional[str]) -> str:
    """Normaliza el signo de una jugada ('TODOS' o alguno de los 12 signos canónicos)."""
    raw = str(signo or "").strip()
    if not raw or raw.upper() == "TODOS":
        return "TODOS"
    norm = normalizar_signo(raw)
    if norm not in SIGNOS_VALIDOS_JUGADA:
        raise ValueError(f"Signo inválido: {signo}")
    return norm


def listar_jugadas_usuario(
    user_id: str,
    fecha_desde: Optional[str] = None,
    fecha_hasta: Optional[str] = None,
    loteria: Optional[str] = None,
) -> List[Dict[str, Any]]:
    """Lista las jugadas guardadas por el usuario (paginado, más recientes primero)."""
    client = get_client()
    registros: List[Dict[str, Any]] = []
    page_size = 1000
    start = 0

    while True:
        query = (
            client.table("jugadas_usuario")
            .select("id,user_id,loteria,fecha_sorteo,numero,signo,valor,origen,created_at")
            .eq("user_id", user_id)
            .order("fecha_sorteo", desc=True)
            .order("created_at", desc=True)
            .range(start, start + page_size - 1)
        )
        if fecha_desde:
            query = query.gte("fecha_sorteo", fecha_desde)
        if fecha_hasta:
            query = query.lte("fecha_sorteo", fecha_hasta)
        if loteria in ("luna", "sol"):
            query = query.eq("loteria", loteria)

        resp = query.execute()
        lote = resp.data or []
        if not lote:
            break
        for row in lote:
            registros.append({
                "id": str(row["id"]),
                "loteria": str(row["loteria"]),
                "fecha_sorteo": str(row["fecha_sorteo"]),
                "numero": str(row["numero"]).strip().zfill(4),
                "signo": str(row["signo"]),
                "valor": int(row.get("valor") or 1000),
                "origen": str(row.get("origen") or "Manual"),
                "created_at": str(row.get("created_at") or ""),
            })
        if len(lote) < page_size:
            break
        start += page_size

    return registros


def _clave_jugada(loteria: str, fecha_sorteo: str, numero: str, signo: str) -> Tuple[str, str, str, str]:
    """Clave canónica de unicidad de una jugada por usuario: (loteria, fecha_sorteo, numero, signo)."""
    return (
        str(loteria or "").strip().lower(),
        str(fecha_sorteo or "").strip(),
        str(numero or "").strip().zfill(4),
        normalizar_signo_jugada(signo),
    )


def _normalizar_fila_jugada(row: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "id": str(row.get("id", "")),
        "loteria": str(row.get("loteria", "")).strip().lower(),
        "fecha_sorteo": str(row.get("fecha_sorteo", "")).strip(),
        "numero": str(row.get("numero", "")).strip().zfill(4),
        "signo": str(row.get("signo", "TODOS")),
        "valor": int(row.get("valor") or 1000),
        "origen": str(row.get("origen") or "Manual"),
        "created_at": str(row.get("created_at") or ""),
    }


def _obtener_jugadas_existentes_por_fechas(
    client: Client,
    user_id: str,
    fechas: List[str],
) -> Dict[Tuple[str, str, str, str], Dict[str, Any]]:
    """Consulta las jugadas existentes del usuario en las fechas dadas indexadas por clave única."""
    fechas_unicas = sorted({str(f).strip() for f in fechas if str(f).strip()})
    existentes: Dict[Tuple[str, str, str, str], Dict[str, Any]] = {}
    if not fechas_unicas:
        return existentes
    for i in range(0, len(fechas_unicas), 50):
        chunk = fechas_unicas[i:i + 50]
        resp = (
            client.table("jugadas_usuario")
            .select("id,user_id,loteria,fecha_sorteo,numero,signo,valor,origen,created_at")
            .eq("user_id", user_id)
            .in_("fecha_sorteo", chunk)
            .execute()
        )
        for row in (resp.data or []):
            try:
                clave = _clave_jugada(
                    row.get("loteria", ""),
                    row.get("fecha_sorteo", ""),
                    row.get("numero", ""),
                    row.get("signo", "TODOS"),
                )
                existentes[clave] = _normalizar_fila_jugada(row)
            except ValueError:
                continue
    return existentes


def crear_jugada_usuario(
    user_id: str,
    loteria: str,
    fecha_sorteo: str,
    numero: str,
    signo: str,
    valor: int = 1000,
    origen: str = "Manual",
) -> Dict[str, Any]:
    """Inserta una jugada predicha/seleccionada por el usuario en public.jugadas_usuario sin duplicar."""
    lot = str(loteria or "").strip().lower()
    if lot not in ("luna", "sol"):
        raise ValueError(f"Lotería inválida: {loteria}")

    num = str(numero or "").strip()
    if len(num) != 4 or not num.isdigit():
        raise ValueError("El número debe tener exactamente 4 dígitos.")

    fecha = str(fecha_sorteo or "").strip()
    if len(fecha) != 10 or fecha[4] != "-" or fecha[7] != "-":
        raise ValueError("La fecha del sorteo debe tener formato YYYY-MM-DD.")

    sig = normalizar_signo_jugada(signo)
    val = int(valor)
    if val < 100 or val > 10_000_000:
        raise ValueError("El valor debe estar entre 100 y 10,000,000.")

    orig = str(origen or "Manual").strip()[:80] or "Manual"

    client = get_client()
    existentes = _obtener_jugadas_existentes_por_fechas(client, user_id, [fecha])
    clave = _clave_jugada(lot, fecha, num, sig)
    if clave in existentes:
        return {**existentes[clave], "duplicada": True}

    resp = (
        client.table("jugadas_usuario")
        .insert({
            "user_id": user_id,
            "loteria": lot,
            "fecha_sorteo": fecha,
            "numero": num,
            "signo": sig,
            "valor": val,
            "origen": orig,
        })
        .execute()
    )
    row = (resp.data or [{}])[0]
    return {
        "id": str(row.get("id", "")),
        "loteria": lot,
        "fecha_sorteo": fecha,
        "numero": num,
        "signo": sig,
        "valor": val,
        "origen": orig,
        "created_at": str(row.get("created_at", "")),
        "duplicada": False,
    }


def crear_jugadas_lote(user_id: str, items: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Inserta un bloque/lote de jugadas del usuario omitiendo duplicados en el lote o ya guardados."""
    if not items:
        return []

    filas = []
    vistas_lote = set()
    fechas_lote = set()
    for item in items:
        lot = str(item.get("loteria") or "").strip().lower()
        if lot not in ("luna", "sol"):
            raise ValueError(f"Lotería inválida: {lot}")
        num = str(item.get("numero") or "").strip()
        if len(num) != 4 or not num.isdigit():
            raise ValueError(f"Número inválido (debe tener 4 dígitos): {num}")
        fecha = str(item.get("fecha_sorteo") or "").strip()
        if len(fecha) != 10 or fecha[4] != "-" or fecha[7] != "-":
            raise ValueError(f"Fecha inválida: {fecha}")
        sig = normalizar_signo_jugada(item.get("signo"))
        val = int(item.get("valor") or 1000)
        if val < 100 or val > 10_000_000:
            raise ValueError(f"Valor fuera de rango: {val}")
        orig = str(item.get("origen") or "Bloque").strip()[:80] or "Bloque"
        clave = _clave_jugada(lot, fecha, num, sig)
        if clave in vistas_lote:
            continue
        vistas_lote.add(clave)
        fechas_lote.add(fecha)
        filas.append((clave, {
            "user_id": user_id,
            "loteria": lot,
            "fecha_sorteo": fecha,
            "numero": num,
            "signo": sig,
            "valor": val,
            "origen": orig,
        }))

    client = get_client()
    existentes = _obtener_jugadas_existentes_por_fechas(client, user_id, list(fechas_lote))
    a_insertar = [fila for clave, fila in filas if clave not in existentes]
    if not a_insertar:
        return []

    creadas: List[Dict[str, Any]] = []
    for i in range(0, len(a_insertar), 100):
        lote = a_insertar[i:i + 100]
        resp = client.table("jugadas_usuario").insert(lote).execute()
        for row in (resp.data or []):
            creadas.append({
                "id": str(row.get("id", "")),
                "loteria": str(row.get("loteria", "")),
                "fecha_sorteo": str(row.get("fecha_sorteo", "")),
                "numero": str(row.get("numero", "")).strip().zfill(4),
                "signo": str(row.get("signo", "TODOS")),
                "valor": int(row.get("valor") or 1000),
                "origen": str(row.get("origen") or "Bloque"),
                "created_at": str(row.get("created_at", "")),
            })
    return creadas


def _fecha_hoy_colombia_iso() -> str:
    """Fecha actual en zona horaria de Colombia (UTC-5) en formato YYYY-MM-DD."""
    tz_co = datetime.timezone(datetime.timedelta(hours=-5))
    return datetime.datetime.now(tz_co).date().isoformat()


def actualizar_jugada_usuario(
    user_id: str,
    jugada_id: str,
    numero: str,
    signo: str,
    valor: int,
) -> Dict[str, Any]:
    """
    Actualiza número, signo y valor de una jugada del usuario.
    Solo se permite editar registros cuya fecha_sorteo sea igual o posterior a la fecha actual.
    """
    num = str(numero or "").strip()
    if len(num) != 4 or not num.isdigit():
        raise ValueError("El número debe tener exactamente 4 dígitos.")

    sig = normalizar_signo_jugada(signo)
    val = int(valor)
    if val < 100 or val > 10_000_000:
        raise ValueError("El valor debe estar entre 100 y 10,000,000.")

    client = get_client()
    resp_existing = (
        client.table("jugadas_usuario")
        .select("id,user_id,loteria,fecha_sorteo,numero,signo,valor,origen,created_at")
        .eq("id", jugada_id)
        .eq("user_id", user_id)
        .limit(1)
        .execute()
    )
    if not resp_existing.data:
        raise LookupError("Jugada no encontrada.")

    actual = resp_existing.data[0]
    fecha_sorteo = str(actual.get("fecha_sorteo") or "").strip()
    hoy = _fecha_hoy_colombia_iso()
    if not fecha_sorteo or fecha_sorteo < hoy:
        raise PermissionError(
            "Solo se pueden editar jugadas con fecha de sorteo actual o posterior."
        )

    existentes_fecha = _obtener_jugadas_existentes_por_fechas(client, user_id, [fecha_sorteo])
    clave_nueva = _clave_jugada(actual.get("loteria", ""), fecha_sorteo, num, sig)
    if clave_nueva in existentes_fecha and str(existentes_fecha[clave_nueva].get("id")) != str(jugada_id):
        raise ValueError(
            "Ya existe otra jugada con ese mismo número y signo para esta fecha y lotería."
        )

    resp_upd = (
        client.table("jugadas_usuario")
        .update({
            "numero": num,
            "signo": sig,
            "valor": val,
        })
        .eq("id", jugada_id)
        .eq("user_id", user_id)
        .execute()
    )
    row = (resp_upd.data or [actual])[0]
    return {
        "id": str(row.get("id", jugada_id)),
        "loteria": str(row.get("loteria", actual.get("loteria", ""))),
        "fecha_sorteo": str(row.get("fecha_sorteo", fecha_sorteo)),
        "numero": num,
        "signo": sig,
        "valor": val,
        "origen": str(row.get("origen") or actual.get("origen") or "Manual"),
        "created_at": str(row.get("created_at") or actual.get("created_at") or ""),
    }


def copiar_jugadas_usuario(
    user_id: str,
    ids: List[str],
    fecha_destino: str,
    loteria: Optional[str] = None,
    signo: Optional[str] = None,
    valor: Optional[int] = None,
) -> List[Dict[str, Any]]:
    """
    Copia una o varias jugadas del usuario (solo registros de fecha actual o anterior)
    hacia una fecha destino estrictamente posterior a su fecha original y >= hoy.
    """
    limpios: List[str] = []
    vistos = set()
    for raw_id in ids:
        sid = str(raw_id or "").strip()
        if sid and sid not in vistos:
            vistos.add(sid)
            limpios.append(sid)
    if not limpios:
        raise ValueError("Debes seleccionar al menos una jugada para copiar.")

    fecha_dest = str(fecha_destino or "").strip()
    try:
        datetime.date.fromisoformat(fecha_dest)
    except ValueError as exc:
        raise ValueError("La fecha destino debe tener formato YYYY-MM-DD válido.") from exc

    lot_override: Optional[str] = None
    if loteria is not None and str(loteria).strip():
        lot_clean = str(loteria).strip().lower()
        if lot_clean not in ("luna", "sol"):
            raise ValueError(f"Lotería inválida: {loteria}")
        lot_override = lot_clean

    sig_override: Optional[str] = None
    if signo is not None and str(signo).strip():
        sig_override = normalizar_signo_jugada(signo)

    val_override: Optional[int] = None
    if valor is not None:
        val_clean = int(valor)
        if val_clean < 100 or val_clean > 10_000_000:
            raise ValueError("El valor debe estar entre 100 y 10,000,000.")
        val_override = val_clean

    hoy = _fecha_hoy_colombia_iso()
    if fecha_dest < hoy:
        raise PermissionError("La fecha destino debe ser igual o posterior a la fecha actual.")

    client = get_client()
    encontradas: Dict[str, Dict[str, Any]] = {}
    for i in range(0, len(limpios), 100):
        chunk = limpios[i:i + 100]
        resp = (
            client.table("jugadas_usuario")
            .select("id,user_id,loteria,fecha_sorteo,numero,signo,valor,origen,created_at")
            .eq("user_id", user_id)
            .in_("id", chunk)
            .execute()
        )
        for row in (resp.data or []):
            encontradas[str(row["id"])] = row

    if not encontradas:
        raise LookupError("No se encontraron jugadas válidas para copiar.")

    existentes_dest = _obtener_jugadas_existentes_por_fechas(client, user_id, [fecha_dest])
    vistas_copia = set()
    filas_nuevas = []
    for sid in limpios:
        row = encontradas.get(sid)
        if not row:
            continue
        fecha_origen = str(row.get("fecha_sorteo") or "").strip()
        if not fecha_origen or fecha_origen > hoy:
            raise PermissionError(
                "Solo se pueden copiar registros con fecha actual o anterior."
            )
        if fecha_dest <= fecha_origen:
            raise PermissionError(
                "La fecha destino debe ser estrictamente posterior a la fecha de origen."
            )

        lot_final = lot_override or str(row.get("loteria", "luna")).strip().lower()
        num_final = str(row.get("numero", "0000")).strip().zfill(4)
        sig_final = sig_override or normalizar_signo_jugada(row.get("signo"))
        clave_dest = _clave_jugada(lot_final, fecha_dest, num_final, sig_final)
        if clave_dest in existentes_dest or clave_dest in vistas_copia:
            continue
        vistas_copia.add(clave_dest)

        orig_base = str(row.get("origen") or "Manual").split(" · Copia ")[0].strip() or "Manual"
        orig_nuevo = f"{orig_base} · Copia {fecha_origen}"[:80]
        filas_nuevas.append({
            "user_id": user_id,
            "loteria": lot_final,
            "fecha_sorteo": fecha_dest,
            "numero": num_final,
            "signo": sig_final,
            "valor": val_override if val_override is not None else int(row.get("valor") or 1000),
            "origen": orig_nuevo,
        })

    if not filas_nuevas:
        return []

    creadas: List[Dict[str, Any]] = []
    for i in range(0, len(filas_nuevas), 100):
        lote = filas_nuevas[i:i + 100]
        resp = client.table("jugadas_usuario").insert(lote).execute()
        for row in (resp.data or []):
            creadas.append({
                "id": str(row.get("id", "")),
                "loteria": str(row.get("loteria", "")),
                "fecha_sorteo": str(row.get("fecha_sorteo", fecha_dest)),
                "numero": str(row.get("numero", "")).strip().zfill(4),
                "signo": str(row.get("signo", "TODOS")),
                "valor": int(row.get("valor") or 1000),
                "origen": str(row.get("origen") or "Copia"),
                "created_at": str(row.get("created_at") or ""),
            })
    return creadas


def actualizar_valor_jugadas_lote(
    user_id: str,
    ids: List[str],
    valor: int,
) -> Tuple[List[Dict[str, Any]], int]:
    """
    Actualiza el valor (precio de apuesta) de múltiples jugadas seleccionadas del usuario.
    Solo aplica a registros con fecha_sorteo igual o posterior a hoy (hora Colombia UTC-5).
    Retorna (jugadas_actualizadas, omitidas_por_fecha_pasada).
    """
    limpios: List[str] = []
    vistos = set()
    for raw_id in ids:
        sid = str(raw_id or "").strip()
        if sid and sid not in vistos:
            vistos.add(sid)
            limpios.append(sid)
    if not limpios:
        raise ValueError("Debes seleccionar al menos una jugada para cambiar el valor.")

    val = int(valor)
    if val < 100 or val > 10_000_000:
        raise ValueError("El valor debe estar entre 100 y 10,000,000.")

    client = get_client()
    encontradas: Dict[str, Dict[str, Any]] = {}
    for i in range(0, len(limpios), 100):
        chunk = limpios[i:i + 100]
        resp = (
            client.table("jugadas_usuario")
            .select("id,user_id,loteria,fecha_sorteo,numero,signo,valor,origen,created_at")
            .eq("user_id", user_id)
            .in_("id", chunk)
            .execute()
        )
        for row in (resp.data or []):
            encontradas[str(row["id"])] = row

    if not encontradas:
        raise LookupError("No se encontraron jugadas válidas para actualizar.")

    hoy = _fecha_hoy_colombia_iso()
    editables_ids: List[str] = []
    omitidas = 0
    for sid in limpios:
        row = encontradas.get(sid)
        if not row:
            continue
        fecha_sorteo = str(row.get("fecha_sorteo") or "").strip()
        if fecha_sorteo and fecha_sorteo >= hoy:
            editables_ids.append(sid)
        else:
            omitidas += 1

    if not editables_ids:
        raise PermissionError(
            "Solo se puede cambiar el valor de jugadas con fecha de sorteo actual o posterior."
        )

    actualizadas: List[Dict[str, Any]] = []
    for i in range(0, len(editables_ids), 100):
        chunk = editables_ids[i:i + 100]
        resp_upd = (
            client.table("jugadas_usuario")
            .update({"valor": val})
            .eq("user_id", user_id)
            .in_("id", chunk)
            .execute()
        )
        upd_map = {str(r.get("id", "")): r for r in (resp_upd.data or [])}
        for sid in chunk:
            row = upd_map.get(sid) or {**encontradas[sid], "valor": val}
            actualizadas.append(_normalizar_fila_jugada({**row, "valor": val}))

    return actualizadas, omitidas


def actualizar_fecha_jugadas_lote(
    user_id: str,
    ids: List[str],
    fecha_destino: str,
) -> Tuple[List[Dict[str, Any]], int, int]:
    """
    Cambia la fecha_sorteo de múltiples jugadas seleccionadas hacia una misma fecha destino (>= hoy).
    Solo aplica a registros con fecha_sorteo actual o posterior y evita duplicados en la fecha destino.
    Retorna (jugadas_actualizadas, omitidas_pasadas, omitidas_duplicadas).
    """
    limpios: List[str] = []
    vistos = set()
    for raw_id in ids:
        sid = str(raw_id or "").strip()
        if sid and sid not in vistos:
            vistos.add(sid)
            limpios.append(sid)
    if not limpios:
        raise ValueError("Debes seleccionar al menos una jugada para cambiar la fecha.")

    fecha_dest = str(fecha_destino or "").strip()
    try:
        datetime.date.fromisoformat(fecha_dest)
    except ValueError as exc:
        raise ValueError("La fecha destino debe tener formato YYYY-MM-DD válido.") from exc

    hoy = _fecha_hoy_colombia_iso()
    if fecha_dest < hoy:
        raise PermissionError("La nueva fecha de sorteo debe ser igual o posterior a hoy.")

    client = get_client()
    encontradas: Dict[str, Dict[str, Any]] = {}
    for i in range(0, len(limpios), 100):
        chunk = limpios[i:i + 100]
        resp = (
            client.table("jugadas_usuario")
            .select("id,user_id,loteria,fecha_sorteo,numero,signo,valor,origen,created_at")
            .eq("user_id", user_id)
            .in_("id", chunk)
            .execute()
        )
        for row in (resp.data or []):
            encontradas[str(row["id"])] = row

    if not encontradas:
        raise LookupError("No se encontraron jugadas válidas para actualizar.")

    existentes_dest = _obtener_jugadas_existentes_por_fechas(client, user_id, [fecha_dest])
    vistas_dest = set()
    editables_ids: List[str] = []
    omitidas_pasadas = 0
    omitidas_duplicadas = 0

    for sid in limpios:
        row = encontradas.get(sid)
        if not row:
            continue
        fecha_actual = str(row.get("fecha_sorteo") or "").strip()
        if not fecha_actual or fecha_actual < hoy:
            omitidas_pasadas += 1
            continue
        clave_dest = _clave_jugada(
            row.get("loteria", ""),
            fecha_dest,
            row.get("numero", ""),
            row.get("signo", "TODOS"),
        )
        ex = existentes_dest.get(clave_dest)
        if (ex and str(ex.get("id")) != sid) or (clave_dest in vistas_dest):
            omitidas_duplicadas += 1
            continue
        vistas_dest.add(clave_dest)
        editables_ids.append(sid)

    if not editables_ids:
        if omitidas_pasadas > 0 and omitidas_duplicadas == 0:
            raise PermissionError(
                "Solo se puede cambiar la fecha de jugadas con fecha de sorteo actual o posterior."
            )
        return [], omitidas_pasadas, omitidas_duplicadas

    actualizadas: List[Dict[str, Any]] = []
    for i in range(0, len(editables_ids), 100):
        chunk = editables_ids[i:i + 100]
        resp_upd = (
            client.table("jugadas_usuario")
            .update({"fecha_sorteo": fecha_dest})
            .eq("user_id", user_id)
            .in_("id", chunk)
            .execute()
        )
        upd_map = {str(r.get("id", "")): r for r in (resp_upd.data or [])}
        for sid in chunk:
            row = upd_map.get(sid) or {**encontradas[sid], "fecha_sorteo": fecha_dest}
            actualizadas.append(_normalizar_fila_jugada({**row, "fecha_sorteo": fecha_dest}))

    return actualizadas, omitidas_pasadas, omitidas_duplicadas


def eliminar_jugada_usuario(user_id: str, jugada_id: str) -> int:
    """Elimina una jugada verificando estrictamente propiedad del user_id."""
    client = get_client()
    resp = (
        client.table("jugadas_usuario")
        .delete()
        .eq("id", jugada_id)
        .eq("user_id", user_id)
        .execute()
    )
    return len(resp.data or [])


def eliminar_jugadas_lote(user_id: str, ids: List[str]) -> int:
    """Elimina varias jugadas del usuario en una operación."""
    limpios = [str(i).strip() for i in ids if str(i).strip()]
    if not limpios:
        return 0
    client = get_client()
    eliminados = 0
    for i in range(0, len(limpios), 100):
        chunk = limpios[i:i + 100]
        resp = (
            client.table("jugadas_usuario")
            .delete()
            .eq("user_id", user_id)
            .in_("id", chunk)
            .execute()
        )
        eliminados += len(resp.data or [])
    return eliminados


# =============================================================================
# JUGADAS PERMANENTES POR USUARIO Y LOTERÍA (public.jugadas_permanentes)
# =============================================================================

def _normalizar_fila_permanente(row: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "id": str(row.get("id", "")),
        "loteria": str(row.get("loteria", "luna")).lower(),
        "numero": str(row.get("numero", "")).strip().zfill(4),
        "signo": normalizar_signo_jugada(row.get("signo", "TODOS")),
        "valor": int(row.get("valor", 1000) or 1000),
        "created_at": str(row.get("created_at", "")),
    }


def listar_jugadas_permanentes(
    user_id: str,
    loteria: Optional[str] = None,
) -> List[Dict[str, Any]]:
    """Lista todas las jugadas permanentes del usuario, opcionalmente filtradas por lotería."""
    client = get_client()
    query = (
        client.table("jugadas_permanentes")
        .select("id,loteria,numero,signo,valor,created_at")
        .eq("user_id", user_id)
        .order("created_at", desc=True)
    )
    if loteria in ("luna", "sol"):
        query = query.eq("loteria", loteria)

    resp = query.execute()
    return [_normalizar_fila_permanente(r) for r in (resp.data or [])]


def crear_jugadas_permanentes_lote(
    user_id: str,
    items: List[Dict[str, Any]],
) -> List[Dict[str, Any]]:
    """Inserta una o varias jugadas permanentes deduplicando por (user_id, loteria, numero, signo)."""
    if not items:
        return []

    existentes = listar_jugadas_permanentes(user_id)
    claves_existentes = {
        (e["loteria"], e["numero"], e["signo"]) for e in existentes
    }

    filas: List[Dict[str, Any]] = []
    claves_lote = set()
    for it in items:
        lot = str(it.get("loteria") or "").strip().lower()
        if lot not in ("luna", "sol"):
            raise ValueError(f"Lotería inválida: {lot}")
        num = str(it.get("numero") or "").strip()
        if len(num) != 4 or not num.isdigit():
            raise ValueError(f"Número inválido (4 dígitos): {num}")
        sig = normalizar_signo_jugada(it.get("signo", "TODOS"))
        val = int(it.get("valor", 1000) or 1000)
        if val < 100 or val > 10_000_000:
            raise ValueError("El valor de apuesta debe estar entre $100 y $10.000.000.")

        clave = (lot, num, sig)
        if clave in claves_existentes or clave in claves_lote:
            continue
        claves_lote.add(clave)
        filas.append({
            "user_id": user_id,
            "loteria": lot,
            "numero": num,
            "signo": sig,
            "valor": val,
        })

    if not filas:
        return []

    client = get_client()
    resp = client.table("jugadas_permanentes").insert(filas).execute()
    return [_normalizar_fila_permanente(r) for r in (resp.data or [])]


def actualizar_jugada_permanente(
    user_id: str,
    perm_id: str,
    numero: str,
    signo: str,
    valor: int,
    loteria: Optional[str] = None,
) -> Dict[str, Any]:
    """Actualiza una jugada permanente existente verificando propiedad y no duplicación."""
    pid = str(perm_id or "").strip()
    if not pid:
        raise ValueError("ID de jugada permanente requerido.")
    num = str(numero or "").strip()
    if len(num) != 4 or not num.isdigit():
        raise ValueError("El número debe tener exactamente 4 dígitos.")
    sig = normalizar_signo_jugada(signo)
    val = int(valor)
    if val < 100 or val > 10_000_000:
        raise ValueError("El valor de apuesta debe estar entre $100 y $10.000.000.")

    client = get_client()
    resp_orig = (
        client.table("jugadas_permanentes")
        .select("id,user_id,loteria,numero,signo,valor,created_at")
        .eq("id", pid)
        .limit(1)
        .execute()
    )
    if not resp_orig.data:
        raise LookupError("No se encontró la jugada permanente solicitada.")
    orig = resp_orig.data[0]
    if str(orig.get("user_id", "")) != str(user_id):
        raise PermissionError("No tienes permiso para editar esta jugada permanente.")

    lot_final = str(loteria or orig.get("loteria", "luna")).strip().lower()
    if lot_final not in ("luna", "sol"):
        raise ValueError(f"Lotería inválida: {lot_final}")

    # Verificar que no duplique otro registro del mismo usuario
    resp_dup = (
        client.table("jugadas_permanentes")
        .select("id")
        .eq("user_id", user_id)
        .eq("loteria", lot_final)
        .eq("numero", num)
        .eq("signo", sig)
        .neq("id", pid)
        .limit(1)
        .execute()
    )
    if resp_dup.data:
        raise ValueError(f"Ya existe la jugada permanente #{num} ({sig}) en Astro {lot_final.title()}.")

    resp_upd = (
        client.table("jugadas_permanentes")
        .update({"loteria": lot_final, "numero": num, "signo": sig, "valor": val})
        .eq("id", pid)
        .eq("user_id", user_id)
        .execute()
    )
    row = (resp_upd.data or [None])[0] or {**orig, "loteria": lot_final, "numero": num, "signo": sig, "valor": val}
    return _normalizar_fila_permanente(row)


def eliminar_jugada_permanente(user_id: str, perm_id: str) -> int:
    """Elimina una jugada permanente verificando propiedad del user_id."""
    client = get_client()
    resp = (
        client.table("jugadas_permanentes")
        .delete()
        .eq("id", perm_id)
        .eq("user_id", user_id)
        .execute()
    )
    return len(resp.data or [])


def eliminar_jugadas_permanentes_lote(user_id: str, ids: List[str]) -> int:
    """Elimina varias jugadas permanentes del usuario en una operación."""
    limpios = [str(i).strip() for i in ids if str(i).strip()]
    if not limpios:
        return 0
    client = get_client()
    eliminados = 0
    for i in range(0, len(limpios), 100):
        chunk = limpios[i:i + 100]
        resp = (
            client.table("jugadas_permanentes")
            .delete()
            .eq("user_id", user_id)
            .in_("id", chunk)
            .execute()
        )
        eliminados += len(resp.data or [])
    return eliminados
