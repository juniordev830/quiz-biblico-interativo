"""Build an allowlisted deterministic source ZIP and verify clean extraction."""
import hashlib
from pathlib import Path
import subprocess
import sys
import tempfile
from zipfile import ZipFile, ZipInfo, ZIP_STORED

ROOT = Path(__file__).resolve().parents[1]
FILES = (
    'LICENSE','CHANGELOG.md','README.md','docs/ENGENHARIA_REVERSA.md','docs/FONTES.md',
    'docs/specs/registrar-ultima-resposta.md','docs/specs/retomar-historico-pendente.md',
    'index.html','package.json','package-lock.json','tsconfig.json','vite.config.ts',
    'scripts/export-questions.mjs','scripts/validate_questions.py','scripts/notices.mjs',
    'scripts/test-browser.mjs','scripts/package_source.py','src/App.tsx','src/game.ts',
    'src/main.tsx','src/questions.ts','src/storage.ts','src/style.css','src/assets/DM-Sans-LICENSE.txt',
    'src/assets/dm-sans.woff2','tests/game.test.ts','tests/history.test.ts','tests/test_questions.py',
    '.github/workflows/ci.yml','.gitignore',
)

def build(destination):
    with ZipFile(destination,'x',compression=ZIP_STORED) as archive:
        for name in sorted(FILES):
            path=ROOT/name
            if path.is_symlink() or not path.is_file():
                raise ValueError('Fonte inválida no manifesto.')
            info=ZipInfo(name,(1980,1,1,0,0,0))
            info.create_system=3
            info.external_attr=0o100644<<16
            archive.writestr(info,path.read_bytes())

def verify():
    with tempfile.TemporaryDirectory() as temp:
        root=Path(temp)
        a,b=root/'a.zip',root/'b.zip'
        build(a); build(b)
        assert a.read_bytes()==b.read_bytes()
        extracted=root/'source'
        with ZipFile(a) as archive:
            assert archive.testzip() is None and set(archive.namelist())==set(FILES)
            archive.extractall(extracted)
        print('ZIP',a.stat().st_size,hashlib.sha256(a.read_bytes()).hexdigest(),flush=True)
        for command in (['npm','ci','--no-audit','--no-fund'],['npm','run','check'],['npm','run','test:browser']):
            subprocess.run(command,cwd=extracted,check=True)
        assert (extracted/'dist/THIRD_PARTY_NOTICES.txt').is_file()

if __name__=='__main__':
    if len(sys.argv)==2:
        build(Path(sys.argv[1]))
    elif len(sys.argv)==1:
        verify()
    else:
        raise SystemExit('Uso: python scripts/package_source.py [novo.zip]')
