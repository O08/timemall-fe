import { ref } from 'vue';

const supportAvif = ref(
  typeof document !== 'undefined' && document.getElementsByClassName('avif').length > 0
);

export function useImageAdaptive() {
  const adaptiveImageUri = (rawAvifUri: string): string => {
    if (rawAvifUri && typeof rawAvifUri === 'string' && rawAvifUri.endsWith('.avif')) {
      return supportAvif.value ? rawAvifUri : rawAvifUri.slice(0, -5);
    }
    return rawAvifUri;
  };

  return {
    supportAvif,
    adaptiveImageUri
  };
}
