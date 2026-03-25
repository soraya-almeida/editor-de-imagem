// ==========================================
// 🖼️ CONFIGURAÇÃO INICIAL E ESTADO
// ==========================================
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

let bgImage = null;
let elements = []; // Armazena os textos da imagem atual
let selected = null; // Texto sendo arrastado

// LOTE
let images = [];
let currentIndex = 0;
let projects = []; // Armazena o estado (textos) de cada imagem do lote

// ==========================================
// 📏 FORMATO, RESOLUÇÃO E AJUSTE VISUAL
// ==========================================
function setFormat(type) {
  const resolution = parseInt(document.getElementById("resolution").value);
  let width, height;

  if (type === "square") { width = resolution; height = resolution; }
  if (type === "story") { width = Math.round(resolution * 9 / 16); height = resolution; }
  if (type === "landscape") { width = resolution; height = Math.round(resolution * 9 / 16); }

  canvas.width = width;
  canvas.height = height;
  fitCanvasToContainer();
  updateSizeInfo();
  draw();
}

function fitCanvasToContainer() {
  const container = document.querySelector(".editor");
  if (!container) return;
  const scale = Math.min(container.clientWidth / canvas.width, container.clientHeight / canvas.height);
  canvas.style.transform = `scale(${scale})`;
  canvas.style.transformOrigin = "center";
}
window.addEventListener("resize", fitCanvasToContainer);

function updateSizeInfo() {
  const el = document.getElementById("sizeInfo");
  if (el) el.innerText = `Tamanho Exportação: ${canvas.width} x ${canvas.height}`;
}

// ==========================================
// 📤 UPLOAD EM MASSA
// ==========================================
document.getElementById("upload").addEventListener("change", (e) => {
  const files = Array.from(e.target.files).slice(0, 100); // Limite de 100 fotos
  if (files.length === 0) return;
  
  images = files;
  currentIndex = 0;
  // Cria um projeto vazio para cada imagem
  projects = images.map(() => ({ elements: [] }));
  loadCurrentImage();
});

function loadCurrentImage() {
  if (!images[currentIndex]) return;
  const file = images[currentIndex];
  const img = new Image();
  img.onload = () => {
    bgImage = img;
    // Carrega os textos salvos para esta imagem específica
    elements = projects[currentIndex].elements;
    draw();
    updateCounter();
  };
  img.src = URL.createObjectURL(file);
}

// ==========================================
// ➡️ NAVEGAÇÃO DO LOTE
// ==========================================
function nextImage() { if (currentIndex < images.length - 1) { saveCurrentState(); currentIndex++; loadCurrentImage(); } }
function prevImage() { if (currentIndex > 0) { saveCurrentState(); currentIndex--; loadCurrentImage(); } }
function updateCounter() { document.getElementById("counter").innerText = `${currentIndex + 1} / ${images.length}`; }
function saveCurrentState() { if (projects[currentIndex]) projects[currentIndex].elements = elements; }

// ==========================================
// ✏️ GESTÃO DE TEXTO
// ==========================================
function addText() {
  const textContent = document.getElementById("text").value;
  if (!textContent.trim()) return; // Não adiciona texto vazio

  elements.push({
    text: textContent,
    x: canvas.width / 2, // Inicia no centro horizontal
    y: canvas.height / 2, // Inicia no centro vertical
    size: 50,
    color: document.getElementById("color").value,
    font: document.getElementById("font").value
  });
  
  document.getElementById("text").value = ""; // Limpa o campo
  draw();
}

// ==========================================
// 🎨 MOTOR DE DESENHO (Onde a mágica acontece)
// ==========================================

// Função auxiliar para desenhar o texto com QUEBRA DE LINHA E CONTORNO CLEAN


// FUNÇÃO DE DESENHO COM CONTORNO DINÂMICO
function drawStyledMultilineText(context, text, x, y, maxWidth, lineHeight) {
  const lines = text.split("\n");
  
  // Captura o valor do slider de contorno
  const strokeWeight = parseFloat(document.getElementById("strokeWeight").value);
  
  // Configuração do Contorno
  context.strokeStyle = "#000000"; // Cor do contorno fixa em preto para o visual clean
  context.lineWidth = strokeWeight; 
  context.lineJoin = "round";
  context.miterLimit = 2;

  lines.forEach((line) => {
    let words = line.split(" ");
    let currentLine = "";
    
    for (let n = 0; n < words.length; n++) {
      let testLine = currentLine + words[n] + " ";
      let testWidth = context.measureText(testLine).width;
      
      if (testWidth > maxWidth && n > 0) {
        // Só desenha o contorno se o peso for maior que 0
        if (strokeWeight > 0) context.strokeText(currentLine, x, y);
        context.fillText(currentLine, x, y);
        
        currentLine = words[n] + " ";
        y += lineHeight;
      } else {
        currentLine = testLine;
      }
    }
    if (strokeWeight > 0) context.strokeText(currentLine, x, y);
    context.fillText(currentLine, x, y);
    y += lineHeight;
  });
}

// ATUALIZE TAMBÉM A FUNÇÃO DRAW PARA REPASSAR AS INFO CORRETAS
function draw() {
  if (!canvas.width || !canvas.height) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  if (bgImage) ctx.drawImage(bgImage, 0, 0, canvas.width, canvas.height);

  elements.forEach(el => {
    ctx.fillStyle = el.color;
    ctx.font = `${el.size}px ${el.font}`;
    ctx.textBaseline = "middle";

    const maxWidth = canvas.width * 0.9;
    const lineHeight = el.size * 1.2;
    
    drawStyledMultilineText(ctx, el.text, el.x, el.y, maxWidth, lineHeight);
  });
}

// ==========================================
// 🖱️ INTERAÇÃO (ARRASTAR)
// ==========================================
canvas.addEventListener("mousedown", (e) => {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  const mouseX = (e.clientX - rect.left) * scaleX;
  const mouseY = (e.clientY - rect.top) * scaleY;

  // Encontra o texto clicado (aproximação da área)
  selected = elements.find(el => 
    mouseX > el.x - (canvas.width * 0.2) && mouseX < el.x + (canvas.width * 0.2) && 
    mouseY > el.y - el.size && mouseY < el.y + el.size
  );
});

canvas.addEventListener("mousemove", (e) => {
  if (selected) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    selected.x = (e.clientX - rect.left) * scaleX;
    selected.y = (e.clientY - rect.top) * scaleY;
    draw(); // Redesenha enquanto arrasta
  }
});

canvas.addEventListener("mouseup", () => { selected = null; saveCurrentState(); });

// ==========================================
// 🛠️ FERRAMENTAS
// ==========================================
function centerText() {
  if (!elements.length) return;
  let el = elements[elements.length - 1]; // Pega o último texto adicionado
  el.x = canvas.width / 2;
  el.y = canvas.height / 2;
  ctx.textAlign = "center"; // Alinhamento centralizado
  draw();
  ctx.textAlign = "left"; // Reseta para o padrão
}

function zoomIn() { if (elements.length) { elements[elements.length-1].size += 5; draw(); } }
function zoomOut() { if (elements.length) { elements[elements.length-1].size -= 5; draw(); } }

// ==========================================
// 💾 EXPORTAÇÃO (DOWNLOAD)
// ==========================================

// Download da imagem atual
function download() {
  if (!bgImage) return;
  saveCurrentState();
  const link = document.createElement("a");
  link.download = `imagem_editada_${currentIndex + 1}.png`;
  link.href = canvas.toDataURL("image/png", 1.0);
  link.click();
}

// Download de todo o lote em ZIP
async function downloadZip() {
  if (images.length === 0) return;
  saveCurrentState(); // Garante que a imagem atual foi salva no array projects
  
  const zip = new JSZip();
  const btn = document.querySelector("button[onclick='downloadZip()']");
  btn.innerText = "Processando...";
  btn.disabled = true;

  for (let i = 0; i < images.length; i++) {
    const img = new Image();
    img.src = URL.createObjectURL(images[i]);
    
    await new Promise(resolve => {
      img.onload = () => {
        // Cria um canvas temporário na resolução real da exportação
        const tempCanvas = document.createElement("canvas");
        const tempCtx = tempCanvas.getContext("2d");
        
        tempCanvas.width = canvas.width;
        tempCanvas.height = canvas.height;
        
        // 1. Desenha o fundo
        tempCtx.drawImage(img, 0, 0, tempCanvas.width, tempCanvas.height);

        // 2. Desenha os textos do projeto 'i' COM O ESTILO (CONTORNO)
        projects[i].elements.forEach(el => {
          tempCtx.fillStyle = el.color;
          tempCtx.font = `${el.size}px ${el.font}`;
          tempCtx.textBaseline = "middle";
          
          const maxWidth = tempCanvas.width * 0.9;
          const lineHeight = el.size * 1.2;
          
          // USA A MESMA FUNÇÃO DE DESENHO DO EDITOR (com contorno)
          drawStyledMultilineText(tempCtx, el.text, el.x, el.y, maxWidth, lineHeight);
        });

        // 3. Adiciona ao ZIP
        tempCanvas.toBlob(blob => {
          zip.file(`imagem_${i + 1}.png`, blob);
          URL.revokeObjectURL(img.src); // Libera memória
          resolve();
        }, "image/png", 0.95);
      };
    });
  }
  
  // Gera e baixa o ZIP
  const content = await zip.generateAsync({ type: "blob" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(content);
  a.download = "lote_imagens_editadas.zip";
  a.click();
  
  btn.innerText = "Baixar Tudo (ZIP)";
  btn.disabled = false;
}