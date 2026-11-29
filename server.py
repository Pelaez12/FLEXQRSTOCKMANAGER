from http.server import ThreadingHTTPServer,BaseHTTPRequestHandler
from pathlib import Path
from urllib.parse import urlparse,parse_qs,unquote
import csv,io,json,mimetypes,os,secrets,sqlite3,threading
from store import Store, AppError

ROOT=Path(__file__).resolve().parent
APP=ROOT/'app';VAR=ROOT/'var';VAR.mkdir(exist_ok=True)
TOKEN=secrets.token_urlsafe(32)
LOCK=threading.RLock()
PORT=int(os.environ.get('FLEXQR_PORT','5189'))
ORIGIN=f'http://127.0.0.1:{PORT}'

class Handler(BaseHTTPRequestHandler):
    def log_message(self,format,*args):pass
    def reply(self,status,data,kind='application/json; charset=utf-8',extra=None):
        content=json.dumps(data,ensure_ascii=False).encode() if kind.startswith('application/json') else data if isinstance(data,bytes) else data.encode()
        self.send_response(status);self.send_header('Content-Type',kind);self.send_header('Content-Length',str(len(content)))
        self.send_header('Cache-Control','no-store');self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'")
        for key,value in (extra or {}).items():self.send_header(key,value)
        self.end_headers();self.wfile.write(content)
    def host_ok(self):return self.headers.get('Host') in (f'127.0.0.1:{PORT}',f'localhost:{PORT}')
    def do_GET(self):
        if not self.host_ok():return self.reply(403,dict(error='Host no permitido'))
        url=urlparse(self.path);path=unquote(url.path)
        if path=='/api/session':return self.reply(200,dict(token=TOKEN,app='FLEXQR Stock Manager',tenant='Xiliana Boutique',local_only=True))
        if path=='/public/catalog-availability':
            demo=self.headers.get('X-Workspace')=='demo'
            try:
                with LOCK:
                    db=Store(VAR/('demo.sqlite' if demo else 'xiliana.sqlite'),demo)
                    try:rows=db.catalog_availability()
                    finally:db.close()
                return self.reply(200,dict(products=rows),extra={'Access-Control-Allow-Origin':'*','Cache-Control':'no-store'})
            except Exception as e:return self.reply(500,dict(error='No se pudieron leer los datos. '+str(e)))
        if path.startswith('/api/'):
            demo=self.headers.get('X-Workspace')=='demo'
            try:
                with LOCK:
                    db=Store(VAR/('demo.sqlite' if demo else 'xiliana.sqlite'),demo)
                    try:
                        if path=='/api/products':result=db.products()
                        elif path=='/api/products/check-duplicate':
                            qs=parse_qs(url.query)
                            result=db.check_product_duplicates(sku=qs.get('sku',[''])[0],name=qs.get('name',[''])[0],exclude_sku=qs.get('exclude_sku',[''])[0],branch_codes=qs.get('branch_code',[]))
                        elif path=='/api/inventory/duplicates':result=db.inventory_duplicates_audit()
                        elif path=='/api/products/images':result=db.images(parse_qs(url.query).get('sku',[''])[0])
                        elif path=='/api/locations':result=db.locations()
                        elif path=='/api/suppliers':result=db.suppliers()
                        elif path=='/api/inventory/levels':result=db.inventory_levels(parse_qs(url.query).get('location_id',[''])[0])
                        elif path=='/api/inventory/distribution':
                            role=self.headers.get('X-Role') or self.headers.get('X-User-Role') or 'owner'
                            if role not in ('owner','inventory','support'):
                                return self.reply(403,dict(error='Tu rol no tiene acceso a esta función.'))
                            result=db.product_distribution(parse_qs(url.query).get('sku',[''])[0])
                        elif path=='/api/dashboard':result=db.dashboard(parse_qs(url.query).get('period',['month'])[0])
                        elif path=='/api/sales':result=db.sales()
                        elif path=='/api/cash':result=db.cash_data()
                        elif path=='/api/cash/report':result=db.cash_report(parse_qs(url.query).get('session_id',[''])[0])
                        elif path=='/api/customers':result=db.customers()
                        elif path=='/api/tax-config':result=db.tax_config()
                        elif path=='/api/audit':result=[dict(r) for r in db.db.execute('SELECT a.*,p.name FROM inventory_audit a JOIN products p USING(sku) ORDER BY a.created_at DESC LIMIT 100')]
                        elif path=='/api/integrations':
                            cloud_path=ROOT/'cloudflare/database.json'
                            cloud=json.loads(cloud_path.read_text(encoding='utf-8')) if cloud_path.is_file() else None
                            result=dict(culqi=dict(connected=False,reason='Falta implementar y validar el adaptador sandbox y configurar credenciales de servidor.'),database='SQLite local',cloudflare={k:cloud[k] for k in ('database_name','catalog_products','image_references','created_at','manager_connected','web_connected')} if cloud else None,mode='demo' if demo else 'real',catalog_count=len(db.products()))
                        else:return self.reply(404,dict(error='Ruta no encontrada'))
                    finally:db.close()
                return self.reply(200,result)
            except AppError as e:return self.reply(e.status_code,dict(error=str(e)))
            except Exception as e:return self.reply(500,dict(error='No se pudieron leer los datos. '+str(e)))
        if path.startswith('/media/'):
            image_root=(ROOT.parent/'images').resolve();relative=path.removeprefix('/media/').removeprefix('images/')
            target=(image_root/relative).resolve()
            if image_root not in target.parents:return self.reply(403,'Archivo no permitido','text/plain')
        elif path.startswith('/uploads/'):
            upload_root=(VAR/'uploads').resolve();target=(upload_root/path.removeprefix('/uploads/')).resolve()
            if upload_root not in target.parents or target.suffix not in ('.jpg','.png','.webp'):return self.reply(403,'Archivo no permitido','text/plain')
        elif path.startswith('/docs/'):
            docs=(ROOT/'docs').resolve();target=(docs/path.removeprefix('/docs/')).resolve()
            if docs not in target.parents:return self.reply(403,'Archivo no permitido','text/plain')
        else:
            target=(APP/('index.html' if path=='/' else path.lstrip('/'))).resolve()
            if APP.resolve() not in target.parents:return self.reply(403,'Archivo no permitido','text/plain')
        if not target.is_file():return self.reply(404,'No encontrado','text/plain')
        return self.reply(200,target.read_bytes(),mimetypes.guess_type(target)[0] or 'application/octet-stream')
    def do_PUT(self):
        return self.do_POST()
    def do_POST(self):
        if not self.host_ok() or self.headers.get('Origin') not in (ORIGIN,f'http://localhost:{PORT}') or not secrets.compare_digest(self.headers.get('X-CSRF-Token',''),TOKEN):
            return self.reply(403,dict(error='La sesión local no es válida. Actualiza la página.'))
        try:
            length=int(self.headers.get('Content-Length','0'))
            max_length=16*1024*1024 if urlparse(self.path).path in ('/api/products','/api/products/update','/api/products/details') else 65536
            if length<=0 or length>max_length:return self.reply(413,dict(error='Solicitud demasiado grande'))
            payload=json.loads(self.rfile.read(length))
            if not isinstance(payload,dict):raise ValueError('Solicitud inválida')
            path=urlparse(self.path).path;demo=self.headers.get('X-Workspace')=='demo'
            with LOCK:
                db=Store(VAR/('demo.sqlite' if demo else 'xiliana.sqlite'),demo)
                try:
                    if path=='/api/inventory/count':result=db.count(payload)
                    elif path=='/api/inventory/transfer':
                        role=self.headers.get('X-Role') or self.headers.get('X-User-Role') or 'owner'
                        if role not in ('owner','inventory','support'):
                            return self.reply(403,dict(error='Tu rol no puede realizar traslados entre sedes.'))
                        payload['created_by']=self.headers.get('X-User-Name') or role
                        result=db.transfer_stock(payload)
                    elif path in ('/api/products', '/api/products/update', '/api/products/details'):
                        is_update = self.command == 'PUT' or path in ('/api/products/update', '/api/products/details') or payload.get('action') == 'update' or payload.get('is_edit') is True
                        if is_update:
                            if path == '/api/products/details':
                                result = db.update_product_details(payload)
                            else:
                                result = db.update_product(payload)
                        else:
                            result = db.create_product(payload)
                    elif path=='/api/products/images/delete':result=db.remove_product_photo(payload)
                    elif path=='/api/products/barcodes':result=db.save_barcodes(payload.get('sku'),payload.get('barcodes',[]))
                    elif path=='/api/products/archive':result=db.archive(payload)
                    elif path=='/api/products/publication':result=db.publish_product(payload)
                    elif path=='/api/suppliers':result=db.save_supplier(payload)
                    elif path=='/api/locations':result=db.save_location(payload)
                    elif path=='/api/sales':result=db.sale(payload)
                    elif path=='/api/cash':result=db.cash_action(payload)
                    elif path=='/api/customers':result=db.customer(payload)
                    elif path=='/api/tax-config':result=db.save_tax_config(payload)
                    elif path=='/api/lookup/identity':result=db.lookup_identity(payload)
                    elif path=='/api/integrations/test-sunat':
                        dt='01' if payload.get('doc_type')=='01' else '03'
                        series='F001' if dt=='01' else 'B001'
                        result=dict(status='accepted',code='0',description=f'La {"Factura" if dt=="01" else "Boleta"} numero {series}-999999, ha sido aceptada (Modo Local)',number_formatted=f'{series}-00999999',total_cents=11800,subtotal_cents=10000,igv_cents=1800,digest_value='O0EDtimGB8A30ea/U3HMAVs1/0s5O682Jxf5zoxsGqU=',endpoint='local-sandbox')
                    else:return self.reply(404,dict(error='Ruta no encontrada'))
                finally:db.close()
            return self.reply(200,result)
        except AppError as e:return self.reply(e.status_code,dict(error=str(e)))
        except (ValueError,KeyError,TypeError,sqlite3.IntegrityError) as e:return self.reply(400,dict(error=str(e)))
        except Exception:return self.reply(500,dict(error='No se pudo completar la operación. Actualiza antes de reintentar.'))

if __name__=='__main__':
    print(f'FLEXQR Stock Manager — {ORIGIN}',flush=True)
    ThreadingHTTPServer(('127.0.0.1',PORT),Handler).serve_forever()
