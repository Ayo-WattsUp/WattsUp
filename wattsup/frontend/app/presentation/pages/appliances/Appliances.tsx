import { Zap } from "lucide-react";
import CardTitle from "../../components/atoms/CardTitle";
import ApplianceEditCard from "../../components/molecules/ApplianceEditCard";
import { useState } from "react";
import { useAppliances } from "../../../features/appliances/application/hooks/useAppliances";

export default function MyAppliances() {
  const [selectedCategory, setSelectedCategory] = useState("전체");
  // const [searchKeyword, setSearchKeyword] = useState("");

  const {
    appliances,
    loading,
    error,
    filterByType,
    // searchByKeyword,
    resetFilters,
  } = useAppliances();

  const categories = ["전체", "냉장고", "에어컨", "세탁기", "TV"];

  // 카테고리 타입 매핑
  const categoryTypeMap: { [key: string]: string } = {
    전체: "",
    냉장고: "refrigerator",
    에어컨: "air_conditioner",
    세탁기: "washing_machine",
    TV: "tv",
  };

  // 카테고리 변경 핸들러
  const handleCategoryChange = (category: string) => {
    setSelectedCategory(category);
    const type = categoryTypeMap[category];
    if (type) {
      filterByType(type);
    } else {
      resetFilters();
    }
  };

  // 검색 핸들러
  // const handleSearch = (keyword: string) => {
  //   setSearchKeyword(keyword);
  //   if (keyword.trim()) {
  //     searchByKeyword(keyword);
  //   } else {
  //     resetFilters();
  //   }
  // };

  // 기기 연도 업데이트 핸들러
  const handleYearUpdate = (id: string, year: number | null) => {
    console.log(`기기 ${id}의 연도를 ${year}로 업데이트`);
    // TODO: 실제 API 호출로 서버에 저장
    // updateApplianceYear(id, year);
  };

  // 로딩 상태
  if (loading) {
    return (
      <div>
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
        <div
          style={{
            height: "520px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div>기기 목록을 불러오는 중...</div>
        </div>
      </div>
    );
  }

  // 에러 상태
  if (error) {
    return (
      <div>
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
        <div
          style={{
            height: "520px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexDirection: "column",
            gap: "10px",
          }}
        >
          <div>기기 목록을 불러올 수 없습니다.</div>
          <div style={{ color: "#666", fontSize: "14px" }}>{error}</div>
        </div>
      </div>
    );
  }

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

      {/* 검색 영역 - 주석 처리 */}
      {/* <div
        style={{
          height: "60px",
          padding: "10px",
          display: "flex",
          alignItems: "center",
        }}
      >
        <input
          type="text"
          placeholder="기기명, 모델명, 브랜드로 검색..."
          value={searchKeyword}
          onChange={(e) => handleSearch(e.target.value)}
          style={{
            width: "100%",
            height: "40px",
            padding: "0 15px",
            border: "1px solid #E5E5E5",
            borderRadius: "8px",
            fontFamily: "Paperlogy-4Regular, sans-serif",
            fontSize: "14px",
            outline: "none",
          }}
        />
      </div> */}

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
              onClick={() => handleCategoryChange(category)}
              style={{
                width: "113px",
                height: "50px",
                backgroundColor:
                  selectedCategory === category ? "#000000" : "#FFFFFF",
                color: selectedCategory === category ? "#FFFFFF" : "#000000",
                border:
                  selectedCategory === category ? "none" : "1px solid #E5E5E5",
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

      {/* 기기 목록 영역 - 새로운 카드 스타일 */}
      <div
        style={{
          height: "450px",
          padding: "10px",
          overflow: "auto",
        }}
      >
        {!appliances || appliances.length === 0 ? (
          <div
            style={{
              height: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexDirection: "column",
              gap: "10px",
            }}
          >
            <div>등록된 기기가 없습니다.</div>
            <div style={{ color: "#666", fontSize: "14px" }}>
              SmartThings에서 기기를 연결해보세요.
            </div>
          </div>
        ) : (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "15px",
            }}
          >
            {appliances.map((appliance) => (
              <ApplianceEditCard
                key={appliance.deviceId}
                id={appliance.deviceId.toString()}
                name={appliance.deviceName}
                category={appliance.category || "기타"}
                releaseYear={
                  appliance.releaseYear ? parseInt(appliance.releaseYear) : null
                }
                onYearChange={(id, year) =>
                  console.log(`기기 ${id}의 연도를 ${year}로 변경`)
                }
                onSave={(id, year) => {
                  console.log(`기기 ${id}의 연도 ${year} 저장`);
                  handleYearUpdate(id, year);
                }}
                onCancel={(id) => console.log(`기기 ${id} 편집 취소`)}
              />
            ))}
          </div>
        )}
      </div>

      {/* 총 개수 표시 - 주석 처리 */}
      {/* {total > 0 && (
        <div
          style={{
            padding: "10px",
            textAlign: "center",
            fontSize: "14px",
            color: "#666",
          }}
        >
          총 {total}개의 기기가 등록되어 있습니다.
        </div>
      )} */}
    </div>
  );
}
