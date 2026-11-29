"""
Milestone 2 Backend Adversarial Challenger Test Suite (Python SQLite)
Empirical verification of Multi-Barcode / Multi-Code Management by Branch (Requirement R2).
"""
import os
import sys
import unittest
import tempfile
import sqlite3
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(REPO_ROOT))
sys.path.insert(0, str(REPO_ROOT / 'reference'))

from store import Store

class ChallengerM2BackendTests(unittest.TestCase):
    def setUp(self):
        self.td = tempfile.TemporaryDirectory()
        self.db_path = Path(self.td.name) / "test_m2.sqlite"
        self.store = Store(self.db_path, demo=False)
        self.db = self.store.db

        # Seed two active branches
        self.loc_a = self.store.save_location({"name": "Sede Miraflores", "address": "Av. Larco 100", "active": True})["id"]
        self.loc_b = self.store.save_location({"name": "Sede San Isidro", "address": "Av. Conquistadores 200", "active": True})["id"]
        # Seed an inactive branch
        self.loc_inact = self.store.save_location({"name": "Sede Cerrada", "address": "Av. Grau 300", "active": False})["id"]

    def tearDown(self):
        self.store.close()
        try:
            self.td.cleanup()
        except Exception:
            pass

    # ------------------------------------------------------------------
    # 1. Universal Uniqueness Constraint (Empirical & DB Level)
    # ------------------------------------------------------------------
    def test_universal_uniqueness_across_products(self):
        """Two different products CANNOT share the same universal barcode (case-insensitive)."""
        self.store.create_product({"name": "Vestido Gala A", "sku": "SKU-GALA-A", "category": "Vestidos", "price_cents": 25000})
        self.store.create_product({"name": "Vestido Gala B", "sku": "SKU-GALA-B", "category": "Vestidos", "price_cents": 28000})

        # Save universal barcode on Product A
        self.store.save_barcodes("SKU-GALA-A", [{"barcode": "EAN-775001", "location_id": None, "label": "EAN Global"}])

        # Product B attempts exact match
        with self.assertRaises(ValueError) as ctx:
            self.store.save_barcodes("SKU-GALA-B", [{"barcode": "EAN-775001", "location_id": None}])
        self.assertIn("ya está registrado", str(ctx.exception))

        # Product B attempts lowercase variant
        with self.assertRaises(ValueError) as ctx:
            self.store.save_barcodes("SKU-GALA-B", [{"barcode": "ean-775001", "location_id": None}])
        self.assertIn("ya está registrado", str(ctx.exception))

        # Product B attempts leading/trailing whitespace variant
        with self.assertRaises(ValueError) as ctx:
            self.store.save_barcodes("SKU-GALA-B", [{"barcode": "   ean-775001   ", "location_id": None}])
        self.assertIn("ya está registrado", str(ctx.exception))

        # DB-level stress test: attempt direct bypass via raw SQL insert
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute(
                "INSERT INTO product_barcodes(id, sku, barcode, location_id, label, created_at) VALUES('bypass1', 'SKU-GALA-B', 'ean-775001', NULL, '', 100)"
            )

    # ------------------------------------------------------------------
    # 2. Branch Coexistence & Branch Uniqueness
    # ------------------------------------------------------------------
    def test_branch_coexistence_in_different_branches(self):
        """Two different products CAN have the same barcode IF in different branches."""
        self.store.create_product({"name": "Falda Flores", "sku": "SKU-FALDA-1", "category": "Faldas", "price_cents": 12000})
        self.store.create_product({"name": "Falda Rayas", "sku": "SKU-FALDA-2", "category": "Faldas", "price_cents": 13000})

        # Same barcode in different branches
        res1 = self.store.save_barcodes("SKU-FALDA-1", [{"barcode": "TAG-SHARED-88", "location_id": self.loc_a, "label": "Tag Miraflores"}])
        res2 = self.store.save_barcodes("SKU-FALDA-2", [{"barcode": "TAG-SHARED-88", "location_id": self.loc_b, "label": "Tag San Isidro"}])

        self.assertEqual(res1["count"], 1)
        self.assertEqual(res2["count"], 1)

        # Check retrieval in products()
        prods = {p["sku"]: p for p in self.store.products()}
        self.assertEqual(prods["SKU-FALDA-1"]["barcodes"][0]["location_id"], self.loc_a)
        self.assertEqual(prods["SKU-FALDA-2"]["barcodes"][0]["location_id"], self.loc_b)

    def test_branch_uniqueness_within_same_branch(self):
        """Two different products CANNOT have the same barcode in the same branch."""
        self.store.create_product({"name": "Blusa Seda", "sku": "SKU-BLUSA-1", "category": "Blusas", "price_cents": 9500})
        self.store.create_product({"name": "Blusa Lino", "sku": "SKU-BLUSA-2", "category": "Blusas", "price_cents": 9900})

        self.store.save_barcodes("SKU-BLUSA-1", [{"barcode": "TAG-LOCAL-10", "location_id": self.loc_a}])

        # Product 2 in same branch: exact match
        with self.assertRaises(ValueError) as ctx:
            self.store.save_barcodes("SKU-BLUSA-2", [{"barcode": "TAG-LOCAL-10", "location_id": self.loc_a}])
        self.assertIn("ya está asignado a otro producto en esta sede", str(ctx.exception))

        # Product 2 in same branch: case variant
        with self.assertRaises(ValueError) as ctx:
            self.store.save_barcodes("SKU-BLUSA-2", [{"barcode": "tag-local-10", "location_id": self.loc_a}])
        self.assertIn("ya está asignado a otro producto en esta sede", str(ctx.exception))

        # Product 2 in same branch: whitespace variant
        with self.assertRaises(ValueError) as ctx:
            self.store.save_barcodes("SKU-BLUSA-2", [{"barcode": "  tag-local-10  ", "location_id": self.loc_a}])
        self.assertIn("ya está asignado a otro producto en esta sede", str(ctx.exception))

        # DB-level stress test: attempt direct bypass via raw SQL insert
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute(
                "INSERT INTO product_barcodes(id, sku, barcode, location_id, label, created_at) VALUES('bypass2', 'SKU-BLUSA-2', 'TAG-LOCAL-10', ?, '', 100)",
                (self.loc_a,)
            )

    # ------------------------------------------------------------------
    # 3. Primary SKU Collision
    # ------------------------------------------------------------------
    def test_primary_sku_collision_rejected(self):
        """Barcode cannot equal the product's own primary SKU."""
        self.store.create_product({"name": "Chaqueta Cuero", "sku": "JKT-BLK-M", "category": "Chaquetas", "price_cents": 45000})

        # Exact match
        with self.assertRaises(ValueError) as ctx:
            self.store.save_barcodes("JKT-BLK-M", [{"barcode": "JKT-BLK-M"}])
        self.assertIn("idéntico al SKU principal", str(ctx.exception))

        # Case variant
        with self.assertRaises(ValueError) as ctx:
            self.store.save_barcodes("JKT-BLK-M", [{"barcode": "jkt-blk-m"}])
        self.assertIn("idéntico al SKU principal", str(ctx.exception))

        # Padded whitespace variant
        with self.assertRaises(ValueError) as ctx:
            self.store.save_barcodes("JKT-BLK-M", [{"barcode": "   jkt-blk-m   "}])
        self.assertIn("idéntico al SKU principal", str(ctx.exception))

        # During create_product
        with self.assertRaises(ValueError) as ctx:
            self.store.create_product({
                "name": "Chaqueta Jean",
                "sku": "JKT-JEAN-S",
                "category": "Chaquetas",
                "price_cents": 35000,
                "barcodes": [{"barcode": "JKT-JEAN-S"}]
            })
        self.assertIn("idéntico al SKU principal", str(ctx.exception))

    # ------------------------------------------------------------------
    # 4. Whitespace and Format Edge Cases
    # ------------------------------------------------------------------
    def test_whitespace_trimming_and_empty_rejection(self):
        """Barcodes must be trimmed upon storage; empty or whitespace-only barcodes rejected."""
        self.store.create_product({"name": "Top Encaje", "sku": "SKU-TOP-1", "category": "Tops", "price_cents": 6000})

        # Empty string
        with self.assertRaises(ValueError) as ctx:
            self.store.save_barcodes("SKU-TOP-1", [{"barcode": ""}])
        self.assertIn("no puede estar vacío", str(ctx.exception))

        # Whitespace-only string
        with self.assertRaises(ValueError) as ctx:
            self.store.save_barcodes("SKU-TOP-1", [{"barcode": "    \t\n   "}])
        self.assertIn("no puede estar vacío", str(ctx.exception))

        # Untrimmed string should be trimmed upon storage
        self.store.save_barcodes("SKU-TOP-1", [{"barcode": "   TOP-CODE-999   ", "location_id": None}])
        prods = {p["sku"]: p for p in self.store.products()}
        stored_code = prods["SKU-TOP-1"]["barcodes"][0]["barcode"]
        self.assertEqual("TOP-CODE-999", stored_code)

    # ------------------------------------------------------------------
    # 5. Intra-Payload Validation & Ambiguity
    # ------------------------------------------------------------------
    def test_intra_payload_duplicate_rejection(self):
        """A single payload cannot contain duplicate barcodes or contradictory scopes."""
        self.store.create_product({"name": "Pantalón Denim", "sku": "SKU-PANT-1", "category": "Pantalones", "price_cents": 18000})

        # Duplicate universal in payload
        with self.assertRaises(ValueError) as ctx:
            self.store.save_barcodes("SKU-PANT-1", [
                {"barcode": "CODE-DUP-U"},
                {"barcode": "code-dup-u"}
            ])
        self.assertIn("duplicado en la lista", str(ctx.exception))

        # Duplicate same branch in payload
        with self.assertRaises(ValueError) as ctx:
            self.store.save_barcodes("SKU-PANT-1", [
                {"barcode": "CODE-DUP-B", "location_id": self.loc_a},
                {"barcode": "code-dup-b", "location_id": self.loc_a}
            ])
        self.assertIn("duplicado para la misma sede", str(ctx.exception))

        # Contradictory scope (universal + branch in same payload)
        with self.assertRaises(ValueError) as ctx:
            self.store.save_barcodes("SKU-PANT-1", [
                {"barcode": "CODE-AMBIG", "location_id": None},
                {"barcode": "code-ambig", "location_id": self.loc_a}
            ])
        self.assertTrue("universal" in str(ctx.exception).lower())

        # Reversed order: branch first, then universal
        with self.assertRaises(ValueError) as ctx:
            self.store.save_barcodes("SKU-PANT-1", [
                {"barcode": "code-ambig-2", "location_id": self.loc_a},
                {"barcode": "CODE-AMBIG-2", "location_id": None}
            ])
        self.assertTrue("universal" in str(ctx.exception).lower())

    # ------------------------------------------------------------------
    # 6. Cascade Delete
    # ------------------------------------------------------------------
    def test_cascade_delete_on_product_removal(self):
        """When a product is deleted, all its product_barcodes must be deleted automatically."""
        self.store.create_product({"name": "Short Lino", "sku": "SKU-SHORT-DEL", "category": "Shorts", "price_cents": 8000})
        self.store.save_barcodes("SKU-SHORT-DEL", [
            {"barcode": "DEL-UNI-1", "location_id": None},
            {"barcode": "DEL-LOC-A", "location_id": self.loc_a},
            {"barcode": "DEL-LOC-B", "location_id": self.loc_b},
        ])

        # Verify 3 rows exist
        count_before = self.db.execute("SELECT COUNT(*) FROM product_barcodes WHERE sku='SKU-SHORT-DEL'").fetchone()[0]
        self.assertEqual(count_before, 3)

        # Delete product
        with self.store.ledger.transaction():
            self.db.execute("DELETE FROM products WHERE sku='SKU-SHORT-DEL'")

        # Verify cascade deletion
        count_after = self.db.execute("SELECT COUNT(*) FROM product_barcodes WHERE sku='SKU-SHORT-DEL'").fetchone()[0]
        self.assertEqual(count_after, 0)

    # ------------------------------------------------------------------
    # 7. Atomic Replacement & Transaction Integrity
    # ------------------------------------------------------------------
    def test_atomic_replacement_cleans_old_barcodes(self):
        """Updating barcodes atomically replaces previous barcodes without orphan records."""
        self.store.create_product({"name": "Body Encaje", "sku": "SKU-BODY-1", "category": "Bodys", "price_cents": 11000})

        # Initial barcodes
        self.store.save_barcodes("SKU-BODY-1", [
            {"barcode": "OLD-TAG-1", "location_id": None},
            {"barcode": "OLD-TAG-2", "location_id": self.loc_a},
        ])
        v1 = self.db.execute("SELECT version FROM products WHERE sku='SKU-BODY-1'").fetchone()[0]

        # Update with new barcodes
        self.store.save_barcodes("SKU-BODY-1", [
            {"barcode": "NEW-TAG-1", "location_id": self.loc_b}
        ])
        v2 = self.db.execute("SELECT version FROM products WHERE sku='SKU-BODY-1'").fetchone()[0]
        self.assertGreater(v2, v1)

        # Verify only NEW-TAG-1 exists
        rows = self.db.execute("SELECT barcode, location_id FROM product_barcodes WHERE sku='SKU-BODY-1'").fetchall()
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]["barcode"], "NEW-TAG-1")
        self.assertEqual(rows[0]["location_id"], self.loc_b)

        # Empty list update should wipe all barcodes cleanly
        self.store.save_barcodes("SKU-BODY-1", [])
        rows_empty = self.db.execute("SELECT COUNT(*) FROM product_barcodes WHERE sku='SKU-BODY-1'").fetchone()[0]
        self.assertEqual(rows_empty, 0)

    def test_atomic_replacement_rollback_on_failure(self):
        """If any barcode validation fails during update, prior barcodes remain untouched."""
        self.store.create_product({"name": "Vestido Rojo", "sku": "SKU-RED-1", "category": "Vestidos", "price_cents": 30000})
        self.store.create_product({"name": "Vestido Azul", "sku": "SKU-BLUE-2", "category": "Vestidos", "price_cents": 32000})

        # Blue has universal code
        self.store.save_barcodes("SKU-BLUE-2", [{"barcode": "BLUE-UNIVERSAL-CODE"}])

        # Red has valid initial barcodes
        self.store.save_barcodes("SKU-RED-1", [{"barcode": "RED-INITIAL-TAG"}])

        # Red tries to update with [Valid code, Conflict code with Blue]
        with self.assertRaises(ValueError):
            self.store.save_barcodes("SKU-RED-1", [
                {"barcode": "RED-NEW-TAG"},
                {"barcode": "BLUE-UNIVERSAL-CODE"} # conflict!
            ])

        # Verify Red still has RED-INITIAL-TAG, not RED-NEW-TAG
        red_barcodes = [r["barcode"] for r in self.db.execute("SELECT barcode FROM product_barcodes WHERE sku='SKU-RED-1'").fetchall()]
        self.assertEqual(red_barcodes, ["RED-INITIAL-TAG"])

    # ------------------------------------------------------------------
    # 8. Inactive Location Rejection
    # ------------------------------------------------------------------
    def test_inactive_and_nonexistent_location_rejected(self):
        """Branch barcodes must reference an existing and active location."""
        self.store.create_product({"name": "Conjunto Satén", "sku": "SKU-SET-1", "category": "Conjuntos", "price_cents": 21000})

        # Non-existent location
        with self.assertRaises(ValueError) as ctx:
            self.store.save_barcodes("SKU-SET-1", [{"barcode": "SET-01", "location_id": "loc-ghost"}])
        self.assertIn("no existe o no está activa", str(ctx.exception))

        # Inactive location
        with self.assertRaises(ValueError) as ctx:
            self.store.save_barcodes("SKU-SET-1", [{"barcode": "SET-01", "location_id": self.loc_inact}])
        self.assertIn("no existe o no está activa", str(ctx.exception))

    # ------------------------------------------------------------------
    # 9. Self-Update Idempotency
    # ------------------------------------------------------------------
    def test_self_update_does_not_conflict_with_self(self):
        """Updating a product's own barcodes keeping existing codes must succeed without self-collision."""
        self.store.create_product({"name": "Enterizo Seda", "sku": "SKU-ENT-1", "category": "Enterizos", "price_cents": 31000})
        self.store.save_barcodes("SKU-ENT-1", [
            {"barcode": "ENT-UNI-100", "location_id": None},
            {"barcode": "ENT-LOCA-100", "location_id": self.loc_a}
        ])

        # Re-save identical codes (or with updated labels)
        res = self.store.save_barcodes("SKU-ENT-1", [
            {"barcode": "ENT-UNI-100", "location_id": None, "label": "Label Updated"},
            {"barcode": "ENT-LOCA-100", "location_id": self.loc_a, "label": "Label Updated Sede A"}
        ])
        self.assertEqual(res["count"], 2)

    # ------------------------------------------------------------------
    # 10. Listing Contract Integration
    # ------------------------------------------------------------------
    def test_products_listing_contract(self):
        """Products query must attach barcodes array; products without barcodes have empty list."""
        self.store.create_product({"name": "P1 Barcodes", "sku": "SKU-LST-1", "category": "Cat", "price_cents": 1000})
        self.store.create_product({"name": "P2 No Barcodes", "sku": "SKU-LST-2", "category": "Cat", "price_cents": 2000})

        self.store.save_barcodes("SKU-LST-1", [{"barcode": "LST-BC-1", "location_id": self.loc_a, "label": "L1"}])

        prods = {p["sku"]: p for p in self.store.products()}
        p1 = prods["SKU-LST-1"]
        p2 = prods["SKU-LST-2"]

        self.assertIsInstance(p1["barcodes"], list)
        self.assertEqual(len(p1["barcodes"]), 1)
        self.assertEqual(p1["barcodes"][0]["barcode"], "LST-BC-1")
        self.assertEqual(p1["barcodes"][0]["location_id"], self.loc_a)
        self.assertEqual(p1["barcodes"][0]["label"], "L1")
        self.assertIn("id", p1["barcodes"][0])
        self.assertIn("created_at", p1["barcodes"][0])

        self.assertIsInstance(p2["barcodes"], list)
        self.assertEqual(len(p2["barcodes"]), 0)

if __name__ == "__main__":
    unittest.main()
