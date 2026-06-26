// ocr-worker.js - استخراج النص من الصور
self.onmessage = async function(e) {
  const file = e.data.file;
  
  try {
    // تحويل الصورة إلى Base64
    const imageUrl = URL.createObjectURL(file);
    
    // استخدام Tesseract.js لاستخراج النص
    importScripts('https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js');
    
    const result = await Tesseract.recognize(
      imageUrl,
      'ara+eng', // العربية والإنجليزية
      {
        logger: (m) => console.log(m)
      }
    );
    
    const extractedText = result.data.text;
    
    self.postMessage({
      text: extractedText.trim() || 'لم يتم العثور على نص في هذه الصورة',
      success: true
    });
    
  } catch (error) {
    self.postMessage({
      text: 'حدث خطأ في قراءة الصورة: ' + error.message,
      success: false
    });
  }
};