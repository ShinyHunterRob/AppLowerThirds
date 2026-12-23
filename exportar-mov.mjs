// QuickTime video track with one PNG sample per frame, stored in a single chunk.
function makePngMovie(frames, width, height, fps) {
    const ascii = text => new TextEncoder().encode(text);
    const zeros = count => new Uint8Array(count);
    function integers(bytes, values) {
        const buffer = new ArrayBuffer(bytes * values.length);
        const view = new DataView(buffer);
        values.forEach((value, i) => {
            if (bytes === 2) view.setUint16(i * bytes, value);
            else view.setUint32(i * bytes, value);
        });
        return buffer;
    }
    const u16 = (...values) => integers(2, values);
    const u32 = (...values) => integers(4, values);
    function atom(type, ...parts) {
        const payload = new Blob(parts);
        return new Blob([u32(8 + payload.size), ascii(type), payload]);
    }
    const matrix = u32(65536, 0, 0, 0, 65536, 0, 0, 0, 1073741824);
    const duration = frames.length;
    const ftyp = atom('ftyp', ascii('qt  '), u32(0), ascii('qt  '));
    const mdat = atom('mdat', ...frames);
    const mvhd = atom('mvhd', u32(0, 0, 0, fps, duration, 65536), u16(256), zeros(10), matrix, zeros(24), u32(2));
    const tkhd = atom('tkhd', u32(7, 0, 0, 1, 0, duration), zeros(16), matrix, u32(width * 65536, height * 65536));
    const mdhd = atom('mdhd', u32(0, 0, 0, fps, duration), zeros(4));
    const hdlr = atom('hdlr', u32(0), ascii('mhlrvide'), zeros(13));
    const vmhd = atom('vmhd', u32(1), zeros(8));
    const dinf = atom('dinf', atom('dref', u32(0, 1), atom('url ', u32(1))));
    const sample = atom('png ', zeros(6), u16(1), zeros(16), u16(width, height),
        u32(72 * 65536, 72 * 65536, 0), u16(1), zeros(32), u16(32, 65535));
    const stbl = atom('stbl',
        atom('stsd', u32(0, 1), sample),
        atom('stts', u32(0, 1, duration, 1)),
        atom('stsc', u32(0, 1, 1, duration, 1)),
        atom('stsz', u32(0, 0, duration), integers(4, frames.map(frame => frame.size))),
        atom('stco', u32(0, 1, ftyp.size + 8)));
    const mdia = atom('mdia', mdhd, hdlr, atom('minf', vmhd, dinf, stbl));
    return new Blob([ftyp, mdat, atom('moov', mvhd, atom('trak', tkhd, mdia))], { type: 'video/quicktime' });
}

// desenhar(tempoMs) deve redesenhar o canvas para o instante indicado.
export async function exportarMov({ canvas, duracaoMs, desenhar, fps = 30,
    nome = 'animacao.mov', progresso }) {
    if (!Number.isInteger(fps) || fps < 1 || fps > 0xffffffff ||
        !Number.isFinite(duracaoMs) || duracaoMs <= 0) {
        throw new RangeError('Indica uma duração positiva e uma taxa de fotogramas inteira positiva.');
    }
    const { width, height } = canvas;
    if (!width || !height || width > 65535 || height > 65535) throw new RangeError('Dimensões inválidas.');
    const count = Math.max(1, Math.round(duracaoMs * fps / 1000));
    const frames = [];
    let mediaBytes = 8;
    await document.fonts.ready;
    for (let i = 0; i < count; i++) {
        await desenhar(count === 1 ? 0 : i * duracaoMs / (count - 1));
        if (canvas.width !== width || canvas.height !== height) throw new Error('A resolução mudou durante a exportação.');
        const frame = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
        if (!frame) throw new Error('Falha ao criar o fotograma PNG.');
        mediaBytes += frame.size;
        if (mediaBytes > 0xffffffff) throw new RangeError('O vídeo excede o limite de 4 GiB deste exportador.');
        frames.push(frame);
        progresso?.(frames.length / count);
    }
    const movie = makePngMovie(frames, width, height, fps);
    const link = document.createElement('a');
    link.download = /\.mov$/i.test(nome) ? nome : nome + '.mov';
    link.href = URL.createObjectURL(movie);
    try {
        link.click();
    } finally {
        setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    }
}
