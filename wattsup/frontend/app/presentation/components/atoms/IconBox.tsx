import {
  Zap,
  Tv,
  Wind,
  Droplets,
  Refrigerator,
  ChefHat,
  Microwave,
  Flame,
  AirVent,
} from "lucide-react";

interface IconBoxProps {
  hasAlert?: boolean;
  category?: string;
  className?: string;
}

export default function IconBox({
  hasAlert = false,
  category = "AirConditioner",
  className = "",
}: IconBoxProps) {
  // 카테고리별 아이콘 매핑 (DeviceEditSection과 동일)
  const getCategoryIcon = (category: string) => {
    const iconMap: { [key: string]: React.ReactNode } = {
      Television: <Tv size={24} color="#4A89FF" />,
      Dryer: <Wind size={24} color="#4A89FF" />,
      Washer: <Droplets size={24} color="#4A89FF" />,
      Refrigerator: <Refrigerator size={24} color="#4A89FF" />,
      Dishwasher: <ChefHat size={24} color="#4A89FF" />,
      Microwave: <Microwave size={24} color="#4A89FF" />,
      Oven: <Flame size={24} color="#4A89FF" />,
      AirConditioner: <AirVent size={24} color="#4A89FF" />,
    };
    return iconMap[category] || <Zap size={24} color="#4A89FF" />;
  };
  return (
    <div className={`relative ${className}`}>
      <div
        style={{
          width: "48px",
          height: "48px",
          backgroundColor: "#E3F2FD",
          borderRadius: "8px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {getCategoryIcon(category)}
      </div>
      {hasAlert && (
        <div
          style={{
            position: "absolute",
            top: "-4px",
            right: "-4px",
            width: "16px",
            height: "16px",
            backgroundColor: "#F44336",
            borderRadius: "50%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <span
            style={{ color: "white", fontSize: "10px", fontWeight: "bold" }}
          >
            !
          </span>
        </div>
      )}
    </div>
  );
}
