import concurrent.futures
import sqlite3
import tempfile
import unittest
from pathlib import Path
from ledger import Ledger, VerifiedPayment


class LedgerTests(unittest.TestCase):
    def setUp(self):
        self.ledger = Ledger()
        self.ledger.item('SKU-A', 1000, 1)

    def tearDown(self):
        self.ledger.close()

    def pay(self, order='o1', reference='charge-1', **kwargs):
        return self.ledger.confirm(VerifiedPayment(order, reference, 1000, **kwargs), reference)

    def test_unknown_stock_cannot_be_reserved(self):
        self.ledger.item('UNKNOWN', 1000, None)
        with self.assertRaisesRegex(ValueError, 'sin contar'):
            self.ledger.reserve('x', [('UNKNOWN', 1)])

    def test_reservation_does_not_create_income(self):
        self.ledger.reserve('o1', [('SKU-A', 1)])
        self.assertEqual(self.ledger.db.execute('SELECT COUNT(*) FROM financial_entries').fetchone()[0], 0)
        self.assertEqual(tuple(self.ledger.db.execute('SELECT on_hand,reserved FROM items').fetchone()), (1,1))

    def test_server_price_is_used(self):
        self.ledger.reserve('o1', [('SKU-A', 1)])
        self.assertEqual(self.ledger.db.execute('SELECT total_cents FROM orders').fetchone()[0], 1000)
        with self.assertRaises(ValueError):
            self.ledger.confirm(VerifiedPayment('o1','fake-cheap',1),'e')

    def test_same_order_key_with_changed_cart_is_rejected(self):
        self.ledger.reserve('o1', [('SKU-A', 1)])
        with self.assertRaises(ValueError):
            self.ledger.reserve('o1', [('SKU-A', 2)])

    def test_same_reservation_is_idempotent(self):
        self.ledger.reserve('o1', [('SKU-A', 1)])
        self.ledger.reserve('o1', [('SKU-A', 1)])
        self.assertEqual(self.ledger.db.execute('SELECT reserved FROM items').fetchone()[0],1)

    def test_duplicate_event_and_same_charge_new_event_have_one_effect(self):
        self.ledger.reserve('o1', [('SKU-A', 1)])
        p=VerifiedPayment('o1','charge-1',1000)
        self.ledger.confirm(p,'event-1')
        self.ledger.confirm(p,'event-1')
        self.ledger.confirm(p,'event-2')
        self.assertEqual(self.ledger.db.execute('SELECT COUNT(*) FROM stock_movements').fetchone()[0],1)
        self.assertEqual(self.ledger.db.execute('SELECT SUM(amount_cents) FROM financial_entries').fetchone()[0],1000)
        self.assertEqual(tuple(self.ledger.db.execute('SELECT on_hand,reserved FROM items').fetchone()),(0,0))

    def test_unverified_notification_cannot_change_stock(self):
        self.ledger.reserve('o1', [('SKU-A', 1)])
        with self.assertRaises(PermissionError):
            self.pay(server_verified=False)
        self.assertEqual(self.ledger.db.execute('SELECT on_hand FROM items').fetchone()[0],1)

    def test_wrong_currency_environment_and_nonfinal_payment(self):
        self.ledger.reserve('o1', [('SKU-A', 1)])
        for options in [dict(currency='USD'),dict(environment='live'),dict(status='requires_3ds'),dict(status='failed')]:
            with self.assertRaises(ValueError):self.pay(**options)
        self.assertEqual(self.ledger.db.execute('SELECT COUNT(*) FROM payments').fetchone()[0],0)

    def test_expiration_releases_once(self):
        self.ledger.reserve('o1', [('SKU-A', 1)], ttl=10)
        self.assertTrue(self.ledger.expire('o1',10))
        self.assertFalse(self.ledger.expire('o1',11))
        self.assertEqual(self.ledger.db.execute('SELECT reserved FROM items').fetchone()[0],0)

    def test_late_payment_with_available_stock_can_be_allocated(self):
        self.ledger.reserve('o1',[('SKU-A',1)],ttl=10)
        self.ledger.expire('o1',10)
        result=self.ledger.confirm(VerifiedPayment('o1','late',1000),'late-event',now=20)
        self.assertEqual(result,'paid')

    def test_late_payment_after_store_sale_records_money_but_not_negative_stock(self):
        self.ledger.reserve('web',[('SKU-A',1)],ttl=10)
        self.ledger.expire('web',10)
        self.ledger.reserve('store',[('SKU-A',1)],now=11,channel='store')
        self.ledger.confirm(VerifiedPayment('store','cash-1',1000,provider='cash'),'cash-event',now=12)
        result=self.ledger.confirm(VerifiedPayment('web','late',1000),'late-event',now=20)
        self.assertEqual(result,'paid_stock_conflict')
        self.assertEqual(self.ledger.db.execute('SELECT on_hand FROM items').fetchone()[0],0)
        self.assertEqual(self.ledger.db.execute('SELECT COUNT(*) FROM stock_movements').fetchone()[0],1)
        self.assertEqual(self.ledger.db.execute('SELECT SUM(amount_cents) FROM financial_entries').fetchone()[0],2000)

    def test_database_failure_rolls_back_payment_stock_and_income(self):
        self.ledger.reserve('o1',[('SKU-A',1)])
        with self.assertRaises(RuntimeError):
            self.ledger.confirm(VerifiedPayment('o1','charge',1000),'event',fail_after_stock=True)
        self.assertEqual(tuple(self.ledger.db.execute('SELECT on_hand,reserved FROM items').fetchone()),(1,1))
        self.assertEqual(self.ledger.db.execute('SELECT COUNT(*) FROM payments').fetchone()[0],0)
        self.assertEqual(self.ledger.db.execute('SELECT COUNT(*) FROM financial_entries').fetchone()[0],0)

    def test_distinct_second_payment_is_kept_for_refund_review(self):
        self.ledger.reserve('o1',[('SKU-A',1)])
        self.pay()
        result=self.pay(reference='charge-2')
        self.assertEqual(result,'duplicate_payment_requires_review')
        self.assertEqual(self.ledger.db.execute('SELECT COUNT(*) FROM payments').fetchone()[0],2)
        self.assertEqual(self.ledger.db.execute('SELECT COUNT(*) FROM stock_movements').fetchone()[0],1)

    def test_charge_cannot_be_attached_to_second_order(self):
        self.ledger.item('SKU-B',1000,1)
        self.ledger.reserve('o1',[('SKU-A',1)])
        self.ledger.reserve('o2',[('SKU-B',1)])
        self.pay()
        with self.assertRaises(ValueError):
            self.ledger.confirm(VerifiedPayment('o2','charge-1',1000),'different-event')

    def test_pending_then_completed_refund_is_once_and_does_not_restock(self):
        self.ledger.reserve('o1',[('SKU-A',1)])
        self.pay()
        self.assertFalse(self.ledger.refund('r1','culqi:test:charge-1',400,False))
        self.assertEqual(self.ledger.db.execute('SELECT SUM(amount_cents) FROM financial_entries').fetchone()[0],1000)
        self.assertTrue(self.ledger.refund('r1','culqi:test:charge-1',400,True))
        self.assertFalse(self.ledger.refund('r1','culqi:test:charge-1',400,True))
        self.assertEqual(self.ledger.db.execute('SELECT SUM(amount_cents) FROM financial_entries').fetchone()[0],600)
        self.assertEqual(self.ledger.db.execute('SELECT on_hand FROM items').fetchone()[0],0)

    def test_refund_cannot_exceed_capture(self):
        self.ledger.reserve('o1',[('SKU-A',1)])
        self.pay()
        self.ledger.refund('r1','culqi:test:charge-1',700,True)
        with self.assertRaises(ValueError):self.ledger.refund('r2','culqi:test:charge-1',400,True)

    def test_cash_excludes_digital_payments(self):
        self.ledger.item('SKU-B',2000,1)
        self.ledger.reserve('cash',[('SKU-A',1)],channel='store')
        self.ledger.reserve('web',[('SKU-B',1)])
        self.ledger.confirm(VerifiedPayment('cash','cash-1',1000,provider='cash'),'e1')
        self.ledger.confirm(VerifiedPayment('web','digital-1',2000),'e2')
        self.assertEqual(self.ledger.cash_expected(500,100,200),1400)

    def test_multiline_reservation_is_atomic(self):
        self.ledger.item('EMPTY',1000,0)
        with self.assertRaises(ValueError):self.ledger.reserve('o1',[('SKU-A',1),('EMPTY',1)])
        self.assertEqual(self.ledger.db.execute("SELECT reserved FROM items WHERE sku='SKU-A'").fetchone()[0],0)

    def test_two_connections_compete_for_last_unit(self):
        with tempfile.TemporaryDirectory() as directory:
            dbfile=str(Path(directory)/'race.sqlite')
            seed=Ledger(dbfile);seed.item('LAST',1000,1);seed.close()
            def attempt(n):
                service=Ledger(dbfile)
                try:
                    service.reserve(f'o{n}',[('LAST',1)])
                    return 'reserved'
                except ValueError:return 'rejected'
                finally:service.close()
            with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
                results=list(pool.map(attempt,[1,2]))
            self.assertEqual(sorted(results),['rejected','reserved'])


if __name__=='__main__':unittest.main()
