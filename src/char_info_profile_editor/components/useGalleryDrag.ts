import { computed, ref } from 'vue';

type GalleryRow = { id: number | string };

/** Drag within one editor list only. Keep Vue in control of the DOM and reuse the arrow-button move. */
export function useGalleryDrag(rows: () => GalleryRow[], move: (index: number, offset: number) => void) {
  const source = ref<GalleryRow['id'] | null>(null);
  const target = ref<GalleryRow['id'] | null>(null);

  const sourceIndex = computed(() => source.value === null ? -1 : rows().findIndex(item => item.id === source.value));

  function reset() {
    source.value = null;
    target.value = null;
  }

  function handle(id: GalleryRow['id']) {
    return {
      draggable: rows().length > 1,
      onDragstart(event: DragEvent) {
        if (!event.dataTransfer || rows().length < 2) return event.preventDefault();
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('application/x-charinfo-row', 'move');
        source.value = id;
      },
      onDragend: reset,
    };
  }

  function row(id: GalleryRow['id'], index: number) {
    const from = sourceIndex.value;
    return {
      class: {
        'drag-source': source.value === id,
        'insert-above': target.value === id && from > index,
        'insert-below': target.value === id && from >= 0 && from < index,
      },
      onDragover(event: DragEvent) {
        if (from < 0) return;
        event.preventDefault();
        if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
        target.value = id;
      },
      onDragleave(event: DragEvent) {
        if (target.value === id && !(event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null)) {
          target.value = null;
        }
      },
      onDrop(event: DragEvent) {
        if (source.value === null) return;
        event.preventDefault();
        const items = rows();
        const start = items.findIndex(item => item.id === source.value);
        const end = items.findIndex(item => item.id === id);
        reset();
        if (start !== -1 && end !== -1 && start !== end) move(start, end - start);
      },
    };
  }
  return { handle, row };
}
