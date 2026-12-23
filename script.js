/* =========================================================
   GEEKSTORM LOWER THIRDS v3 - MASTER SCRIPT (CORRIGIDO)
   ========================================================= */

let cachedAvatarCanvas = null; 
let cachedLogoCanvas = null;   
let renderPending = false;
let isAnimating = false;
let animFrameId = null;

let COLOR_BLUE = '#094069';         
let COLOR_BLUE_DARK = '#052640';    
let COLOR_YELLOW = '#faba09';       
let COLOR_WHITE = '#ffffff';        
let LOGO_PATH = 'logo/logo.png';

const ANIM_DURATION_MS = 7000; 

// --- ESTADOS DE VISUALIZAÇÃO ---
let currentViewMode = 'host'; // 'host' (padrão) ou 'social' (redes sociais)
let activeSocialPlatform = null;

const THEMES = {
    default: { blue: '#094069', dark: '#052640', yellow: '#faba09', white: '#ffffff', logo: 'logo/logo.png' },
    gs_podcast: { blue: '#094069', dark: '#052640', yellow: '#faba09', white: '#ffffff', logo: 'logo/GS-Pod-Logo.png' },
    fora_consola: { blue: '#000000', dark: '#094069', yellow: '#f3b509', white: '#faba09', logo: 'logo/ForaDaConsola-logo.png' },
    ficha_tecnica: { blue: '#094069', dark: '#eeeeee', yellow: '#faba09', white: '#faba09', logo: 'logo/FichaTecnica-logo.png' },
    ntsc: { blue: '#00010b', dark: '#024101', yellow: '#aa9405', white: '#337032', logo: 'logo/NTSC-logo.png' },
    discussio_dorayakis: { blue: '#f6e7d5', dark: '#dbae97', yellow: '#432a19', white: '#432a19', logo: 'logo/DD-logo.png' }
};

const SOCIAL_CONFIG = {
    youtube:   { text: '@GeekStormPT', icon: 'youtube' },
    spotify:   { text: 'Geekstorm',    icon: 'spotify' },
    patreon:   { text: 'GeekStorm',    icon: 'patreon' },
    site:      { text: 'podcast.geekstorm.pt', icon: 'site' },
    instagram: { text: 'geekstorm_pt', icon: 'instagram' },
    twitch:    { text: 'GeekStormPT',  icon: 'twitch' },
    discord:   { text: 'GeekStorm',   icon: 'discord' }
};

// Elementos do DOM
const canvas = document.getElementById('ltCanvas');
const ctx = canvas.getContext('2d', { alpha: true });
const hostNameInput = document.getElementById('hostName');
const socialHandleInput = document.getElementById('socialHandle');
const socialNetworkInput = document.getElementById('socialNetwork');
const resolutionInput = document.getElementById('resolution');
const avatarInput = document.getElementById('avatarInput');
const logoInput = document.getElementById('logoInput');
const imgScaleInput = document.getElementById('imgScale');
const scaleValText = document.getElementById('scaleVal');
const resBadge = document.getElementById('resBadge');
const podcastSelect = document.getElementById('podcastSelect');
const playAnimBtn = document.getElementById('playAnimBtn');
const recordVideoBtn = document.getElementById('recordVideoBtn');
const downloadPngBtn = document.getElementById('downloadPngBtn');
const statusMsg = document.getElementById('statusMsg');
const layoutSelect = document.getElementById('layoutSelect');

// Funções de Matemática e Utilidades
function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
function easeInCubic(t) { return t * t * t; }

function roundRect(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
}

function optimizeImageToCanvas(img, maxHeight) {
    const aspect = img.width / img.height;
    const targetHeight = Math.min(img.height, maxHeight);
    const targetWidth = Math.round(targetHeight * aspect);
    const offscreen = document.createElement('canvas');
    offscreen.width = targetWidth;
    offscreen.height = targetHeight;
    const offCtx = offscreen.getContext('2d');
    offCtx.drawImage(img, 0, 0, targetWidth, targetHeight);
    return offscreen;
}

function loadDefaultLogo() {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => { cachedLogoCanvas = optimizeImageToCanvas(img, 180); scheduleDraw(); };
    img.onerror = () => { cachedLogoCanvas = null; };
    img.src = LOGO_PATH;
}

function applyTheme(themeKey) {
    const theme = THEMES[themeKey];
    if (!theme) return;
    COLOR_BLUE = theme.blue;
    COLOR_BLUE_DARK = theme.dark;
    COLOR_YELLOW = theme.yellow;
    COLOR_WHITE = theme.white;
    LOGO_PATH = theme.logo;
    loadDefaultLogo();
}

// Função para desenhar ícones
function drawSocialIcon(ctx, type, x, y, size, color) {
    ctx.save(); 
    ctx.strokeStyle = color; 
    ctx.fillStyle = color; 
    ctx.lineWidth = size * 0.12;
    
    if (type === 'instagram') {
        roundRect(ctx, x, y, size, size, size * 0.28); ctx.stroke();
        ctx.beginPath(); ctx.arc(x + size / 2, y + size / 2, size * 0.22, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(x + size * 0.76, y + size * 0.24, size * 0.06, 0, Math.PI * 2); ctx.fill();
    } else if (type === 'youtube') {
        roundRect(ctx, x, y + size * 0.15, size, size * 0.7, size * 0.18); ctx.fill();
        ctx.fillStyle = COLOR_BLUE; ctx.beginPath();
        ctx.moveTo(x + size * 0.4, y + size * 0.32); ctx.lineTo(x + size * 0.68, y + size * 0.5); ctx.lineTo(x + size * 0.4, y + size * 0.68); ctx.closePath(); ctx.fill();
    } else if (type === 'spotify') {
        ctx.beginPath(); ctx.arc(x + size/2, y + size/2, size/2, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = COLOR_BLUE; ctx.beginPath(); ctx.moveTo(x+size*0.3, y+size*0.7); ctx.lineTo(x+size*0.7, y+size*0.5); ctx.lineTo(x+size*0.3, y+size*0.3); ctx.closePath(); ctx.fill();
    } else if (type === 'patreon') {
        ctx.beginPath(); ctx.arc(x + size/2, y + size/2, size/2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = COLOR_BLUE; ctx.beginPath(); ctx.arc(x + size/2, y + size/2, size/3, 0, Math.PI * 2); ctx.fill();
    } else if (type === 'site') {
        ctx.beginPath(); ctx.arc(x + size/2, y + size/2, size/2, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(x + size/2, y + size/2, size/4, 0, Math.PI * 2); ctx.stroke();
    } else if (type === 'twitch') {
        roundRect(ctx, x + size * 0.1, y, size * 0.8, size * 0.8, size * 0.15); ctx.stroke();
        ctx.fillRect(x + size * 0.35, y + size * 0.25, size * 0.1, size * 0.28); ctx.fillRect(x + size * 0.58, y + size * 0.25, size * 0.1, size * 0.28);
    } else if (type === 'discord') {
        roundRect(ctx, x, y, size, size, size * 0.2); ctx.fill();
        ctx.fillStyle = COLOR_BLUE; ctx.beginPath(); ctx.arc(x + size/2, y + size/2, size/2.5, 0, Math.PI*2); ctx.fill();
    } else if (type === 'twitter') {
        ctx.font = '900 ' + (size * 0.9) + 'px sans-serif'; ctx.textBaseline = 'top'; ctx.fillText('𝕏', x + size * 0.1, y);
    } else if (type === 'tiktok') {
        ctx.font = '900 ' + (size * 0.9) + 'px sans-serif'; ctx.textBaseline = 'top'; ctx.fillText('♪', x + size * 0.15, y);
    }
    ctx.restore();
}

function drawPlaceholderAvatar(ctx, x, y, width, height, scale) {
    ctx.save(); ctx.fillStyle = '#cbd5e1';
    ctx.beginPath(); ctx.arc(x + width / 2, y + height * 0.30, width * 0.24, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + width / 2, y + height * 0.95, width * 0.42, Math.PI, 0, false); ctx.fill();
    ctx.fillStyle = COLOR_YELLOW; ctx.font = 'bold ' + (16 * scale) + 'px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('TUA FOTO', x + width / 2, y + height * 0.78); ctx.restore();
}

function getAnimationProgress(elapsedMs) {
    let frameProgress = 1;
    let barProgress = 1;
    if (elapsedMs < 2500) {
        barProgress = easeOutCubic(elapsedMs / 2500);
        frameProgress = elapsedMs < 1500 ? easeOutCubic(elapsedMs / 1500) : 1;
    } else if (elapsedMs > 4000) {
        if (elapsedMs <= 6000) barProgress = 1 - easeInCubic((elapsedMs - 4000) / 2000);
        else barProgress = 0;
        if (elapsedMs < 6500) frameProgress = 1 - easeInCubic((elapsedMs - 4500) / 2000);
        else frameProgress = 0;
    }
    return { frameProgress, barProgress };
}

function drawLowerThird(frameProgress = 1, barProgress = 1) {
    const W = canvas.width; const H = canvas.height; const scale = W / 1920;
    ctx.clearRect(0, 0, W, H);
    const name = hostNameInput.value.trim() || 'Nome do Convidado';
    const handle = socialHandleInput.value.trim();
    const network = socialNetworkInput.value;
    const imgMultiplier = parseInt(imgScaleInput.value, 10) / 100;
    const layout = layoutSelect.value;
    const marginX = 65 * scale; const marginY = 60 * scale;

    // --- 1. NOVO MODO: SOCIAL BARS ---
    if (currentViewMode === 'social' && activeSocialPlatform) {
        const config = SOCIAL_CONFIG[activeSocialPlatform];
        const barW = 550 * scale; 
        const barH = 80 * scale;
        const barX = (W - barW) / 2;
        const barY_base = H - (120 * scale);
        const currentY = barY_base - (1 - frameProgress) * (barH + 60);

        if (frameProgress > 0.01) {
            ctx.save();
            ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 20 * scale;
            ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
            roundRect(ctx, barX, currentY, barW, barH, 15 * scale);
            ctx.fill();

            ctx.fillStyle = COLOR_BLUE;
            roundRect(ctx, barX, currentY, barW, barH, 15 * scale);
            ctx.fill();

            ctx.fillStyle = COLOR_YELLOW;
            roundRect(ctx, barX + barW - (12 * scale), currentY, 12 * scale, barH, 6 * scale);
            ctx.fill();

            if (barProgress > 0.6) {
                const iconSize = 38 * scale;
                const textX = barX + 65 * scale;
                const textY = currentY + barH / 2;
                drawSocialIcon(ctx, config.icon, textX - iconSize - 5, textY - iconSize/2, iconSize, COLOR_YELLOW);
                ctx.fillStyle = COLOR_WHITE;
                ctx.font = `600 ${28 * scale}px "Segoe UI", sans-serif`;
                ctx.textAlign = 'left';
                ctx.textBaseline = 'middle';
                ctx.fillText(config.text, textX, textY);
            }
            ctx.restore();
        }
    } 
    // --- 2. MODO HOST CLÁSSICO ---
    else if (layout === 'classic') {
        const frameW = 215 * scale; const frameH = 265 * scale; const frameRadius = 18 * scale;
        const maxOffsetY = frameH + marginY + (150 * scale);
        const currentOffsetY = (1 - frameProgress) * maxOffsetY;
        const frameX = marginX; const frameY = (H - marginY - frameH) + currentOffsetY;
        const barHeight = 136 * scale;
        const barY = frameY + frameH - barHeight - (10 * scale);
        const barStartX = frameX + frameW - (8 * scale);
        const nameFontSize = 46 * scale; const handleFontSize = 27 * scale;
        ctx.font = '800 ' + nameFontSize + 'px "Segoe UI", Roboto, sans-serif';
        const nameWidth = ctx.measureText(name).width;
        ctx.font = '600 ' + handleFontSize + 'px "Segoe UI", Roboto, sans-serif';
        const iconSpace = (network !== 'none' && handle) ? (36 * scale) : 0;
        const handleWidth = handle ? (ctx.measureText(handle).width + iconSpace) : 0;
        const contentWidth = Math.max(nameWidth, handleWidth);
        const paddingLeft = 44 * scale; const paddingRight = 48 * scale;
        const accentStripeWidth = 14 * scale;
        const boxWidth = Math.max(380 * scale, contentWidth + paddingLeft + paddingRight);

        if (barProgress > 0.01) {
            ctx.save();
            ctx.beginPath(); ctx.rect(barStartX, barY - (20 * scale), boxWidth + (40 * scale), barHeight + (40 * scale)); ctx.clip();
            const animatedBoxX = barStartX - (1 - barProgress) * boxWidth;
            ctx.fillStyle = 'rgba(0, 0, 0, 0.35)'; roundRect(ctx, animatedBoxX + (6 * scale), barY + (8 * scale), boxWidth, barHeight, 14 * scale); ctx.fill();
            ctx.fillStyle = COLOR_BLUE; roundRect(ctx, animatedBoxX, barY, boxWidth, barHeight, 14 * scale); ctx.fill();
            ctx.fillStyle = COLOR_YELLOW; roundRect(ctx, animatedBoxX + boxWidth - accentStripeWidth, barY, accentStripeWidth, barHeight, 6 * scale); ctx.fill();
            if (handle) {
                const dividerY = barY + (barHeight * 0.56);
                const dividerWidth = boxWidth - paddingLeft - paddingRight;
                ctx.fillStyle = 'rgba(250, 186, 9, 0.35)'; ctx.fillRect(animatedBoxX + paddingLeft, dividerY, dividerWidth, 2 * scale);
            }
            const textStartX = animatedBoxX + paddingLeft;
            ctx.fillStyle = COLOR_WHITE; ctx.font = '800 ' + nameFontSize + 'px "Segoe UI", Roboto, sans-serif'; ctx.textBaseline = 'middle';
            const nameY = handle ? (barY + barHeight * 0.33) : (barY + barHeight * 0.5);
            ctx.fillText(name, textStartX, nameY);
            if (handle) {
                const handleY = barY + barHeight * 0.77; let currentX = textStartX;
                if (network !== 'none') {
                    const iconSize = 25 * scale; drawSocialIcon(ctx, network, currentX, handleY - iconSize / 2, iconSize, COLOR_YELLOW);
                    currentX += iconSize + (10 * scale);
                }
                ctx.fillStyle = COLOR_YELLOW; ctx.font = '600 ' + handleFontSize + 'px "Segoe UI", Roboto, sans-serif'; ctx.fillText(handle, currentX, handleY);
            }
            ctx.restore();
        }

        if (frameProgress > 0.01) {
            ctx.save();
            ctx.fillStyle = 'rgba(0, 0, 0, 0.45)'; roundRect(ctx, frameX + (6 * scale), frameY + (8 * scale), frameW, frameH, frameRadius); ctx.fill();
            const grad = ctx.createLinearGradient(frameX, frameY, frameX, frameY + frameH);
            grad.addColorStop(0, COLOR_BLUE); grad.addColorStop(1, COLOR_BLUE_DARK);
            ctx.fillStyle = grad; roundRect(ctx, frameX, frameY, frameW, frameH, frameRadius); ctx.fill();
            ctx.save(); roundRect(ctx, frameX, frameY, frameW, frameH, frameRadius); ctx.clip();
            if (cachedAvatarCanvas) {
                const imgAspect = cachedAvatarCanvas.width / cachedAvatarCanvas.height;
                const frameAspect = frameW / frameH; let baseW, baseH;
                if (imgAspect > frameAspect) { baseH = frameH; baseW = frameH * imgAspect; } else { baseW = frameW; baseH = frameH / imgAspect; }
                const finalW = baseW * imgMultiplier; const finalH = baseH * imgMultiplier;
                const photoX = frameX + (frameW - finalW) / 2; const photoY = (frameY + frameH) - finalH;
                ctx.drawImage(cachedAvatarCanvas, photoX, photoY, finalW, finalH);
            } else { drawPlaceholderAvatar(ctx, frameX, frameY + (10 * scale), frameW, frameH - (10 * scale), scale); }
            ctx.restore();
            ctx.strokeStyle = COLOR_YELLOW; ctx.lineWidth = 5 * scale;
            roundRect(ctx, frameX, frameY, frameW, frameH, frameRadius); ctx.stroke();
            ctx.restore();
        }

    // --- 3. MODO HOST COMPACTO ---
    } else {
        const nameFont = '800 ' + (32 * scale) + 'px "Segoe UI", sans-serif';
        const handleFont = '600 ' + (20 * scale) + 'px "Segoe UI", sans-serif';
        ctx.save();
        ctx.font = nameFont;
        const nameWidth = ctx.measureText(name).width;
        ctx.font = handleFont;
        const handleWidth = handle ? ctx.measureText(handle).width : 0;
        ctx.restore();
        const textOffset = 90 * scale;
        const endPadding = 30 * scale;
        const availableWidth = W - 2 * marginX;
        const pillWidth = Math.min(availableWidth, Math.max(550 * scale, textOffset + Math.max(nameWidth, handleWidth) + endPadding));
        const textWidth = pillWidth - textOffset - endPadding;
        const pillHeight = 90 * scale; const pillRadius = 45 * scale;
        const pillY = H - marginY - pillHeight; const pillX_base = marginX;

        if (barProgress > 0.01) {
            const pillX_animated = pillX_base - (1 - barProgress) * pillWidth;
            ctx.save();
            ctx.shadowColor = 'rgba(0,0,0,0.3)'; ctx.shadowBlur = 15 * scale; ctx.shadowOffsetY = 10 * scale;
            ctx.fillStyle = 'rgba(0, 0, 0, 0.35)'; roundRect(ctx, pillX_animated, pillY, pillWidth, pillHeight, pillRadius); ctx.fill();
            ctx.fillStyle = COLOR_BLUE; roundRect(ctx, pillX_animated, pillY, pillWidth, pillHeight, pillRadius); ctx.fill();
            ctx.fillStyle = COLOR_YELLOW; roundRect(ctx, pillX_animated + pillWidth - (14 * scale), pillY, 14 * scale, pillHeight, 6 * scale); ctx.fill();
            const textStartX = pillX_animated + textOffset;
            ctx.fillStyle = COLOR_WHITE; ctx.font = nameFont;
            ctx.textBaseline = 'top'; ctx.fillText(name, textStartX, pillY + 15 * scale, textWidth);
            if (handle) {
                ctx.fillStyle = COLOR_YELLOW; ctx.font = handleFont;
                ctx.textBaseline = 'top'; ctx.fillText(handle, textStartX, pillY + 50 * scale, textWidth);
            }
            ctx.restore();
        }

        if (frameProgress > 0.01) {
            const avatarSize = 70 * scale; const avatarX = pillX_base + 10 * scale;
            const avatarY = pillY + (pillHeight - avatarSize) / 2;
            const scalePop = easeOutCubic(frameProgress); 
            const currentAvatarSize = avatarSize * scalePop;
            ctx.save();
            ctx.beginPath(); ctx.arc(avatarX + currentAvatarSize/2, avatarY + currentAvatarSize/2, currentAvatarSize/2, 0, Math.PI * 2); ctx.clip();
            if (cachedAvatarCanvas) { ctx.drawImage(cachedAvatarCanvas, avatarX, avatarY, currentAvatarSize, currentAvatarSize); } 
            else if (cachedLogoCanvas) {
                if (podcastSelect.value === 'ficha_tecnica') {
                    ctx.fillStyle = '#ffffff';
                    ctx.fill();
                }
                const ratio = currentAvatarSize / Math.hypot(cachedLogoCanvas.width, cachedLogoCanvas.height);
                const width = cachedLogoCanvas.width * ratio;
                const height = cachedLogoCanvas.height * ratio;
                ctx.drawImage(cachedLogoCanvas, avatarX + (currentAvatarSize - width) / 2,
                    avatarY + (currentAvatarSize - height) / 2, width, height);
            } else { drawPlaceholderAvatar(ctx, avatarX, avatarY, currentAvatarSize, currentAvatarSize, 1); }
            ctx.restore();
            ctx.strokeStyle = COLOR_YELLOW; ctx.lineWidth = 3 * scale;
            ctx.beginPath(); ctx.arc(avatarX + currentAvatarSize/2, avatarY + currentAvatarSize/2, currentAvatarSize/2, 0, Math.PI * 2); ctx.stroke();
        }
    }
}

/* =========================================================
   5. EVENT LISTENERS E EXPORTAÇÃO
   ========================================================= */
function scheduleDraw() {
    if (isAnimating || renderPending) return;
    renderPending = true;
    requestAnimationFrame(() => { drawLowerThird(1, 1); renderPending = false; });
}

// FUNÇÃO PARA DISPARAR A ANIMAÇÃO SOCIAL (O que faltava!)
function triggerSocialAnimation(platform) {
    activeSocialPlatform = platform;
    currentViewMode = 'social';
    
    // Resetar layout para o padrão para que o selector não fique em conflito
    layoutSelect.value = 'classic';

    isAnimating = true; 
    playAnimBtn.disabled = true; 
    recordVideoBtn.disabled = true;

    const startTime = performance.now();
    function step(now) {
        const elapsed = now - startTime;
        if (elapsed <= ANIM_DURATION_MS) {
            const prog = getAnimationProgress(elapsed);
            drawLowerThird(prog.frameProgress, prog.barProgress);
            animFrameId = requestAnimationFrame(step);
        } else {
            isAnimating = false; 
            playAnimBtn.disabled = false; 
            recordVideoBtn.disabled = false;
            drawLowerThird(1, 1);
        }
    }
    requestAnimationFrame(step);
}

resolutionInput.addEventListener('change', () => {
    if (resolutionInput.value === '1080') { canvas.width = 1920; canvas.height = 1080; resBadge.textContent = '1920x1080 (Full HD)'; } 
    else { canvas.width = 1280; canvas.height = 720; resBadge.textContent = '1280x720 (HD)'; }
    scheduleDraw();
});

[hostNameInput, socialHandleInput, socialNetworkInput, imgScaleInput].forEach(el => el.addEventListener('input', () => {
    scaleValText.textContent = imgScaleInput.value + '%';
    scheduleDraw();
}));

podcastSelect.addEventListener('change', (e) => applyTheme(e.target.value));

avatarInput.addEventListener('change', (e) => {
    const file = e.target.files[0]; if (!file) return;
    const img = new Image();
    img.onload = () => { cachedAvatarCanvas = optimizeImageToCanvas(img, 650); scheduleDraw(); };
    img.src = URL.createObjectURL(file);
});

logoInput.addEventListener('change', (e) => {
    const file = e.target.files[0]; if (!file) return;
    const img = new Image();
    img.onload = () => { cachedLogoCanvas = optimizeImageToCanvas(img, 180); scheduleDraw(); };
    img.src = URL.createObjectURL(file);
});

// EVENT LISTENERS PARA OS BOTÕES SOCIAIS (O que faltava!)
document.addEventListener('click', (e) => {
    if (e.target.matches('.btn-social')) {
        const platform = e.target.getAttribute('data-platform');
        triggerSocialAnimation(platform);
    }
});

playAnimBtn.addEventListener('click', () => {
    if (isAnimating) return;
    isAnimating = true; playAnimBtn.disabled = true; recordVideoBtn.disabled = true;
    const startTime = performance.now();
    function step(now) {
        const elapsed = now - startTime;
        if (elapsed <= ANIM_DURATION_MS) {
            const prog = getAnimationProgress(elapsed);
            drawLowerThird(prog.frameProgress, prog.barProgress);
            animFrameId = requestAnimationFrame(step);
        } else {
            isAnimating = false; playAnimBtn.disabled = false; recordVideoBtn.disabled = false;
            drawLowerThird(1, 1);
        }
    }
    requestAnimationFrame(step);
});

recordVideoBtn.addEventListener('click', () => {
    if (!window.MediaRecorder) return alert('Usa o Chrome!');
    isAnimating = true; recordVideoBtn.textContent = '🔴 A gravar...';
    const stream = canvas.captureStream(30);
    const chunks = [];
    let mimeType = 'video/webm;codecs=vp9';
    if (!MediaRecorder.isTypeSupported(mimeType)) {
        mimeType = 'video/webm;codecs=vp8';
        if (!MediaRecorder.isTypeSupported(mimeType)) mimeType = 'video/webm';
    }
    const recorder = new MediaRecorder(stream, { mimeType });
    recorder.ondataavailable = e => chunks.push(e.data);
    recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        const link = document.createElement('a');
        link.download = 'GS_video.webm'; link.href = URL.createObjectURL(blob); link.click();
        statusMsg.textContent = 'Vídeo descarregado!'; statusMsg.style.display = 'block';
        resetButtons(); drawLowerThird(1, 1);
    };
    recorder.start();
    const startTime = performance.now();
    function recordStep(now) {
        if (now - startTime <= ANIM_DURATION_MS) {
            const prog = getAnimationProgress(now - startTime);
            drawLowerThird(prog.frameProgress, prog.barProgress);
            requestAnimationFrame(recordStep);
        } else { recorder.stop(); }
    }
    requestAnimationFrame(recordStep);
});

function resetButtons() {
    isAnimating = false; playAnimBtn.disabled = false; recordVideoBtn.disabled = false;
    recordVideoBtn.textContent = '🎥 Gravar Vídeo (.webm)';
    currentViewMode = 'host';
    activeSocialPlatform = null;
}

downloadPngBtn.addEventListener('click', () => {
    canvas.toBlob(blob => {
        const link = document.createElement('a');
        link.download = 'GS_image.png'; link.href = URL.createObjectURL(blob); link.click();
    }, 'image/png');
});

loadDefaultLogo();
scheduleDraw();


