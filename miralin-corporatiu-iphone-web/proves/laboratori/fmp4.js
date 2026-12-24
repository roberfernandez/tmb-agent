/* MP4 fragmentat mínim: una pista de vídeo, tots els fotogrames clau. Sense dependències. */
(root => {
  const u8 = (...a) => new Uint8Array(a), u16 = n => u8(n >> 8 & 255, n & 255), u32 = n => u8(n >>> 24, n >>> 16 & 255, n >>> 8 & 255, n & 255), z = n => new Uint8Array(n);
  const str = s => new TextEncoder().encode(s);
  function join(...parts) { const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; } return out; }
  const box = (type, ...body) => { const b = join(...body); return join(u32(b.length + 8), str(type), b); };
  const full = (type, version, flags, ...body) => box(type, u8(version, flags >> 16 & 255, flags >> 8 & 255, flags & 255), ...body);
  const MATRIX = join(u32(0x10000), z(12), u32(0x10000), z(12), u32(0x40000000));
  const SCALE = 1000;      // unitats per segon: tot el temps va en mil·lisegons
  /** codec: avc1.… amb `config` = avcC del codificador, o vp09.… */
  function init({ width, height, codec, config }) {
    const avc = codec.startsWith('avc1'), v = codec.split('.');
    const conf = avc ? box('avcC', new Uint8Array(config)) : full('vpcC', 1, 0, u8(+v[1], +v[2], +v[3] << 4 | 1 << 1, 1, 1, 1), u16(0));
    const entry = box(avc ? 'avc1' : 'vp09', z(6), u16(1), z(16), u16(width), u16(height), u32(0x480000), u32(0x480000), z(4), u16(1), z(32), u16(24), u8(255, 255), conf);
    const stbl = box('stbl', full('stsd', 0, 0, u32(1), entry), full('stts', 0, 0, z(4)), full('stsc', 0, 0, z(4)), full('stsz', 0, 0, z(8)), full('stco', 0, 0, z(4)));
    const minf = box('minf', full('vmhd', 0, 1, z(8)), box('dinf', full('dref', 0, 0, u32(1), full('url ', 0, 1))), stbl);
    const mdia = box('mdia', full('mdhd', 0, 0, z(8), u32(SCALE), z(4), u16(0x55c4), z(2)), full('hdlr', 0, 0, z(4), str('vide'), z(12), str('Ull\0')), minf);
    const tkhd = full('tkhd', 0, 3, z(8), u32(1), z(4), z(4), z(8), z(8), MATRIX, u32(width << 16), u32(height << 16));
    return join(box('ftyp', str('iso5'), u32(512), str('iso5iso6mp41')), box('moov',
      full('mvhd', 0, 0, z(8), u32(SCALE), z(4), u32(0x10000), u16(0x100), z(10), MATRIX, z(24), u32(2)),
      box('trak', tkhd, mdia), box('mvex', full('trex', 0, 0, u32(1), u32(1), z(12)))));
  }
  /** frames: [{data, duration}] en ms; start: ms des de l'inici del vídeo. */
  function fragment(sequence, start, frames) {
    const run = at => full('trun', 0, 0x000701, u32(frames.length), u32(at), ...frames.map(f => join(u32(f.duration), u32(f.data.length), u32(0x02000000))));
    const moof = at => box('moof', full('mfhd', 0, 0, u32(sequence)), box('traf', full('tfhd', 0, 0x020000, u32(1)), full('tfdt', 1, 0, u32(Math.floor(start / 2 ** 32)), u32(start >>> 0)), run(at)));
    const size = moof(0).length;
    return join(moof(size + 8), box('mdat', ...frames.map(f => f.data)));
  }
  root.FMP4 = { init, fragment };
})(typeof window === 'undefined' ? globalThis : window);
