"""
Milestone 3 Adversarial Challenger Test Suite (Python HTTP Boundaries & Injection)
Empirical verification of Requirement R3: Fast Inter-Branch Stock Transfers and Live Branch Distribution
Challenger: teamwork_challenger_m3_2
"""
import json
import sqlite3
import sys
import tempfile
import threading
import unittest
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen

REPO_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(REPO_ROOT))
sys.path.insert(0, str(REPO_ROOT / 'reference'))

from store import Store, AppError, BadRequestError, ForbiddenError, NotFoundError, ConflictError
import server


class ChallengerM3HttpAndBoundaryTests(unittest.TestCase):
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

        # Seed data in server DB
        db = Store(server.VAR / 'xiliana.sqlite')
        try:
            db.create_product({
                "name": "Vestido HTTP RBAC",
                "sku": "SKU-HTTP-RBAC",
                "category": "Gala",
                "price_cents": 12000,
            })
            db.db.execute(
                "INSERT OR IGNORE INTO locations(id,name,address,active,is_default,created_at,updated_at) "
                "VALUES('loc-http-2','Sede HTTP 2','Av. H2',1,0,100,100)"
            )
            db.db.execute(
                "INSERT OR IGNORE INTO locations(id,name,address,active,is_default,created_at,updated_at) "
                "VALUES('loc-http-3','Sede HTTP 3','Av. H3',1,0,100,100)"
            )
            db.db.execute("UPDATE items SET on_hand = 30, reserved = 5 WHERE sku = 'SKU-HTTP-RBAC'")
            db.db.execute(
                "INSERT INTO stock_levels(sku,location_id,on_hand,updated_at) "
                "VALUES('SKU-HTTP-RBAC','location-main',20,100) "
                "ON CONFLICT(sku,location_id) DO UPDATE SET on_hand = 20"
            )
            db.db.execute(
                "INSERT INTO stock_levels(sku,location_id,on_hand,updated_at) "
                "VALUES('SKU-HTTP-RBAC','loc-http-2',10,100) "
                "ON CONFLICT(sku,location_id) DO UPDATE SET on_hand = 10"
            )
        finally:
            db.close()

    @classmethod
    def tearDownClass(cls):
        cls.http.shutdown()
        cls.http.server_close()
        server.VAR = cls.oldvar
        cls.tmp.cleanup()

    # ------------------------------------------------------------------
    # 1. RBAC Boundaries via HTTP Server (cashier vs inventory/support/owner)
    # ------------------------------------------------------------------
    def test_http_rbac_cashier_strictly_forbidden(self):
        """Cashier role must be rejected with HTTP 403 on both distribution and transfer."""
        # 1. Cashier attempts GET /api/inventory/distribution
        req_dist_cashier = Request(
            server.ORIGIN + '/api/inventory/distribution?sku=SKU-HTTP-RBAC',
            headers={'X-Role': 'cashier'}
        )
        with self.assertRaises(HTTPError) as cm:
            urlopen(req_dist_cashier)
        self.assertEqual(403, cm.exception.code)

        # 2. Cashier attempts POST /api/inventory/transfer
        req_trans_cashier = Request(
            server.ORIGIN + '/api/inventory/transfer',
            data=json.dumps({
                "sku": "SKU-HTTP-RBAC",
                "from_location_id": "location-main",
                "to_location_id": "loc-http-2",
                "quantity": 1
            }).encode(),
            headers={
                'Origin': server.ORIGIN,
                'X-CSRF-Token': server.TOKEN,
                'Content-Type': 'application/json',
                'X-Role': 'cashier'
            }
        )
        with self.assertRaises(HTTPError) as cm:
            urlopen(req_trans_cashier)
        self.assertEqual(403, cm.exception.code)

    def test_http_rbac_inventory_support_owner_allowed(self):
        """Roles inventory, support, and owner must succeed with HTTP 200."""
        for role in ['inventory', 'support', 'owner']:
            # Distribution GET
            req_dist = Request(
                server.ORIGIN + '/api/inventory/distribution?sku=SKU-HTTP-RBAC',
                headers={'X-Role': role}
            )
            resp_dist = json.load(urlopen(req_dist))
            self.assertTrue(resp_dist["ok"])
            self.assertEqual("SKU-HTTP-RBAC", resp_dist["sku"])

        # Inventory POST transfer
        req_trans_inv = Request(
            server.ORIGIN + '/api/inventory/transfer',
            data=json.dumps({
                "sku": "SKU-HTTP-RBAC",
                "from_location_id": "location-main",
                "to_location_id": "loc-http-2",
                "quantity": 2,
                "note": "Transfer by inventory role"
            }).encode(),
            headers={
                'Origin': server.ORIGIN,
                'X-CSRF-Token': server.TOKEN,
                'Content-Type': 'application/json',
                'X-Role': 'inventory'
            }
        )
        resp_trans = json.load(urlopen(req_trans_inv))
        self.assertTrue(resp_trans["ok"])

    # ------------------------------------------------------------------
    # 2. Extreme Transfer Quantities via HTTP (0, -1, float, string, 10**18)
    # ------------------------------------------------------------------
    def test_http_boundary_transfer_quantities(self):
        """Boundary inputs over HTTP must be properly rejected with 400 or 409."""
        def send_transfer(quantity):
            req = Request(
                server.ORIGIN + '/api/inventory/transfer',
                data=json.dumps({
                    "sku": "SKU-HTTP-RBAC",
                    "from_location_id": "location-main",
                    "to_location_id": "loc-http-2",
                    "quantity": quantity
                }).encode(),
                headers={
                    'Origin': server.ORIGIN,
                    'X-CSRF-Token': server.TOKEN,
                    'Content-Type': 'application/json',
                    'X-Role': 'owner'
                }
            )
            return urlopen(req)

        # Zero quantity -> 400
        with self.assertRaises(HTTPError) as cm:
            send_transfer(0)
        self.assertEqual(400, cm.exception.code)

        # Negative quantity -> 400
        with self.assertRaises(HTTPError) as cm:
            send_transfer(-1)
        self.assertEqual(400, cm.exception.code)

        # Float quantity -> 400
        with self.assertRaises(HTTPError) as cm:
            send_transfer(1.5)
        self.assertEqual(400, cm.exception.code)

        # String quantity -> 400
        with self.assertRaises(HTTPError) as cm:
            send_transfer("5")
        self.assertEqual(400, cm.exception.code)

        # String alphabetic -> 400
        with self.assertRaises(HTTPError) as cm:
            send_transfer("NaN")
        self.assertEqual(400, cm.exception.code)

        # Massive quantity (10**18) -> 409 Conflict (insufficient stock)
        with self.assertRaises(HTTPError) as cm:
            send_transfer(10**18)
        self.assertEqual(409, cm.exception.code)

    # ------------------------------------------------------------------
    # 3. SQL & XSS Injection Resistance in Note via HTTP
    # ------------------------------------------------------------------
    def test_http_sql_and_xss_injection_in_note(self):
        """SQL and XSS injection attempts in note must be safely persisted and truncated."""
        # 1. SQL injection attempt: table drop command
        sql_payload = "'; DROP TABLE stock_transfers; --"
        req_sql = Request(
            server.ORIGIN + '/api/inventory/transfer',
            data=json.dumps({
                "sku": "SKU-HTTP-RBAC",
                "from_location_id": "location-main",
                "to_location_id": "loc-http-3",
                "quantity": 1,
                "note": sql_payload
            }).encode(),
            headers={
                'Origin': server.ORIGIN,
                'X-CSRF-Token': server.TOKEN,
                'Content-Type': 'application/json',
                'X-Role': 'owner'
            }
        )
        resp_sql = json.load(urlopen(req_sql))
        self.assertTrue(resp_sql["ok"])
        self.assertEqual(sql_payload, resp_sql["transfer"]["note"])

        # 2. XSS payload
        xss_payload = "<script>alert('HTTP-XSS')</script>"
        req_xss = Request(
            server.ORIGIN + '/api/inventory/transfer',
            data=json.dumps({
                "sku": "SKU-HTTP-RBAC",
                "from_location_id": "location-main",
                "to_location_id": "loc-http-3",
                "quantity": 1,
                "note": xss_payload
            }).encode(),
            headers={
                'Origin': server.ORIGIN,
                'X-CSRF-Token': server.TOKEN,
                'Content-Type': 'application/json',
                'X-Role': 'owner'
            }
        )
        resp_xss = json.load(urlopen(req_xss))
        self.assertTrue(resp_xss["ok"])
        self.assertEqual(xss_payload, resp_xss["transfer"]["note"])

        # 3. 500 characters long string must be truncated to 240
        long_payload = "W" * 500
        req_long = Request(
            server.ORIGIN + '/api/inventory/transfer',
            data=json.dumps({
                "sku": "SKU-HTTP-RBAC",
                "from_location_id": "location-main",
                "to_location_id": "loc-http-3",
                "quantity": 1,
                "note": long_payload
            }).encode(),
            headers={
                'Origin': server.ORIGIN,
                'X-CSRF-Token': server.TOKEN,
                'Content-Type': 'application/json',
                'X-Role': 'owner'
            }
        )
        resp_long = json.load(urlopen(req_long))
        self.assertTrue(resp_long["ok"])
        self.assertEqual(240, len(resp_long["transfer"]["note"]))

    # ------------------------------------------------------------------
    # 4. Live Distribution Endpoint Accuracy & Reservation Reflection
    # ------------------------------------------------------------------
    def test_http_distribution_endpoint_accuracy(self):
        """Distribution endpoint must return accurate total_on_hand and reservation tracking."""
        req_dist = Request(
            server.ORIGIN + '/api/inventory/distribution?sku=SKU-HTTP-RBAC',
            headers={'X-Role': 'owner'}
        )
        resp = json.load(urlopen(req_dist))
        self.assertTrue(resp["ok"])
        self.assertEqual(30, resp["total_on_hand"])

        # Sum of branches must equal total_on_hand
        sum_branches = sum(d["on_hand"] for d in resp["distribution"] if d["on_hand"] is not None)
        self.assertEqual(30, sum_branches)

        # Default branch must have 5 reserved
        main = next(d for d in resp["distribution"] if d["location_id"] == "location-main")
        self.assertEqual(1, main["is_default"])
        self.assertEqual(5, main["reserved"])
        self.assertEqual(main["on_hand"] - 5, main["available"])

        # Secondary branches must have 0 reserved
        for d in resp["distribution"]:
            if d["is_default"] == 0:
                self.assertEqual(0, d["reserved"])


if __name__ == '__main__':
    unittest.main()
