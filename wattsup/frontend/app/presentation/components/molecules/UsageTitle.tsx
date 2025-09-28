import Badge from "../atoms/Badge";
import { useUserTitle } from "../../../features/consumption/application/hooks/useUserTitle";

interface UsageTitleProps {
  baseDate?: string;
  mostUsedDevice?: string; // 최다 이용 기기 추가
}

export default function UsageTitle({
  baseDate = (() => {
    // 한국 시간 기준 어제 날짜 계산
    const today = new Date();
    const koreaToday = new Date(
      today.toLocaleString("en-US", { timeZone: "Asia/Seoul" })
    );
    const yesterday = new Date(koreaToday);
    yesterday.setDate(koreaToday.getDate() - 1);

    const year = yesterday.getFullYear();
    const month = String(yesterday.getMonth() + 1).padStart(2, "0");
    const day = String(yesterday.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  })(),
  mostUsedDevice,
}: UsageTitleProps) {
  // 사용자 칭호 훅 사용 - useQuery의 반환값에 맞게 수정
  const { data: userTitle, isLoading: titleLoading } = useUserTitle();

  // 계산 기준 날짜 범위 생성
  const getDateRange = (endDate: string) => {
    const end = new Date(endDate);
    const start = new Date(end);
    start.setDate(end.getDate() - 6); // 6일 전부터 (총 7일간)

    const formatDate = (date: Date) => {
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const day = String(date.getDate()).padStart(2, "0");
      return `${month}.${day}`;
    };

    return `${formatDate(start)} ~ ${formatDate(end)}`;
  };

  return (
    <div
      style={{
        height: "100%",
        width: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
      }}
    >
      {/* 사용자 칭호 카드 */}
      {!titleLoading && userTitle && (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            height: "100%",
          }}
        >
          <div style={{ flex: 1 }}>
            <Badge
              title={userTitle.title}
              description={userTitle.description}
              icon={userTitle.icon}
              color={
                (userTitle.color || "gold") as
                  | "gold"
                  | "silver"
                  | "bronze"
                  | "green"
                  | "blue"
                  | "purple"
              }
              mostUsedDevice={mostUsedDevice}
            />
          </div>
          {/* 기준 텍스트 */}
          <div
            style={{
              fontSize: "16px",
              color: "#64748b",
              textAlign: "right",
              fontFamily: "Paperlogy-3Light",
              fontWeight: "300",
              marginTop: "8px",
            }}
          >
            기준 {getDateRange(baseDate)}
          </div>
        </div>
      )}
    </div>
  );
}
