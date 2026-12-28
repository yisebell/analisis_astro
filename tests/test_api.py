"""
Pruebas automatizadas de seguridad, control de acceso (JWT / Roles / Cron) y endpoints
de Astro Analytics Pro (FastAPI + Supabase).
"""
import os
from types import SimpleNamespace
import pytest
from fastapi.testclient import TestClient

os.environ.setdefault("SUPABASE_URL", "https://example.supabase.co")
os.environ.setdefault("SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test")
os.environ.setdefault("SUPABASE_SECRET_KEY", "sb_secret_test")
os.environ["CRON_SECRET"] = "test-cron-secret-123"

from api.main import app
import api.security as security_mod
import api.main as main_mod
import core.export_excel as excel_mod


client = TestClient(app)


def _mock_auth(monkeypatch, role="viewer", active=True):
    class DummyAuth:
        def get_user(self, token):
            if token == "valid-token":
                return SimpleNamespace(user=SimpleNamespace(id="user-123", email="user@test.com"))
            return SimpleNamespace(user=None)

    dummy_client = SimpleNamespace(auth=DummyAuth())
    monkeypatch.setattr(security_mod, "get_client", lambda: dummy_client)
    monkeypatch.setattr(
        security_mod,
        "obtener_perfil_usuario",
        lambda uid: {"id": uid, "email": "user@test.com", "role": role, "active": active},
    )


def test_public_endpoints_and_security_headers():
    res_health = client.get("/health")
    assert res_health.status_code == 200
    assert res_health.json()["ok"] is True
    assert res_health.headers["X-Content-Type-Options"] == "nosniff"
    assert res_health.headers["X-Frame-Options"] == "DENY"

    res_cfg = client.get("/api/config")
    assert res_cfg.status_code == 200
    body = res_cfg.json()
    assert "supabaseUrl" in body and "supabaseKey" in body
    assert "SUPABASE_SECRET_KEY" not in str(body)


def test_protected_endpoints_reject_unauthenticated():
    for method, path in [
        ("GET", "/api/me"),
        ("GET", "/api/status"),
        ("GET", "/api/datos"),
        ("GET", "/api/quant?loteria=luna&window=100"),
        ("GET", "/api/lista_usuario"),
        ("PUT", "/api/lista_usuario"),
        ("GET", "/api/jugadas"),
        ("POST", "/api/jugadas"),
        ("POST", "/api/jugadas/lote"),
        ("POST", "/api/jugadas/copiar"),
        ("POST", "/api/jugadas/actualizar_valor_lote"),
        ("POST", "/api/jugadas/actualizar_fecha_lote"),
        ("PUT", "/api/jugadas/00000000-0000-0000-0000-000000000000"),
        ("DELETE", "/api/jugadas/00000000-0000-0000-0000-000000000000"),
        ("POST", "/api/jugadas/eliminar_lote"),
        ("GET", "/api/exportar_excel"),
        ("POST", "/api/actualizar"),
        ("PUT", "/api/admin/sorteos/luna/2026-12-16"),
        ("DELETE", "/api/admin/sorteos/luna/2026-12-16"),
    ]:
        res = client.request(method, path)
        assert res.status_code == 401, f"{method} {path} debería devolver 401 y devolvió {res.status_code}"


def test_viewer_can_read_but_cannot_trigger_scraper(monkeypatch):
    _mock_auth(monkeypatch, role="viewer", active=True)
    monkeypatch.setattr(
        main_mod,
        "construir_dataset_memoria",
        lambda forzar=False: (
            {"metadata": {"total_luna": 1, "total_sol": 0}, "luna": [], "sol": []},
            b'{"metadata":{"total_luna":1,"total_sol":0},"luna":[],"sol":[]}',
            "1:2026-11-21|0:",
        ),
    )

    headers = {"Authorization": "Bearer valid-token"}
    res_me = client.get("/api/me", headers=headers)
    assert res_me.status_code == 200
    assert res_me.json()["role"] == "viewer"

    res_datos = client.get("/api/datos", headers=headers)
    assert res_datos.status_code == 200
    assert res_datos.json()["metadata"]["total_luna"] == 1

    res_sync = client.post("/api/actualizar", headers=headers)
    assert res_sync.status_code == 403


def test_inactive_user_is_blocked(monkeypatch):
    _mock_auth(monkeypatch, role="admin", active=False)
    res = client.get("/api/me", headers={"Authorization": "Bearer valid-token"})
    assert res.status_code == 403


def test_admin_can_trigger_scraper(monkeypatch):
    _mock_auth(monkeypatch, role="admin", active=True)
    monkeypatch.setattr(main_mod, "actualizar_todas", lambda: {"ok": True, "total_insertados": 2})
    monkeypatch.setattr(
        main_mod,
        "construir_dataset_memoria",
        lambda forzar=False: ({"metadata": {"total_luna": 10, "total_sol": 5}}, b"{}", "sig"),
    )

    res = client.post("/api/actualizar", headers={"Authorization": "Bearer valid-token"})
    assert res.status_code == 200
    assert res.json()["ok"] is True
    assert res.json()["resultado"]["total_insertados"] == 2


def test_cron_secret_enforcement(monkeypatch):
    monkeypatch.setattr(main_mod, "actualizar_todas", lambda: {"ok": True, "total_insertados": 0})
    monkeypatch.setattr(
        main_mod,
        "construir_dataset_memoria",
        lambda forzar=False: (
            {"metadata": {"total_luna": 10, "total_sol": 5, "generado_el": "now"}},
            b"{}",
            "sig",
        ),
    )

    res_bad = client.post("/api/cron/sync", headers={"X-Cron-Secret": "wrong"})
    assert res_bad.status_code == 401

    res_ok = client.post("/api/cron/sync", headers={"X-Cron-Secret": "test-cron-secret-123"})
    assert res_ok.status_code == 200
    assert res_ok.json()["ok"] is True


def test_excel_download_in_memory(monkeypatch):
    _mock_auth(monkeypatch, role="viewer", active=True)
    sample = [
        {"fecha": "2026-11-21", "numero": "7745", "signo": "Piscis", "loteria": "luna"},
        {"fecha": "2026-11-20", "numero": "3684", "signo": "Leo", "loteria": "luna"},
    ]
    monkeypatch.setattr(excel_mod, "obtener_resultados", lambda tipo: sample)

    res = client.get("/api/exportar_excel?loteria=luna", headers={"Authorization": "Bearer valid-token"})
    assert res.status_code == 200
    assert res.headers["content-type"].startswith(
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    )
    assert res.content[:2] == b"PK"  # Firma de archivo ZIP/XLSX válido


def test_quant_serializes_numpy_scalars(monkeypatch):
    import numpy as np
    _mock_auth(monkeypatch, role="viewer", active=True)
    monkeypatch.setattr(
        main_mod,
        "ejecutar_analisis_cuantitativo",
        lambda loteria="luna", eval_window=300, modo="numeros", target_idx=0: {
            "ok": np.bool_(True),
            "modo": modo,
            "target_idx": np.int64(target_idx),
            "total_sorteos": np.int64(300),
            "score": np.float64(1.23),
        },
    )
    res = client.get("/api/quant?loteria=luna&window=300", headers={"Authorization": "Bearer valid-token"})
    assert res.status_code == 200
    body = res.json()
    assert body["modo"] == "numeros"
    assert body["target_idx"] == 0

    res_b10 = client.get(
        "/api/quant?loteria=luna&window=300&modo=base10&target_idx=3",
        headers={"Authorization": "Bearer valid-token"},
    )
    assert res_b10.status_code == 200
    assert res_b10.json()["modo"] == "base10"
    assert res_b10.json()["target_idx"] == 3
    assert body == {"ok": True, "modo": "numeros", "target_idx": 0, "total_sorteos": 300, "score": 1.23}


def test_favicon_assets_served():
    res_ico = client.get("/favicon.ico")
    assert res_ico.status_code == 200
    assert len(res_ico.content) > 100

    res_svg = client.get("/favicon.svg")
    assert res_svg.status_code == 200
    assert "image/svg+xml" in res_svg.headers["content-type"]
    assert b"<svg" in res_svg.content

    res_png = client.get("/apple-touch-icon.png")
    assert res_png.status_code == 200
    assert res_png.content[:8] == b"\x89PNG\r\n\x1a\n"


def test_jugadas_crud_endpoints(monkeypatch):
    _mock_auth(monkeypatch, role="viewer", active=True)
    headers = {"Authorization": "Bearer valid-token"}

    stored = []

    def fake_create(user_id, loteria, fecha_sorteo, numero, signo, valor=1000, origen="Manual"):
        rec = {
            "id": "11111111-1111-1111-1111-111111111111",
            "loteria": loteria,
            "fecha_sorteo": fecha_sorteo,
            "numero": numero,
            "signo": signo,
            "valor": valor,
            "origen": origen,
            "created_at": "2026-11-29T12:00:00Z",
        }
        stored.append((user_id, rec))
        return rec

    def fake_list(user_id, fecha_desde=None, fecha_hasta=None, loteria=None):
        return [r for uid, r in stored if uid == user_id]

    def fake_delete(user_id, jugada_id):
        before = len(stored)
        stored[:] = [(uid, r) for uid, r in stored if not (uid == user_id and r["id"] == jugada_id)]
        return before - len(stored)

    monkeypatch.setattr(main_mod, "crear_jugada_usuario", fake_create)
    monkeypatch.setattr(main_mod, "listar_jugadas_usuario", fake_list)
    monkeypatch.setattr(main_mod, "eliminar_jugada_usuario", fake_delete)
    monkeypatch.setattr(main_mod, "eliminar_jugadas_lote", lambda uid, ids: len(ids))
    monkeypatch.setattr(
        main_mod,
        "crear_jugadas_lote",
        lambda uid, items: [
            {**it, "id": f"id-{idx}", "created_at": "2026-11-29T12:00:00Z"}
            for idx, it in enumerate(items)
        ],
    )

    res_post = client.post(
        "/api/jugadas",
        headers=headers,
        json={
            "loteria": "luna",
            "fecha_sorteo": "2026-11-30",
            "numero": "7745",
            "signo": "TODOS",
            "valor": 1000,
            "origen": "Predictor Secuencial",
        },
    )
    assert res_post.status_code == 200
    assert res_post.json()["ok"] is True
    assert res_post.json()["jugada"]["numero"] == "7745"

    res_bad = client.post(
        "/api/jugadas",
        headers=headers,
        json={"loteria": "luna", "fecha_sorteo": "2026-11-30", "numero": "12", "signo": "TODOS"},
    )
    assert res_bad.status_code == 422

    res_get = client.get("/api/jugadas", headers=headers)
    assert res_get.status_code == 200
    assert res_get.json()["total"] == 1

    res_del = client.delete("/api/jugadas/11111111-1111-1111-1111-111111111111", headers=headers)
    assert res_del.status_code == 200
    assert res_del.json()["eliminados"] == 1

    res_lote = client.post(
        "/api/jugadas/eliminar_lote",
        headers=headers,
        json={"ids": ["a", "b"]},
    )
    assert res_lote.status_code == 200
    assert res_lote.json()["eliminados"] == 2

    res_create_lote = client.post(
        "/api/jugadas/lote",
        headers=headers,
        json={
            "jugadas": [
                {"loteria": "luna", "fecha_sorteo": "2026-11-30", "numero": "1402", "signo": "TODOS", "valor": 1000, "origen": "Tu Número + Secuencial"},
                {"loteria": "luna", "fecha_sorteo": "2026-11-30", "numero": "1452", "signo": "Leo", "valor": 1000, "origen": "Tu Número + Secuencial"},
            ]
        },
    )
    assert res_create_lote.status_code == 200
    assert res_create_lote.json()["ok"] is True
    assert res_create_lote.json()["total"] == 2


def test_jugadas_update_only_current_or_future_dates(monkeypatch):
    import core.db as db_mod

    _mock_auth(monkeypatch, role="viewer", active=True)
    headers = {"Authorization": "Bearer valid-token"}

    rows = {
        "past-id": {
            "id": "past-id",
            "user_id": "user-123",
            "loteria": "luna",
            "fecha_sorteo": "2026-12-05",
            "numero": "1234",
            "signo": "TODOS",
            "valor": 1000,
            "origen": "Manual",
            "created_at": "2026-12-05T10:00:00Z",
        },
        "today-id": {
            "id": "today-id",
            "user_id": "user-123",
            "loteria": "luna",
            "fecha_sorteo": "2026-12-06",
            "numero": "1234",
            "signo": "TODOS",
            "valor": 1000,
            "origen": "Manual",
            "created_at": "2026-12-06T10:00:00Z",
        },
        "future-id": {
            "id": "future-id",
            "user_id": "user-123",
            "loteria": "sol",
            "fecha_sorteo": "2026-12-08",
            "numero": "5678",
            "signo": "Aries",
            "valor": 2000,
            "origen": "Predictor Mixto",
            "created_at": "2026-12-06T11:00:00Z",
        },
    }

    class DummyQuery:
        def __init__(self):
            self._mode = "select"
            self._payload = None
            self._filters = {}

        def select(self, *_):
            self._mode = "select"
            return self

        def update(self, payload):
            self._mode = "update"
            self._payload = payload
            return self

        def eq(self, col, val):
            self._filters[col] = val
            return self

        def in_(self, col, vals):
            self._filters[col] = list(vals)
            return self

        def limit(self, _):
            return self

        def execute(self):
            jid = self._filters.get("id")
            uid = self._filters.get("user_id")
            rec = rows.get(jid)
            if not rec or rec["user_id"] != uid:
                return SimpleNamespace(data=[])
            if self._mode == "update":
                rec.update(self._payload)
            return SimpleNamespace(data=[dict(rec)])

    class DummyClient:
        def table(self, name):
            assert name == "jugadas_usuario"
            return DummyQuery()

    monkeypatch.setattr(db_mod, "get_client", lambda: DummyClient())
    monkeypatch.setattr(db_mod, "_fecha_hoy_colombia_iso", lambda: "2026-12-06")

    # Fecha pasada -> bloqueada con 403
    res_past = client.put(
        "/api/jugadas/past-id",
        headers=headers,
        json={"numero": "9999", "signo": "Leo", "valor": 3000},
    )
    assert res_past.status_code == 403
    assert rows["past-id"]["numero"] == "1234"

    # Fecha actual -> permitida (200)
    res_today = client.put(
        "/api/jugadas/today-id",
        headers=headers,
        json={"numero": "4321", "signo": "Virgo", "valor": 2500},
    )
    assert res_today.status_code == 200
    body_today = res_today.json()
    assert body_today["ok"] is True
    assert body_today["jugada"]["numero"] == "4321"
    assert body_today["jugada"]["signo"] == "Virgo"
    assert body_today["jugada"]["valor"] == 2500
    assert body_today["jugada"]["fecha_sorteo"] == "2026-12-06"
    assert body_today["jugada"]["loteria"] == "luna"

    # Fecha posterior -> permitida (200)
    res_future = client.put(
        "/api/jugadas/future-id",
        headers=headers,
        json={"numero": "0042", "signo": "TODOS", "valor": 5000},
    )
    assert res_future.status_code == 200
    assert res_future.json()["jugada"]["numero"] == "0042"
    assert res_future.json()["jugada"]["signo"] == "TODOS"
    assert res_future.json()["jugada"]["valor"] == 5000

    # Registro inexistente -> 404
    res_404 = client.put(
        "/api/jugadas/no-existe",
        headers=headers,
        json={"numero": "1111", "signo": "TODOS", "valor": 1000},
    )
    assert res_404.status_code == 404

    # Número inválido -> 422
    res_422 = client.put(
        "/api/jugadas/today-id",
        headers=headers,
        json={"numero": "12", "signo": "TODOS", "valor": 1000},
    )
    assert res_422.status_code == 422


def test_jugadas_copy_single_and_block_to_posterior_date(monkeypatch):
    import core.db as db_mod

    _mock_auth(monkeypatch, role="viewer", active=True)
    headers = {"Authorization": "Bearer valid-token"}

    rows = {
        "past-id": {
            "id": "past-id",
            "user_id": "user-123",
            "loteria": "luna",
            "fecha_sorteo": "2026-12-04",
            "numero": "1234",
            "signo": "Leo",
            "valor": 1500,
            "origen": "Manual",
            "created_at": "2026-12-04T10:00:00Z",
        },
        "today-id": {
            "id": "today-id",
            "user_id": "user-123",
            "loteria": "sol",
            "fecha_sorteo": "2026-12-06",
            "numero": "5678",
            "signo": "TODOS",
            "valor": 2000,
            "origen": "Predictor Mixto",
            "created_at": "2026-12-06T09:00:00Z",
        },
        "future-id": {
            "id": "future-id",
            "user_id": "user-123",
            "loteria": "luna",
            "fecha_sorteo": "2026-12-09",
            "numero": "9012",
            "signo": "Virgo",
            "valor": 1000,
            "origen": "Manual",
            "created_at": "2026-12-06T11:00:00Z",
        },
    }
    inserted_batches = []

    class DummyQuery:
        def __init__(self):
            self._mode = "select"
            self._payload = None
            self._eq = {}
            self._in = {}

        def select(self, *_):
            self._mode = "select"
            return self

        def insert(self, payload):
            self._mode = "insert"
            self._payload = payload
            return self

        def eq(self, col, val):
            self._eq[col] = val
            return self

        def in_(self, col, vals):
            self._in[col] = list(vals)
            return self

        def execute(self):
            if self._mode == "select":
                uid = self._eq.get("user_id")
                ids = self._in.get("id", [])
                data = [dict(rows[i]) for i in ids if i in rows and rows[i]["user_id"] == uid]
                return SimpleNamespace(data=data)
            out = []
            for idx, item in enumerate(self._payload):
                rec = dict(item)
                rec["id"] = f"copy-{len(inserted_batches)}-{idx}"
                rec["created_at"] = "2026-12-06T12:00:00Z"
                out.append(rec)
            inserted_batches.append(out)
            return SimpleNamespace(data=out)

    class DummyClient:
        def table(self, name):
            assert name == "jugadas_usuario"
            return DummyQuery()

    monkeypatch.setattr(db_mod, "get_client", lambda: DummyClient())
    monkeypatch.setattr(db_mod, "_fecha_hoy_colombia_iso", lambda: "2026-12-06")

    # 1. Registro pasado copiado a fecha actual (posterior a 2026-12-04 y >= hoy) -> OK
    res_past_to_today = client.post(
        "/api/jugadas/copiar",
        headers=headers,
        json={"ids": ["past-id"], "fecha_destino": "2026-12-06"},
    )
    assert res_past_to_today.status_code == 200
    b1 = res_past_to_today.json()
    assert b1["total"] == 1
    assert b1["jugadas"][0]["numero"] == "1234"
    assert b1["jugadas"][0]["signo"] == "Leo"
    assert b1["jugadas"][0]["valor"] == 1500
    assert b1["jugadas"][0]["loteria"] == "luna"
    assert b1["jugadas"][0]["fecha_sorteo"] == "2026-12-06"

    # 2. Registro pasado copiado a una fecha pasada (2026-12-05 < hoy) -> 403
    res_past_dest = client.post(
        "/api/jugadas/copiar",
        headers=headers,
        json={"ids": ["past-id"], "fecha_destino": "2026-12-05"},
    )
    assert res_past_dest.status_code == 403

    # 3. Registro de hoy copiado al mismo día hoy (no es posterior) -> 403
    res_same_day = client.post(
        "/api/jugadas/copiar",
        headers=headers,
        json={"ids": ["today-id"], "fecha_destino": "2026-12-06"},
    )
    assert res_same_day.status_code == 403

    # 4. Bloque mixto (pasado + hoy) copiado a fecha posterior (2026-12-07) -> OK conservando cada registro
    res_block = client.post(
        "/api/jugadas/copiar",
        headers=headers,
        json={"ids": ["past-id", "today-id"], "fecha_destino": "2026-12-07"},
    )
    assert res_block.status_code == 200
    bb = res_block.json()
    assert bb["total"] == 2
    assert [j["numero"] for j in bb["jugadas"]] == ["1234", "5678"]
    assert [j["loteria"] for j in bb["jugadas"]] == ["luna", "sol"]
    assert [j["signo"] for j in bb["jugadas"]] == ["Leo", "TODOS"]
    assert [j["valor"] for j in bb["jugadas"]] == [1500, 2000]
    assert all(j["fecha_sorteo"] == "2026-12-07" for j in bb["jugadas"])

    # 5. Bloque con override opcional de lotería y valor -> OK
    res_override = client.post(
        "/api/jugadas/copiar",
        headers=headers,
        json={"ids": ["past-id", "today-id"], "fecha_destino": "2026-12-08", "loteria": "luna", "valor": 3000},
    )
    assert res_override.status_code == 200
    bo = res_override.json()
    assert all(j["loteria"] == "luna" and j["valor"] == 3000 for j in bo["jugadas"])

    # 6. Registro futuro (> hoy) NO permitido para copiar -> 403
    res_future_src = client.post(
        "/api/jugadas/copiar",
        headers=headers,
        json={"ids": ["future-id"], "fecha_destino": "2026-12-10"},
    )
    assert res_future_src.status_code == 403


def test_jugadas_deduplication_single_lote_copy_and_edit(monkeypatch):
    import core.db as db_mod

    _mock_auth(monkeypatch, role="viewer", active=True)
    headers = {"Authorization": "Bearer valid-token"}

    table_rows = []
    seq = {"n": 0}

    class FullDummyQuery:
        def __init__(self):
            self._mode = "select"
            self._payload = None
            self._eq = {}
            self._in = {}
            self._limit = None

        def select(self, *_):
            self._mode = "select"
            return self

        def insert(self, payload):
            self._mode = "insert"
            self._payload = payload
            return self

        def update(self, payload):
            self._mode = "update"
            self._payload = payload
            return self

        def eq(self, col, val):
            self._eq[col] = val
            return self

        def in_(self, col, vals):
            self._in[col] = list(vals)
            return self

        def limit(self, n):
            self._limit = n
            return self

        def _matches(self, r):
            for k, v in self._eq.items():
                if r.get(k) != v:
                    return False
            for k, vals in self._in.items():
                if r.get(k) not in vals:
                    return False
            return True

        def execute(self):
            if self._mode == "select":
                res = [dict(r) for r in table_rows if self._matches(r)]
                if self._limit is not None:
                    res = res[:self._limit]
                return SimpleNamespace(data=res)
            if self._mode == "insert":
                items = self._payload if isinstance(self._payload, list) else [self._payload]
                out = []
                for it in items:
                    seq["n"] += 1
                    rec = dict(it)
                    rec["id"] = f"jid-{seq['n']}"
                    rec["created_at"] = "2026-12-06T12:00:00Z"
                    table_rows.append(rec)
                    out.append(dict(rec))
                return SimpleNamespace(data=out)
            if self._mode == "update":
                out = []
                for r in table_rows:
                    if self._matches(r):
                        r.update(self._payload)
                        out.append(dict(r))
                return SimpleNamespace(data=out)
            return SimpleNamespace(data=[])

    class FullDummyClient:
        def table(self, name):
            assert name == "jugadas_usuario"
            return FullDummyQuery()

    monkeypatch.setattr(db_mod, "get_client", lambda: FullDummyClient())
    monkeypatch.setattr(db_mod, "_fecha_hoy_colombia_iso", lambda: "2026-12-06")

    # 1. Crear jugada individual -> se inserta
    r1 = client.post(
        "/api/jugadas",
        headers=headers,
        json={"loteria": "luna", "fecha_sorteo": "2026-12-06", "numero": "1234", "signo": "TODOS", "valor": 1000},
    )
    assert r1.status_code == 200
    assert r1.json()["duplicada"] is False
    assert len(table_rows) == 1

    # 2. Volver a enviar exactamente la misma jugada para esa fecha -> NO se duplica
    r1_dup = client.post(
        "/api/jugadas",
        headers=headers,
        json={"loteria": "luna", "fecha_sorteo": "2026-12-06", "numero": "1234", "signo": "TODOS", "valor": 2000},
    )
    assert r1_dup.status_code == 200
    assert r1_dup.json()["duplicada"] is True
    assert len(table_rows) == 1

    # 3. Mismo número y fecha pero distinto signo (Leo) -> sí se permite (son apuestas distintas)
    r1_sig = client.post(
        "/api/jugadas",
        headers=headers,
        json={"loteria": "luna", "fecha_sorteo": "2026-12-06", "numero": "1234", "signo": "Leo", "valor": 1000},
    )
    assert r1_sig.status_code == 200
    assert r1_sig.json()["duplicada"] is False
    assert len(table_rows) == 2

    # 4. Enviar un bloque con: 1 ya existente (1234 TODOS), 1 repetida dentro del mismo bloque (5678 TODOS x2) y 1 nueva (9999 TODOS)
    r_lote = client.post(
        "/api/jugadas/lote",
        headers=headers,
        json={
            "jugadas": [
                {"loteria": "luna", "fecha_sorteo": "2026-12-06", "numero": "1234", "signo": "TODOS", "valor": 1000},
                {"loteria": "luna", "fecha_sorteo": "2026-12-06", "numero": "5678", "signo": "TODOS", "valor": 1000},
                {"loteria": "luna", "fecha_sorteo": "2026-12-06", "numero": "5678", "signo": "TODOS", "valor": 1000},
                {"loteria": "luna", "fecha_sorteo": "2026-12-06", "numero": "9999", "signo": "TODOS", "valor": 1000},
            ]
        },
    )
    assert r_lote.status_code == 200
    body_lote = r_lote.json()
    assert body_lote["total"] == 2
    assert body_lote["omitidas"] == 2
    assert [j["numero"] for j in body_lote["jugadas"]] == ["5678", "9999"]
    assert len(table_rows) == 4

    # 5. Copiar a fecha posterior 2 veces -> segunda vez omite todas sin duplicar
    id_1234 = table_rows[0]["id"]
    id_5678 = table_rows[2]["id"]
    r_copy1 = client.post(
        "/api/jugadas/copiar",
        headers=headers,
        json={"ids": [id_1234, id_5678], "fecha_destino": "2026-12-07"},
    )
    assert r_copy1.status_code == 200
    assert r_copy1.json()["total"] == 2
    assert r_copy1.json()["omitidas"] == 0
    assert len(table_rows) == 6

    r_copy2 = client.post(
        "/api/jugadas/copiar",
        headers=headers,
        json={"ids": [id_1234, id_5678], "fecha_destino": "2026-12-07"},
    )
    assert r_copy2.status_code == 200
    assert r_copy2.json()["total"] == 0
    assert r_copy2.json()["omitidas"] == 2
    assert len(table_rows) == 6

    # 6. Editar jugada 5678 para intentar ponerle 1234 TODOS en la misma fecha -> 422 (evita duplicado)
    r_edit_dup = client.put(
        f"/api/jugadas/{id_5678}",
        headers=headers,
        json={"numero": "1234", "signo": "TODOS", "valor": 2000},
    )
    assert r_edit_dup.status_code == 422

    # 7. Editar solo el valor de 5678 TODOS -> 200 (mismo registro, no es duplicado)
    r_edit_ok = client.put(
        f"/api/jugadas/{id_5678}",
        headers=headers,
        json={"numero": "5678", "signo": "TODOS", "valor": 3000},
    )
    assert r_edit_ok.status_code == 200
    assert r_edit_ok.json()["jugada"]["valor"] == 3000


def test_jugadas_bulk_update_valor(monkeypatch):
    import core.db as db_mod

    _mock_auth(monkeypatch, role="viewer", active=True)
    headers = {"Authorization": "Bearer valid-token"}

    rows = [
        {
            "id": "j-past",
            "user_id": "user-123",
            "loteria": "luna",
            "fecha_sorteo": "2026-12-05",
            "numero": "1111",
            "signo": "TODOS",
            "valor": 1000,
            "origen": "Manual",
            "created_at": "2026-12-05T10:00:00Z",
        },
        {
            "id": "j-today",
            "user_id": "user-123",
            "loteria": "luna",
            "fecha_sorteo": "2026-12-06",
            "numero": "2222",
            "signo": "TODOS",
            "valor": 1000,
            "origen": "Manual",
            "created_at": "2026-12-06T10:00:00Z",
        },
        {
            "id": "j-future",
            "user_id": "user-123",
            "loteria": "sol",
            "fecha_sorteo": "2026-12-07",
            "numero": "3333",
            "signo": "Leo",
            "valor": 1000,
            "origen": "Mixto",
            "created_at": "2026-12-06T11:00:00Z",
        },
    ]

    class BulkQuery:
        def __init__(self):
            self._mode = "select"
            self._payload = None
            self._eq = {}
            self._in = {}

        def select(self, *_):
            self._mode = "select"
            return self

        def update(self, payload):
            self._mode = "update"
            self._payload = payload
            return self

        def eq(self, col, val):
            self._eq[col] = val
            return self

        def in_(self, col, vals):
            self._in[col] = list(vals)
            return self

        def _match(self, r):
            for k, v in self._eq.items():
                if r.get(k) != v:
                    return False
            for k, vals in self._in.items():
                if r.get(k) not in vals:
                    return False
            return True

        def execute(self):
            matched = [r for r in rows if self._match(r)]
            if self._mode == "update":
                for r in matched:
                    r.update(self._payload)
            return SimpleNamespace(data=[dict(r) for r in matched])

    class BulkClient:
        def table(self, name):
            assert name == "jugadas_usuario"
            return BulkQuery()

    monkeypatch.setattr(db_mod, "get_client", lambda: BulkClient())
    monkeypatch.setattr(db_mod, "_fecha_hoy_colombia_iso", lambda: "2026-12-06")

    # 1. Solo fecha pasada -> 403
    r_past = client.post(
        "/api/jugadas/actualizar_valor_lote",
        headers=headers,
        json={"ids": ["j-past"], "valor": 1500},
    )
    assert r_past.status_code == 403
    assert rows[0]["valor"] == 1000

    # 2. Mezcla (pasada + hoy + futura) -> actualiza solo hoy y futura a $1.500 y omite la pasada
    r_mix = client.post(
        "/api/jugadas/actualizar_valor_lote",
        headers=headers,
        json={"ids": ["j-past", "j-today", "j-future"], "valor": 1500},
    )
    assert r_mix.status_code == 200
    body = r_mix.json()
    assert body["ok"] is True
    assert body["total"] == 2
    assert body["omitidas"] == 1
    assert rows[0]["valor"] == 1000
    assert rows[1]["valor"] == 1500
    assert rows[2]["valor"] == 1500

    # 3. Valor fuera de rango -> 422
    r_bad = client.post(
        "/api/jugadas/actualizar_valor_lote",
        headers=headers,
        json={"ids": ["j-today"], "valor": 50},
    )
    assert r_bad.status_code == 422


def test_jugadas_bulk_update_fecha(monkeypatch):
    import core.db as db_mod

    _mock_auth(monkeypatch, role="viewer", active=True)
    headers = {"Authorization": "Bearer valid-token"}

    rows = [
        {
            "id": "j-past",
            "user_id": "user-123",
            "loteria": "luna",
            "fecha_sorteo": "2026-12-11",
            "numero": "1111",
            "signo": "TODOS",
            "valor": 1000,
            "origen": "Manual",
            "created_at": "2026-12-11T10:00:00Z",
        },
        {
            "id": "j-today-1",
            "user_id": "user-123",
            "loteria": "luna",
            "fecha_sorteo": "2026-12-12",
            "numero": "2222",
            "signo": "TODOS",
            "valor": 1000,
            "origen": "Manual",
            "created_at": "2026-12-12T22:15:00Z",
        },
        {
            "id": "j-today-2",
            "user_id": "user-123",
            "loteria": "luna",
            "fecha_sorteo": "2026-12-12",
            "numero": "3333",
            "signo": "Leo",
            "valor": 1500,
            "origen": "Mixto",
            "created_at": "2026-12-12T22:20:00Z",
        },
        {
            "id": "j-manana-dup",
            "user_id": "user-123",
            "loteria": "luna",
            "fecha_sorteo": "2026-12-13",
            "numero": "2222",
            "signo": "TODOS",
            "valor": 1000,
            "origen": "Manual",
            "created_at": "2026-12-12T22:25:00Z",
        },
    ]

    class FechaBulkQuery:
        def __init__(self):
            self._mode = "select"
            self._payload = None
            self._eq = {}
            self._in = {}

        def select(self, *_):
            self._mode = "select"
            return self

        def update(self, payload):
            self._mode = "update"
            self._payload = payload
            return self

        def eq(self, col, val):
            self._eq[col] = val
            return self

        def in_(self, col, vals):
            self._in[col] = list(vals)
            return self

        def _match(self, r):
            for k, v in self._eq.items():
                if r.get(k) != v:
                    return False
            for k, vals in self._in.items():
                if r.get(k) not in vals:
                    return False
            return True

        def execute(self):
            matched = [r for r in rows if self._match(r)]
            if self._mode == "update":
                for r in matched:
                    r.update(self._payload)
            return SimpleNamespace(data=[dict(r) for r in matched])

    class FechaBulkClient:
        def table(self, name):
            assert name == "jugadas_usuario"
            return FechaBulkQuery()

    monkeypatch.setattr(db_mod, "get_client", lambda: FechaBulkClient())
    monkeypatch.setattr(db_mod, "_fecha_hoy_colombia_iso", lambda: "2026-12-12")

    # 1. Fecha destino pasada -> 403
    r_past_dest = client.post(
        "/api/jugadas/actualizar_fecha_lote",
        headers=headers,
        json={"ids": ["j-today-1"], "fecha_destino": "2026-12-11"},
    )
    assert r_past_dest.status_code == 403

    # 2. Solo registro pasado -> 403
    r_past_src = client.post(
        "/api/jugadas/actualizar_fecha_lote",
        headers=headers,
        json={"ids": ["j-past"], "fecha_destino": "2026-12-13"},
    )
    assert r_past_src.status_code == 403

    # 3. Lote mixto (pasada + duplicada en destino + válida) -> mueve solo j-today-2 a 2026-12-13
    r_mix = client.post(
        "/api/jugadas/actualizar_fecha_lote",
        headers=headers,
        json={"ids": ["j-past", "j-today-1", "j-today-2"], "fecha_destino": "2026-12-13"},
    )
    assert r_mix.status_code == 200
    body = r_mix.json()
    assert body["ok"] is True
    assert body["total"] == 1
    assert body["omitidas"] == 1
    assert body["duplicadas"] == 1
    assert rows[0]["fecha_sorteo"] == "2026-12-11"
    assert rows[1]["fecha_sorteo"] == "2026-12-12"  # omitida por duplicado con j-manana-dup
    assert rows[2]["fecha_sorteo"] == "2026-12-13"  # movida exitosamente

    # 4. Formato de fecha inválido -> 422
    r_bad = client.post(
        "/api/jugadas/actualizar_fecha_lote",
        headers=headers,
        json={"ids": ["j-today-1"], "fecha_destino": "13-12-2026"},
    )
    assert r_bad.status_code == 422


def test_admin_sorteos_edit_and_delete(monkeypatch):
    import core.db as db_mod

    sorteos_rows = [
        {"id": 101, "loteria": "luna", "fecha": "2026-12-16", "numero": "6212", "signo": "Leo"},
        {"id": 102, "loteria": "sol", "fecha": "2026-12-16", "numero": "6212", "signo": "Leo"},
    ]

    class FakeResp:
        def __init__(self, data):
            self.data = data

    class SorteosTableQuery:
        def __init__(self):
            self._mode = "select"
            self._filters = {}
            self._upd = None

        def select(self, *_args, **_kwargs):
            self._mode = "select"
            return self

        def update(self, payload):
            self._mode = "update"
            self._upd = dict(payload)
            return self

        def delete(self):
            self._mode = "delete"
            return self

        def eq(self, col, val):
            self._filters[col] = val
            return self

        def limit(self, _n):
            return self

        def execute(self):
            def matches(row):
                return all(str(row.get(k)) == str(v) for k, v in self._filters.items())

            if self._mode == "select":
                return FakeResp([dict(r) for r in sorteos_rows if matches(r)])
            if self._mode == "update":
                updated = []
                for r in sorteos_rows:
                    if matches(r):
                        r.update(self._upd)
                        updated.append(dict(r))
                return FakeResp(updated)
            if self._mode == "delete":
                kept = []
                deleted = []
                for r in sorteos_rows:
                    if matches(r):
                        deleted.append(dict(r))
                    else:
                        kept.append(r)
                sorteos_rows[:] = kept
                return FakeResp(deleted)
            return FakeResp([])

    class SorteosClient:
        def table(self, name):
            assert name == "sorteos"
            return SorteosTableQuery()

    monkeypatch.setattr(db_mod, "get_client", lambda: SorteosClient())
    rebuilt = {"count": 0}

    def fake_rebuild(forzar=False):
        if forzar:
            rebuilt["count"] += 1
        return ({"metadata": {"total_luna": 1, "total_sol": 1}}, b"{}", "sig")

    monkeypatch.setattr(main_mod, "construir_dataset_memoria", fake_rebuild)
    headers = {"Authorization": "Bearer valid-token"}

    # 1. Usuario lector (no admin) recibe 403 en PUT y DELETE
    _mock_auth(monkeypatch, role="viewer", active=True)
    r_v_put = client.put(
        "/api/admin/sorteos/luna/2026-12-16",
        headers=headers,
        json={"numero": "9931", "signo": "Piscis"},
    )
    assert r_v_put.status_code == 403
    r_v_del = client.delete("/api/admin/sorteos/luna/2026-12-16", headers=headers)
    assert r_v_del.status_code == 403

    # 2. Administrador corrige Astro Luna 2026-12-16 de 6212 a 9931
    _mock_auth(monkeypatch, role="admin", active=True)
    r_edit = client.put(
        "/api/admin/sorteos/luna/2026-12-16",
        headers=headers,
        json={"numero": "9931", "signo": "Piscis"},
    )
    assert r_edit.status_code == 200
    body_edit = r_edit.json()
    assert body_edit["ok"] is True
    assert body_edit["sorteo"] == {
        "loteria": "luna",
        "fecha": "2026-12-16",
        "numero": "9931",
        "signo": "Piscis",
    }
    assert sorteos_rows[0]["numero"] == "9931"
    assert sorteos_rows[0]["signo"] == "Piscis"
    assert rebuilt["count"] == 1

    # 3. Signo inválido -> 422, sorteo inexistente -> 404
    r_bad_sig = client.put(
        "/api/admin/sorteos/luna/2026-12-16",
        headers=headers,
        json={"numero": "9931", "signo": "TODOS"},
    )
    assert r_bad_sig.status_code == 422

    r_missing = client.put(
        "/api/admin/sorteos/luna/2099-01-01",
        headers=headers,
        json={"numero": "1234", "signo": "Aries"},
    )
    assert r_missing.status_code == 404

    # 4. Administrador elimina un resultado
    r_del = client.delete("/api/admin/sorteos/luna/2026-12-16", headers=headers)
    assert r_del.status_code == 200
    assert r_del.json()["ok"] is True
    assert r_del.json()["eliminados"] == 1
    assert len(sorteos_rows) == 1
    assert rebuilt["count"] == 2

    # 5. Eliminar de nuevo devuelve 404
    r_del_again = client.delete("/api/admin/sorteos/luna/2026-12-16", headers=headers)
    assert r_del_again.status_code == 404


def test_jugadas_permanentes_crud_endpoints(monkeypatch):
    import core.db as db_mod

    _mock_auth(monkeypatch, role="viewer", active=True)
    headers = {"Authorization": "Bearer valid-token"}

    perm_rows = []
    seq = {"n": 0}

    class DummyResp:
        def __init__(self, data):
            self.data = data

    class DummyPermQuery:
        def __init__(self):
            self._mode = "select"
            self._payload = None
            self._eq = {}
            self._neq = {}
            self._in = {}
            self._limit = None

        def select(self, *_):
            self._mode = "select"
            return self

        def insert(self, payload):
            self._mode = "insert"
            self._payload = payload
            return self

        def update(self, payload):
            self._mode = "update"
            self._payload = payload
            return self

        def delete(self):
            self._mode = "delete"
            return self

        def eq(self, col, val):
            self._eq[col] = val
            return self

        def neq(self, col, val):
            self._neq[col] = val
            return self

        def in_(self, col, vals):
            self._in[col] = set(vals)
            return self

        def order(self, *_a, **_kw):
            return self

        def limit(self, n):
            self._limit = n
            return self

        def _matches(self, r):
            for k, v in self._eq.items():
                if str(r.get(k)) != str(v):
                    return False
            for k, v in self._neq.items():
                if str(r.get(k)) == str(v):
                    return False
            for k, vals in self._in.items():
                if str(r.get(k)) not in {str(x) for x in vals}:
                    return False
            return True

        def execute(self):
            if self._mode == "select":
                matched = [dict(r) for r in perm_rows if self._matches(r)]
                if self._limit is not None:
                    matched = matched[: self._limit]
                return DummyResp(matched)
            if self._mode == "insert":
                inserted = []
                for row in self._payload:
                    seq["n"] += 1
                    rec = {
                        **row,
                        "id": f"perm-{seq['n']}",
                        "created_at": "2026-12-28T06:00:00Z",
                    }
                    perm_rows.append(rec)
                    inserted.append(dict(rec))
                return DummyResp(inserted)
            if self._mode == "update":
                updated = []
                for r in perm_rows:
                    if self._matches(r):
                        r.update(self._payload)
                        updated.append(dict(r))
                return DummyResp(updated)
            if self._mode == "delete":
                kept, removed = [], []
                for r in perm_rows:
                    if self._matches(r):
                        removed.append(dict(r))
                    else:
                        kept.append(r)
                perm_rows[:] = kept
                return DummyResp(removed)
            return DummyResp([])

    class DummyPermClient:
        def table(self, name):
            assert name == "jugadas_permanentes"
            return DummyPermQuery()

    monkeypatch.setattr(db_mod, "get_client", lambda: DummyPermClient())

    # 1. Crear lote de permanentes (con duplicado en el mismo lote)
    r_add = client.post(
        "/api/jugadas_permanentes/lote",
        headers=headers,
        json={
            "jugadas": [
                {"loteria": "luna", "numero": "8188", "signo": "TODOS", "valor": 1000},
                {"loteria": "luna", "numero": "8188", "signo": "Leo", "valor": 500},
                {"loteria": "luna", "numero": "8188", "signo": "TODOS", "valor": 1000},
                {"loteria": "sol", "numero": "2624", "signo": "Aries", "valor": 1500},
            ]
        },
    )
    assert r_add.status_code == 200
    b_add = r_add.json()
    assert b_add["total"] == 3
    assert b_add["omitidas"] == 1

    # 2. Listar filtrando por lotería
    r_luna = client.get("/api/jugadas_permanentes?loteria=luna", headers=headers)
    assert r_luna.status_code == 200
    assert r_luna.json()["total"] == 2
    r_sol = client.get("/api/jugadas_permanentes?loteria=sol", headers=headers)
    assert r_sol.status_code == 200
    assert r_sol.json()["total"] == 1

    # 3. Editar valor y signo de una permanente
    pid = r_luna.json()["jugadas"][0]["id"]
    r_upd = client.put(
        f"/api/jugadas_permanentes/{pid}",
        headers=headers,
        json={"loteria": "luna", "numero": "8189", "signo": "Cancer", "valor": 2000},
    )
    assert r_upd.status_code == 200
    assert r_upd.json()["jugada"]["numero"] == "8189"
    assert r_upd.json()["jugada"]["valor"] == 2000

    # 4. Eliminar individual y por lote
    r_del = client.delete(f"/api/jugadas_permanentes/{pid}", headers=headers)
    assert r_del.status_code == 200
    assert r_del.json()["eliminados"] == 1
    assert len(perm_rows) == 2

    rem_ids = [r["id"] for r in perm_rows]
    r_del_lote = client.post("/api/jugadas_permanentes/eliminar_lote", headers=headers, json={"ids": rem_ids})
    assert r_del_lote.status_code == 200
    assert r_del_lote.json()["eliminados"] == 2
    assert len(perm_rows) == 0








