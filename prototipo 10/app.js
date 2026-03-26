// ==========================================
// 🖼️ CONFIGURAÇÃO INICIAL E ESTADO
// ==========================================
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

let bgImage = null;
let selected = null; // Texto sendo arrastado

// LOTE
let images = [];
let currentIndex = 0;
let projects = []; // Armazena apenas { bgSrc } de cada imagem

// NOVO: ESTADO GLOBAL PARA SINCRONIZAÇÃO
let globalTextStyle = {
  font: "Arial",
  size: 50,
  color: "#ffffff",
  strokeWeight: 2,
  // Posição padrão (será ajustada no setFormat)
  x: canvas.width / 2 || 500, 
  y: canvas.height / 2 || 500
};

let globalCsvPhrases = []; // Armazena as frases do CSV
let globalManualTexts = []; // Textos adicionados via textarea (aparecem em TODAS)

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
  
  // Atualiza posição global para o novo centro
  globalTextStyle.x = canvas.width / 2;
  globalTextStyle.y = canvas.height / 2;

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
// 📤 UPLOAD EM MASSA (IMAGENS E CSV)
// ==========================================
document.getElementById("upload").addEventListener("change", (e) => {
  const files = Array.from(e.target.files).slice(0, 100); 
  if (files.length === 0) return;
  
  images = files;
  currentIndex = 0;
  // Salva os ObjectURLs das imagens
  projects = images.map((file) => ({ bgSrc: URL.createObjectURL(file) }));
  
  loadCurrentImage();
});

// Manipulação do CSV
function handleCSV(input) {
  const file = input.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(e) {
    const text = e.target.result;
    // Divide por vírgula e limpa
    globalCsvPhrases = text.split(',').map(phrase => phrase.trim()).filter(p => p !== "");
    document.getElementById("csvStatus").innerText = `${globalCsvPhrases.length} frases carregadas!`;
    draw(); // Redesenha a atual com a frase correspondente
  };
  reader.readAsText(file);
}

function loadCurrentImage() {
  if (!projects[currentIndex]) return;
  const img = new Image();
  img.onload = () => {
    bgImage = img;
    draw();
    updateCounter();
  };
  img.src = projects[currentIndex].bgSrc;
}

// ==========================================
// ➡️ NAVEGAÇÃO DO LOTE
// ==========================================
function nextImage() { if (currentIndex < images.length - 1) { currentIndex++; loadCurrentImage(); } }
function prevImage() { if (currentIndex > 0) { currentIndex--; loadCurrentImage(); } }
function updateCounter() { document.getElementById("counter").innerText = `${currentIndex + 1} / ${images.length}`; }

// ==========================================
// ✏️ GESTÃO DE TEXTO E ATUALIZAÇÃO GLOBAL
// ==========================================

// Função central: Lê os controles e atualiza o estado global
function updateGlobalStyleFromControls() {
  globalTextStyle.font = document.getElementById("font").value;
  globalTextStyle.color = document.getElementById("color").value;
  globalTextStyle.strokeWeight = parseFloat(document.getElementById("strokeWeight").value);
}

// Chama isso sempre que um controle (slider, color, font) mudar
function updateAllAndDraw() {
  updateGlobalStyleFromControls();
  draw();
}

function addManualText() {
  const textContent = document.getElementById("text").value;
  if (!textContent.trim()) return;
  globalManualTexts.push(textContent);
  document.getElementById("text").value = ""; 
  draw();
}

// Ferramentas globais
function centerAllText() {
  globalTextStyle.x = canvas.width / 2;
  globalTextStyle.y = canvas.height / 2;
  draw();
}

function zoomInAll() { globalTextStyle.size += 5; draw(); }
function zoomOutAll() { globalTextStyle.size -= 5; draw(); }


// ==========================================
// 🎨 MOTOR DE DESENHO (USANDO ESTILO GLOBAL)
// ==========================================

function drawStyledMultilineText(context, text, style, maxWidth, lineHeight) {
  const lines = text.split("\n");
  
  context.strokeStyle = "#000000"; // Cor do contorno fixa
  context.lineWidth = style.strokeWeight; 
  context.lineJoin = "round";
  context.miterLimit = 2;
  context.fillStyle = style.color;
  context.font = `${style.size}px ${style.font}`;
  context.textAlign = "center"; // Sempre centralizado internamente
  context.textBaseline = "middle";

  let y = style.y;
  let x = style.x;

  lines.forEach((line) => {
    let words = line.split(" ");
    let currentLine = "";
    
    for (let n = 0; n < words.length; n++) {
      let testLine = currentLine + words[n] + " ";
      let testWidth = context.measureText(testLine).width;
      
      if (testWidth > maxWidth && n > 0) {
        if (style.strokeWeight > 0) context.strokeText(currentLine, x, y);
        context.fillText(currentLine, x, y);
        
        currentLine = words[n] + " ";
        y += lineHeight;
      } else {
        currentLine = testLine;
      }
    }
    if (style.strokeWeight > 0) context.strokeText(currentLine, x, y);
    context.fillText(currentLine, x, y);
    y += lineHeight;
  });
}

function draw() {
  if (!canvas.width || !canvas.height) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (bgImage) ctx.drawImage(bgImage, 0, 0, canvas.width, canvas.height);

  const maxWidth = canvas.width * 0.9;
  const lineHeight = globalTextStyle.size * 1.2;

  // 1. Desenha o texto do CSV correspondente à imagem atual
  if (globalCsvPhrases.length > 0) {
    const text = globalCsvPhrases[currentIndex % globalCsvPhrases.length];
    drawStyledMultilineText(ctx, text, globalTextStyle, maxWidth, lineHeight);
  }

  // 2. Desenha textos manuais (se houver, com um pequeno deslocamento para não sobrepor)
  globalManualTexts.forEach((text, index) => {
    const manualStyle = { ...globalTextStyle, y: globalTextStyle.y + (globalTextStyle.size * 1.5 * (index + 1)) };
    drawStyledMultilineText(ctx, text, manualStyle, maxWidth, lineHeight);
  });
}

// ==========================================
// 🖱️ INTERAÇÃO (ARRASTAR - SINCRONIZADO)
// ==========================================
canvas.addEventListener("mousedown", (e) => {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  const mouseX = (e.clientX - rect.left) * scaleX;
  const mouseY = (e.clientY - rect.top) * scaleY;

  // Verifica se clicou próximo à área do texto global
  if (Math.abs(mouseX - globalTextStyle.x) < (canvas.width * 0.3) && 
      Math.abs(mouseY - globalTextStyle.y) < globalTextStyle.size) {
    selected = globalTextStyle;
  }
});

canvas.addEventListener("mousemove", (e) => {
  if (selected) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    selected.x = (e.clientX - rect.left) * scaleX;
    selected.y = (e.clientY - rect.top) * scaleY;
    draw(); // Redesenha em tempo real
  }
});

canvas.addEventListener("mouseup", () => { selected = null; });

// ==========================================
// 💾 EXPORTAÇÃO (DOWNLOAD)
// ==========================================

function download() {
  if (!bgImage) return;
  const link = document.createElement("a");
  link.download = `imagem_editada_${currentIndex + 1}.png`;
  link.href = canvas.totoDataURL("image/png", 1.0);
  link.click();
}

async function downloadZip() {
  if (images.length === 0) return;
  
  const zip = new JSZip();
  const btn = document.querySelector("button[onclick='downloadZip()']");
  btn.innerText = "Processando Lote...";
  btn.disabled = true;

  for (let i = 0; i < projects.length; i++) {
    const img = new Image();
    img.src = projects[i].bgSrc; // Usa o ObjectURL salvo
    
    await new Promise(resolve => {
      img.onload = () => {
        const tempCanvas = document.createElement("canvas");
        const tempCtx = tempCanvas.getContext("2d");
        tempCanvas.width = canvas.width;
        tempCanvas.height = canvas.height;
        
        // Fundo
        tempCtx.drawImage(img, 0, 0, tempCanvas.width, tempCanvas.height);

        const maxWidth = tempCanvas.width * 0.9;
        const lineHeight = globalTextStyle.size * 1.2;

        // Texto do CSV usando o ESTILO GLOBAL
        if (globalCsvPhrases.length > 0) {
          const text = globalCsvPhrases[i % globalCsvPhrases.length];
          drawStyledMultilineText(tempCtx, text, globalTextStyle, maxWidth, lineHeight);
        }

        // Textos manuais
        globalManualTexts.forEach((text, index) => {
            const manualStyle = { ...globalTextStyle, y: globalTextStyle.y + (globalTextStyle.size * 1.5 * (index + 1)) };
            drawStyledMultilineText(tempCtx, text, manualStyle, maxWidth, lineHeight);
        });

        // Adiciona ao ZIP
        tempCanvas.toBlob(blob => {
          zip.file(`imagem_${i + 1}.png`, blob);
          resolve();
        }, "image/png", 0.95);
      };
    });
  }
  
  const content = await zip.generateAsync({ type: "blob" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(content);
  a.download = "lote_imagens_sincronizadas.zip";
  a.click();
  
  btn.innerText = "Baixar Tudo (ZIP)";
  btn.disabled = false;
}