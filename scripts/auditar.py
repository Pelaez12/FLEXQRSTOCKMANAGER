"""Auditoría reproducible local. No conecta ni cobra con Culqi."""
from pathlib import Path
import contextlib,io,json,re,subprocess,sys,unittest

ROOT=Path(__file__).resolve().parents[1]
subprocess.run([sys.executable,str(ROOT/'scripts/preparar_catalogo.py')],cwd=ROOT,check=True)
broken=[]
for document in [ROOT/'README.md',*sorted((ROOT/'docs').glob('*.md'))]:
    for link in re.findall(r'\]\(([^)]+)\)',document.read_text(encoding='utf-8')):
        if '://' not in link and not link.startswith('#'):
            if not (document.parent/link.split('#')[0]).exists():broken.append(dict(file=document.name,link=link))
if broken:raise ValueError(json.dumps(broken))
sys.path.insert(0,str(ROOT/'reference'))
tests=unittest.defaultTestLoader.discover(str(ROOT/'reference'),pattern='test_*.py')
stream=io.StringIO()
result=unittest.TextTestRunner(stream=stream,verbosity=2).run(tests)
print(stream.getvalue())
report=dict(date='2026-10-28',scope='Modelo local y datos; no integración Culqi ni infraestructura productiva',
            tests_run=result.testsRun,failures=len(result.failures),errors=len(result.errors),
            skipped=len(result.skipped),passed=result.wasSuccessful(),broken_document_links=broken,
            real_payments_executed=False,production_database_tested=False,culqi_sandbox_tested=False)
(ROOT/'data/resultado-auditoria-local.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps(report,ensure_ascii=True))
if not result.wasSuccessful():raise SystemExit(1)
