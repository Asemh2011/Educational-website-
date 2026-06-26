// pdf-worker.js - استخراج النص من ملفات PDF
self.onmessage = async function(e) {
  const file = e.data.file;
  
  try {
    // قراءة الملف كـ ArrayBuffer
    const arrayBuffer = await file.arrayBuffer();
    
    // استخدام مكتبة PDF.js المدمجة (سنستخدمها عبر CDN)
    // لكن بما أننا في Worker، سنستخدم importScripts
    importScripts('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js');
    
    // تهيئة PDF.js
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    
    // تحميل ملف PDF
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    let fullText = '';
    
    // استخراج النص من كل صفحة
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items.map(item => item.str).join(' ');
      fullText += pageText + '\n\n';
    }
    
    // إرسال النص المستخرج
    self.postMessage({
      text: fullText.trim() || 'لم يتم العثور على نص في هذا الملف',
      success: true
    });
    
  } catch (error) {
    self.postMessage({
      text: 'حدث خطأ في قراءة ملف PDF: ' + error.message,
      success: false
    });
  }
};