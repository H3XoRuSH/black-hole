<template>
  <span
    class="pattern-symbol"
    :style="{
      '--symbol-rotation': `${image.rotation + rotationOffset}deg`,
      '--symbol-scale': scale,
    }"
    aria-hidden="true"
  >
    <img
      v-if="!hasError"
      :src="currentSrc"
      :alt="image.label"
      class="pattern-symbol-img"
      loading="eager"
      decoding="async"
      draggable="false"
      @error="handleError"
    />
    <span v-else class="pattern-symbol-fallback">{{ image.label }}</span>
  </span>
</template>

<script lang="ts">
import { computed, defineComponent, PropType, ref, watch } from 'vue';
import type { SpotItImage } from '../../types/shared.js';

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
  setup(props) {
    const errorCount = ref(0);
    const hasError = ref(false);

    const filename = computed(() => {
      const shape = props.image.shape || props.image.id || 'image-1';
      if (/^\d+$/.test(shape)) return `image-${shape}`;
      return shape;
    });

    const currentSrc = computed(() => {
      const name = filename.value;
      const num = name.replace(/^image-/, '');

      // Assets in public/images/spot-it/ are .webp first, with minimal fallback
      switch (errorCount.value) {
        case 0:
          return `/images/spot-it/${name}.webp`;
        case 1:
          return `/images/spot-it/${num}.webp`;
        case 2:
          return `/images/spot-it/${name}.png`;
        default:
          return `/images/spot-it/${name}.webp`;
      }
    });

    watch(
      () => props.image.id,
      () => {
        errorCount.value = 0;
        hasError.value = false;
      },
    );

    function handleError() {
      if (errorCount.value < 2) {
        errorCount.value++;
      } else {
        hasError.value = true;
      }
    }

    return {
      currentSrc,
      hasError,
      handleError,
    };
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
  font-size: 0.65rem;
  font-weight: 900;
  text-align: center;
  line-height: 1.1;
  color: var(--neo-text);
  user-select: none;
  pointer-events: none;
}

@media (max-width: 640px) {
  .pattern-symbol-img {
    filter: none;
  }
}
</style>
