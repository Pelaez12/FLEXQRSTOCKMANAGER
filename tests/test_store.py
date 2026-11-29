"""Pruebas de integración con SQLite temporal; no alteran las bases del negocio."""
import base64,json,sqlite3,sys,tempfile,threading,unittest
from pathlib import Path
from urllib.request import Request,urlopen
from urllib.error import HTTPError
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from store import Store, AppError, BadRequestError, ForbiddenError, NotFoundError, ConflictError
import server

class StoreTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory();self.path=Path(self.tmp.name)/'test.sqlite'
        self.s=Store(self.path);self.p=self.s.products()[0]
    def tearDown(self):self.s.close();self.tmp.cleanup()
    def count(self,n=3):
        self.p=next(p for p in self.s.products() if p['sku']==self.p['sku'])
        self.s.count(dict(sku=self.p['sku'],version=self.p['version'],quantity=n,note='Prueba'))
    def sale(self,key='TEST-ORDER-001',method='cash'):
        return dict(request_id=key,items=[dict(sku=self.p['sku'],quantity=1)],method=method,customer='Cliente prueba',received_cents=self.p['price_cents']+1000,payment_reference='EXTERNAL-123')
    def test_real_stock_unknown_and_codes_unique(self):
        products=self.s.products();self.assertEqual(236,len(products));self.assertEqual(236,len({p['sku'] for p in products}))
        self.assertTrue(all(p['on_hand'] is None for p in products));self.assertEqual(0,len(self.s.sales()))
    def test_count_persisted_and_stale_version_rejected(self):
        self.count(4)
        with self.assertRaisesRegex(ValueError,'cambió'):self.s.count(dict(sku=self.p['sku'],quantity=2,version=self.p['version'],note='Viejo'))
        self.s.close();self.s=Store(self.path);self.assertEqual(4,self.s.products()[0]['on_hand'])
        self.assertEqual(1,self.s.db.execute('SELECT COUNT(*) FROM inventory_audit').fetchone()[0])
    def test_no_sale_without_physical_count(self):
        self.s.cash_action(dict(action='open',amount_cents=0))
        with self.assertRaisesRegex(ValueError,'Stock sin contar'):self.s.sale(self.sale())
        self.assertEqual(0,self.s.db.execute('SELECT COUNT(*) FROM orders').fetchone()[0])
    def test_cash_sale_idempotent_stock_income_and_change(self):
        self.count();self.s.cash_action(dict(action='open',amount_cents=5000))
        payload=self.sale();first=self.s.sale(payload);second=self.s.sale(payload)
        self.assertEqual(first['id'],second['id']);self.assertEqual(1000,first['change_cents'])
        self.assertEqual(2,self.s.products()[0]['on_hand']);self.assertEqual(1,len(self.s.sales()))
        self.assertEqual(5000+self.p['price_cents'],self.s.session()['expected_cents'])
    def test_reused_id_with_changed_payment_is_rejected(self):
        self.count();self.s.cash_action(dict(action='open',amount_cents=0));payload=self.sale();self.s.sale(payload)
        payload['received_cents']+=100
        with self.assertRaisesRegex(ValueError,'otra operación'):self.s.sale(payload)
    def test_cash_requires_open_session(self):
        self.count()
        with self.assertRaisesRegex(ValueError,'Abre la caja'):self.s.sale(self.sale())
        self.assertEqual(3,self.s.products()[0]['on_hand'])
    def test_digital_payment_does_not_inflate_cash(self):
        self.count();self.s.cash_action(dict(action='open',amount_cents=5000));self.s.sale(self.sale(method='transfer'))
        self.assertEqual(5000,self.s.session()['expected_cents']);self.assertEqual(2,self.s.products()[0]['on_hand'])
    def test_duplicate_external_reference_rolls_back_sale(self):
        self.count();self.s.sale(self.sale(method='transfer'))
        with self.assertRaises(sqlite3.IntegrityError):self.s.sale(self.sale(key='TEST-ORDER-002',method='transfer'))
        self.assertEqual(2,self.s.products()[0]['on_hand']);self.assertEqual(1,len(self.s.sales()))
        self.assertEqual(0,self.s.products()[0]['reserved'])
    def test_failure_after_stock_change_rolls_back_everything(self):
        self.count();self.s.cash_action(dict(action='open',amount_cents=0))
        self.s.db.execute("CREATE TRIGGER fail_meta BEFORE INSERT ON sale_meta BEGIN SELECT RAISE(ABORT,'simulated failure'); END")
        with self.assertRaises(sqlite3.IntegrityError):self.s.sale(self.sale())
        self.assertEqual(3,self.s.products()[0]['on_hand']);self.assertEqual(0,self.s.products()[0]['reserved'])
        for table in ['orders','payments','stock_movements','financial_entries']:self.assertEqual(0,self.s.db.execute('SELECT COUNT(*) FROM '+table).fetchone()[0])
    def test_two_connections_cannot_sell_last_unit_twice(self):
        self.count(1);self.s.sale(self.sale(method='transfer'));other=Store(self.path)
        try:
            payload=self.sale('TEST-ORDER-002','transfer');payload['payment_reference']='EXTERNAL-456'
            with self.assertRaisesRegex(ValueError,'Stock insuficiente'):other.sale(payload)
            self.assertEqual(0,other.products()[0]['on_hand'])
        finally:other.close()
    def test_cash_reconciliation(self):
        self.s.cash_action(dict(action='open',amount_cents=5000))
        self.s.cash_action(dict(action='movement',direction='out',amount_cents=1200,note='Compra de bolsas'))
        close_res=self.s.cash_action(dict(action='close',amount_cents=3700));h=self.s.cash_data()['history'][0]
        self.assertEqual(3800,h['expected_cents']);self.assertEqual(-100,h['counted_cents']-h['expected_cents'])
        self.assertEqual(-100,close_res['difference_cents'])
        rep=self.s.cash_report(h['id'])
        self.assertEqual(3800,rep['expected_cents'])
        self.assertEqual(3700,rep['counted_cents'])
        self.assertEqual(-100,rep['difference_cents'])
        self.assertEqual(-1200,rep['net_movements_cents'])
        self.assertIsNone(self.s.session())
    def test_demo_separate_database(self):
        demo=Store(Path(self.tmp.name)/'demo.sqlite',True)
        try:self.assertGreater(len(demo.sales()),0);self.assertEqual(0,len(self.s.sales()));self.assertIsNone(self.s.products()[0]['on_hand'])
        finally:demo.close()
    def test_archive_restore_preserves_stock_code_and_history(self):
        self.count(4);p=self.s.products()[0]
        self.s.archive(dict(sku=p['sku'],archived=True,version=p['version']))
        archived=self.s.products()[0];self.assertIsNotNone(archived['archived_at']);self.assertEqual(4,archived['on_hand'])
        with self.assertRaisesRegex(ValueError,'archivado'):self.s.sale(self.sale(method='transfer'))
        self.s.archive(dict(sku=p['sku'],archived=False,version=archived['version']))
        restored=self.s.products()[0];self.assertIsNone(restored['archived_at']);self.assertEqual(p['sku'],restored['sku']);self.assertEqual(4,restored['on_hand'])
    def test_archive_with_reservation_is_blocked(self):
        self.count(2);self.s.ledger.reserve('RESERVED-ORDER',[(self.p['sku'],1)],now=0)
        p=self.s.products()[0]
        with self.assertRaisesRegex(ValueError,'reservas activas'):self.s.archive(dict(sku=p['sku'],archived=True,version=p['version']))
        self.assertIsNone(self.s.products()[0]['archived_at'])
    def photo_payload(self):
        return dict(data='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl6c6sAAAAASUVORK5CYII=')
    def test_new_product_photos_persist_in_gallery(self):
        folder=Path(self.tmp.name)/'uploads'
        result=self.s.create_product(dict(name='Prueba con fotos',sku='PHOTO-001',category='Gala',price_cents=10000,quantity=2,images=[self.photo_payload(),self.photo_payload()]),folder)
        self.assertEqual(2,len(list(folder.iterdir())));self.assertEqual(2,len(self.s.images(result['sku'])))
        self.s.close();self.s=Store(self.path)
        p=next(p for p in self.s.products() if p['sku']=='PHOTO-001');self.assertTrue(p['image'].startswith('uploads/real/'));self.assertEqual(2,len(self.s.images(p['sku'])))
    def test_svg_upload_rejected_without_product_or_file(self):
        folder=Path(self.tmp.name)/'uploads'
        payload=dict(name='Invalid',sku='INVALID-001',category='Gala',price_cents=10000,images=[dict(data=base64.b64encode(b'<svg onload="alert(1)"></svg>').decode())])
        with self.assertRaisesRegex(ValueError,'PNG, JPG o WebP'):self.s.create_product(payload,folder)
        self.assertFalse(folder.exists());self.assertEqual(236,len(self.s.products()))
    def test_duplicate_sku_cleans_new_upload(self):
        folder=Path(self.tmp.name)/'uploads'
        with self.assertRaises(sqlite3.IntegrityError):self.s.create_product(dict(name='Duplicate',sku=self.p['sku'],category='Gala',price_cents=10000,images=[self.photo_payload()]),folder)
        self.assertEqual([],list(folder.iterdir()));self.assertEqual(236,len(self.s.products()))
    def test_too_many_photos_rejected(self):
        with self.assertRaisesRegex(ValueError,'hasta 3'):self.s.create_product(dict(name='Too many',category='Gala',price_cents=10000,images=[self.photo_payload()]*4),Path(self.tmp.name)/'uploads')
    def test_create_product_with_unified_fields_and_locations(self):
        folder = Path(self.tmp.name) / 'uploads'
        supp = self.s.save_supplier(dict(name='Importaciones Lima', phone='999888777'))
        prod = self.s.create_product(dict(
            name='Vestido Sirena Dorado',
            sku='SIRENA-001',
            category='Gala',
            price_cents=120000,
            cost_cents=60000,
            supplier_id=supp['id'],
            note='Vestido de pedrería y corte sirena para noche.',
            location_id='location-main',
            quantity=5,
            images=[self.photo_payload()]
        ), folder)
        self.assertEqual('SIRENA-001', prod['sku'])
        p = next(x for x in self.s.products() if x['sku'] == 'SIRENA-001')
        self.assertEqual(60000, p['cost_cents'])
        self.assertEqual('Vestido de pedrería y corte sirena para noche.', p['note'])
        self.assertEqual(supp['id'], p['supplier_id'])
        self.assertEqual('Importaciones Lima', p['supplier_name'])
        self.assertEqual(5, p['on_hand'])
        levels = self.s.inventory_levels('location-main')
        lev = next(l for l in levels if l['sku'] == 'SIRENA-001')
        self.assertEqual(5, lev['on_hand'])
    def test_update_product_all_fields_and_photos(self):
        folder = Path(self.tmp.name) / 'uploads'
        self.s.create_product(dict(
            name='Vestido Corto Brillo',
            sku='CORTO-001',
            category='Cortos con brillo',
            price_cents=80000,
            cost_cents=40000,
            note='Brillo sutil',
            quantity=3,
            images=[self.photo_payload()]
        ), folder)
        p = next(x for x in self.s.products() if x['sku'] == 'CORTO-001')
        orig_version = p['version']
        upd = self.s.update_product(dict(
            sku='CORTO-001',
            version=orig_version,
            name='Vestido Corto Brillo Noche',
            category='Cortos',
            price_cents=85000,
            cost_cents=42000,
            note='Descripción actualizada',
            quantity=6
        ), folder)
        p2 = next(x for x in self.s.products() if x['sku'] == 'CORTO-001')
        self.assertEqual('Vestido Corto Brillo Noche', p2['name'])
        self.assertEqual('Cortos', p2['category'])
        self.assertEqual(85000, p2['price_cents'])
        self.assertEqual(42000, p2['cost_cents'])
        self.assertEqual('Descripción actualizada', p2['note'])
        self.assertEqual(6, p2['on_hand'])
        self.assertGreater(p2['version'], orig_version)
    def test_remove_product_photo(self):
        folder = Path(self.tmp.name) / 'uploads'
        self.s.create_product(dict(
            name='Vestido con dos fotos',
            sku='FOTOS-002',
            category='Largos',
            price_cents=50000,
            images=[self.photo_payload(), self.photo_payload()]
        ), folder)
        self.assertEqual(2, len(self.s.images('FOTOS-002')))
        self.s.remove_product_photo(dict(sku='FOTOS-002', position=0))
        self.assertEqual(1, len(self.s.images('FOTOS-002')))

    def test_save_barcodes_universal_and_branch_specific(self):
        self.s.create_product(dict(name='Prenda Multi-Barcode', sku='MBC-001', category='Gala', price_cents=20000))
        self.s.db.execute("INSERT INTO locations(id,name,address,active,is_default,created_at,updated_at) VALUES('loc-sur','Sede Sur','Av. Sur',1,0,100,100)")
        res = self.s.save_barcodes('MBC-001', [
            dict(barcode='7751234567890', label='Universal EAN', location_id=None),
            dict(barcode='SUR-TAG-01', label='Etiqueta Sur', location_id='loc-sur')
        ])
        self.assertEqual(2, res['count'])
        prod = [p for p in self.s.products() if p['sku'] == 'MBC-001'][0]
        self.assertEqual(2, len(prod['barcodes']))
        self.assertEqual('7751234567890', prod['barcodes'][0]['barcode'])
        self.assertIsNone(prod['barcodes'][0]['location_id'])
        self.assertEqual('SUR-TAG-01', prod['barcodes'][1]['barcode'])
        self.assertEqual('loc-sur', prod['barcodes'][1]['location_id'])

    def test_universal_barcode_uniqueness_enforced(self):
        self.s.create_product(dict(name='Prod 1', sku='UNI-P1', category='Gala', price_cents=10000))
        self.s.create_product(dict(name='Prod 2', sku='UNI-P2', category='Gala', price_cents=10000))
        self.s.save_barcodes('UNI-P1', [dict(barcode='UNI-CODE-1', location_id=None)])
        with self.assertRaises(ValueError) as cm:
            self.s.save_barcodes('UNI-P2', [dict(barcode='UNI-CODE-1', location_id=None)])
        self.assertIn('ya está registrado', str(cm.exception))

    def test_branch_specific_barcode_coexistence(self):
        self.s.create_product(dict(name='Prod 1', sku='BR-P1', category='Gala', price_cents=10000))
        self.s.create_product(dict(name='Prod 2', sku='BR-P2', category='Gala', price_cents=10000))
        self.s.db.execute("INSERT INTO locations(id,name,address,active,is_default,created_at,updated_at) VALUES('loc-norte','Sede Norte','Av. Norte',1,0,100,100)")
        self.s.db.execute("INSERT INTO locations(id,name,address,active,is_default,created_at,updated_at) VALUES('loc-este','Sede Este','Av. Este',1,0,100,100)")
        
        self.s.save_barcodes('BR-P1', [dict(barcode='SHARED-01', location_id='loc-norte')])
        self.s.save_barcodes('BR-P2', [dict(barcode='SHARED-01', location_id='loc-este')])

        with self.assertRaises(ValueError) as cm:
            self.s.save_barcodes('BR-P2', [dict(barcode='SHARED-01', location_id='loc-norte')])
        self.assertIn('ya está asignado', str(cm.exception))

    def test_create_and_update_product_with_barcodes(self):
        res = self.s.create_product(dict(
            name='Prod Barcode Create',
            sku='BC-CRUD-1',
            category='Gala',
            price_cents=15000,
            barcodes=[dict(barcode='CR-001', label='Tag Inicial', location_id=None)]
        ))
        p = [x for x in self.s.products() if x['sku'] == 'BC-CRUD-1'][0]
        self.assertEqual(1, len(p['barcodes']))
        self.assertEqual('CR-001', p['barcodes'][0]['barcode'])

        self.s.update_product_details(dict(
            sku='BC-CRUD-1',
            barcodes=[dict(barcode='CR-UPD-002', label='Tag Actualizado', location_id=None)]
        ))
        p = [x for x in self.s.products() if x['sku'] == 'BC-CRUD-1'][0]
        self.assertEqual(1, len(p['barcodes']))
        self.assertEqual('CR-UPD-002', p['barcodes'][0]['barcode'])

    def test_transfer_stock_success_atomic(self):
        # Create secondary location
        self.s.db.execute("INSERT INTO locations(id,name,address,active,is_default,created_at,updated_at) VALUES('loc-sec','Sede Secundaria','Av. Sec',1,0,100,100)")
        # Product with 10 on_hand in location-main, 2 reserved
        self.s.create_product(dict(name='Prenda Transferible', sku='TR-PROD-01', category='Gala', price_cents=10000))
        self.s.db.execute("UPDATE items SET on_hand=10, reserved=2 WHERE sku='TR-PROD-01'")
        self.s.db.execute("INSERT INTO stock_levels(sku,location_id,on_hand,updated_at) VALUES('TR-PROD-01','location-main',10,100) ON CONFLICT(sku,location_id) DO UPDATE SET on_hand=excluded.on_hand")
        v_before = self.s.db.execute("SELECT version FROM products WHERE sku='TR-PROD-01'").fetchone()['version']

        # Transfer 4 units from location-main to loc-sec
        res = self.s.transfer_stock(dict(
            sku='TR-PROD-01',
            from_location_id='location-main',
            to_location_id='loc-sec',
            quantity=4,
            note='Abastecimiento de tienda',
            created_by='operador1'
        ))

        self.assertTrue(res['ok'])
        self.assertRegex(res['transfer']['transfer_code'], r'^TR-\d{8}-[A-Z0-9]{6}$')
        self.assertEqual(6, res['origin_stock']['on_hand'])
        self.assertEqual(2, res['origin_stock']['reserved'])
        self.assertEqual(4, res['destination_stock']['on_hand'])
        self.assertEqual(0, res['destination_stock']['reserved'])

        # Check database invariants
        origin_level = self.s.db.execute("SELECT on_hand FROM stock_levels WHERE sku='TR-PROD-01' AND location_id='location-main'").fetchone()
        self.assertEqual(6, origin_level['on_hand'])
        dest_level = self.s.db.execute("SELECT on_hand FROM stock_levels WHERE sku='TR-PROD-01' AND location_id='loc-sec'").fetchone()
        self.assertEqual(4, dest_level['on_hand'])

        item = self.s.db.execute("SELECT on_hand FROM items WHERE sku='TR-PROD-01'").fetchone()
        self.assertEqual(10, item['on_hand'], "Global on_hand total must remain unchanged (10)")

        v_after = self.s.db.execute("SELECT version FROM products WHERE sku='TR-PROD-01'").fetchone()['version']
        self.assertGreater(v_after, v_before)

        transfers = self.s.db.execute("SELECT * FROM stock_transfers WHERE sku='TR-PROD-01'").fetchall()
        self.assertEqual(1, len(transfers))
        self.assertEqual('TR-PROD-01', transfers[0]['sku'])
        self.assertEqual(4, transfers[0]['quantity'])
        self.assertEqual('operador1', transfers[0]['created_by'])

        audit = self.s.db.execute("SELECT * FROM inventory_audit WHERE sku='TR-PROD-01'").fetchall()
        self.assertEqual(1, len(audit))
        self.assertIn('Traslado', audit[0]['note'])

    def test_transfer_stock_validation_errors(self):
        # Missing SKU
        with self.assertRaises(BadRequestError):
            self.s.transfer_stock(dict(from_location_id='loc-a', to_location_id='loc-b', quantity=1))
        # Missing from_location
        with self.assertRaises(BadRequestError):
            self.s.transfer_stock(dict(sku='SKU1', to_location_id='loc-b', quantity=1))
        # Same location
        with self.assertRaises(BadRequestError):
            self.s.transfer_stock(dict(sku='SKU1', from_location_id='loc-a', to_location_id='loc-a', quantity=1))
        # Non-positive quantity
        with self.assertRaises(BadRequestError):
            self.s.transfer_stock(dict(sku='SKU1', from_location_id='loc-a', to_location_id='loc-b', quantity=0))
        with self.assertRaises(BadRequestError):
            self.s.transfer_stock(dict(sku='SKU1', from_location_id='loc-a', to_location_id='loc-b', quantity=-2))
        # Non-integer quantity
        with self.assertRaises(BadRequestError):
            self.s.transfer_stock(dict(sku='SKU1', from_location_id='loc-a', to_location_id='loc-b', quantity=1.5))

    def test_transfer_stock_not_found_errors(self):
        self.s.db.execute("INSERT INTO locations(id,name,address,active,is_default,created_at,updated_at) VALUES('loc-e1','Sede 1','Av. 1',1,0,100,100)")
        self.s.db.execute("INSERT INTO locations(id,name,address,active,is_default,created_at,updated_at) VALUES('loc-e2','Sede 2','Av. 2',1,0,100,100)")
        self.s.create_product(dict(name='Prod Exists', sku='EXISTS-01', category='Gala', price_cents=5000))

        # Unknown SKU
        with self.assertRaises(NotFoundError):
            self.s.transfer_stock(dict(sku='UNKNOWN-SKU', from_location_id='loc-e1', to_location_id='loc-e2', quantity=1))
        # Unknown origin
        with self.assertRaises(NotFoundError):
            self.s.transfer_stock(dict(sku='EXISTS-01', from_location_id='loc-ghost', to_location_id='loc-e2', quantity=1))
        # Unknown dest
        with self.assertRaises(NotFoundError):
            self.s.transfer_stock(dict(sku='EXISTS-01', from_location_id='loc-e1', to_location_id='loc-ghost', quantity=1))

    def test_transfer_stock_conflict_errors(self):
        self.s.db.execute("INSERT INTO locations(id,name,address,active,is_default,created_at,updated_at) VALUES('loc-inact','Sede Inactiva','Av. X',0,0,100,100)")
        self.s.db.execute("INSERT INTO locations(id,name,address,active,is_default,created_at,updated_at) VALUES('loc-act','Sede Activa','Av. Y',1,0,100,100)")
        self.s.create_product(dict(name='Prod Conf', sku='CONF-01', category='Gala', price_cents=5000))
        self.s.db.execute("UPDATE items SET on_hand=8, reserved=3 WHERE sku='CONF-01'")
        self.s.db.execute("INSERT INTO stock_levels(sku,location_id,on_hand,updated_at) VALUES('CONF-01','location-main',8,100) ON CONFLICT(sku,location_id) DO UPDATE SET on_hand=excluded.on_hand")

        # Inactive destination
        with self.assertRaises(ConflictError):
            self.s.transfer_stock(dict(sku='CONF-01', from_location_id='location-main', to_location_id='loc-inact', quantity=1))

        # Archived product
        self.s.db.execute("UPDATE products SET archived_at=100 WHERE sku='CONF-01'")
        with self.assertRaises(ConflictError):
            self.s.transfer_stock(dict(sku='CONF-01', from_location_id='location-main', to_location_id='loc-act', quantity=1))
        self.s.db.execute("UPDATE products SET archived_at=NULL WHERE sku='CONF-01'")

        # Origin stock uncounted
        self.s.create_product(dict(name='Prod Uncounted', sku='UNCOUNT-01', category='Gala', price_cents=5000))
        with self.assertRaises(ConflictError):
            self.s.transfer_stock(dict(sku='UNCOUNT-01', from_location_id='location-main', to_location_id='loc-act', quantity=1))

        # Overdraft: on_hand=8, reserved=3 -> available=5. Requesting 6 must fail with 409
        with self.assertRaises(ConflictError):
            self.s.transfer_stock(dict(sku='CONF-01', from_location_id='location-main', to_location_id='loc-act', quantity=6))

        # Requesting 10 (> on_hand 8) must fail with 409
        with self.assertRaises(ConflictError):
            self.s.transfer_stock(dict(sku='CONF-01', from_location_id='location-main', to_location_id='loc-act', quantity=10))

    def test_transfer_stock_atomic_rollback(self):
        self.s.db.execute("INSERT INTO locations(id,name,address,active,is_default,created_at,updated_at) VALUES('loc-rb','Sede Rollback','Av. R',1,0,100,100)")
        self.s.create_product(dict(name='Prod Rollback', sku='RB-01', category='Gala', price_cents=5000))
        self.s.db.execute("UPDATE items SET on_hand=5, reserved=0 WHERE sku='RB-01'")
        self.s.db.execute("INSERT INTO stock_levels(sku,location_id,on_hand,updated_at) VALUES('RB-01','location-main',5,100) ON CONFLICT(sku,location_id) DO UPDATE SET on_hand=excluded.on_hand")

        # Create trigger to fail on stock_transfers insertion
        self.s.db.execute("CREATE TRIGGER fail_transfers BEFORE INSERT ON stock_transfers BEGIN SELECT RAISE(ABORT,'simulated failure'); END")
        with self.assertRaises(sqlite3.IntegrityError):
            self.s.transfer_stock(dict(sku='RB-01', from_location_id='location-main', to_location_id='loc-rb', quantity=2))

        # Confirm rollback: origin stock remains 5, destination not created/modified
        origin = self.s.db.execute("SELECT on_hand FROM stock_levels WHERE sku='RB-01' AND location_id='location-main'").fetchone()
        self.assertEqual(5, origin['on_hand'])
        dest = self.s.db.execute("SELECT on_hand FROM stock_levels WHERE sku='RB-01' AND location_id='loc-rb'").fetchone()
        self.assertIsNone(dest)
        transfers = self.s.db.execute("SELECT COUNT(*) n FROM stock_transfers WHERE sku='RB-01'").fetchone()['n']
        self.assertEqual(0, transfers)

    def test_product_distribution(self):
        self.s.db.execute("INSERT INTO locations(id,name,address,active,is_default,created_at,updated_at) VALUES('loc-d1','Sede D1','Av. 1',1,0,100,100)")
        self.s.db.execute("INSERT INTO locations(id,name,address,active,is_default,created_at,updated_at) VALUES('loc-d2','Sede D2','Av. 2',1,0,100,100)")
        self.s.create_product(dict(name='Prod Dist', sku='DIST-P1', category='Gala', price_cents=5000))
        self.s.db.execute("UPDATE items SET on_hand=15, reserved=4 WHERE sku='DIST-P1'")
        self.s.db.execute("INSERT INTO stock_levels(sku,location_id,on_hand,updated_at) VALUES('DIST-P1','location-main',10,100) ON CONFLICT(sku,location_id) DO UPDATE SET on_hand=excluded.on_hand")
        self.s.db.execute("INSERT INTO stock_levels(sku,location_id,on_hand,updated_at) VALUES('DIST-P1','loc-d1',5,100)")

        res = self.s.product_distribution('DIST-P1')
        self.assertTrue(res['ok'])
        self.assertEqual('DIST-P1', res['sku'])
        self.assertEqual(15, res['total_on_hand'])

        main = next(d for d in res['distribution'] if d['location_id'] == 'location-main')
        self.assertEqual(10, main['on_hand'])
        self.assertEqual(4, main['reserved'])
        self.assertEqual(6, main['available'])
        self.assertEqual(1, main['is_default'])

        d1 = next(d for d in res['distribution'] if d['location_id'] == 'loc-d1')
        self.assertEqual(5, d1['on_hand'])
        self.assertEqual(0, d1['reserved'])
        self.assertEqual(5, d1['available'])

        d2 = next(d for d in res['distribution'] if d['location_id'] == 'loc-d2')
        self.assertIsNone(d2['on_hand'])
        self.assertIsNone(d2['available'])

        # Validation errors
        with self.assertRaises(BadRequestError):
            self.s.product_distribution('')
        with self.assertRaises(NotFoundError):
            self.s.product_distribution('NONEXISTENT-SKU')

class HTTPTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp=tempfile.TemporaryDirectory();cls.oldvar=server.VAR;server.VAR=Path(cls.tmp.name)
        cls.http=server.ThreadingHTTPServer(('127.0.0.1',0),server.Handler)
        server.PORT=cls.http.server_port;server.ORIGIN=f'http://127.0.0.1:{server.PORT}'
        cls.thread=threading.Thread(target=cls.http.serve_forever,daemon=True);cls.thread.start()
    @classmethod
    def tearDownClass(cls):cls.http.shutdown();cls.http.server_close();server.VAR=cls.oldvar;cls.tmp.cleanup()
    def test_csrf_rejected_without_side_effect(self):
        req=Request(server.ORIGIN+'/api/cash',data=json.dumps(dict(action='open',amount_cents=0)).encode(),headers={'Content-Type':'application/json','Origin':server.ORIGIN})
        with self.assertRaises(HTTPError) as cm:urlopen(req)
        self.assertEqual(403,cm.exception.code)
    def test_cross_origin_rejected_even_with_token(self):
        req=Request(server.ORIGIN+'/api/customers',data=b'{"name":"Test"}',headers={'Origin':'https://foreign.invalid','X-CSRF-Token':server.TOKEN})
        with self.assertRaises(HTTPError) as cm:urlopen(req)
        self.assertEqual(403,cm.exception.code)
    def test_real_api_has_no_synthetic_sales(self):
        self.assertEqual([],json.load(urlopen(server.ORIGIN+'/api/sales')))
        self.assertEqual(236,len(json.load(urlopen(server.ORIGIN+'/api/products'))))
    def test_css_and_javascript_have_correct_types(self):
        for path,mime in [('app.js','javascript'),('styles.css','text/css')]:
            self.assertIn(mime,urlopen(server.ORIGIN+'/'+path).headers['Content-Type'])
    def test_locations_and_suppliers_api(self):
        req_loc = Request(server.ORIGIN + '/api/locations')
        locs = json.load(urlopen(req_loc))
        self.assertTrue(any(l['id'] == 'location-main' for l in locs))

        req_supp_post = Request(server.ORIGIN + '/api/suppliers', data=json.dumps(dict(name='Proveedor Test S.A.C.', phone='912345678')).encode(), headers={'Origin': server.ORIGIN, 'X-CSRF-Token': server.TOKEN, 'Content-Type': 'application/json'})
        resp_post = json.load(urlopen(req_supp_post))
        self.assertEqual('Proveedor guardado', resp_post['message'])

        req_supp = Request(server.ORIGIN + '/api/suppliers')
        supps = json.load(urlopen(req_supp))
        self.assertTrue(any(s['name'] == 'Proveedor Test S.A.C.' for s in supps))

    def test_http_products_barcodes_api(self):
        req_get = Request(server.ORIGIN + '/api/products')
        products = json.load(urlopen(req_get))
        target_sku = products[0]['sku']

        req_post = Request(
            server.ORIGIN + '/api/products/barcodes',
            data=json.dumps(dict(
                sku=target_sku,
                barcodes=[dict(barcode='HTTP-EAN-001', label='EAN Web', location_id=None)]
            )).encode(),
            headers={'Origin': server.ORIGIN, 'X-CSRF-Token': server.TOKEN, 'Content-Type': 'application/json'}
        )
        resp = json.load(urlopen(req_post))
        self.assertEqual('Códigos de barra actualizados', resp['message'])

        products_after = json.load(urlopen(req_get))
        prod_after = [p for p in products_after if p['sku'] == target_sku][0]
        self.assertTrue(any(b['barcode'] == 'HTTP-EAN-001' for b in prod_after.get('barcodes', [])))

    def test_http_inventory_transfer_roles_and_status_codes(self):
        db = Store(server.VAR / 'xiliana.sqlite')
        try:
            db.db.execute("INSERT OR IGNORE INTO locations(id,name,address,active,is_default,created_at,updated_at) VALUES('loc-http-sec','Sede HTTP Sec','Av. H',1,0,100,100)")
            prods = db.products()
            test_sku = prods[0]['sku']
            db.db.execute("UPDATE items SET on_hand=20, reserved=2 WHERE sku=?", (test_sku,))
            db.db.execute("INSERT INTO stock_levels(sku,location_id,on_hand,updated_at) VALUES(?,'location-main',20,100) ON CONFLICT(sku,location_id) DO UPDATE SET on_hand=20", (test_sku,))
        finally:
            db.close()

        req_cashier = Request(
            server.ORIGIN + '/api/inventory/transfer',
            data=json.dumps(dict(sku=test_sku, from_location_id='location-main', to_location_id='loc-http-sec', quantity=2)).encode(),
            headers={'Origin': server.ORIGIN, 'X-CSRF-Token': server.TOKEN, 'Content-Type': 'application/json', 'X-Role': 'cashier'}
        )
        with self.assertRaises(HTTPError) as cm:
            urlopen(req_cashier)
        self.assertEqual(403, cm.exception.code)

        req_inv = Request(
            server.ORIGIN + '/api/inventory/transfer',
            data=json.dumps(dict(sku=test_sku, from_location_id='location-main', to_location_id='loc-http-sec', quantity=3)).encode(),
            headers={'Origin': server.ORIGIN, 'X-CSRF-Token': server.TOKEN, 'Content-Type': 'application/json', 'X-Role': 'inventory'}
        )
        resp_inv = json.load(urlopen(req_inv))
        self.assertTrue(resp_inv['ok'])
        self.assertEqual(17, resp_inv['origin_stock']['on_hand'])
        self.assertEqual(3, resp_inv['destination_stock']['on_hand'])

        req_sup = Request(
            server.ORIGIN + '/api/inventory/transfer',
            data=json.dumps(dict(sku=test_sku, from_location_id='loc-http-sec', to_location_id='location-main', quantity=1)).encode(),
            headers={'Origin': server.ORIGIN, 'X-CSRF-Token': server.TOKEN, 'Content-Type': 'application/json', 'X-Role': 'support'}
        )
        resp_sup = json.load(urlopen(req_sup))
        self.assertTrue(resp_sup['ok'])

        req_bad = Request(
            server.ORIGIN + '/api/inventory/transfer',
            data=json.dumps(dict(sku=test_sku, from_location_id='location-main', to_location_id='location-main', quantity=1)).encode(),
            headers={'Origin': server.ORIGIN, 'X-CSRF-Token': server.TOKEN, 'Content-Type': 'application/json', 'X-Role': 'owner'}
        )
        with self.assertRaises(HTTPError) as cm:
            urlopen(req_bad)
        self.assertEqual(400, cm.exception.code)

        req_404 = Request(
            server.ORIGIN + '/api/inventory/transfer',
            data=json.dumps(dict(sku='NONEXISTENT-SKU', from_location_id='location-main', to_location_id='loc-http-sec', quantity=1)).encode(),
            headers={'Origin': server.ORIGIN, 'X-CSRF-Token': server.TOKEN, 'Content-Type': 'application/json', 'X-Role': 'owner'}
        )
        with self.assertRaises(HTTPError) as cm:
            urlopen(req_404)
        self.assertEqual(404, cm.exception.code)

        req_409 = Request(
            server.ORIGIN + '/api/inventory/transfer',
            data=json.dumps(dict(sku=test_sku, from_location_id='location-main', to_location_id='loc-http-sec', quantity=50)).encode(),
            headers={'Origin': server.ORIGIN, 'X-CSRF-Token': server.TOKEN, 'Content-Type': 'application/json', 'X-Role': 'owner'}
        )
        with self.assertRaises(HTTPError) as cm:
            urlopen(req_409)
        self.assertEqual(409, cm.exception.code)

    def test_http_inventory_distribution_endpoint(self):
        db = Store(server.VAR / 'xiliana.sqlite')
        try:
            prods = db.products()
            test_sku = prods[0]['sku']
        finally:
            db.close()

        req_get = Request(server.ORIGIN + f'/api/inventory/distribution?sku={test_sku}', headers={'X-Role': 'owner'})
        resp = json.load(urlopen(req_get))
        self.assertTrue(resp['ok'])
        self.assertEqual(test_sku, resp['sku'])
        self.assertIn('distribution', resp)

        req_cashier = Request(server.ORIGIN + f'/api/inventory/distribution?sku={test_sku}', headers={'X-Role': 'cashier'})
        with self.assertRaises(HTTPError) as cm:
            urlopen(req_cashier)
        self.assertEqual(403, cm.exception.code)

        req_missing = Request(server.ORIGIN + '/api/inventory/distribution', headers={'X-Role': 'owner'})
        with self.assertRaises(HTTPError) as cm:
            urlopen(req_missing)
        self.assertEqual(400, cm.exception.code)

        req_404 = Request(server.ORIGIN + '/api/inventory/distribution?sku=NONEXISTENT-SKU', headers={'X-Role': 'owner'})
        with self.assertRaises(HTTPError) as cm:
            urlopen(req_404)
        self.assertEqual(404, cm.exception.code)

    def test_duplicate_checks_and_sku_rename_local(self):
        with tempfile.TemporaryDirectory() as td:
            s = Store(Path(td) / 'dup.sqlite')
            try:
                folder = Path(td) / 'uploads'
                png_b64 = base64.b64encode(base64.b64decode(
                    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII='
                )).decode()
                s.create_product(dict(
                    sku='9677',
                    name='Brallette Negro Brilloso',
                    category='Brallete',
                    price_cents=12900,
                    quantity=1,
                    images=[dict(data=png_b64)],
                    barcodes=[dict(barcode='1636', location_id='location-main', label='Sede')],
                ), folder)
                s.create_product(dict(
                    sku='2103',
                    name='Vestido Largo Crema',
                    category='Vestidos largos',
                    price_cents=45900,
                    quantity=2,
                    images=[dict(data=png_b64)],
                ), folder)

                # Bloquea crear otro producto usando código alternativo existente y bloquea barcode que coincide con SKU de otro producto
                with self.assertRaisesRegex(ValueError, '1636'):
                    s.create_product(dict(sku='1636', name='Otro', category='Brallete', price_cents=10000, images=[dict(data=png_b64)]), folder)
                with self.assertRaisesRegex(ValueError, '2103'):
                    s.save_barcodes('9677', [dict(barcode='2103', location_id='location-main')])

                chk = s.check_product_duplicates(sku='1636', name='brallette negro brilloso')
                self.assertEqual(1, len(chk['code_conflicts']))
                self.assertEqual('9677', chk['code_conflicts'][0]['sku'])
                self.assertTrue(any(m['sku'] == '9677' for m in chk['name_matches']))

                prod_9677 = next(p for p in s.products() if p['sku'] == '9677')
                self.assertEqual(0, prod_9677['sku_locked'])
                res_upd = s.update_product_details(dict(
                    sku='9677',
                    new_sku='1636',
                    version=prod_9677['version'],
                    name=prod_9677['name'],
                    category='Brallete',
                    price_cents=12900,
                    branch_stocks=[dict(location_id='location-main', enabled=True, quantity=1)],
                    barcodes=[],
                ))
                self.assertEqual('1636', res_upd['sku'])
                audit = s.inventory_duplicates_audit()
                self.assertEqual(0, audit['summary']['code_conflict_count'])
                self.assertFalse(any(g['display_name'] == 'Brallette Negro Brilloso' for g in audit['name_groups']))

                # Tras una venta queda bloqueado para cambiar SKU
                s.cash_action(dict(action='open', amount_cents=5000))
                s.sale(dict(request_id='ORD-DUP-001', method='cash', received_cents=15000, items=[dict(sku='1636', quantity=1)]))
                prod_1636 = next(p for p in s.products() if p['sku'] == '1636')
                self.assertEqual(1, prod_1636['sku_locked'])
                with self.assertRaises(ConflictError):
                    s.update_product_details(dict(sku='1636', new_sku='8888', version=prod_1636['version']))
            finally:
                s.close()

if __name__=='__main__':unittest.main()
