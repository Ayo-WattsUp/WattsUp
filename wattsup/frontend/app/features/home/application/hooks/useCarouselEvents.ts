import { useState, useCallback } from "react";

export const useCarouselEvents = (
  setCurrentSlide: React.Dispatch<React.SetStateAction<number>>,
  totalSlides: number
) => {
  const [touchStart, setTouchStart] = useState(0);
  const [touchEnd, setTouchEnd] = useState(0);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    setTouchStart(e.targetTouches[0].clientX);
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  }, []);

  const handleTouchEnd = useCallback(() => {
    if (!touchStart || !touchEnd) return;

    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > 50;
    const isRightSwipe = distance < -50;

    if (isLeftSwipe) {
      setCurrentSlide((prev) => (prev + 1) % totalSlides);
    }
    if (isRightSwipe) {
      setCurrentSlide((prev) => (prev - 1 + totalSlides) % totalSlides);
    }

    setTouchStart(0);
    setTouchEnd(0);
  }, [touchStart, touchEnd, setCurrentSlide, totalSlides]);

  return {
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,
  };
};
