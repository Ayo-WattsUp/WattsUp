import Badge from "../atoms/Badge";
import { useUserTitle } from "../../../features/analytics/application/hooks/useUserTitle";

export default function UsageTitle() {
  // 사용자 칭호 훅 사용
  const { userTitle, loading: titleLoading } = useUserTitle();

  return (
    <div style={{ margin: "16px" }}>
      {/* 사용자 칭호 카드 */}
      {!titleLoading && userTitle && (
        <div>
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
      )}
    </div>
  );
}
