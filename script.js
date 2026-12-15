const canvas = document.getElementById('manuscriptCanvas');
const ctx = canvas.getContext('2d');

const textInput = document.getElementById('textInput');
const fontSelect = document.getElementById('fontSelect');
const fontSize = document.getElementById('fontSize');
const inkColor = document.getElementById('inkColor');
const paperStyle = document.getElementById('paperStyle');
const downloadBtn = document.getElementById('downloadBtn');

function drawManuscript() {
    // 1. رسم خلفية الورق
    ctx.fillStyle = paperStyle.value;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // إضافة تأثير التعتيق عند الحواف
    const gradient = ctx.createRadialGradient(
        canvas.width / 2, canvas.height / 2, 100,
        canvas.width / 2, canvas.height / 2, 500
    );
    gradient.addColorStop(0, 'rgba(0,0,0,0)');
    gradient.addColorStop(1, 'rgba(60, 40, 20, 0.35)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 2. رسم إطار المخطوطة المزدوج (الجدول)
    ctx.strokeStyle = '#7a1c1c'; // لون الإطار الأحمر التراثي
    ctx.lineWidth = 3;
    ctx.strokeRect(30, 30, canvas.width - 60, canvas.height - 60);
    
    ctx.strokeStyle = '#8a6d3b'; // إطار ذهبي داخلي
    ctx.lineWidth = 1.5;
    ctx.strokeRect(38, 38, canvas.width - 76, canvas.height - 76);

    // 3. إعداد وكتابة النص
    const text = textInput.value || "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ";
    ctx.fillStyle = inkColor.value;
    ctx.font = `${fontSize.value}px ${fontSelect.value}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // تقسيم النص إلى أسطر
    const lines = text.split('\n');
    const lineHeight = parseInt(fontSize.value) * 1.6;
    const totalHeight = lines.length * lineHeight;
    let startY = (canvas.height - totalHeight) / 2 + (lineHeight / 2);

    lines.forEach((line, index) => {
        ctx.fillText(line, canvas.width / 2, startY + (index * lineHeight));
    });
}

// تحديث اللوحة عند أي تغيير
[textInput, fontSelect, fontSize, inkColor, paperStyle].forEach(el => {
    el.addEventListener('input', drawManuscript);
});

// تحميل الصورة
downloadBtn.addEventListener('click', () => {
    const link = document.createElement('a');
    link.download = 'manuscript.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
});

// التأكد من تحميل الخطوط قبل الرسم الأولي
document.fonts.ready.then(() => {
    drawManuscript();
});
