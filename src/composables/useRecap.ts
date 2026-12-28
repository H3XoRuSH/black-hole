import { ref, onBeforeUnmount, type Ref } from 'vue';
import type { RecapReport } from '../types/shared.js';

export interface RecapMessage {
  role: 'user' | 'assistant';
  content: string;
}

export function useRecap(socket: Ref<any>, roomKey: Ref<string>) {
  const showRecapModal = ref(false);
  const recapReport = ref<RecapReport | null>(null);
  const recapLoading = ref(false);
  const recapCanRetry = ref(false);
  const recapError = ref('');
  const recapConversation = ref<RecapMessage[]>([]);
  const recapQuestion = ref('');
  const recapAskLoading = ref(false);
  const recapQuestionAsked = ref(false);

  function requestRecap(retry = false) {
    if (socket.value && roomKey.value) {
      recapError.value = '';
      recapLoading.value = true;
      socket.value.emit('request-recap', { roomKey: roomKey.value, retry });
    }
  }

  function retryRecap() {
    requestRecap(true);
  }

  function openRecapModal() {
    showRecapModal.value = true;
    if (recapLoading.value) return;
    if (!recapReport.value && socket.value && roomKey.value) {
      requestRecap(false);
    }
  }

  function closeRecapModal() {
    showRecapModal.value = false;
  }

  function sendRecapQuestion() {
    const q = recapQuestion.value.trim();
    if (!q || recapAskLoading.value || !socket.value || !roomKey.value) return;
    recapConversation.value.push({ role: 'user', content: q });
    recapAskLoading.value = true;
    recapQuestion.value = '';
    socket.value.emit('recap-question', { roomKey: roomKey.value, question: q });
  }

  function resetRecap() {
    recapReport.value = null;
    recapLoading.value = false;
    recapCanRetry.value = false;
    recapError.value = '';
    showRecapModal.value = false;
    recapConversation.value = [];
    recapQuestion.value = '';
    recapAskLoading.value = false;
    recapQuestionAsked.value = false;
  }

  function setupRecapListeners() {
    if (!socket.value) return;

    const onRecapLoading = () => {
      recapError.value = '';
      recapLoading.value = true;
    };
    const onRecapGenerated = ({ report, canRetry }: { report: RecapReport | null; canRetry?: boolean }) => {
      recapReport.value = report;
      recapCanRetry.value = Boolean(canRetry);
      recapError.value = '';
      recapLoading.value = false;
    };
    const onRecapAnswering = () => {
      recapAskLoading.value = true;
    };
    const onRecapAnswer = ({ answer, error }: { answer?: string; error?: string }) => {
      recapAskLoading.value = false;
      if (error) {
        recapConversation.value.push({ role: 'assistant', content: `Error: ${error}` });
        return;
      }
      recapConversation.value.push({ role: 'assistant', content: answer || '' });
      recapQuestionAsked.value = true;
    };
    const onRecapError = ({ message }: { message: string }) => {
      recapLoading.value = false;
      recapAskLoading.value = false;
      if (!recapReport.value) {
        recapError.value = message;
      } else if (showRecapModal.value) {
        recapConversation.value.push({ role: 'assistant', content: `Error: ${message}` });
      }
    };

    socket.value.on('recap-loading', onRecapLoading);
    socket.value.on('recap-generated', onRecapGenerated);
    socket.value.on('recap-answering', onRecapAnswering);
    socket.value.on('recap-answer', onRecapAnswer);
    socket.value.on('recap-error', onRecapError);

    return () => {
      if (socket.value) {
        socket.value.off('recap-loading', onRecapLoading);
        socket.value.off('recap-generated', onRecapGenerated);
        socket.value.off('recap-answering', onRecapAnswering);
        socket.value.off('recap-answer', onRecapAnswer);
        socket.value.off('recap-error', onRecapError);
      }
    };
  }

  let teardown: (() => void) | undefined;

  function initRecap() {
    teardown?.();
    teardown = setupRecapListeners();
  }

  onBeforeUnmount(() => {
    teardown?.();
  });

  return {
    showRecapModal,
    recapReport,
    recapLoading,
    recapCanRetry,
    recapError,
    recapConversation,
    recapQuestion,
    recapAskLoading,
    recapQuestionAsked,
    requestRecap,
    retryRecap,
    openRecapModal,
    closeRecapModal,
    sendRecapQuestion,
    resetRecap,
    initRecap,
  };
}
