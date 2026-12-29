import type { LocalImageService } from 'astro';
import base from 'astro/assets/services/sharp';
import sharp from 'sharp';

/**
 * One grade for the whole site: calmer colour, slightly deeper blacks.
 * Change it here only. Delete node_modules/.astro afterwards, because
 * finished images are cached.
 */
const service: LocalImageService = {
  ...base,
  async transform(input, options, config, ...rest) {
    const graded = await sharp(input)
      .rotate()
      .modulate({ saturation: 0.84 })
      .linear(1.05, -9)
      .jpeg({ quality: 97, chromaSubsampling: '4:4:4' })
      .toBuffer();
    return base.transform(new Uint8Array(graded), options, config, ...rest);
  },
};

export default service;
