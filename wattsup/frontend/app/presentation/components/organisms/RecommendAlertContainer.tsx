import RecommendAlert from "../../components/organisms/RecommendAlert";

interface RecommendAlertContainerProps {
  selectedDeviceCategory?: string | null;
}

export default function RecommendAlertContainer({
  selectedDeviceCategory,
}: RecommendAlertContainerProps) {
  const isTV = (() => {
    const cat = selectedDeviceCategory?.toLowerCase() || "";
    return (
      cat.includes("tv") ||
      cat.includes("텔레비전") ||
      cat.includes("television")
    );
  })();

  if (!isTV) return null;

  return (
    <div
      style={{
        width: "100%",
        margin: "10px 0",
        padding: "0 20px",
        boxSizing: "border-box",
      }}
    >
      <RecommendAlert
        text="노후화가 예상되는 기기입니다."
        text2="기기 추천을 받으시겠습니까?"
        buttonText="추천 받기"
        onButtonClick={() => {
          window.location.href = `/recommend?productId=2052`;
        }}
      />
    </div>
  );
}
