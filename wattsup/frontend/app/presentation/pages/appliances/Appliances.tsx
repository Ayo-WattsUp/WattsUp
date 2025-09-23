import { Zap } from "lucide-react";
import CardTitle from "../../components/atoms/CardTitle";
import DeviceCard from "../../components/molecules/DeviceCard";
import { useState } from "react";
import { applianceDeviceData } from "../../../shared/data/mockData";

export default function MyAppliances() {
  const [selectedCategory, setSelectedCategory] = useState("전체");

  const categories = ["전체", "냉장고", "에어컨", "세탁기", "TV"];

  // 선택된 카테고리에 따른 기기 필터링
  const filteredDevices = selectedCategory === "전체" 
    ? applianceDeviceData 
    : applianceDeviceData.filter(device => device.category === selectedCategory);
  return (
    <div>
      {/* 헤더 영역 */}
      <div
        style={{
          height: "60px",
          padding: "10px",
          display: "flex",
          alignItems: "center",
        }}
      >
        <CardTitle
          icon={<Zap size={22} color="black" />}
          title="내 기기"
          textColor="black"
        />
      </div>

      {/* 카테고리 필터 영역 */}
      <div
        style={{
          height: "70px",
          padding: "10px",
          display: "flex",
          alignItems: "center",
          overflowX: "auto",
          overflowY: "hidden",
        }}
      >
        <div
          style={{
            display: "flex",
            gap: "10px",
            width: "max-content",
            paddingRight: "10px",
          }}
        >
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              style={{
                width: "113px",
                height: "50px",
                backgroundColor: selectedCategory === category ? "#000000" : "#FFFFFF",
                color: selectedCategory === category ? "#FFFFFF" : "#000000",
                border: selectedCategory === category ? "none" : "1px solid #E5E5E5",
                borderRadius: "8px",
                fontFamily: "Paperlogy-5Medium, sans-serif",
                fontSize: "16px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
                transition: "all 0.2s ease",
              }}
            >
              {category}
            </button>
          ))}
        </div>
      </div>

      {/* 기기 목록 영역 */}
      <div
        style={{
          height: "450px",
          padding: "10px",
          overflow: "auto",
        }}
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(2, 1fr)",
            gap: "20px 10px",
            justifyItems: "stretch",
          }}
        >
          {filteredDevices.map((device, index) => (
            <div
              key={device.id}
              style={{
                display: "flex",
                justifyContent: index % 2 === 0 ? "flex-start" : "flex-end",
              }}
            >
              <DeviceCard
                name={device.name}
                isOn={device.isOn}
                onClick={() => console.log(`${device.name} clicked`)}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}