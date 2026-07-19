import pdfParse from 'pdf-parse/lib/pdf-parse.js';
import mammoth from 'mammoth';

/**
 * Extracts raw text from an uploaded resume buffer.
 * Supports PDF and DOCX. Throws a descriptive error for anything else.
 */
export async function extractResumeText(buffer, mimetype, originalName = '') {
  const ext = originalName.split('.').pop()?.toLowerCase();

  if (mimetype === 'application/pdf' || ext === 'pdf') {
    const result = await pdfParse(buffer);
    return normalize(result.text);
  }

  if (
    mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    ext === 'docx'
  ) {
    const result = await mammoth.extractRawText({ buffer });
    return normalize(result.value);
  }

  const err = new Error('Unsupported file type. Please upload a PDF or DOCX resume.');
  err.status = 400;
  throw err;
}

function normalize(text) {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
