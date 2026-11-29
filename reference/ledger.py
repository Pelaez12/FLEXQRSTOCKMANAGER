"""Referencia local. No llama a Culqi, no autentica HTTP ni es una API productiva."""
import hashlib
import json
import sqlite3
from contextlib import contextmanager
from dataclasses import dataclass
from pathlib import Path


@dataclass(frozen=True)
class VerifiedPayment:
    # En producción solo el adaptador privado construirá esta evidencia.
    order_id: str
    reference: str
    amount_cents: int
    currency: str = 'PEN'
    environment: str = 'test'
    provider: str = 'culqi'
    status: str = 'captured'
    server_verified: bool = True


class Ledger:
    def __init__(self, filename=':memory:', environment='test'):
        if environment not in ('test', 'live'):
            raise ValueError('Entorno inválido')
        self.environment = environment
        self.db = sqlite3.connect(filename, timeout=10, isolation_level=None)
        self.db.row_factory = sqlite3.Row
        self.db.executescript(Path(__file__).with_name('schema.sql').read_text(encoding='utf-8'))

    def close(self):
        self.db.close()

    @contextmanager
    def transaction(self):
        self.db.execute('BEGIN IMMEDIATE')
        try:
            yield
            self.db.commit()
        except BaseException:
            self.db.rollback()
            raise

    def item(self, sku, price_cents, count=None):
        if type(price_cents) is not int or price_cents < 0 or (count is not None and (type(count) is not int or count < 0)):
            raise ValueError('Precio/cantidad inválidos')
        self.db.execute('INSERT INTO items(sku,price_cents,on_hand) VALUES(?,?,?)', (sku, price_cents, count))

    def reserve(self, order_id, lines, now=0, ttl=900, channel='web'):
        if ttl <= 0 or channel not in ('web', 'store') or not lines:
            raise ValueError('Reserva inválida')
        quantities = {}
        for sku, quantity in lines:
            if type(quantity) is not int or quantity <= 0:
                raise ValueError('Cantidad inválida')
            quantities[sku] = quantities.get(sku, 0) + quantity
        fingerprint = hashlib.sha256(json.dumps([channel, sorted(quantities.items())]).encode()).hexdigest()
        with self.transaction():
            prior = self.db.execute('SELECT * FROM orders WHERE id=?', (order_id,)).fetchone()
            if prior:
                if prior['fingerprint'] != fingerprint:
                    raise ValueError('Clave reutilizada con un carrito diferente')
                return prior['state']
            items = {}
            for sku, quantity in sorted(quantities.items()):
                item = self.db.execute('SELECT * FROM items WHERE sku=?', (sku,)).fetchone()
                if not item or item['on_hand'] is None:
                    raise ValueError('Stock sin contar')
                if item['on_hand'] - item['reserved'] < quantity:
                    raise ValueError('Stock insuficiente')
                items[sku] = item
            total = sum(items[sku]['price_cents'] * qty for sku, qty in quantities.items())
            self.db.execute('INSERT INTO orders VALUES(?,?,?,?,?,?,?,NULL)',
                            (order_id, channel, 'reserved', total, 'PEN', fingerprint, now + ttl))
            for sku, quantity in quantities.items():
                self.db.execute('INSERT INTO order_lines VALUES(?,?,?,?)', (order_id, sku, quantity, items[sku]['price_cents']))
                self.db.execute('UPDATE items SET reserved=reserved+? WHERE sku=?', (quantity, sku))
            return 'reserved'

    def _release(self, order_id):
        for line in self.db.execute('SELECT * FROM order_lines WHERE order_id=?', (order_id,)).fetchall():
            self.db.execute('UPDATE items SET reserved=reserved-? WHERE sku=?', (line['quantity'], line['sku']))
        self.db.execute("UPDATE orders SET state='expired' WHERE id=?", (order_id,))

    def expire(self, order_id, now):
        # Producción: verificar intentos inciertos y vigencia Culqi antes de liberar.
        with self.transaction():
            order = self.db.execute('SELECT * FROM orders WHERE id=?', (order_id,)).fetchone()
            if order and order['state'] == 'reserved' and order['expires_at'] <= now:
                self._release(order_id)
                return True
            return False

    def confirm(self, payment, event_id, now=1, fail_after_stock=False):
        if not payment.server_verified:
            raise PermissionError('Falta verificación privada del proveedor')
        if payment.environment != self.environment or payment.currency != 'PEN' or payment.status != 'captured':
            raise ValueError('Entorno, moneda o estado de pago inválidos')
        if type(payment.amount_cents) is not int or payment.amount_cents <= 0 or payment.provider not in ('culqi','cash','transfer'):
            raise ValueError('Pago inválido')
        key = f'{payment.provider}:{payment.environment}:{payment.reference}'
        event_key = f'{payment.provider}:{payment.environment}:{event_id}'
        with self.transaction():
            order = self.db.execute('SELECT * FROM orders WHERE id=?', (payment.order_id,)).fetchone()
            if not order or order['total_cents'] != payment.amount_cents:
                raise ValueError('Pedido o importe no coinciden')
            existing_event = self.db.execute('SELECT * FROM events WHERE event_key=?', (event_key,)).fetchone()
            if existing_event and (existing_event['payment_key'] != key or existing_event['order_id'] != payment.order_id):
                raise ValueError('Evento usado para otro recurso')
            prior = self.db.execute('SELECT * FROM payments WHERE payment_key=?', (key,)).fetchone()
            if prior:
                if prior['order_id'] != payment.order_id:
                    raise ValueError('Pago ya asociado a otro pedido')
                self.db.execute('INSERT OR IGNORE INTO events VALUES(?,?,?)', (event_key, key, payment.order_id))
                return order['state']
            lines = self.db.execute('SELECT * FROM order_lines WHERE order_id=?', (payment.order_id,)).fetchall()
            already_paid = order['state'] in ('paid', 'paid_stock_conflict')
            active = order['state'] == 'reserved' and order['expires_at'] > now
            if order['state'] == 'reserved' and not active:
                self._release(payment.order_id)
            can_fulfill = not already_paid
            if can_fulfill and not active:
                for line in lines:
                    item = self.db.execute('SELECT * FROM items WHERE sku=?', (line['sku'],)).fetchone()
                    if item['on_hand'] is None or item['on_hand'] - item['reserved'] < line['quantity']:
                        can_fulfill = False
            disposition = 'allocated' if can_fulfill else 'unallocated'
            self.db.execute('INSERT INTO payments VALUES(?,?,?,?,?,?,0,?,?)',
                            (key, payment.provider, payment.reference, payment.environment, payment.order_id,
                             payment.amount_cents, disposition, now))
            self.db.execute('INSERT INTO events VALUES(?,?,?)', (event_key, key, payment.order_id))
            if can_fulfill:
                for line in lines:
                    self.db.execute('UPDATE items SET on_hand=on_hand-?,reserved=reserved-? WHERE sku=?',
                                    (line['quantity'], line['quantity'] if active else 0, line['sku']))
                    self.db.execute('INSERT INTO stock_movements VALUES(?,?,?,?)',
                                    (f"sale:{payment.order_id}:{line['sku']}", payment.order_id, line['sku'], -line['quantity']))
                if fail_after_stock:
                    raise RuntimeError('Fallo simulado antes del asiento financiero')
                self.db.execute("UPDATE orders SET state='paid',paid_at=? WHERE id=?", (now, payment.order_id))
            elif not already_paid:
                self.db.execute("UPDATE orders SET state='paid_stock_conflict',paid_at=? WHERE id=?", (now, payment.order_id))
            self.db.execute('INSERT INTO financial_entries VALUES(?,?,?,?,?)',
                            (f'receipt:{key}', key, 'receipt', payment.amount_cents, now))
            if already_paid:
                return 'duplicate_payment_requires_review'
            return 'paid' if can_fulfill else 'paid_stock_conflict'

    def refund(self, refund_id, payment_key, amount, completed, now=2):
        if type(amount) is not int or amount <= 0:
            raise ValueError('Reembolso inválido')
        with self.transaction():
            payment = self.db.execute('SELECT * FROM payments WHERE payment_key=?', (payment_key,)).fetchone()
            previous = self.db.execute('SELECT * FROM refunds WHERE id=?', (refund_id,)).fetchone()
            if not payment:
                raise ValueError('Pago desconocido')
            if previous and (previous['payment_key'] != payment_key or previous['amount_cents'] != amount):
                raise ValueError('Reembolso cambiado')
            if previous and previous['status'] == 'completed':
                return False
            if completed and payment['refunded_cents'] + amount > payment['amount_cents']:
                raise ValueError('Reembolso superior al cobro')
            self.db.execute('INSERT INTO refunds VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET status=excluded.status',
                            (refund_id, payment_key, amount, 'completed' if completed else 'pending'))
            if not completed:
                return False
            self.db.execute('UPDATE payments SET refunded_cents=refunded_cents+? WHERE payment_key=?', (amount, payment_key))
            self.db.execute('INSERT INTO financial_entries VALUES(?,?,?,?,?)', (f'refund:{refund_id}', payment_key, 'refund', -amount, now))
            return True

    def cash_expected(self, opening, inflows=0, outflows=0):
        # Referencia global; producción requiere filtro por sesión y cajero.
        received = self.db.execute("SELECT COALESCE(SUM(f.amount_cents),0) FROM financial_entries f JOIN payments p ON p.payment_key=f.payment_key WHERE p.provider='cash'").fetchone()[0]
        return opening + received + inflows - outflows
