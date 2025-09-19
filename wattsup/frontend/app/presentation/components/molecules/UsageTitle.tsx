import Badge from "../atoms/Badge";
import { useUserTitle } from "../../../features/analytics/application/hooks/useUserTitle";

export default function UsageTitle() {
  // 사용자 칭호 훅 사용
  const { userTitle, loading: titleLoading } = useUserTitle();

  return (
    <div style={{
      height: "100%",
      width: "100%",
      display: "flex",
      flexDirection: "column",
      justifyContent: "center"
    }}>
      {/* 사용자 칭호 카드 */}
      {!titleLoading && userTitle && (
        <div style={{
          display: "flex",
          flexDirection: "column",
          height: "100%"
        }}>
          <div style={{ flex: 1 }}>
            <Badge
              title={userTitle.title}
              description={userTitle.description}
              icon={userTitle.icon}
              color={
                userTitle.color as
                  | "gold"
                  | "silver"
                  | "bronze"
                  | "green"
                  | "blue"
                  | "purple"
              }
            />
          </div>
          {/* 기준 텍스트 */}
          <div style={{
            fontSize: "16px",
            color: "#64748b",
            textAlign: "right",
            fontFamily: "Paperlogy-3Light",
            fontWeight: "300",
            marginTop: "8px"
          }}>
            기준 ---
          </div>
        </div>
      )}
    </div>
  );
}
