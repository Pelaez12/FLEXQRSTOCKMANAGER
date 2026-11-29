"""
Empirical Verification Test Suite for Milestone 1 - Iteration 2
teamwork_challenger_m1_4
"""
import sys, os, tempfile, shutil
from pathlib import Path

REPO_ROOT = Path(r"c:\Users\USER\OneDrive\Documentos\ChatGPT\FLEXQR-DEMO\03-CLIENTES-BOUTIQUE\XILIANA\FLEXQR STOCK MANAGER")
sys.path.insert(0, str(REPO_ROOT))
sys.path.insert(0, str(REPO_ROOT / 'reference'))

from store import Store

def run():
    temp_dir = Path(tempfile.mkdtemp(prefix="challenger4_"))
    db_path = temp_dir / "test.sqlite"
    print(f"[*] Initializing test store at {db_path}...")
    store = Store(db_path, demo=False)
    results = []

    def record(name, condition, detail):
        status = "PASS" if condition else "FAIL"
        print(f"[{status}] {name}: {detail}")
        results.append((name, condition, detail))

    try:
        # Create an active and an inactive supplier
        s_act = store.save_supplier({"name": "Proveedor Activo Test", "active": True})["id"]
        s_inact = store.save_supplier({"name": "Proveedor Inactivo Test", "active": False})["id"]

        # Create an active and an inactive location
        l_act = store.save_location({"name": "Sede Activa Test", "active": True})["id"]
        l_inact = store.save_location({"name": "Sede Inactiva Test", "active": False})["id"]

        # -------------------------------------------------------------
        # SECTION 1: Inactive / Non-existent Supplier Rejection in Python
        # -------------------------------------------------------------
        # 1.1 create_product inactive supplier
        try:
            store.create_product({"name": "P1", "category": "Cat", "price_cents": 1000, "supplier_id": s_inact})
            record("create_product rejects inactive supplier", False, "Allowed inactive supplier")
        except ValueError as e:
            record("create_product rejects inactive supplier", "activo" in str(e).lower(), str(e))

        # 1.2 create_product non-existent supplier
        try:
            store.create_product({"name": "P2", "category": "Cat", "price_cents": 1000, "supplier_id": "non-existent-sup"})
            record("create_product rejects non-existent supplier", False, "Allowed non-existent supplier")
        except ValueError as e:
            record("create_product rejects non-existent supplier", "activo" in str(e).lower(), str(e))

        # Create a valid base product
        base_prod = store.create_product({
            "name": "Base Product",
            "category": "Cat",
            "price_cents": 5000,
            "cost_cents": 2500,
            "supplier_id": s_act,
            "location_id": l_act,
            "quantity": 10
        })
        base_sku = base_prod["sku"]
        p_row = next(x for x in store.products() if x["sku"] == base_sku)

        # 1.3 update_product inactive supplier
        try:
            store.update_product({"sku": base_sku, "supplier_id": s_inact, "version": p_row["version"]})
            record("update_product rejects inactive supplier", False, "Allowed inactive supplier")
        except ValueError as e:
            record("update_product rejects inactive supplier", "activo" in str(e).lower(), str(e))

        # 1.4 update_product non-existent supplier
        try:
            store.update_product({"sku": base_sku, "supplier_id": "non-existent-sup", "version": p_row["version"]})
            record("update_product rejects non-existent supplier", False, "Allowed non-existent supplier")
        except ValueError as e:
            record("update_product rejects non-existent supplier", "activo" in str(e).lower(), str(e))

        # 1.5 update_product_details inactive supplier
        try:
            store.update_product_details({"sku": base_sku, "supplier_id": s_inact, "version": p_row["version"]})
            record("update_product_details rejects inactive supplier", False, "Allowed inactive supplier")
        except ValueError as e:
            record("update_product_details rejects inactive supplier", "activo" in str(e).lower(), str(e))

        # 1.6 update_product_details non-existent supplier
        try:
            store.update_product_details({"sku": base_sku, "supplier_id": "non-existent-sup", "version": p_row["version"]})
            record("update_product_details rejects non-existent supplier", False, "Allowed non-existent supplier")
        except ValueError as e:
            record("update_product_details rejects non-existent supplier", "activo" in str(e).lower(), str(e))

        # -------------------------------------------------------------
        # SECTION 2: Inactive / Non-existent Location Rejection in Python
        # -------------------------------------------------------------
        # 2.1 create_product inactive location
        try:
            store.create_product({"name": "P3", "category": "Cat", "price_cents": 1000, "location_id": l_inact})
            record("create_product rejects inactive location", False, "Allowed inactive location")
        except ValueError as e:
            record("create_product rejects inactive location", "activa" in str(e).lower(), str(e))

        # 2.2 create_product non-existent location
        try:
            store.create_product({"name": "P4", "category": "Cat", "price_cents": 1000, "location_id": "non-existent-loc"})
            record("create_product rejects non-existent location", False, "Allowed non-existent location")
        except ValueError as e:
            record("create_product rejects non-existent location", "activa" in str(e).lower(), str(e))

        # 2.3 update_product inactive location
        try:
            store.update_product({"sku": base_sku, "location_id": l_inact, "quantity": 15, "version": p_row["version"]})
            record("update_product rejects inactive location", False, "Allowed inactive location")
        except ValueError as e:
            record("update_product rejects inactive location", "activa" in str(e).lower(), str(e))

        # 2.4 update_product non-existent location
        try:
            store.update_product({"sku": base_sku, "location_id": "non-existent-loc", "quantity": 15, "version": p_row["version"]})
            record("update_product rejects non-existent location", False, "Allowed non-existent location")
        except ValueError as e:
            record("update_product rejects non-existent location", "activa" in str(e).lower(), str(e))

        # 2.5 update_product_details inactive location
        try:
            store.update_product_details({"sku": base_sku, "location_id": l_inact, "quantity": 15, "version": p_row["version"]})
            record("update_product_details rejects inactive location", False, "Allowed inactive location")
        except ValueError as e:
            record("update_product_details rejects inactive location", "activa" in str(e).lower(), str(e))

        # 2.6 update_product_details non-existent location
        try:
            store.update_product_details({"sku": base_sku, "location_id": "non-existent-loc", "quantity": 15, "version": p_row["version"]})
            record("update_product_details rejects non-existent location", False, "Allowed non-existent location")
        except ValueError as e:
            record("update_product_details rejects non-existent location", "activa" in str(e).lower(), str(e))

        # 2.7 count inactive location
        try:
            store.count({"sku": base_sku, "location_id": l_inact, "quantity": 12, "version": p_row["version"]})
            record("count rejects inactive location", False, "Allowed inactive location")
        except ValueError as e:
            record("count rejects inactive location", "activa" in str(e).lower(), str(e))

        # 2.8 count non-existent location
        try:
            store.count({"sku": base_sku, "location_id": "non-existent-loc", "quantity": 12, "version": p_row["version"]})
            record("count rejects non-existent location", False, "Allowed non-existent location")
        except ValueError as e:
            record("count rejects non-existent location", "activa" in str(e).lower(), str(e))

        # -------------------------------------------------------------
        # SECTION 3: Cost Price Preservation on Partial Updates
        # -------------------------------------------------------------
        # Base product has cost_cents = 2500.
        curr = next(x for x in store.products() if x["sku"] == base_sku)
        record("Initial cost_cents is 2500", curr["cost_cents"] == 2500, f"cost_cents={curr['cost_cents']}")

        # 3.1 update_product without cost_cents in dict (partial update)
        store.update_product({
            "sku": base_sku,
            "name": "Base Product Renamed 1",
            "version": curr["version"]
        })
        curr = next(x for x in store.products() if x["sku"] == base_sku)
        record("update_product preserves cost_cents when omitted", curr["cost_cents"] == 2500, f"cost_cents={curr['cost_cents']}")

        # 3.2 update_product_details without cost_cents in dict
        store.update_product_details({
            "sku": base_sku,
            "name": "Base Product Renamed 2",
            "version": curr["version"]
        })
        curr = next(x for x in store.products() if x["sku"] == base_sku)
        record("update_product_details preserves cost_cents when omitted", curr["cost_cents"] == 2500, f"cost_cents={curr['cost_cents']}")

        # 3.3 update_product with cost_cents = 0
        store.update_product({
            "sku": base_sku,
            "cost_cents": 0,
            "version": curr["version"]
        })
        curr = next(x for x in store.products() if x["sku"] == base_sku)
        record("update_product explicitly sets cost_cents = 0", curr["cost_cents"] == 0, f"cost_cents={curr['cost_cents']}")

        # 3.4 update_product_details with cost_cents = 8900
        store.update_product_details({
            "sku": base_sku,
            "cost_cents": 8900,
            "version": curr["version"]
        })
        curr = next(x for x in store.products() if x["sku"] == base_sku)
        record("update_product_details explicitly sets cost_cents = 8900", curr["cost_cents"] == 8900, f"cost_cents={curr['cost_cents']}")

        # 3.5 update_product with cost_cents = None (clearing cost)
        store.update_product({
            "sku": base_sku,
            "cost_cents": None,
            "version": curr["version"]
        })
        curr = next(x for x in store.products() if x["sku"] == base_sku)
        record("update_product explicitly clears cost_cents to None", curr["cost_cents"] is None, f"cost_cents={curr['cost_cents']}")

        # 3.6 update_product_details restores cost_cents = 3500
        store.update_product_details({
            "sku": base_sku,
            "cost_cents": 3500,
            "version": curr["version"]
        })
        curr = next(x for x in store.products() if x["sku"] == base_sku)
        record("update_product_details sets cost_cents = 3500", curr["cost_cents"] == 3500, f"cost_cents={curr['cost_cents']}")

        # 3.7 update_product_details clears cost_cents with None
        store.update_product_details({
            "sku": base_sku,
            "cost_cents": None,
            "version": curr["version"]
        })
        curr = next(x for x in store.products() if x["sku"] == base_sku)
        record("update_product_details explicitly clears cost_cents to None", curr["cost_cents"] is None, f"cost_cents={curr['cost_cents']}")

    finally:
        store.close()
        shutil.rmtree(temp_dir, ignore_errors=True)

    print("\n--- HARNESS RESULTS ---")
    total = len(results)
    passed = sum(1 for r in results if r[1])
    failed = sum(1 for r in results if not r[1])
    print(f"Total: {total} | Passed: {passed} | Failed: {failed}")
    return failed == 0

if __name__ == "__main__":
    success = run()
    sys.exit(0 if success else 1)
