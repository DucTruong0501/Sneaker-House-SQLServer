"""Run from project root: python -m tests.run_all"""
import os, subprocess, sys, shutil
from pathlib import Path
root=Path(__file__).resolve().parents[1]
env={**os.environ,'DEMO_MODE':'1','ADMIN_PASSWORD':'AdminDemo@123','GOOGLE_CLIENT_ID':'','SMTP_FROM':'','OPENAI_API_KEY':'','STRIPE_SECRET_KEY':'','STRIPE_WEBHOOK_SECRET':''}
if env.get('SNEAKER_SQL_TEST') != '1' or not env.get('SQL_TEST_DATABASE','').lower().endswith('_test'):
    raise SystemExit('Create a dedicated SQL test DB; set SNEAKER_SQL_TEST=1 and SQL_TEST_DATABASE=SneakerHouseDemo_test.')
for p in sorted((root/'tests/api').glob('*.py')):
    if p.name.startswith('_'): continue
    print('===',p.stem,flush=True)
    subprocess.run([sys.executable,'-m','tests.api.'+p.stem],cwd=root,env=env,check=True)
subprocess.run([sys.executable,'-m','unittest','discover','-s','tests/unit'],cwd=root,env=env,check=True)
if shutil.which('node'):
    for p in sorted((root/'frontend').rglob('*.js')):
        subprocess.run(['node','--check',str(p)],cwd=root,check=True)
    for p in sorted((root/'tests/frontend').glob('test_*.js')):
        subprocess.run(['node',str(p)],cwd=root,check=True)
else: print('SKIP JavaScript (Node.js not installed)')
print('ALL AVAILABLE TESTS PASSED')
