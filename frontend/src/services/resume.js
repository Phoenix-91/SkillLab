import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

GlobalWorkerOptions.workerSrc = workerUrl;

export async function readResume(file) {
  const task = getDocument({ data: await file.arrayBuffer(), isEvalSupported: false });
  let text = '';
  try {
    const pdf = await task.promise;
    for (let i = 1; i <= pdf.numPages && text.length < 24000; i++) {
      const page = await pdf.getPage(i);
      const { items } = await page.getTextContent();
      for (const item of items) {
        if (item.str) text += item.str + (item.hasEOL ? '\n' : ' ');
        if (text.length >= 24000) break;
      }
      text += '\n';
      page.cleanup();
    }
  } catch (error) {
    if (error.name === 'PasswordException') throw Error('Choose an unlocked PDF.');
    throw Error('Cannot open this PDF. Try exporting it again.');
  } finally {
    await task.destroy();
  }
  if (!text.trim()) throw Error('Choose a PDF with selectable text. Scanned images need OCR first.');
  return text.trim().slice(0, 24000);
}
