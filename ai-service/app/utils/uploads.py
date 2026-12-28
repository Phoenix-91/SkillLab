import tempfile
from contextlib import contextmanager
from pathlib import Path
from fastapi import HTTPException


@contextmanager
def pdf_path(file):
    data = file.file.read(5 * 1024 * 1024 + 1)
    if len(data) > 5 * 1024 * 1024 or not data.startswith(b"%PDF-"):
        raise HTTPException(400, "Expected a PDF up to 5 MB")
    with tempfile.TemporaryDirectory() as folder:
        path = Path(folder) / "resume.pdf"
        path.write_bytes(data)
        yield str(path)
