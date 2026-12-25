import logging
import os
import threading
import uuid
from urllib.parse import urlparse, unquote
from supabase import create_client, Client
from core.config import settings

logger = logging.getLogger(__name__)
_client_lock = threading.Lock()
_supabase_client: Client | None = None


def get_supabase_client() -> Client:
    global _supabase_client
    if _supabase_client is None:
        with _client_lock:
            if _supabase_client is None:
                _supabase_client = create_client(
                    settings.SUPABASE_URL,
                    settings.SUPABASE_SERVICE_ROLE_KEY,
                )
    return _supabase_client


def upload_file_to_supabase(file_content: bytes, filename: str | None, content_type: str | None) -> str:
    supabase = get_supabase_client()
    bucket = settings.SUPABASE_STORAGE_BUCKET
    raw_base = os.path.basename(filename or "upload.jpg")
    safe_name = "".join(c if (c.isalnum() or c in "._-") else "_" for c in raw_base)
    unique_filename = f"{uuid.uuid4()}-{safe_name}"

    supabase.storage.from_(bucket).upload(
        file=file_content,
        path=unique_filename,
        file_options={"content-type": content_type or "image/jpeg"},
    )

    public_url = supabase.storage.from_(bucket).get_public_url(unique_filename)
    return public_url.rstrip("?")


def delete_file_from_supabase(file_url_or_name: str) -> None:
    if not file_url_or_name:
        return
    supabase = get_supabase_client()
    bucket = settings.SUPABASE_STORAGE_BUCKET
    path = urlparse(file_url_or_name).path
    filename = unquote(os.path.basename(path))
    if not filename:
        return
    try:
        supabase.storage.from_(bucket).remove([filename])
    except Exception as exc:
        logger.warning("Error deleting file %s from Supabase bucket %s: %s", filename, bucket, exc)
