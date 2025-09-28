import { useState } from "react";

export function useRealtimePrice() {
  const [realTimePrice, setRealTimePrice] = useState<number>(() => {
    const saved = localStorage.getItem("realTimePrice");
    const today = new Date().toDateString();
    if (saved) {
      const data = JSON.parse(saved);
      if (data.date !== today) {
        const resetData = { price: 0, date: today };
        localStorage.setItem("realTimePrice", JSON.stringify(resetData));
        return 0;
      }
      return data.price || 0;
    }
    const initialData = { price: 0, date: today };
    localStorage.setItem("realTimePrice", JSON.stringify(initialData));
    return 0;
  });

  return { realTimePrice, setRealTimePrice } as const;
}
