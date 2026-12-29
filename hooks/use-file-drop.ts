import { type DragEvent, useRef, useState } from 'react';

const hasFiles = (event: DragEvent) =>
  Array.from(event.dataTransfer.types).includes('Files');

/** Kéo thả file vào một vùng. Bỏ qua kéo chữ, link hay card. */
export const useFileDrop = (
  onDrop: (files: File[]) => void,
  enabled: boolean
) => {
  const [isDragging, setIsDragging] = useState(false);
  // dragenter/dragleave bắn cả ở phần tử con → đếm để biết lúc rời hẳn vùng.
  const depthRef = useRef(0);

  const stop = () => {
    depthRef.current = 0;
    setIsDragging(false);
  };

  return {
    isDragging: isDragging && enabled,
    dropProps: {
      onDragEnter: (event: DragEvent) => {
        if (!hasFiles(event)) return;
        event.preventDefault();
        depthRef.current += 1;
        setIsDragging(true);
      },
      onDragOver: (event: DragEvent) => {
        // Luôn chặn mặc định: nếu không, thả file sẽ làm trình duyệt mở file.
        if (hasFiles(event)) event.preventDefault();
      },
      onDragLeave: (event: DragEvent) => {
        if (!hasFiles(event)) return;
        depthRef.current -= 1;
        if (depthRef.current <= 0) stop();
      },
      onDrop: (event: DragEvent) => {
        if (!hasFiles(event)) return;
        event.preventDefault();
        stop();
        if (enabled) onDrop(Array.from(event.dataTransfer.files));
      },
    },
  };
};
