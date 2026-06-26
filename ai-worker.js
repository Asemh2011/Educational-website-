// ai-worker.js - إصدار بأسئلة فهمية متنوعة
self.onmessage = function(e) {
    const text = e.data.text;
    const paragraphs = text.split(/\n\s*\n/).filter(p => p.trim().length > 20);
    const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
    
    // 1. توليد ملخص (اختيار 15 جملة مهمة)
    const summary = generateSummary(sentences);
    
    // 2. توليد 30 سؤالاً فهمياً متنوعاً
    let questions = [];
    const templates = [
        (para, idx) => ({ q: `ماذا قال الكاتب في الفقرة التي تبدأ بـ "${para.slice(0, 20)}..."؟`, correct: para }),
        (para, idx) => ({ q: `هل هذه الفقرة تشرح سبباً أم نتيجة؟`, correct: para }),
        (para, idx) => ({ q: `ما هو الموضوع الرئيسي الذي ناقشته الفقرة السابقة؟`, correct: para }),
        (para, idx) => ({ q: `أي من العبارات التالية تلخص الفكرة الأساسية في هذا الجزء؟`, correct: para }),
        (para, idx) => ({ q: `ماذا يستنتج القارئ من هذه المعلومات؟`, correct: para }),
        (para, idx) => ({ q: `ما الدليل الذي قدمه الكاتب لدعم وجهة نظره هنا؟`, correct: para }),
        (para, idx) => ({ q: `هل يتفق هذا النص مع الفكرة الشائعة أم يخالفها؟`, correct: para })
    ];
    
    // نأخذ فقرات كافية
    const selectedParas = paragraphs.slice(0, 30);
    selectedParas.forEach((para, idx) => {
        const template = templates[idx % templates.length];
        const base = template(para, idx);
        // استخراج كلمات مفتاحية للخيارات الخاطئة من فقرات أخرى
        const wrongOptions = paragraphs
            .filter(p => p !== para)
            .sort(() => Math.random() - 0.5)
            .slice(0, 3)
            .map(p => p.length > 50 ? p.slice(0, 50) + '...' : p);
        
        // بناء الخيارات (4 خيارات)
        let options = [base.correct, ...wrongOptions];
        // التأكد من أن لدينا 4 خيارات
        while (options.length < 4) {
            options.push(`خيار إضافي ${options.length + 1}`);
        }
        // خلط الخيارات وتحديد مكان الصحيح
        const shuffled = shuffleArray(options);
        const correctIndex = shuffled.indexOf(base.correct);
        
        questions.push({
            id: idx + 1,
            question: base.q,
            options: shuffled,
            correct: correctIndex // الآن الرقم عشوائي وليس 0 دائماً
        });
    });
    
    // إذا لم توجد فقرات كافية، نستخدم الجمل
    if (questions.length < 10) {
        sentences.slice(0, 30).forEach((s, idx) => {
            const wrongs = sentences.filter(s2 => s2 !== s).sort(() => Math.random() - 0.5).slice(0, 3);
            let opts = [s, ...wrongs];
            while (opts.length < 4) opts.push(`خيار ${opts.length+1}`);
            const shuffled = shuffleArray(opts);
            questions.push({
                id: idx + 1,
                question: `ما هي الفكرة الرئيسية في هذه الجملة؟`,
                options: shuffled,
                correct: shuffled.indexOf(s)
            });
        });
    }
    
    // اقتطاع إلى 30 سؤالاً وخلطها
    questions = shuffleArray(questions).slice(0, 30);
    
    self.postMessage({
        summary: {
            full: summary,
            title: sentences[0]?.slice(0, 50) || 'ملخص المستند',
            keyPoints: sentences.slice(0, 5).map(s => s.trim())
        },
        questions: questions
    });
};

// دوال مساعدة
function generateSummary(sentences) {
    const important = ['مهم', 'رئيسي', 'أساسي', 'يجب', 'نتيجة', 'لذلك', 'بالتالي', 'خلاصة', 'الهدف', 'يمثل', 'يتضمن', 'جوهر'];
    const scored = sentences.map(s => {
        let score = s.split(' ').filter(w => important.includes(w)).length * 2;
        if (s.split(' ').length > 15) score += 2;
        return { s, score };
    });
    scored.sort((a, b) => b.score - a.score);
    const top = scored.slice(0, 15).map(item => item.s);
    return top.join(' ') || sentences.join(' ');
}

function shuffleArray(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}