import { useState, useEffect } from "react";
import {
  analyticsApi,
  UserTitleResponse,
} from "../../infrastructure/api/analyticsApi";
import { getUserTitle } from "../../../../shared/utils/userTitleUtils";
import {
  applianceUsageData,
  powerUsageSummary,
} from "../../../../shared/data/mockData";

export function useUserTitle() {
  const [userTitle, setUserTitle] = useState<UserTitleResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchUserTitle = async () => {
      try {
        setLoading(true);
        setError(null);

        // API가 구현되어 있다면 실제 API 호출
        // const titleData = await analyticsApi.getUserTitle();
        // setUserTitle(titleData);

        // 임시로 mock 데이터 사용
        const mockTitle = getUserTitle(
          applianceUsageData,
          powerUsageSummary.currentUsage,
          powerUsageSummary.previousUsage,
          powerUsageSummary.period
        );

        setUserTitle({
          ...mockTitle,
          achievedAt: new Date().toISOString(),
        });
      } catch (err) {
        console.error("Failed to fetch user title:", err);
        setError("사용자 칭호를 불러오는데 실패했습니다.");
      } finally {
        setLoading(false);
      }
    };

    fetchUserTitle();
  }, []);

  return { userTitle, loading, error };
}
