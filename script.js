// ==========================================
// script.js - نسخة PDF تعمل في الصفحة الرئيسية
// ==========================================

const uploadArea = document.getElementById('uploadArea');
const fileInput = document.getElementById('fileInput');
const loading = document.getElementById('loading');
const resultDiv = document.getElementById('result');

let extractedText = '';
let summaryData = {};
let questions = [];

function safeDisplay(element, value) {
  if (element) element.style.display = value;
}

if (uploadArea && fileInput) {
  uploadArea.addEventListener('click', () => fileInput.click());
  
  fileInput.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    safeDisplay(uploadArea, 'none');
    safeDisplay(loading, 'block');
    safeDisplay(resultDiv, 'none');
    
    try {
      const fileType = file.type;
      let text = '';
      
      // 1. استخراج النص (PDF في الصفحة الرئيسية، الصور في Worker)
      if (fileType === 'application/pdf') {
        // PDF: معالجة مباشرة في الصفحة الرئيسية (حل مشكلة document is not defined)
        text = await extractPDFTextDirect(file);
      } else if (fileType.startsWith('image/')) {
        // الصور: معالجة في Worker (كما كانت)
        text = await extractImageText(file);
      } else {
        alert('نوع الملف غير مدعوم');
        safeDisplay(uploadArea, 'block');
        safeDisplay(loading, 'none');
        return;
      }
      
      if (!text || text.length < 10) {
        alert('لم يتم العثور على نص كافٍ في هذا الملف.');
        safeDisplay(uploadArea, 'block');
        safeDisplay(loading, 'none');
        return;
      }
      
      extractedText = text;
      
      // 2. معالجة الذكاء الاصطناعي
      const aiResult = await processWithAI(text);
      summaryData = aiResult.summary;
      questions = aiResult.questions;
      
      localStorage.setItem('summary', JSON.stringify(summaryData));
      localStorage.setItem('questions', JSON.stringify(questions));
      localStorage.setItem('fullText', text);
      
      safeDisplay(loading, 'none');
      safeDisplay(resultDiv, 'block');
      
    } catch (error) {
      alert('حدث خطأ أثناء المعالجة: ' + error.message);
      safeDisplay(loading, 'none');
      safeDisplay(uploadArea, 'block');
    }
  });
}

// ===== دالة استخراج PDF (تعمل في الصفحة الرئيسية، وليس في Worker) =====
async function extractPDFTextDirect(file) {
  try {
    const arrayBuffer = await file.arrayBuffer();
    // استخدام pdfjsLib المتاحة من index.html
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    let fullText = '';
    
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items.map(item => item.str).join(' ');
      fullText += pageText + '\n\n';
    }
    
    return fullText.trim() || 'لم يتم العثور على نص في هذا الملف';
  } catch (error) {
    throw new Error('فشل في قراءة PDF: ' + error.message);
  }
}

// ===== دالة استخراج الصور (تعمل في Worker كما هي) =====
async function extractImageText(file) {
  return new Promise((resolve, reject) => {
    const worker = new Worker('ocr-worker.js');
    worker.postMessage({ file });
    worker.onmessage = (e) => {
      if (e.data.success === false) reject(new Error(e.data.text));
      else resolve(e.data.text);
      worker.terminate();
    };
    worker.onerror = () => reject(new Error('فشل في تحميل OCR'));
  });
}

// ===== معالجة الذكاء الاصطناعي (في Worker) =====
async function processWithAI(text) {
  return new Promise((resolve, reject) => {
    const worker = new Worker('ai-worker.js');
    worker.postMessage({ text });
    worker.onmessage = (e) => {
      resolve(e.data);
      worker.terminate();
    };
    worker.onerror = () => reject(new Error('فشل في تحميل الذكاء الاصطناعي'));
  });
}

// ===== دوال الأزرار =====
function showSummary() {
  window.location.href = 'summary.html';
}

function startGame() {
  window.location.href = 'game.html';
}

console.log('✅ الموقع يعمل الآن مع PDF في الصفحة الرئيسية!');