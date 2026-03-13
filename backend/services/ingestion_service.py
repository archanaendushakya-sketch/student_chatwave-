"""
Document ingestion service.
Handles text extraction from PDF, Word, Excel, and Image files.
Also provides text chunking with overlapping windows for embedding.
"""

import os
from typing import List

import fitz  # PyMuPDF
import docx
import openpyxl
import pytesseract
from PIL import Image

import shutil

if not shutil.which("tesseract"):
    import warnings
    warnings.warn(
        "Tesseract OCR binary not found on this system. "
        "Image and scanned PDF processing will fail. "
        "Install it with: sudo apt-get install tesseract-ocr "
        "(Linux) or brew install tesseract (macOS)",
        RuntimeWarning
    )


class IngestionService:
    """
    Extracts text from uploaded documents and splits it into chunks
    suitable for embedding and vector storage.
    """

    def extract_text(self, file_path: str, file_type: str) -> str:
        """
        Main entry point for text extraction. Routes to the correct
        extractor based on file type.

        Args:
            file_path: Absolute path to the file on disk.
            file_type: One of 'pdf', 'word', 'excel', 'image'.

        Returns:
            Extracted text as a single string.

        Raises:
            ValueError: If file type is unsupported or extraction fails.
        """
        try:
            if file_type == "pdf":
                return self._extract_pdf(file_path)
            elif file_type == "word":
                return self._extract_word(file_path)
            elif file_type == "excel":
                return self._extract_excel(file_path)
            elif file_type == "image":
                return self._extract_image(file_path)
            else:
                raise ValueError(f"Unsupported file type: {file_type}")
        except Exception as e:
            raise ValueError(f"Failed to extract text from {file_type} file: {str(e)}")

    def _extract_pdf(self, file_path: str) -> str:
        """
        Extract text from PDF using PyMuPDF.
        Falls back to OCR for scanned pages that yield no text.

        Args:
            file_path: Path to the PDF file.

        Returns:
            Extracted text with page markers.
        """
        doc = fitz.open(file_path)
        full_text = ""
        for page_num, page in enumerate(doc):
            text = page.get_text("text")
            if text.strip():
                full_text += f"\n[Page {page_num + 1}]\n{text}"
            else:
                # Scanned page — use OCR fallback
                pix = page.get_pixmap()
                img_path = f"{file_path}_page_{page_num}.png"
                pix.save(img_path)
                try:
                    ocr_text = pytesseract.image_to_string(Image.open(img_path))
                    full_text += f"\n[Page {page_num + 1} - OCR]\n{ocr_text}"
                finally:
                    if os.path.exists(img_path):
                        os.remove(img_path)
        doc.close()
        return full_text.strip()

    def _extract_word(self, file_path: str) -> str:
        """
        Extract text from Word (.docx) documents.
        Extracts both paragraphs and table content.

        Args:
            file_path: Path to the Word document.

        Returns:
            Extracted text with paragraphs and tables.
        """
        doc = docx.Document(file_path)
        paragraphs = [para.text for para in doc.paragraphs if para.text.strip()]
        # Also extract tables
        for table in doc.tables:
            for row in table.rows:
                row_text = " | ".join(
                    [cell.text.strip() for cell in row.cells if cell.text.strip()]
                )
                if row_text:
                    paragraphs.append(row_text)
        return "\n".join(paragraphs)

    def _extract_excel(self, file_path: str) -> str:
        """
        Extract text from Excel (.xlsx) files.
        Reads all sheets and formats rows as pipe-separated values.

        Args:
            file_path: Path to the Excel file.

        Returns:
            Extracted text with sheet markers.
        """
        wb = openpyxl.load_workbook(file_path, data_only=True)
        full_text = ""
        for sheet_name in wb.sheetnames:
            sheet = wb[sheet_name]
            full_text += f"\n[Sheet: {sheet_name}]\n"
            for row in sheet.iter_rows(values_only=True):
                row_text = " | ".join(
                    [str(cell) for cell in row if cell is not None]
                )
                if row_text.strip():
                    full_text += row_text + "\n"
        return full_text.strip()

    def _extract_image(self, file_path: str) -> str:
        """
        Extract text from images using Tesseract OCR.

        Args:
            file_path: Path to the image file.

        Returns:
            OCR-extracted text.
        """
        image = Image.open(file_path)
        text = pytesseract.image_to_string(image)
        return text.strip()

    def chunk_text(
        self, text: str, chunk_size: int = 500, overlap: int = 100
    ) -> List[str]:
        """
        Split text into overlapping chunks for embedding.

        Args:
            text: The full text to split.
            chunk_size: Number of words per chunk.
            overlap: Number of overlapping words between adjacent chunks.

        Returns:
            List of text chunks.
        """
        words = text.split()
        chunks = []
        start = 0
        while start < len(words):
            end = start + chunk_size
            chunk = " ".join(words[start:end])
            if chunk.strip():
                chunks.append(chunk)
            start += chunk_size - overlap
        return chunks
