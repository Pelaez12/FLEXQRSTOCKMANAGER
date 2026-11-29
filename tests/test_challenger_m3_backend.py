"""
Milestone 3 Backend Adversarial Challenger Test Suite (Python SQLite)
Empirical verification of Fast Inter-Branch Stock Transfers and Distribution (Requirement R3).
Tests concurrency races, strict overdraft prevention, reservation defense, atomic rollback,
aggregate stock conservation, inactive/archived guards, and transfer code collision resistance.
"""
import os
import sys
import json
import unittest
import tempfile
import sqlite3
import re
import threading
from urllib.request import Request, urlopen
from urllib.error import HTTPError
from pathlib import Path
from unittest.mock import patch

REPO_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(REPO_ROOT))
sys.path.insert(0, str(REPO_ROOT / 'reference'))

import server
from store import Store, AppError, BadRequestError, ForbiddenError, NotFoundError, ConflictError

class ChallengerM3BackendTests(unittest.TestCase):
    def setUp(self):
        self.td = tempfile.TemporaryDirectory()
        self.db_path = Path(self.td.name) / "test_m3.sqlite"
        self.store = Store(self.db_path, demo=False)
        self.db = self.store.db

        # Sede principal (default = 1)
        self.loc_main = "location-main"
        # Seed secondary active branches
        self.loc_miraflores = self.store.save_location({"name": "Sede Miraflores", "address": "Av. Larco 100", "active": True})["id"]
        self.loc_san_isidro = self.store.save_location({"name": "Sede San Isidro", "address": "Av. Conquistadores 200", "active": True})["id"]
        self.loc_surco = self.store.save_location({"name": "Sede Surco", "address": "Av. Benavides 300", "active": True})["id"]

        # Seed an inactive branch
        self.loc_inactive = self.store.save_location({"name": "Sede Clausurada", "address": "Av. Industrial 400", "active": False})["id"]

    def tearDown(self):
        self.store.close()
        try:
            self.td.cleanup()
        except Exception:
            pass

    # ------------------------------------------------------------------
    # 1. High Concurrency Race Stress Tests (10+ Threads)
    # ------------------------------------------------------------------
    def test_concurrency_race_threads_scarce_stock(self):
        """12 concurrent threads competing for 10 scarce units (2 units each).
        Exactly 5 must succeed, 7 must fail with ConflictError. Zero overdraft!"""
        sku = "SKU-RACE-01"
        self.store.create_product({"name": "Vestido Noche", "sku": sku, "category": "Vestidos", "price_cents": 15000})
        # Set 10 units on loc_miraflores, 0 on loc_san_isidro
        self.db.execute("UPDATE items SET on_hand = 10, reserved = 0 WHERE sku = ?", (sku,))
        self.db.execute("INSERT OR REPLACE INTO stock_levels(sku, location_id, on_hand, updated_at) VALUES(?, ?, 10, 100)", (sku, self.loc_miraflores))

        num_threads = 12
        barrier = threading.Barrier(num_threads)
        results = []
        errors = []

        def worker():
            thread_store = Store(self.db_path, demo=False)
            try:
                barrier.wait(timeout=5)
                res = thread_store.transfer_stock({
                    "sku": sku,
                    "from_location_id": self.loc_miraflores,
                    "to_location_id": self.loc_san_isidro,
                    "quantity": 2,
                    "note": "Concurrent race transfer"
                })
                results.append(res)
            except ConflictError as e:
                errors.append(e)
            except Exception as e:
                errors.append(e)
            finally:
                thread_store.close()

        threads = [threading.Thread(target=worker) for _ in range(num_threads)]
        for t in threads:
            t.start()
        for t in threads:
            t.join(timeout=10)

        # Empirical verifications:
        self.assertEqual(len(results), 5, f"Expected exactly 5 successful transfers, got {len(results)}")
        self.assertEqual(len(errors), 7, f"Expected exactly 7 rejected transfers, got {len(errors)}")

        for err in errors:
            self.assertIsInstance(err, ConflictError, f"Expected ConflictError, got: {type(err)}: {err}")

        # Check database invariants
        origin_row = self.db.execute("SELECT on_hand FROM stock_levels WHERE sku = ? AND location_id = ?", (sku, self.loc_miraflores)).fetchone()
        dest_row = self.db.execute("SELECT on_hand FROM stock_levels WHERE sku = ? AND location_id = ?", (sku, self.loc_san_isidro)).fetchone()
        item_row = self.db.execute("SELECT on_hand FROM items WHERE sku = ?", (sku,)).fetchone()

        self.assertEqual(origin_row["on_hand"], 0, "Origin stock must be exactly 0 after race")
        self.assertEqual(dest_row["on_hand"], 10, "Destination stock must be exactly 10 after race")
        self.assertEqual(item_row["on_hand"], 10, "Company total stock on_hand must remain invariant at 10")

        # Check transfers table count
        transfers_count = self.db.execute("SELECT COUNT(*) AS c FROM stock_transfers WHERE sku = ?", (sku,)).fetchone()["c"]
        self.assertEqual(transfers_count, 5, "Exactly 5 stock_transfers records should be logged")

        # Check inventory audit count
        audits_count = self.db.execute("SELECT COUNT(*) AS c FROM inventory_audit WHERE sku = ? AND note LIKE 'Traslado%'", (sku,)).fetchone()["c"]
        self.assertEqual(audits_count, 5, "Exactly 5 inventory_audit records should be logged")

    def test_concurrency_race_single_unit_hot_spot(self):
        """15 concurrent threads competing for a SINGLE available unit.
        Exactly 1 must succeed, 14 must fail with ConflictError. Zero overdraft!"""
        sku = "SKU-HOTSPOT-01"
        self.store.create_product({"name": "Cartera Cuero Exclusiva", "sku": sku, "category": "Accesorios", "price_cents": 45000})
        self.db.execute("UPDATE items SET on_hand = 1, reserved = 0 WHERE sku = ?", (sku,))
        self.db.execute("INSERT OR REPLACE INTO stock_levels(sku, location_id, on_hand, updated_at) VALUES(?, ?, 1, 100)", (sku, self.loc_miraflores))

        num_threads = 15
        barrier = threading.Barrier(num_threads)
        results = []
        errors = []

        def worker():
            thread_store = Store(self.db_path, demo=False)
            try:
                barrier.wait(timeout=5)
                res = thread_store.transfer_stock({
                    "sku": sku,
                    "from_location_id": self.loc_miraflores,
                    "to_location_id": self.loc_san_isidro,
                    "quantity": 1,
                    "note": "Hotspot race"
                })
                results.append(res)
            except ConflictError as e:
                errors.append(e)
            except Exception as e:
                errors.append(e)
            finally:
                thread_store.close()

        threads = [threading.Thread(target=worker) for _ in range(num_threads)]
        for t in threads:
            t.start()
        for t in threads:
            t.join(timeout=10)

        self.assertEqual(len(results), 1, "Exactly 1 winner must claim the solitary unit")
        self.assertEqual(len(errors), 14, "All other 14 attempts must be rejected")
        for err in errors:
            self.assertIsInstance(err, ConflictError)

        origin_row = self.db.execute("SELECT on_hand FROM stock_levels WHERE sku = ? AND location_id = ?", (sku, self.loc_miraflores)).fetchone()
        dest_row = self.db.execute("SELECT on_hand FROM stock_levels WHERE sku = ? AND location_id = ?", (sku, self.loc_san_isidro)).fetchone()
        self.assertEqual(origin_row["on_hand"], 0)
        self.assertEqual(dest_row["on_hand"], 1)

    # ------------------------------------------------------------------
    # 2. Strict Overdraft Prevention
    # ------------------------------------------------------------------
    def test_strict_overdraft_prevention_origin(self):
        """Overdraft attempts must fail with ConflictError (409) or BadRequestError (400)."""
        sku = "SKU-OVERDRAFT-01"
        self.store.create_product({"name": "Blusa Seda", "sku": sku, "category": "Blusas", "price_cents": 8000})
        self.db.execute("UPDATE items SET on_hand = 5, reserved = 0 WHERE sku = ?", (sku,))
        self.db.execute("INSERT OR REPLACE INTO stock_levels(sku, location_id, on_hand, updated_at) VALUES(?, ?, 5, 100)", (sku, self.loc_miraflores))

        # Attempt to transfer 6 when only 5 exist
        with self.assertRaises(ConflictError) as ctx:
            self.store.transfer_stock({
                "sku": sku,
                "from_location_id": self.loc_miraflores,
                "to_location_id": self.loc_san_isidro,
                "quantity": 6
            })
        self.assertIn("insuficiente", str(ctx.exception).lower())

        # Attempt to transfer 0
        with self.assertRaises(BadRequestError) as ctx:
            self.store.transfer_stock({
                "sku": sku,
                "from_location_id": self.loc_miraflores,
                "to_location_id": self.loc_san_isidro,
                "quantity": 0
            })
        self.assertIn("mayor a 0", str(ctx.exception))

        # Attempt to transfer negative quantity
        with self.assertRaises(BadRequestError) as ctx:
            self.store.transfer_stock({
                "sku": sku,
                "from_location_id": self.loc_miraflores,
                "to_location_id": self.loc_san_isidro,
                "quantity": -5
            })

        # Attempt to transfer fractional/string quantity
        with self.assertRaises(BadRequestError):
            self.store.transfer_stock({
                "sku": sku,
                "from_location_id": self.loc_miraflores,
                "to_location_id": self.loc_san_isidro,
                "quantity": 2.5
            })
        with self.assertRaises(BadRequestError):
            self.store.transfer_stock({
                "sku": sku,
                "from_location_id": self.loc_miraflores,
                "to_location_id": self.loc_san_isidro,
                "quantity": "five"
            })

        # Attempt to transfer from a location with NULL or uncounted stock
        with self.assertRaises(ConflictError) as ctx:
            self.store.transfer_stock({
                "sku": sku,
                "from_location_id": self.loc_surco,  # No stock_levels entry
                "to_location_id": self.loc_san_isidro,
                "quantity": 1
            })
        self.assertIn("no tiene stock contado", str(ctx.exception))

        # Ensure database remained untouched
        origin_row = self.db.execute("SELECT on_hand FROM stock_levels WHERE sku = ? AND location_id = ?", (sku, self.loc_miraflores)).fetchone()
        self.assertEqual(origin_row["on_hand"], 5)

    # ------------------------------------------------------------------
    # 3. Reservation Defense at Default Fulfillment Location (location-main)
    # ------------------------------------------------------------------
    def test_reservation_defense_at_location_main(self):
        """Transfers from location-main must respect items.reserved.
        If on_hand - reserved < quantity, transfer MUST fail with 409 Conflict,
        preserving reserved units for pending customer orders."""
        sku = "SKU-RESERVE-01"
        self.store.create_product({"name": "Pantalón Denim", "sku": sku, "category": "Pantalones", "price_cents": 12000})
        # 10 units on hand at main, but 4 units are reserved for web/POS orders! Available = 6.
        self.db.execute("UPDATE items SET on_hand = 10, reserved = 4 WHERE sku = ?", (sku,))
        self.db.execute("INSERT OR REPLACE INTO stock_levels(sku, location_id, on_hand, updated_at) VALUES(?, 'location-main', 10, 100)", (sku,))

        # 1. Attempt to transfer 7 units from location-main (available is 6) -> Must FAIL with 409
        with self.assertRaises(ConflictError) as ctx:
            self.store.transfer_stock({
                "sku": sku,
                "from_location_id": "location-main",
                "to_location_id": self.loc_miraflores,
                "quantity": 7
            })
        self.assertIn("Stock insuficiente", str(ctx.exception))

        # 2. Transfer exact available 6 units -> Must SUCCEED
        res = self.store.transfer_stock({
            "sku": sku,
            "from_location_id": "location-main",
            "to_location_id": self.loc_miraflores,
            "quantity": 6
        })
        self.assertTrue(res["ok"])
        self.assertEqual(res["origin_stock"]["on_hand"], 4)
        self.assertEqual(res["origin_stock"]["reserved"], 4)
        self.assertEqual(res["destination_stock"]["on_hand"], 6)

        # 3. Now available on location-main is 4 - 4 = 0. Attempting to transfer even 1 unit MUST fail!
        with self.assertRaises(ConflictError) as ctx:
            self.store.transfer_stock({
                "sku": sku,
                "from_location_id": "location-main",
                "to_location_id": self.loc_miraflores,
                "quantity": 1
            })
        self.assertIn("Stock insuficiente", str(ctx.exception))

        # Check DB state: location-main still has exactly 4 on_hand and 4 reserved!
        main_level = self.db.execute("SELECT on_hand FROM stock_levels WHERE sku = ? AND location_id = 'location-main'", (sku,)).fetchone()
        item_row = self.db.execute("SELECT on_hand, reserved FROM items WHERE sku = ?", (sku,)).fetchone()
        self.assertEqual(main_level["on_hand"], 4)
        self.assertEqual(item_row["reserved"], 4)
        self.assertEqual(item_row["on_hand"], 10)  # Total 4 + 6 = 10 invariant

    def test_reservation_isolation_from_non_default_location(self):
        """Transfers from non-default branches do not hold global e-commerce reservations,
        so available equals physical on_hand for non-default branches."""
        sku = "SKU-RESERVE-02"
        self.store.create_product({"name": "Top Lino", "sku": sku, "category": "Tops", "price_cents": 6000})
        # Global items has reserved=3, but physical stock is at loc_miraflores (non-default)
        self.db.execute("UPDATE items SET on_hand = 10, reserved = 3 WHERE sku = ?", (sku,))
        self.db.execute("INSERT OR REPLACE INTO stock_levels(sku, location_id, on_hand, updated_at) VALUES(?, ?, 10, 100)", (sku, self.loc_miraflores))

        # Non-default branch can transfer all 10 units because it does not fulfill online orders
        res = self.store.transfer_stock({
            "sku": sku,
            "from_location_id": self.loc_miraflores,
            "to_location_id": self.loc_san_isidro,
            "quantity": 10
        })
        self.assertTrue(res["ok"])
        self.assertEqual(res["origin_stock"]["on_hand"], 0)
        self.assertEqual(res["destination_stock"]["on_hand"], 10)

    # ------------------------------------------------------------------
    # 4. Atomic Rollback Safety
    # ------------------------------------------------------------------
    def test_atomic_rollback_on_constraint_or_db_failure(self):
        """Simulated failures during transfer execution must leave origin, destination,
        aggregate stock, and audit logs completely untouched."""
        sku = "SKU-ROLLBACK-01"
        self.store.create_product({"name": "Vestido Coctel", "sku": sku, "category": "Vestidos", "price_cents": 22000})
        self.db.execute("UPDATE items SET on_hand = 10, reserved = 0 WHERE sku = ?", (sku,))
        self.db.execute("INSERT OR REPLACE INTO stock_levels(sku, location_id, on_hand, updated_at) VALUES(?, ?, 10, 100)", (sku, self.loc_miraflores))
        v_before = self.db.execute("SELECT version FROM products WHERE sku = ?", (sku,)).fetchone()["version"]

        # Failure mode 1: Trigger aborting BEFORE INSERT ON stock_transfers
        self.db.execute("CREATE TRIGGER fail_transfer_insert BEFORE INSERT ON stock_transfers BEGIN SELECT RAISE(ABORT, 'Simulated transfer trigger abort'); END;")
        with self.assertRaises(sqlite3.IntegrityError):
            self.store.transfer_stock({
                "sku": sku,
                "from_location_id": self.loc_miraflores,
                "to_location_id": self.loc_san_isidro,
                "quantity": 3
            })

        # Verify pristine state
        origin_row = self.db.execute("SELECT on_hand FROM stock_levels WHERE sku = ? AND location_id = ?", (sku, self.loc_miraflores)).fetchone()
        dest_row = self.db.execute("SELECT on_hand FROM stock_levels WHERE sku = ? AND location_id = ?", (sku, self.loc_san_isidro)).fetchone()
        item_row = self.db.execute("SELECT on_hand FROM items WHERE sku = ?", (sku,)).fetchone()
        v_after = self.db.execute("SELECT version FROM products WHERE sku = ?", (sku,)).fetchone()["version"]

        self.assertEqual(origin_row["on_hand"], 10, "Origin must remain 10 after rollback")
        self.assertIsNone(dest_row, "Destination must have no entry after rollback")
        self.assertEqual(item_row["on_hand"], 10, "Items total on_hand must remain 10")
        self.assertEqual(v_after, v_before, "Version must not be incremented")

        # Drop trigger and test failure mode 2: Trigger aborting BEFORE INSERT ON inventory_audit
        self.db.execute("DROP TRIGGER fail_transfer_insert")
        self.db.execute("CREATE TRIGGER fail_audit_insert BEFORE INSERT ON inventory_audit BEGIN SELECT RAISE(ABORT, 'Simulated audit trigger abort'); END;")
        with self.assertRaises(sqlite3.IntegrityError):
            self.store.transfer_stock({
                "sku": sku,
                "from_location_id": self.loc_miraflores,
                "to_location_id": self.loc_san_isidro,
                "quantity": 3
            })

        # Verify pristine state again
        origin_row = self.db.execute("SELECT on_hand FROM stock_levels WHERE sku = ? AND location_id = ?", (sku, self.loc_miraflores)).fetchone()
        self.assertEqual(origin_row["on_hand"], 10)
        transfers_count = self.db.execute("SELECT COUNT(*) AS c FROM stock_transfers WHERE sku = ?", (sku,)).fetchone()["c"]
        self.assertEqual(transfers_count, 0, "Zero stock_transfers records must exist")

        self.db.execute("DROP TRIGGER fail_audit_insert")

    # ------------------------------------------------------------------
    # 5. Company Aggregate Stock Conservation Across Transfer Cycles
    # ------------------------------------------------------------------
    def test_aggregate_stock_conservation_multi_branch_cycles(self):
        """Total items.on_hand must remain strictly conserved across complex multi-branch
        transfer cycles (A -> B -> C -> D -> A and randomized operations)."""
        sku = "SKU-CYCLE-01"
        self.store.create_product({"name": "Chaqueta Lino", "sku": sku, "category": "Chaquetas", "price_cents": 18000})

        # Initial distribution: Miraflores: 15, San Isidro: 10, Surco: 5, Main: 0. Total = 30
        self.db.execute("UPDATE items SET on_hand = 30, reserved = 0 WHERE sku = ?", (sku,))
        self.db.execute("INSERT OR REPLACE INTO stock_levels(sku, location_id, on_hand, updated_at) VALUES(?, ?, 15, 100)", (sku, self.loc_miraflores))
        self.db.execute("INSERT OR REPLACE INTO stock_levels(sku, location_id, on_hand, updated_at) VALUES(?, ?, 10, 100)", (sku, self.loc_san_isidro))
        self.db.execute("INSERT OR REPLACE INTO stock_levels(sku, location_id, on_hand, updated_at) VALUES(?, ?, 5, 100)", (sku, self.loc_surco))
        self.db.execute("INSERT OR REPLACE INTO stock_levels(sku, location_id, on_hand, updated_at) VALUES(?, 'location-main', 0, 100)", (sku,))

        TOTAL_STOCK = 30

        transfers_plan = [
            (self.loc_miraflores, self.loc_san_isidro, 5),   # M: 10, SI: 15, Surco: 5, Main: 0
            (self.loc_san_isidro, self.loc_surco, 8),        # M: 10, SI: 7, Surco: 13, Main: 0
            (self.loc_surco, "location-main", 6),            # M: 10, SI: 7, Surco: 7, Main: 6
            ("location-main", self.loc_miraflores, 4),        # M: 14, SI: 7, Surco: 7, Main: 2
            (self.loc_miraflores, self.loc_surco, 3),        # M: 11, SI: 7, Surco: 10, Main: 2
            (self.loc_san_isidro, "location-main", 2),        # M: 11, SI: 5, Surco: 10, Main: 4
            (self.loc_surco, self.loc_miraflores, 5),        # M: 16, SI: 5, Surco: 5, Main: 4
            ("location-main", self.loc_san_isidro, 4),        # M: 16, SI: 9, Surco: 5, Main: 0
        ]

        for step_idx, (src, dst, qty) in enumerate(transfers_plan, 1):
            res = self.store.transfer_stock({
                "sku": sku,
                "from_location_id": src,
                "to_location_id": dst,
                "quantity": qty,
                "note": f"Cycle step {step_idx}"
            })
            self.assertTrue(res["ok"])

            # Verify conservation invariant at EVERY step
            sum_levels = self.db.execute("SELECT SUM(on_hand) AS total FROM stock_levels WHERE sku = ?", (sku,)).fetchone()["total"]
            item_on_hand = self.db.execute("SELECT on_hand FROM items WHERE sku = ?", (sku,)).fetchone()["on_hand"]
            self.assertEqual(sum_levels, TOTAL_STOCK, f"Step {step_idx}: SUM(stock_levels) drifted from {TOTAL_STOCK}")
            self.assertEqual(item_on_hand, TOTAL_STOCK, f"Step {step_idx}: items.on_hand drifted from {TOTAL_STOCK}")

        # Final distribution check
        dist = self.store.product_distribution(sku)
        self.assertEqual(dist["total_on_hand"], TOTAL_STOCK)
        self.assertEqual(sum(d["on_hand"] for d in dist["distribution"] if d["on_hand"] is not None), TOTAL_STOCK)

    # ------------------------------------------------------------------
    # 6. Inactive Location & Archived Product Guards
    # ------------------------------------------------------------------
    def test_inactive_location_and_archived_guards(self):
        """Transfers involving inactive branches or archived items must fail with 409 Conflict."""
        sku = "SKU-GUARDS-01"
        self.store.create_product({"name": "Falda Plisada", "sku": sku, "category": "Faldas", "price_cents": 9000})
        self.db.execute("UPDATE items SET on_hand = 10, reserved = 0 WHERE sku = ?", (sku,))
        self.db.execute("INSERT OR REPLACE INTO stock_levels(sku, location_id, on_hand, updated_at) VALUES(?, ?, 10, 100)", (sku, self.loc_miraflores))
        self.db.execute("INSERT OR REPLACE INTO stock_levels(sku, location_id, on_hand, updated_at) VALUES(?, ?, 5, 100)", (sku, self.loc_inactive))

        # 1. Transfer from inactive origin branch -> 409 Conflict
        with self.assertRaises(ConflictError) as ctx:
            self.store.transfer_stock({
                "sku": sku,
                "from_location_id": self.loc_inactive,
                "to_location_id": self.loc_san_isidro,
                "quantity": 1
            })
        self.assertIn("no está activa", str(ctx.exception))

        # 2. Transfer to inactive destination branch -> 409 Conflict
        with self.assertRaises(ConflictError) as ctx:
            self.store.transfer_stock({
                "sku": sku,
                "from_location_id": self.loc_miraflores,
                "to_location_id": self.loc_inactive,
                "quantity": 1
            })
        self.assertIn("no está activa", str(ctx.exception))

        # 3. Transfer from/to same location -> 400 BadRequest
        with self.assertRaises(BadRequestError) as ctx:
            self.store.transfer_stock({
                "sku": sku,
                "from_location_id": self.loc_miraflores,
                "to_location_id": self.loc_miraflores,
                "quantity": 1
            })
        self.assertIn("distintas", str(ctx.exception))

        # 4. Transfer non-existent SKU -> 404 NotFound
        with self.assertRaises(NotFoundError):
            self.store.transfer_stock({
                "sku": "NON-EXISTENT-SKU",
                "from_location_id": self.loc_miraflores,
                "to_location_id": self.loc_san_isidro,
                "quantity": 1
            })

        # 5. Transfer non-existent location -> 404 NotFound
        with self.assertRaises(NotFoundError):
            self.store.transfer_stock({
                "sku": sku,
                "from_location_id": "ghost-location",
                "to_location_id": self.loc_san_isidro,
                "quantity": 1
            })

        # 6. Archive product, then attempt transfer -> 409 Conflict
        self.db.execute("UPDATE products SET archived_at = 200 WHERE sku = ?", (sku,))
        with self.assertRaises(ConflictError) as ctx:
            self.store.transfer_stock({
                "sku": sku,
                "from_location_id": self.loc_miraflores,
                "to_location_id": self.loc_san_isidro,
                "quantity": 1
            })
        self.assertIn("archivado", str(ctx.exception).lower())

    # ------------------------------------------------------------------
    # 7. Transfer Code Format & Collision Resistance
    # ------------------------------------------------------------------
    def test_transfer_code_format_and_collision_resistance(self):
        """Transfer codes must match ^TR-\\d{8}-[A-Z0-9]{6}$ and never collide.
        Simulated collision must trigger internal retry loop and generate unique code."""
        sku = "SKU-CODE-01"
        self.store.create_product({"name": "Short Denim", "sku": sku, "category": "Shorts", "price_cents": 7000})
        self.db.execute("UPDATE items SET on_hand = 100, reserved = 0 WHERE sku = ?", (sku,))
        self.db.execute("INSERT OR REPLACE INTO stock_levels(sku, location_id, on_hand, updated_at) VALUES(?, ?, 100, 100)", (sku, self.loc_miraflores))

        code_pattern = re.compile(r"^TR-\d{8}-[A-Z0-9]{6}$")
        generated_codes = set()

        for i in range(25):
            res = self.store.transfer_stock({
                "sku": sku,
                "from_location_id": self.loc_miraflores,
                "to_location_id": self.loc_san_isidro,
                "quantity": 1,
                "note": f"Sequential test {i}"
            })
            code = res["transfer"]["transfer_code"]
            self.assertRegex(code, code_pattern, f"Transfer code {code} failed pattern match")
            self.assertNotIn(code, generated_codes, f"Collision detected for transfer code {code}")
            generated_codes.add(code)

        # Collision simulation: Pre-insert a known transfer code, then verify retry resolves it
        from datetime import datetime, timezone, timedelta
        LIMA = timezone(timedelta(hours=-5))
        today_str = datetime.now(LIMA).strftime('%Y%m%d')
        colliding_candidate = f"TR-{today_str}-COLLID"

        # Insert dummy transfer with colliding_candidate
        self.db.execute(
            "INSERT INTO stock_transfers(id, transfer_code, sku, from_location_id, to_location_id, quantity, note, created_by, created_at) "
            "VALUES('dummy-collid', ?, ?, ?, ?, 1, 'dummy', 'tester', 100)",
            (colliding_candidate, sku, self.loc_miraflores, self.loc_san_isidro)
        )

        # Execute transfer and ensure successful code generation without colliding with colliding_candidate
        res = self.store.transfer_stock({
            "sku": sku,
            "from_location_id": self.loc_miraflores,
            "to_location_id": self.loc_san_isidro,
            "quantity": 1,
            "note": "Collision resolution test"
        })
        self.assertNotEqual(res["transfer"]["transfer_code"], colliding_candidate)
        self.assertRegex(res["transfer"]["transfer_code"], code_pattern)

    # ------------------------------------------------------------------
    # 8. Distribution Inspection Contract
    # ------------------------------------------------------------------
    def test_product_distribution_contract(self):
        """product_distribution must accurately return active branches, on_hand,
        reserved, and available counts with default branch ordering first."""
        sku = "SKU-DIST-01"
        self.store.create_product({"name": "Enterizo Gala", "sku": sku, "category": "Enterizos", "price_cents": 35000})
        self.db.execute("UPDATE items SET on_hand = 18, reserved = 3 WHERE sku = ?", (sku,))
        self.db.execute("INSERT OR REPLACE INTO stock_levels(sku, location_id, on_hand, updated_at) VALUES(?, 'location-main', 8, 100)", (sku,))
        self.db.execute("INSERT OR REPLACE INTO stock_levels(sku, location_id, on_hand, updated_at) VALUES(?, ?, 10, 100)", (sku, self.loc_miraflores))
        # loc_san_isidro has no stock_levels row (uncounted)
        # loc_inactive has stock but should be EXCLUDED from active distribution

        dist = self.store.product_distribution(sku)
        self.assertTrue(dist["ok"])
        self.assertEqual(dist["sku"], sku)
        self.assertEqual(dist["total_on_hand"], 18)

        loc_map = {d["location_id"]: d for d in dist["distribution"]}

        # 1. location-main (is_default = 1): on_hand=8, reserved=3, available=5
        self.assertIn("location-main", loc_map)
        main_d = loc_map["location-main"]
        self.assertEqual(main_d["is_default"], 1)
        self.assertEqual(main_d["on_hand"], 8)
        self.assertEqual(main_d["reserved"], 3)
        self.assertEqual(main_d["available"], 5)

        # 2. loc_miraflores (is_default = 0): on_hand=10, reserved=0, available=10
        self.assertIn(self.loc_miraflores, loc_map)
        mira_d = loc_map[self.loc_miraflores]
        self.assertEqual(mira_d["is_default"], 0)
        self.assertEqual(mira_d["on_hand"], 10)
        self.assertEqual(mira_d["reserved"], 0)
        self.assertEqual(mira_d["available"], 10)

        # 3. loc_san_isidro (uncounted): on_hand=None, available=None
        self.assertIn(self.loc_san_isidro, loc_map)
        si_d = loc_map[self.loc_san_isidro]
        self.assertIsNone(si_d["on_hand"])
        self.assertIsNone(si_d["available"])

        # 4. Inactive location must NOT be present in active distribution
        self.assertNotIn(self.loc_inactive, loc_map)

        # 5. First item in distribution array must be the default branch (location-main)
        self.assertEqual(dist["distribution"][0]["location_id"], "location-main")


class ChallengerM3HTTPTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        cls.oldvar = server.VAR
        server.VAR = Path(cls.tmp.name)
        cls.http = server.ThreadingHTTPServer(('127.0.0.1', 0), server.Handler)
        server.PORT = cls.http.server_port
        server.ORIGIN = f'http://127.0.0.1:{server.PORT}'
        cls.thread = threading.Thread(target=cls.http.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.http.shutdown()
        cls.http.server_close()
        server.VAR = cls.oldvar
        try:
            cls.tmp.cleanup()
        except Exception:
            pass

    def test_http_transfer_and_distribution_adversarial_suite(self):
        """Adversarial validation of /api/inventory/transfer and /api/inventory/distribution HTTP endpoints."""
        db = Store(server.VAR / 'xiliana.sqlite')
        sku = "SKU-HTTP-ADV-01"
        db.create_product({"name": "Falda HTTP Adversarial", "sku": sku, "category": "Faldas", "price_cents": 9900})
        loc_sec = db.save_location({"name": "Sede HTTP Sec", "address": "Av. Test 1", "active": True})["id"]
        loc_inact = db.save_location({"name": "Sede Inactiva HTTP", "address": "Av. Test 2", "active": False})["id"]

        # Seed 10 on_hand, 3 reserved at location-main. Available = 7.
        db.db.execute("UPDATE items SET on_hand = 10, reserved = 3 WHERE sku = ?", (sku,))
        db.db.execute("INSERT OR REPLACE INTO stock_levels(sku, location_id, on_hand, updated_at) VALUES(?, 'location-main', 10, 100)", (sku,))
        db.close()

        def post_transfer(payload, role='owner'):
            req = Request(
                server.ORIGIN + '/api/inventory/transfer',
                data=json.dumps(payload).encode('utf-8'),
                headers={
                    'Origin': server.ORIGIN,
                    'X-CSRF-Token': server.TOKEN,
                    'Content-Type': 'application/json',
                    'X-Role': role
                }
            )
            return urlopen(req)

        # 1. Cashier role MUST be rejected with 403 Forbidden
        with self.assertRaises(HTTPError) as ctx:
            post_transfer({"sku": sku, "from_location_id": "location-main", "to_location_id": loc_sec, "quantity": 1}, role='cashier')
        self.assertEqual(ctx.exception.code, 403)

        # 2. Distribution endpoint: Cashier MUST be rejected with 403 Forbidden
        req_dist_cashier = Request(
            server.ORIGIN + f'/api/inventory/distribution?sku={sku}',
            headers={'Origin': server.ORIGIN, 'X-CSRF-Token': server.TOKEN, 'X-Role': 'cashier'}
        )
        with self.assertRaises(HTTPError) as ctx:
            urlopen(req_dist_cashier)
        self.assertEqual(ctx.exception.code, 403)

        # 3. Overdraft beyond available: 8 units requested, only 7 available -> 409 Conflict
        with self.assertRaises(HTTPError) as ctx:
            post_transfer({"sku": sku, "from_location_id": "location-main", "to_location_id": loc_sec, "quantity": 8}, role='inventory')
        self.assertEqual(ctx.exception.code, 409)

        # 4. Bad request: same location -> 400 Bad Request
        with self.assertRaises(HTTPError) as ctx:
            post_transfer({"sku": sku, "from_location_id": "location-main", "to_location_id": "location-main", "quantity": 1}, role='owner')
        self.assertEqual(ctx.exception.code, 400)

        # 5. Bad request: non-positive quantity -> 400 Bad Request
        with self.assertRaises(HTTPError) as ctx:
            post_transfer({"sku": sku, "from_location_id": "location-main", "to_location_id": loc_sec, "quantity": -2}, role='support')
        self.assertEqual(ctx.exception.code, 400)

        # 6. Not found: ghost SKU -> 404 Not Found
        with self.assertRaises(HTTPError) as ctx:
            post_transfer({"sku": "GHOST-SKU", "from_location_id": "location-main", "to_location_id": loc_sec, "quantity": 1}, role='owner')
        self.assertEqual(ctx.exception.code, 404)

        # 7. Conflict: inactive destination -> 409 Conflict
        with self.assertRaises(HTTPError) as ctx:
            post_transfer({"sku": sku, "from_location_id": "location-main", "to_location_id": loc_inact, "quantity": 1}, role='owner')
        self.assertEqual(ctx.exception.code, 409)

        # 8. Success with inventory role: transfer 4 units
        resp = post_transfer({"sku": sku, "from_location_id": "location-main", "to_location_id": loc_sec, "quantity": 4}, role='inventory')
        data = json.loads(resp.read().decode('utf-8'))
        self.assertTrue(data['ok'])
        self.assertEqual(data['origin_stock']['on_hand'], 6)
        self.assertEqual(data['origin_stock']['reserved'], 3)
        self.assertEqual(data['destination_stock']['on_hand'], 4)
        self.assertRegex(data['transfer']['transfer_code'], r"^TR-\d{8}-[A-Z0-9]{6}$")

        # 9. Success with support role: transfer 2 units from loc_sec back to location-main
        resp_sup = post_transfer({"sku": sku, "from_location_id": loc_sec, "to_location_id": "location-main", "quantity": 2}, role='support')
        data_sup = json.loads(resp_sup.read().decode('utf-8'))
        self.assertTrue(data_sup['ok'])
        self.assertEqual(data_sup['origin_stock']['on_hand'], 2)
        self.assertEqual(data_sup['destination_stock']['on_hand'], 8)

        # 10. GET Distribution: verify live distribution contract
        req_dist = Request(
            server.ORIGIN + f'/api/inventory/distribution?sku={sku}',
            headers={'Origin': server.ORIGIN, 'X-CSRF-Token': server.TOKEN, 'X-Role': 'inventory'}
        )
        dist_data = json.loads(urlopen(req_dist).read().decode('utf-8'))
        self.assertTrue(dist_data['ok'])
        self.assertEqual(dist_data['total_on_hand'], 10)
        self.assertEqual(dist_data['distribution'][0]['location_id'], 'location-main')
        self.assertEqual(dist_data['distribution'][0]['on_hand'], 8)
        self.assertEqual(dist_data['distribution'][0]['reserved'], 3)
        self.assertEqual(dist_data['distribution'][0]['available'], 5)


if __name__ == "__main__":
    unittest.main()
