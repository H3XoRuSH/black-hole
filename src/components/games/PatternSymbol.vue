<template>
  <span
    class="pattern-symbol"
    :style="failed.has(image.id) ? {} : {
      '--symbol-rotation': `${image.rotation + rotationOffset}deg`,
      '--symbol-scale': scale,
    }"
    aria-hidden="true"
  >
    <img
      v-if="!failed.has(image.id)"
      :src="`/images/spot-it/${image.shape}.webp`"
      :alt="image.label"
      class="pattern-symbol-img"
      loading="eager"
      decoding="async"
      draggable="false"
      @error="failed.add(image.id)"
    />
    <span v-else class="pattern-symbol-fallback">{{ image.shape.replace('image-', '').padStart(2, '0') }}</span>
  </span>
</template>

<script lang="ts">
import { defineComponent, PropType, reactive } from 'vue';
import type { SpotItImage } from '../../types/shared.js';

// A failed asset must look the same on both cards and in the point marker.
const failed = reactive(new Set<string>());

export default defineComponent({
  name: 'PatternSymbol',
  props: {
    image: {
      type: Object as PropType<SpotItImage>,
      required: true,
    },
    scale: {
      type: Number,
      default: 1,
    },
    rotationOffset: {
      type: Number,
      default: 0,
    },
  },
  setup() {
    return { failed };
  },
});
</script>

<style scoped>
.pattern-symbol {
  --symbol-rotation: 0deg;
  --symbol-scale: 1;
  display: flex;
  width: 100%;
  height: 100%;
  flex: none;
  container-type: inline-size;
  pointer-events: none;
  align-items: center;
  justify-content: center;
  transform: rotate(var(--symbol-rotation)) scale(var(--symbol-scale));
  transform-origin: center center;
}

.pattern-symbol-img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  filter: drop-shadow(0 3px 6px rgba(0, 0, 0, 0.25));
  user-select: none;
  -webkit-touch-callout: none;
  -webkit-user-drag: none;
  pointer-events: none;
}

.pattern-symbol-fallback {
  display: grid;
  place-items: center;
  width: 85%;
  aspect-ratio: 1;
  border-radius: 50%;
  background: #ffda71;
  border: 2px solid #161616;
  font: bold 42cqw monospace;
  font-weight: 900;
  text-align: center;
  line-height: 1.1;
  color: #161616;
  user-select: none;
  pointer-events: none;
}

@media (max-width: 640px) {
  .pattern-symbol-img {
    filter: none;
  }
}
</style>
