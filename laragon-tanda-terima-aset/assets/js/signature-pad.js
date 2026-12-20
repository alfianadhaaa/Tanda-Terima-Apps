// Kanvas Tanda Tangan Digital Lokal (Mouse, Touch, Pen)
(function (global) {
  global.initSignaturePad = function (canvasId, inputId, clearBtnId) {
    const canvas = document.getElementById(canvasId);
    const input = document.getElementById(inputId);
    if (!canvas || !input) return;
    const ctx = canvas.getContext('2d');
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#0F172A';

    if (input.value && input.value.startsWith('data:image/')) {
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      img.src = input.value;
    }

    let drawing = false;
    const getPos = (e) => {
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      return {
        x: (e.clientX - rect.left) * scaleX,
        y: (e.clientY - rect.top) * scaleY,
      };
    };

    canvas.addEventListener('pointerdown', (e) => {
      drawing = true;
      canvas.setPointerCapture(e.pointerId);
      const p = getPos(e);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!drawing) return;
      const p = getPos(e);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    });
    const finish = () => {
      if (!drawing) return;
      drawing = false;
      input.value = canvas.toDataURL('image/png');
    };
    canvas.addEventListener('pointerup', finish);
    canvas.addEventListener('pointercancel', finish);

    if (clearBtnId) {
      const btn = document.getElementById(clearBtnId);
      if (btn) {
        btn.addEventListener('click', () => {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          input.value = '';
        });
      }
    }
  };
})(window);
