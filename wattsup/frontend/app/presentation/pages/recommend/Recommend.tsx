import {
  ArrowLeft,
  Star,
  ChevronDown,
  ChevronUp,
  BarChart3,
  Lightbulb,
  DollarSign,
  Clock,
  Zap,
  AlertTriangle,
  TrendingDown,
  TrendingUp,
  Calculator,
  Info,
} from "lucide-react";
import { useEffect, useState } from "react";
import { AppliancesPhoto, AppliancesModelText } from "../../components/atoms";
import ChartRecommend from "../../components/molecules/ChartRecommend";
import { useProductInfo } from "../../../features/recommendation/application/hooks/useProductInfo";
import { useFavoriteToggle } from "../../../features/favorite/application/hooks/useFavorite";

export default function Recommend() {
  const [productId, setProductId] = useState<number | null>(null);
  const [isRationaleExpanded, setIsRationaleExpanded] = useState(false);

  // 기기별 데이터를 활용한 개인화된 추천 이유 생성
  const generatePersonalizedRationale = () => {
    // 실제로는 URL 파라미터나 API에서 기기 데이터를 받아와야 함
    // 현재는 실제 표시되는 데이터에 맞춰 하드코딩 (실제 구현 시 수정 필요)
    const deviceData = {
      deviceName: "LG 스마트TV",
      efficiency: "낮음", // 실제 효율성
      peakTime: "오후 8시", // 실제 주 이용 시간
      purchaseYear: 2012, // 실제 구매 년도 (노후화 계산용)
      isAging: true, // 노후화 여부
    };

    const score = deviceData.isAging ? 0.85 : 0.65;

    // 노후화 정도 계산
    const currentYear = new Date().getFullYear();
    const ageYears = currentYear - deviceData.purchaseYear;
    const agingLevel = ageYears >= 7 ? "높음" : ageYears >= 5 ? "보통" : "낮음";

    // 기존 rationale 내용 사용
    const rationale =
      "• 노후 기기의 유휴 및 누설 전력 손실 해결\n\n• 저녁 시간대 집중 사용 패턴에 최적화된 모델\n\n• 최신 기술로 전력 소비 최소화\n\n스마트한 TV로\n더 나은 시청 환경을 경험하세요.";

    return {
      score,
      rationale,
      deviceAnalysis: {
        efficiency: deviceData.efficiency,
        peakTime: deviceData.peakTime,
        agingLevel: agingLevel,
        purchaseYear: deviceData.purchaseYear,
      },
    };
  };

  const recommendationData = generatePersonalizedRationale();

  // 제품 정보 조회
  const {
    data: productInfoResponse,
    isLoading: productLoading,
    error: productError,
  } = useProductInfo(productId || 0);

  // 디버깅용 로그
  console.log("🔍 제품 정보 상태:", {
    productId,
    productLoading,
    productError,
    productInfoResponse,
    hasData: !!productInfoResponse?.data,
    dataContent: productInfoResponse?.data,
  });

  // 즐겨찾기 기능 - recId 2로 고정, 현재 제품 이미지 URL 전달
  const {
    isFavorite,
    isLoading: favoriteLoading,
    toggleFavorite,
    error: favoriteError,
  } = useFavoriteToggle(2, productInfoResponse?.data?.imageUrl);

  const handleBackClick = () => {
    window.history.back();
  };

  const handleFavoriteClick = () => {
    toggleFavorite();
  };

  // URL 파라미터에서 productId 추출 (deviceId를 productId로 사용)
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const productIdParam = urlParams.get("productId");
    const deviceIdParam = urlParams.get("deviceId");

    console.log("🔍 URL 파라미터 확인:", {
      search: window.location.search,
      productIdParam,
      deviceIdParam,
      allParams: Object.fromEntries(urlParams.entries()),
    });

    // productId가 있으면 사용, 없으면 deviceId를 productId로 사용
    const targetId = productIdParam || deviceIdParam;

    if (targetId) {
      const parsedId = parseInt(targetId);
      console.log("✅ 제품 ID 설정:", parsedId);
      setProductId(parsedId);
    } else {
      console.log("❌ productId 또는 deviceId 파라미터가 없습니다.");
    }
  }, []);

  return (
    <div
      style={{
        width: "100%",
        minHeight: "100vh",
        margin: "0 auto",
        backgroundColor: "#f8f9fa",
        padding: "16px",
        fontFamily: "Paperlogy-4Regular",
        boxSizing: "border-box",
      }}
    >
      {/* 헤더 */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          marginBottom: "24px",
          paddingTop: "8px",
        }}
      >
        <button
          onClick={handleBackClick}
          style={{
            background: "none",
            border: "none",
            cursor: "pointer",
            padding: "8px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <ArrowLeft size={24} color="#374151" />
        </button>
        <h1
          style={{
            flex: 1,
            textAlign: "center",
            fontSize: "18px",
            fontWeight: "600",
            color: "#1F2937",
            fontFamily: "Paperlogy-5Medium",
            margin: 0,
          }}
        >
          {productLoading ? "제품 정보 로딩 중..." : "추천 기기"}
        </h1>
        <button
          onClick={handleFavoriteClick}
          disabled={favoriteLoading}
          style={{
            background: "none",
            border: "none",
            cursor: favoriteLoading ? "not-allowed" : "pointer",
            padding: "8px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            opacity: favoriteLoading ? 0.5 : 1,
          }}
        >
          <Star
            size={24}
            color="#FFD700"
            fill={isFavorite ? "#FFD700" : "none"}
          />
        </button>
        <div style={{ width: "5px" }}></div>
      </div>

      {/* 로딩 상태 */}
      {productLoading && (
        <div
          style={{
            textAlign: "center",
            padding: "40px",
            fontSize: "16px",
            color: "#6B7280",
            fontFamily: "Paperlogy-4Regular",
          }}
        >
          제품 정보를 불러오는 중...
        </div>
      )}

      {/* 에러 상태 */}
      {productError && (
        <div
          style={{
            textAlign: "center",
            padding: "40px",
            fontSize: "16px",
            color: "#EF4444",
            backgroundColor: "#FEF2F2",
            borderRadius: "8px",
            margin: "20px 0",
            fontFamily: "Paperlogy-4Regular",
          }}
        >
          제품 정보를 불러오는데 실패했습니다: {productError.message}
        </div>
      )}

      {/* 즐겨찾기 에러 상태 */}
      {favoriteError && (
        <div
          style={{
            textAlign: "center",
            padding: "20px",
            fontSize: "14px",
            color: "#EF4444",
            backgroundColor: "#FEF2F2",
            borderRadius: "8px",
            margin: "10px 0",
            fontFamily: "Paperlogy-4Regular",
          }}
        >
          즐겨찾기 처리에 실패했습니다: {favoriteError.message}
        </div>
      )}

      {/* productId가 없을 때 */}
      {!productId && (
        <div
          style={{
            textAlign: "center",
            padding: "40px",
            fontSize: "16px",
            color: "#6B7280",
            backgroundColor: "#F9FAFB",
            borderRadius: "8px",
            margin: "20px 0",
            fontFamily: "Paperlogy-4Regular",
          }}
        >
          제품 ID가 없습니다. URL에 productId 파라미터를 확인해주세요.
        </div>
      )}

      {/* 제품 정보가 있을 때 표시 */}
      {productId && productInfoResponse?.data && !productLoading && (
        <>
          {/* 기기 사진 */}
          <AppliancesPhoto
            imageUrl={productInfoResponse.data.imageUrl}
            productName={productInfoResponse.data.productName}
          />
          {/* 통합 추천 카드 */}
          <div
            style={{
              marginTop: "20px",
              marginBottom: "20px",
              backgroundColor: "white",
              borderRadius: "12px",
              padding: "20px",
              boxShadow: "0 2px 8px rgba(0, 0, 0, 0.1)",
            }}
          >
            {/* 추천 점수 헤더 */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                marginBottom: "20px",
                paddingBottom: "16px",
                borderBottom: "1px solid #E5E7EB",
              }}
            >
              <div
                style={{
                  width: "50px",
                  height: "50px",
                  borderRadius: "50%",
                  backgroundColor: "#10B981",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  marginRight: "16px",
                }}
              >
                <span
                  style={{
                    color: "white",
                    fontSize: "22px",
                    fontWeight: "600",
                    fontFamily: "Paperlogy-5Medium",
                  }}
                >
                  {Math.round(recommendationData.score * 100)}
                </span>
              </div>
              <div>
                <div
                  style={{
                    fontSize: "20px",
                    fontWeight: "600",
                    color: "#1F2937",
                    fontFamily: "Paperlogy-5Medium",
                  }}
                >
                  AI 추천 점수
                </div>
                <div
                  style={{
                    fontSize: "16px",
                    color: "#10B981",
                    fontFamily: "Paperlogy-4Regular",
                  }}
                >
                  매우 추천
                </div>
              </div>
            </div>

            {/* 제품 정보 카드 */}
            <div
              style={{
                marginTop: "20px",
                marginBottom: "20px",
                backgroundColor: "white",
                borderRadius: "12px",
                padding: "20px",
                boxShadow: "0 2px 8px rgba(0, 0, 0, 0.1)",
              }}
            >
              <AppliancesModelText
                product={{
                  name: productInfoResponse.data.productName,
                  brand: productInfoResponse.data.brand,
                  price: productInfoResponse.data.price,
                  powerWatts: productInfoResponse.data.powerWatts,
                  category: productInfoResponse.data.category,
                  releaseDate: productInfoResponse.data.releaseDate,
                  specificationsJson:
                    productInfoResponse.data.specificationsJson,
                }}
                rationale=""
              />
            </div>

            {/* 현재 기기 분석 & 추천 이유 통합 카드 */}
            <div
              style={{
                marginTop: "20px",
                marginBottom: "20px",
                backgroundColor: "white",
                borderRadius: "12px",
                padding: "20px",
                boxShadow: "0 2px 8px rgba(0, 0, 0, 0.1)",
              }}
            >
              {/* 현재 기기 분석 */}
              <h3
                style={{
                  fontSize: "18px",
                  fontWeight: "600",
                  color: "#1F2937",
                  marginBottom: "16px",
                  fontFamily: "Paperlogy-5Medium",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <BarChart3 size={20} color="#3B82F6" />
                현재 기기 분석
              </h3>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                  marginBottom: "20px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <span
                    style={{
                      fontSize: "16px",
                      color: "#6B7280",
                      fontFamily: "Paperlogy-4Regular",
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <Zap size={16} color="#6B7280" />
                    효율성:
                  </span>
                  <div style={{ textAlign: "right" }}>
                    <span
                      style={{
                        fontSize: "16px",
                        fontWeight: "600",
                        color:
                          recommendationData.deviceAnalysis.efficiency ===
                          "낮음"
                            ? "#EF4444"
                            : "#10B981",
                        fontFamily: "Paperlogy-5Medium",
                      }}
                    >
                      {recommendationData.deviceAnalysis.efficiency}
                    </span>
                    <div
                      style={{
                        fontSize: "14px",
                        color: "#9CA3AF",
                        fontFamily: "Paperlogy-4Regular",
                        marginTop: "2px",
                      }}
                    >
                      표준 대비 전력 소비량 기준
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <span
                    style={{
                      fontSize: "16px",
                      color: "#6B7280",
                      fontFamily: "Paperlogy-4Regular",
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <Clock size={16} color="#6B7280" />주 사용 시간:
                  </span>
                  <span
                    style={{
                      fontSize: "16px",
                      fontWeight: "600",
                      color: "#1F2937",
                      fontFamily: "Paperlogy-5Medium",
                    }}
                  >
                    {recommendationData.deviceAnalysis.peakTime}
                  </span>
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <span
                    style={{
                      fontSize: "16px",
                      color: "#6B7280",
                      fontFamily: "Paperlogy-4Regular",
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <AlertTriangle size={16} color="#6B7280" />
                    노후화 정도:
                  </span>
                  <div style={{ textAlign: "right" }}>
                    <span
                      style={{
                        fontSize: "16px",
                        fontWeight: "600",
                        color:
                          recommendationData.deviceAnalysis.agingLevel ===
                          "높음"
                            ? "#EF4444"
                            : recommendationData.deviceAnalysis.agingLevel ===
                                "보통"
                              ? "#F59E0B"
                              : "#10B981",
                        fontFamily: "Paperlogy-5Medium",
                      }}
                    >
                      {recommendationData.deviceAnalysis.agingLevel} (
                      {new Date().getFullYear() -
                        recommendationData.deviceAnalysis.purchaseYear}
                      년 사용)
                    </span>
                    <div
                      style={{
                        fontSize: "14px",
                        color: "#9CA3AF",
                        fontFamily: "Paperlogy-4Regular",
                        marginTop: "2px",
                      }}
                    >
                      평균 수명 7-10년
                    </div>
                  </div>
                </div>
              </div>

              {/* 추천 이유 */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  cursor: "pointer",
                  marginBottom: isRationaleExpanded ? "16px" : "0",
                }}
                onClick={() => setIsRationaleExpanded(!isRationaleExpanded)}
              >
                <h3
                  style={{
                    fontSize: "18px",
                    fontWeight: "600",
                    color: "#1F2937",
                    fontFamily: "Paperlogy-5Medium",
                    margin: 0,
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  <Lightbulb size={20} color="#F59E0B" />
                  추천 이유
                </h3>
                {isRationaleExpanded ? (
                  <ChevronUp size={20} color="#6B7280" />
                ) : (
                  <ChevronDown size={20} color="#6B7280" />
                )}
              </div>

              {isRationaleExpanded && (
                <div>
                  <div
                    style={{
                      fontSize: "16px",
                      color: "#4B5563",
                      lineHeight: "1.6",
                      fontFamily: "Paperlogy-4Regular",
                    }}
                  >
                    {recommendationData.rationale
                      .split("\n")
                      .map((line, index) => {
                        if (line.trim().startsWith("•")) {
                          return (
                            <div key={index} style={{ marginBottom: "12px" }}>
                              <span
                                style={{ color: "#10B981", marginRight: "8px" }}
                              >
                                •
                              </span>
                              {line.replace("•", "").trim()}
                            </div>
                          );
                        }
                        return null;
                      })}
                  </div>

                  {/* 구분선 */}
                  <div
                    style={{
                      height: "1px",
                      backgroundColor: "#E5E7EB",
                      margin: "20px 0",
                    }}
                  />

                  {/* 강조 문구 */}
                  <div
                    style={{
                      textAlign: "center",
                      fontSize: "18px",
                      fontWeight: "600",
                      color: "#FFFFFF",
                      fontFamily: "Paperlogy-6SemiBold",
                      backgroundColor: "#3B82F6",
                      padding: "16px",
                      borderRadius: "8px",
                    }}
                  >
                    안전하고 스마트한 TV로
                    <br />더 나은 시청 환경을 경험하세요.
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* 차트 */}
          <ChartRecommend />

          {/* 월 요금 절약 효과 카드 */}
          <div
            style={{
              marginTop: "20px",
              marginBottom: "20px",
              backgroundColor: "white",
              borderRadius: "12px",
              padding: "20px",
              boxShadow: "0 2px 8px rgba(0, 0, 0, 0.1)",
            }}
          >
            <h3
              style={{
                fontSize: "18px",
                fontWeight: "600",
                color: "#1F2937",
                marginBottom: "16px",
                fontFamily: "Paperlogy-5Medium",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <DollarSign size={20} color="#10B981" />
              예상 월 요금 절약 효과
            </h3>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "16px",
              }}
            >
              {/* 현재 기기 월 요금 */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "12px",
                  backgroundColor: "#FEF2F2",
                  borderRadius: "8px",
                  border: "1px solid #FECACA",
                }}
              >
                <div
                  style={{ display: "flex", alignItems: "center", gap: "8px" }}
                >
                  <TrendingUp size={16} color="#EF4444" />
                  <div>
                    <div
                      style={{
                        fontSize: "14px",
                        color: "#6B7280",
                        fontFamily: "Paperlogy-4Regular",
                      }}
                    >
                      현재 기기 월 요금
                    </div>
                    <div
                      style={{
                        fontSize: "12px",
                        color: "#9CA3AF",
                        fontFamily: "Paperlogy-4Regular",
                      }}
                    >
                      (노후화로 인한 높은 소비)
                    </div>
                  </div>
                </div>
                <div
                  style={{
                    fontSize: "16px",
                    fontWeight: "600",
                    color: "#EF4444",
                    fontFamily: "Paperlogy-5Medium",
                  }}
                >
                  약 8,500원
                </div>
              </div>

              {/* 추천 기기 월 요금 */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "12px",
                  backgroundColor: "#F0FDF4",
                  borderRadius: "8px",
                  border: "1px solid #BBF7D0",
                }}
              >
                <div
                  style={{ display: "flex", alignItems: "center", gap: "8px" }}
                >
                  <TrendingDown size={16} color="#10B981" />
                  <div>
                    <div
                      style={{
                        fontSize: "14px",
                        color: "#6B7280",
                        fontFamily: "Paperlogy-4Regular",
                      }}
                    >
                      추천 기기 월 요금
                    </div>
                    <div
                      style={{
                        fontSize: "12px",
                        color: "#9CA3AF",
                        fontFamily: "Paperlogy-4Regular",
                      }}
                    >
                      (최신 기술로 효율성 향상)
                    </div>
                  </div>
                </div>
                <div
                  style={{
                    fontSize: "16px",
                    fontWeight: "600",
                    color: "#10B981",
                    fontFamily: "Paperlogy-5Medium",
                  }}
                >
                  약 3,200원
                </div>
              </div>

              {/* 절약 효과 */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "16px",
                  backgroundColor: "#EFF6FF",
                  borderRadius: "8px",
                  border: "2px solid #3B82F6",
                }}
              >
                <div
                  style={{ display: "flex", alignItems: "center", gap: "8px" }}
                >
                  <Calculator size={18} color="#3B82F6" />
                  <div>
                    <div
                      style={{
                        fontSize: "16px",
                        fontWeight: "600",
                        color: "#1F2937",
                        fontFamily: "Paperlogy-5Medium",
                      }}
                    >
                      월 절약 금액
                    </div>
                    <div
                      style={{
                        fontSize: "12px",
                        color: "#6B7280",
                        fontFamily: "Paperlogy-4Regular",
                      }}
                    >
                      연간 약 63,600원 절약
                    </div>
                  </div>
                </div>
                <div
                  style={{
                    fontSize: "20px",
                    fontWeight: "700",
                    color: "#3B82F6",
                    fontFamily: "Paperlogy-6SemiBold",
                  }}
                >
                  -5,300원
                </div>
              </div>

              {/* 계산 근거 */}
              <div
                style={{
                  fontSize: "12px",
                  color: "#9CA3AF",
                  fontFamily: "Paperlogy-4Regular",
                  padding: "8px",
                  backgroundColor: "#F9FAFB",
                  borderRadius: "6px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                }}
              >
                <Info size={14} color="#9CA3AF" />
                <div style={{ textAlign: "center" }}>
                  계산 근거: 기기 평균 수명 7-10년 기준,
                  <br />
                  전력 효율성 개선율 60% 적용
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* productId가 없는 경우 */}
      {!productId && !productLoading && (
        <div
          style={{
            textAlign: "center",
            padding: "40px",
            fontSize: "16px",
            color: "#6B7280",
            fontFamily: "Paperlogy-4Regular",
          }}
        >
          제품 ID가 필요합니다.
          <br />
          <small
            style={{ fontSize: "12px", marginTop: "8px", display: "block" }}
          >
            URL: {window.location.href}
          </small>
        </div>
      )}

      {/* 추천 목록은 임시로 비활성화 */}
      {/* 
      {!isPending && !error && (
        <div style={{ marginTop: "20px" }}>
          <h3
            style={{
              fontSize: "16px",
              fontWeight: "600",
              marginBottom: "12px",
            }}
          >
            내 추천 목록
          </h3>
          {isLoading ? (
            <div style={{ textAlign: "center", padding: "20px" }}>
              추천 목록 로딩 중...
            </div>
          ) : (
            <div>
              {recommendations?.map((rec) => (
                <div
                  key={rec.id}
                  style={{
                    border: "1px solid #E5E7EB",
                    borderRadius: "8px",
                    padding: "12px",
                    marginBottom: "8px",
                    backgroundColor: "white",
                  }}
                >
                  <div style={{ fontWeight: "600", marginBottom: "4px" }}>
                    {rec.product.name}
                  </div>
                  <div style={{ color: "#6B7280", fontSize: "14px" }}>
                    {rec.product.brand} • {rec.product.price.toLocaleString()}원
                  </div>
                  <div
                    style={{
                      fontSize: "12px",
                      color: "#9CA3AF",
                      marginTop: "4px",
                    }}
                  >
                    {rec.rationale}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      */}
    </div>
  );
}
