import React from "react";

interface CarouselIndicatorProps {
  totalSlides: number;
  currentSlide: number;
  onSlideChange: (index: number) => void;
}

const CarouselIndicator: React.FC<CarouselIndicatorProps> = ({
  totalSlides,
  currentSlide,
  onSlideChange,
}) => {
  return (
    <div
      style={{
        height: "30px",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        gap: "4px",
        paddingTop: "10px",
        paddingBottom: "10px",
      }}
    >
      {Array.from({ length: totalSlides }).map((_, index) => (
        <button
          key={index}
          onClick={() => onSlideChange(index)}
          style={{
            width: "20px",
            height: "4px",
            border: "none",
            backgroundColor: currentSlide === index ? "#000000" : "#d1d5db",
            cursor: "pointer",
            transition: "background-color 0.2s ease",
          }}
        />
      ))}
    </div>
  );
};

export default CarouselIndicator;
