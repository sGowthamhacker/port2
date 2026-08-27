import { useEffect, useRef } from 'react';

export function useHistoryModal({
  isOpen,
  setIsOpen,
  modalName
}: {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  modalName: string;
}) {
  const isPushed = useRef(false);

  useEffect(() => {
    if (isOpen) {
      // Only push state if we didn't just pop into it
      if (!isPushed.current) {
        window.history.pushState({ ...window.history.state, [modalName]: true }, '', window.location.hash || window.location.pathname);
        isPushed.current = true;
      }
      
      const handlePopState = (e: PopStateEvent) => {
        if (!e.state || !e.state[modalName]) {
          isPushed.current = false;
          setIsOpen(false);
        }
      };
      
      window.addEventListener('popstate', handlePopState);
      return () => {
        window.removeEventListener('popstate', handlePopState);
      };
    } else {
      // If it was closed programmatically (e.g., clicking X button) and we have pushed state,
      // we should back out of it so we don't leave garbage on the history stack.
      if (isPushed.current) {
        isPushed.current = false;
        // Check if the current state still has this modal open to avoid going back unnecessarily
        if (window.history.state && window.history.state[modalName]) {
          window.history.back();
        }
      }
    }
  }, [isOpen, setIsOpen, modalName]);
}
