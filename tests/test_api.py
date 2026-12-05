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
        ("DELETE", "/api/jugadas/00000000-0000-0000-0000-000000000000"),
        ("POST", "/api/jugadas/eliminar_lote"),
        ("GET", "/api/exportar_excel"),
        ("POST", "/api/actualizar"),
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
        lambda loteria="luna", eval_window=300, modo="numeros": {
            "ok": np.bool_(True),
            "modo": modo,
            "total_sorteos": np.int64(300),
            "score": np.float64(1.23),
        },
    )
    res = client.get("/api/quant?loteria=luna&window=300", headers={"Authorization": "Bearer valid-token"})
    assert res.status_code == 200
    body = res.json()
    assert body["modo"] == "numeros"

    res_b10 = client.get("/api/quant?loteria=luna&window=300&modo=base10", headers={"Authorization": "Bearer valid-token"})
    assert res_b10.status_code == 200
    assert res_b10.json()["modo"] == "base10"
    assert body == {"ok": True, "modo": "numeros", "total_sorteos": 300, "score": 1.23}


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



