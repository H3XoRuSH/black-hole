import { onBeforeUnmount, ref } from 'vue';

export function useGameViewport() {
  const viewport = window.visualViewport;
  const viewportStyle = ref({});
  // Some phones pan the visual viewport while others resize the whole page.
  function fitViewport() {
    if (!viewport || viewport.scale !== 1) return;
    const coveredBottom = window.innerHeight - viewport.height - viewport.offsetTop;
    viewportStyle.value = {
      'height': viewport.height + 'px',
      'top': viewport.offsetTop + 'px',
      '--covered-bottom': Math.max(0, coveredBottom) + 'px',
    };
  }
  fitViewport();
  viewport?.addEventListener('resize', fitViewport);
  viewport?.addEventListener('scroll', fitViewport);

  onBeforeUnmount(() => {
    viewport?.removeEventListener('resize', fitViewport);
    viewport?.removeEventListener('scroll', fitViewport);
  });
  return viewportStyle;
}
