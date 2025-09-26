import React, { useEffect, useState, useRef } from 'react';

interface CountingNumberProps {
  value: number;
  duration?: number; // 애니메이션 지속 시간 (ms)
  style?: React.CSSProperties;
  formatNumber?: (num: number) => string;
}

const CountingNumber: React.FC<CountingNumberProps> = ({
  value,
  duration = 1000,
  style,
  formatNumber = (num) => Math.round(num).toLocaleString()
}) => {
  const [displayValue, setDisplayValue] = useState(0);
  const animationRef = useRef<number | null>(null);
  const prevValueRef = useRef(0);

  useEffect(() => {
    const startValue = prevValueRef.current;
    const endValue = value;
    const startTime = Date.now();

    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }

    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);

      // easeOutCubic 함수로 부드러운 애니메이션
      const easeProgress = 1 - Math.pow(1 - progress, 3);
      const currentValue = startValue + (endValue - startValue) * easeProgress;

      setDisplayValue(currentValue);

      if (progress < 1) {
        animationRef.current = requestAnimationFrame(animate);
      } else {
        prevValueRef.current = endValue;
      }
    };

    animate();

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [value, duration]);

  return (
    <span style={style}>
      {formatNumber(displayValue)}
    </span>
  );
};

export default CountingNumber;