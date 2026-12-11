import base64
import io
import os

import httpx

from app.core.config import get_settings

settings = get_settings()

TEXT_EXTENSIONS = {
    ".txt", ".md", ".csv", ".json", ".xml", ".yaml", ".yml",
    ".py", ".js", ".ts", ".tsx", ".jsx", ".html", ".css", ".sql", ".sh",
}
IMAGE_EXTENSIONS = {".png", ".jpg", ".jpeg", ".gif", ".webp"}


def _gemini_multimodal_extract(data: bytes, mime_type: str, prompt: str) -> str:
    """Use Gemini multimodal API to extract text/content from scanned PDFs and images."""
    if not settings.GEMINI_API_KEY or len(data) > 15 * 1024 * 1024:
        return ""
    try:
        url = (
            f"https://generativelanguage.googleapis.com/v1beta/models/"
            f"{settings.GEMINI_MODEL}:generateContent?key={settings.GEMINI_API_KEY}"
        )
        payload = {
            "contents": [
                {
                    "parts": [
                        {"text": prompt},
                        {
                            "inline_data": {
                                "mime_type": mime_type,
                                "data": base64.b64encode(data).decode("ascii"),
                            }
                        },
                    ]
                }
            ]
        }
        with httpx.Client(timeout=45.0) as client:
            resp = client.post(url, json=payload)
            if resp.status_code == 200:
                candidates = resp.json().get("candidates", [])
                if candidates:
                    parts = candidates[0].get("content", {}).get("parts", [])
                    return "\n".join(p.get("text", "") for p in parts if p.get("text")).strip()
    except Exception as exc:
        print(f"[Extractor] Gemini multimodal extraction fallback failed: {exc}")
    return ""


def extract_text(filename: str, mime_type: str, data: bytes) -> str:
    """Extract searchable text from PDF, DOCX, plain text/code, and images (OCR/Vision)."""
    ext = os.path.splitext(filename.lower())[1]

    if ext == ".pdf" or mime_type == "application/pdf":
        text = _extract_pdf(data)
        if len(text.strip()) < 40 and settings.GEMINI_API_KEY:
            vision_text = _gemini_multimodal_extract(
                data,
                "application/pdf",
                "Extract all text, headings, tables, and key points from this PDF document verbatim and concisely.",
            )
            if vision_text:
                return vision_text
        return text

    if ext == ".docx" or mime_type == "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
        return _extract_docx(data)

    if ext in TEXT_EXTENSIONS or (mime_type or "").startswith("text/"):
        return _extract_plain_text(data)

    if ext in IMAGE_EXTENSIONS or (mime_type or "").startswith("image/"):
        ocr = _extract_image_ocr(data, filename)
        if ocr.startswith("Image file:") and settings.GEMINI_API_KEY:
            img_mime = mime_type if (mime_type or "").startswith("image/") else "image/png"
            vision_text = _gemini_multimodal_extract(
                data,
                img_mime,
                "Transcribe any visible text in this image and briefly describe what the image shows.",
            )
            if vision_text:
                return vision_text
        return ocr

    return f"File: {filename} ({mime_type})"


def _extract_pdf(data: bytes) -> str:
    try:
        from pypdf import PdfReader

        reader = PdfReader(io.BytesIO(data))
        pages = []
        for idx, page in enumerate(reader.pages):
            txt = (page.extract_text() or "").strip()
            if txt:
                pages.append(f"[Page {idx + 1}]\n{txt}")
        return "\n\n".join(pages)
    except Exception as exc:
        return f"[PDF extraction error: {exc}]"


def _extract_docx(data: bytes) -> str:
    try:
        from docx import Document

        doc = Document(io.BytesIO(data))
        parts = [p.text.strip() for p in doc.paragraphs if p.text and p.text.strip()]
        for table in doc.tables:
            for row in table.rows:
                cells = [c.text.strip() for c in row.cells if c.text and c.text.strip()]
                if cells:
                    parts.append(" | ".join(cells))
        return "\n".join(parts)
    except Exception as exc:
        return f"[DOCX extraction error: {exc}]"


def _extract_plain_text(data: bytes) -> str:
    for enc in ("utf-8", "utf-16", "latin-1"):
        try:
            return data.decode(enc)
        except UnicodeDecodeError:
            continue
    return data.decode("utf-8", errors="ignore")


def _extract_image_ocr(data: bytes, filename: str) -> str:
    try:
        from PIL import Image
        import pytesseract

        img = Image.open(io.BytesIO(data))
        text = pytesseract.image_to_string(img).strip()
        if text:
            return text
        return f"Image file: {filename} ({img.width}x{img.height})"
    except Exception:
        # Tesseract binary may not be installed in minimal local dev environments
        return f"Image file: {filename}"
