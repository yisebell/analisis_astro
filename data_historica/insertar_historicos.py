"""
Inserta de forma idempotente los registros históricos revisados de:
  - data_historica/historico_faltante_sol.csv
  - data_historica/historico_faltante_luna.csv
en las tres bases de datos del proyecto:
  1. Supabase (public.sorteos)
  2. MongoDB local (loteria_astro_sol.resultados / loteria_astro_luna.resultados)
  3. PostgreSQL local (resultados_astro.resultados), recalculando además las
     columnas derivadas de los registros adyacentes afectados por los huecos o
     el nuevo inicio histórico.
"""
import csv
import json
import os
import sys
from typing import Dict, List, Tuple

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.dirname(os.path.abspath(__file__))
if ROOT_DIR not in sys.path:
    sys.path.insert(0, ROOT_DIR)

from dotenv import load_dotenv
load_dotenv(os.path.join(ROOT_DIR, ".env"))

import pymongo
import psycopg2
from core.db import get_status, insertar_sorteos, normalizar_signo

MONGO_URI = "mongodb://localhost:27017/"
MONGO_DBS = {
    "luna": "loteria_astro_luna",
    "sol": "loteria_astro_sol",
}

PG_CFG = {
    "host": "localhost",
    "port": "5432",
    "dbname": "resultados_astro",
    "user": "postgres",
    "password": "admin",
}

SIGNOS_ID_MAP = {
    "Aries": 1, "Tauro": 2, "Geminis": 3, "Cancer": 4,
    "Leo": 5, "Virgo": 6, "Libra": 7, "Escorpion": 8,
    "Sagitario": 9, "Capricornio": 10, "Acuario": 11, "Piscis": 12,
}


def cargar_csvs() -> Dict[str, List[Dict[str, str]]]:
    datos: Dict[str, List[Dict[str, str]]] = {"sol": [], "luna": []}
    for lot in ("sol", "luna"):
        path = os.path.join(OUT_DIR, f"historico_faltante_{lot}.csv")
        if not os.path.exists(path):
            continue
        vistos = set()
        with open(path, encoding="utf-8") as fh:
            for row in csv.DictReader(fh):
                fecha = (row.get("fecha") or "").strip()
                numero = (row.get("numero") or "").strip().zfill(4)
                signo = normalizar_signo(row.get("signo") or "")
                if fecha and len(numero) == 4 and numero.isdigit() and signo and fecha not in vistos:
                    vistos.add(fecha)
                    datos[lot].append({
                        "fecha": fecha,
                        "numero": numero,
                        "signo": signo,
                    })
        datos[lot].sort(key=lambda r: r["fecha"])
    return datos


def insertar_en_supabase(datos: Dict[str, List[Dict[str, str]]]) -> Dict[str, int]:
    res = {}
    for lot in ("sol", "luna"):
        out = insertar_sorteos(lot, datos[lot])
        res[lot] = out.get("insertados", 0)
    return res


def insertar_en_mongodb(datos: Dict[str, List[Dict[str, str]]]) -> Dict[str, int]:
    client = pymongo.MongoClient(MONGO_URI, serverSelectionTimeoutMS=5000)
    client.admin.command("ping")
    insertados = {}
    try:
        for lot in ("sol", "luna"):
            col = client[MONGO_DBS[lot]]["resultados"]
            existentes = {str(d["fecha"]) for d in col.find({}, {"_id": 0, "fecha": 1}) if d.get("fecha")}
            nuevos = [
                {"fecha": r["fecha"], "numero": r["numero"], "signo": r["signo"]}
                for r in datos[lot]
                if r["fecha"] not in existentes
            ]
            if nuevos:
                nuevos.sort(key=lambda x: x["fecha"])
                col.insert_many(nuevos)
            insertados[lot] = len(nuevos)
    finally:
        client.close()
    return insertados


def calcular_columnas_derivadas(numero: str, prev_numero: str = None) -> Tuple:
    """Replica exactamente la lógica de analisis_astro/sincronizar_postgres.py."""
    digitos = [int(numero[j]) for j in range(4)]
    if prev_numero is None:
        return (None,) * 14

    prev_digitos = [int(prev_numero[j]) for j in range(4)]
    calc = []
    # 1. Calc_Digito (Base 10)
    for j in range(4):
        if digitos[j] >= prev_digitos[j]:
            diff = digitos[j] - prev_digitos[j]
        else:
            diff = abs((prev_digitos[j] - 10) - digitos[j])
        calc.append(diff)

    # 2. Distancia (mismo cálculo que sincronizar_postgres.py)
    dists = []
    for j in range(4):
        diff = abs(digitos[j] - prev_digitos[j])
        if diff > 5:
            res = 10 - diff
        elif diff == 0 or diff == 5:
            res = 0
        else:
            res = diff
        dists.append(res)

    db10 = "".join(str(c) for c in calc)
    return (
        calc[0], calc[1], calc[2], calc[3],
        dists[0], dists[1], dists[2], dists[3],
        db10,
        db10[0:3], db10[1:4], db10[0:2], db10[1:3], db10[2:4],
    )


def insertar_en_postgres(datos: Dict[str, List[Dict[str, str]]]) -> Dict[str, Dict[str, int]]:
    conn = psycopg2.connect(**PG_CFG, connect_timeout=5)
    cur = conn.cursor()
    resumen = {"sol": {"insertados": 0, "actualizados_adyacentes": 0}, "luna": {"insertados": 0, "actualizados_adyacentes": 0}}
    try:
        cur.execute("SELECT MAX(id) FROM resultados")
        max_id = cur.fetchone()[0]
        next_id = (max_id + 1) if max_id is not None else 1

        insert_sql = """
            INSERT INTO resultados (
                id, fecha, loteria, numero, signo_id,
                digito1, digito2, digito3, digito4,
                tres_primeros, tres_ultimos, dos_primeros, segundo_tercero, tercero_cuarto,
                calc_digito1, calc_digito2, calc_digito3, calc_digito4,
                distancia1, distancia2, distancia3, distancia4,
                distancias_base10, tres_primeros_db10, tres_ultimos_db10,
                dos_primeros_db10, segundo_tercero_db10, tercero_cuarto_db10
            ) VALUES (
                %s, %s, %s, %s, %s,
                %s, %s, %s, %s,
                %s, %s, %s, %s, %s,
                %s, %s, %s, %s,
                %s, %s, %s, %s,
                %s, %s, %s,
                %s, %s, %s
            )
        """

        update_calc_sql = """
            UPDATE resultados
            SET calc_digito1 = %s, calc_digito2 = %s, calc_digito3 = %s, calc_digito4 = %s,
                distancia1 = %s, distancia2 = %s, distancia3 = %s, distancia4 = %s,
                distancias_base10 = %s, tres_primeros_db10 = %s, tres_ultimos_db10 = %s,
                dos_primeros_db10 = %s, segundo_tercero_db10 = %s, tercero_cuarto_db10 = %s
            WHERE id = %s
        """

        for lot in ("sol", "luna"):
            # Leer todos los registros existentes de esta lotería en Postgres
            cur.execute(
                """
                SELECT id, fecha, numero, signo_id,
                       calc_digito1, calc_digito2, calc_digito3, calc_digito4,
                       distancia1, distancia2, distancia3, distancia4,
                       distancias_base10, tres_primeros_db10, tres_ultimos_db10,
                       dos_primeros_db10, segundo_tercero_db10, tercero_cuarto_db10
                FROM resultados
                WHERE loteria = %s
                ORDER BY fecha ASC
                """,
                (lot,),
            )
            existentes_rows = cur.fetchall()
            existentes_por_fecha = {}
            combinados = []

            for r in existentes_rows:
                f_str = str(r[1])
                num_str = str(r[2]).strip().zfill(4)
                existentes_por_fecha[f_str] = (r[0], r[4:])
                combinados.append({
                    "fecha": f_str,
                    "numero": num_str,
                    "signo_id": r[3],
                    "es_nuevo": False,
                    "id": r[0],
                    "calc_actual": r[4:],
                })

            for item in datos[lot]:
                if item["fecha"] not in existentes_por_fecha:
                    combinados.append({
                        "fecha": item["fecha"],
                        "numero": item["numero"],
                        "signo_id": SIGNOS_ID_MAP.get(item["signo"], 0),
                        "es_nuevo": True,
                        "id": None,
                        "calc_actual": None,
                    })

            combinados.sort(key=lambda x: x["fecha"])

            a_insertar = []
            a_actualizar = []

            for idx, rec in enumerate(combinados):
                prev_num = combinados[idx - 1]["numero"] if idx > 0 else None
                calc_cols = calcular_columnas_derivadas(rec["numero"], prev_num)

                if rec["es_nuevo"]:
                    n = rec["numero"]
                    digs = [int(n[0]), int(n[1]), int(n[2]), int(n[3])]
                    row_tuple = (
                        next_id, rec["fecha"], lot, n, rec["signo_id"],
                        digs[0], digs[1], digs[2], digs[3],
                        n[0:3], n[1:4], n[0:2], n[1:3], n[2:4],
                        *calc_cols,
                    )
                    next_id += 1
                    a_insertar.append(row_tuple)
                else:
                    # Si el predecesor cambió (porque se insertó un registro justo antes),
                    # actualizamos las columnas derivadas para mantener consistencia total.
                    if idx > 0 and combinados[idx - 1]["es_nuevo"] and rec["calc_actual"] != calc_cols:
                        a_actualizar.append((*calc_cols, rec["id"]))

            if a_insertar:
                cur.executemany(insert_sql, a_insertar)
            if a_actualizar:
                cur.executemany(update_calc_sql, a_actualizar)

            resumen[lot]["insertados"] = len(a_insertar)
            resumen[lot]["actualizados_adyacentes"] = len(a_actualizar)

        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        cur.close()
        conn.close()
    return resumen


def verificar_estado_final():
    estado = {}
    estado["supabase"] = get_status()

    client = pymongo.MongoClient(MONGO_URI, serverSelectionTimeoutMS=5000)
    estado["mongodb"] = {}
    for lot, dbn in MONGO_DBS.items():
        col = client[dbn]["resultados"]
        estado["mongodb"][lot] = {
            "total": col.count_documents({}),
            "primero": col.find_one(sort=[("fecha", 1)], projection={"_id": 0}),
            "ultimo": col.find_one(sort=[("fecha", -1)], projection={"_id": 0}),
        }
    client.close()

    conn = psycopg2.connect(**PG_CFG, connect_timeout=5)
    cur = conn.cursor()
    cur.execute("SELECT loteria, COUNT(*), MIN(fecha), MAX(fecha) FROM resultados GROUP BY loteria ORDER BY loteria")
    pg_stats = {}
    for lot, cnt, mn, mx in cur.fetchall():
        pg_stats[lot] = {"total": cnt, "primero": str(mn), "ultimo": str(mx)}
    # Verificar adyacentes recalculados
    cur.execute(
        "SELECT loteria, fecha, numero, distancias_base10 FROM resultados "
        "WHERE (loteria='sol' AND fecha IN ('2010-06-02','2010-11-30','2010-12-01','2025-09-15','2025-09-16')) "
        "   OR (loteria='luna' AND fecha IN ('2023-05-10','2023-05-11','2023-05-16','2023-05-17')) "
        "ORDER BY loteria, fecha"
    )
    pg_checks = [(r[0], str(r[1]), r[2], r[3]) for r in cur.fetchall()]
    cur.close()
    conn.close()

    estado["postgresql"] = {"totales": pg_stats, "verificacion_adyacentes": pg_checks}
    return estado


def main():
    datos = cargar_csvs()
    print(f"CSV cargados -> Sol: {len(datos['sol'])} | Luna: {len(datos['luna'])}")

    res_supa = insertar_en_supabase(datos)
    print("Supabase insertados:", res_supa)

    res_mongo = insertar_en_mongodb(datos)
    print("MongoDB insertados:", res_mongo)

    res_pg = insertar_en_postgres(datos)
    print("PostgreSQL local:", res_pg)

    estado = verificar_estado_final()
    print("\n=== ESTADO FINAL EN LAS 3 BASES DE DATOS ===")
    print(json.dumps(estado, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
