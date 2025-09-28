import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useCurrentProfile } from "../../../features/user/application/hooks/useUsers";
import {
  useFavorites,
  useRemoveFavorite,
} from "../../../features/favorite/application/hooks/useFavorite";
import { favoriteApi } from "../../../features/favorite/infrastructure/api/favoriteApi";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import UserInfoTemplate from "../../components/templates/UserInfoTemplate";
import { useAppliances } from "../../../features/appliances/application/hooks/useAppliances";
import { appliancesApi } from "../../../features/appliances/infrastructure/api/appliancesApi";
import { httpClient } from "../../../shared/infrastructure/api/httpClient";
import { useUserStore } from "../../stores/userStore";
import {
  mockNotifications,
  type NotificationItem,
} from "../../../shared/data/mockData";

export default function UserInfo() {
  const queryClient = useQueryClient();
  const { data: profileData, isLoading, error } = useCurrentProfile();
  const { setUser, loadUser } = useUserStore();
  // const updateProfileMutation = useUpdateProfile();

  // 즐겨찾기 데이터 사용
  const { data: favoritesData, isLoading: favoritesLoading } = useFavorites();
  const removeFavoriteMutation = useRemoveFavorite();

  // 디버깅용 로그
  console.log("📋 UserInfo 즐겨찾기 데이터:", favoritesData);

  // 컴포넌트 마운트 시 즐겨찾기 캐시 무효화
  useEffect(() => {
    console.log("🔄 UserInfo 마운트 - 즐겨찾기 캐시 무효화");
    queryClient.invalidateQueries({ queryKey: ["favorites"] });
  }, [queryClient]);

  // 기기 데이터 사용
  const {
    appliances,
    loading: appliancesLoading,
    fetchAppliances,
  } = useAppliances();
  const [expandedProfile, setExpandedProfile] = useState(false);
  const [imageLoadError, setImageLoadError] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
  const [profileName, setProfileName] = useState("");
  const [householdMembers, setHouseholdMembers] = useState<number>(1);
  const [uploading, setUploading] = useState(false);
  const [expandedDevice, setExpandedDevice] = useState(false);
  const [expandedCode, setExpandedCode] = useState(false);
  const [codeInput, setCodeInput] = useState("");
  const [updatingDevices, setUpdatingDevices] = useState(false);

  // 프로필 데이터가 로드되면 기존 값으로 초기화
  useEffect(() => {
    if (profileData?.data) {
      setHouseholdMembers(profileData.data.householdMembers || 1);
      setProfileName(profileData.data.houseName || ""); // 기존 프로필명 불러오기
    }
  }, [profileData]);

  const navigate = useNavigate();

  const handleRemoveFromFavorites = async (productId: number | undefined) => {
    if (!productId) return;

    try {
      // productId로 favoriteId 찾아서 삭제
      const favoriteInfo = await favoriteApi.findFavoriteByProductId(productId);
      if (favoriteInfo.favoriteId) {
        await removeFavoriteMutation.mutateAsync(favoriteInfo.favoriteId);
      }
    } catch (error) {
      console.error("즐겨찾기 삭제 실패:", error);
    }
  };

  const handleProductClick = (recId: number) => {
    // recId가 2인 경우 추천 페이지로 이동, 나머지는 저장된 추천 상세 페이지로 이동
    if (recId === 2) {
      navigate(`/recommend?productId=2052`);
    } else {
      navigate(`/saved-recommendation?recId=${recId}`);
    }
  };

  const handleProfileClick = () => {
    setExpandedProfile(!expandedProfile);
    setExpandedDevice(false); // 다른 영역 닫기
    if (expandedCode) {
      // 코드 영역 닫을 때 상태 초기화
      setCodeInput("");
    }
    setExpandedCode(false); // 다른 영역 닫기
  };

  const handleDeviceClick = () => {
    setExpandedDevice(!expandedDevice);
    setExpandedProfile(false); // 다른 영역 닫기
    if (expandedCode) {
      // 코드 영역 닫을 때 상태 초기화
      setCodeInput("");
    }
    setExpandedCode(false); // 다른 영역 닫기

    // 기기 정보 수정이 열릴 때 기기 목록 새로고침
    if (!expandedDevice) {
      fetchAppliances();
    }
  };

  const handleCodeClick = () => {
    if (expandedCode) {
      // 닫을 때 코드 입력 상태 초기화
      setCodeInput("");
    }
    setExpandedCode(!expandedCode);
    setExpandedProfile(false); // 다른 영역 닫기
    setExpandedDevice(false); // 다른 영역 닫기
  };

  const handleCodeInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    // 영어, 숫자만 허용하고 6자리 제한
    const filteredValue = value.replace(/[^A-Za-z0-9]/g, "");
    if (filteredValue.length <= 6) {
      setCodeInput(filteredValue.toUpperCase());
    }
  };

  const handleAccountConnect = async () => {
    if (codeInput.length !== 6) {
      alert("6자리 코드를 입력해주세요.");
      return;
    }

    try {
      console.log("🔄 가족코드로 연결 로그인 시도:", codeInput);

      // 계정 연결 시 LocalStorage 초기화
      localStorage.clear();
      console.log("🧹 LocalStorage 초기화 완료");

      // 요청 전 쿠키 상태 확인
      console.log("📋 요청 전 쿠키 상태:", document.cookie);

      // 가족코드로 로그인 API 호출
      const response = await httpClient.post(
        "/api/v1/auth/connection-login",
        {
          connectionCode: codeInput,
        },
        {
          withCredentials: true,
        }
      );

      console.log("✅ API 응답:", response.data);
      console.log("🍪 응답 후 쿠키 상태:", document.cookie);

      if (response.data.success && response.data.data.cookieSet) {
        console.log("🎉 가족계정 연결 성공!");

        // 쿠키 설정 완료 후 사용자 정보 로드 시도
        console.log("👤 사용자 정보 로드 시도...");

        try {
          // 사용자 정보 로드 시도
          await loadUser();
          console.log("✅ 사용자 정보 로드 성공!");
        } catch (userError) {
          console.warn(
            "⚠️ 사용자 정보 로드 실패, 하지만 로그인은 성공:",
            userError
          );
          // 사용자 정보 로드에 실패해도 로그인은 성공했으므로 계속 진행
        }

        console.log("🏠 홈으로 이동...");
        navigate("/");
      } else {
        console.error("❌ 로그인 실패:", response.data);
        alert("올바른 코드를 입력해주세요.");
      }
    } catch (error: unknown) {
      console.error("❌ 코드 검증 실패:", error);
      alert("네트워크 연결을 다시 시도해주세요.");
    } finally {
      setCodeInput("");
    }
  };

  const handleLogout = () => {
    if (window.confirm("로그아웃하시겠습니까?")) {
      // LocalStorage 초기화
      localStorage.clear();
      console.log("🧹 LocalStorage 초기화 완료");

      // 쿠키 삭제 및 로그아웃 처리
      document.cookie =
        "accessToken=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
      document.cookie =
        "refreshToken=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
      document.cookie =
        "WATTSUP_AUTH=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";

      // 로그인 페이지로 이동
      navigate("/login");
    }
  };

  const handleDeviceYearUpdate = async (
    updatedDevices: { deviceId: number; releaseYear: string }[]
  ) => {
    try {
      setUpdatingDevices(true);

      // 모든 기기를 병렬로 업데이트
      const updatePromises = updatedDevices.map((device) =>
        appliancesApi.updateDeviceYear(device.deviceId, device.releaseYear)
      );

      const results = await Promise.all(updatePromises);

      // 실패한 업데이트가 있는지 확인
      const failedUpdates = results.filter((result) => !result.success);

      if (failedUpdates.length > 0) {
        alert(
          `일부 기기 업데이트에 실패했습니다. (${failedUpdates.length}개 실패)`
        );
      } else {
        alert(
          `${updatedDevices.length}개 기기의 구매연도가 성공적으로 업데이트되었습니다.`
        );
        // 기기 목록 새로고침
        fetchAppliances();
        setExpandedDevice(false);
      }
    } catch (error) {
      console.error("기기 연도 업데이트 오류:", error);
      alert("기기 연도 업데이트 중 오류가 발생했습니다.");
    } finally {
      setUpdatingDevices(false);
    }
  };

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // 이미지 파일 타입 검사
      if (!file.type.startsWith("image/")) {
        alert("이미지 파일만 선택해주세요.");
        return;
      }

      // 파일 크기 검사 (5MB 제한)
      if (file.size > 5 * 1024 * 1024) {
        alert("파일 크기는 5MB 이하로 선택해주세요.");
        return;
      }

      // 파일을 읽어서 미리보기 URL 생성
      const reader = new FileReader();
      reader.onload = (e) => {
        setSelectedImage(e.target?.result as string);
        setSelectedImageFile(file);
        setImageLoadError(false);
      };
      reader.readAsDataURL(file);
    }
  };

  const uploadImageToS3 = async (file: File): Promise<string> => {
    // 환경변수 값 확인 및 디버깅
    const region = import.meta.env.VITE_AWS_REGION || "ap-northeast-2";
    const accessKeyId = import.meta.env.VITE_AWS_ACCESS_KEY_ID;
    const secretAccessKey = import.meta.env.VITE_AWS_SECRET_ACCESS_KEY;
    const bucketName = import.meta.env.VITE_S3_BUCKET_NAME || "ssafywattsup";

    console.log("🔧 S3 설정 확인:");
    console.log("Region:", region);
    console.log("AccessKey 존재:", !!accessKeyId);
    console.log("SecretKey 존재:", !!secretAccessKey);
    console.log("Bucket:", bucketName);

    const s3Client = new S3Client({
      region: region,
      credentials: {
        accessKeyId: accessKeyId,
        secretAccessKey: secretAccessKey,
      },
    });

    const fileName = `profile-images/${Date.now()}-${file.name}`;

    try {
      // File을 ArrayBuffer로 변환
      const arrayBuffer = await file.arrayBuffer();

      const command = new PutObjectCommand({
        Bucket: bucketName,
        Key: fileName,
        Body: new Uint8Array(arrayBuffer),
        ContentType: file.type,
      });

      await s3Client.send(command);

      // S3 URL 반환
      return `https://${bucketName}.s3.ap-northeast-2.amazonaws.com/${fileName}`;
    } catch (error) {
      console.error("S3 업로드 오류:", error);
      throw new Error("이미지 업로드에 실패했습니다.");
    }
  };

  const handleSaveProfile = async () => {
    try {
      setUploading(true);

      // 프로필명 유효성 검사
      const finalProfileName = profileName || profileData?.data.houseName || "";
      if (finalProfileName.length < 1 || finalProfileName.length > 30) {
        alert("프로필명은 1글자 이상 30글자 이하로 입력해주세요.");
        setUploading(false);
        return;
      }

      let profileImageUrl = profileData?.data.profileImageUrl || "";

      // 새로운 이미지가 선택되었다면 S3에 업로드
      if (selectedImageFile) {
        try {
          profileImageUrl = await uploadImageToS3(selectedImageFile);
          console.log("🎯 S3 업로드 성공:", profileImageUrl);
        } catch (uploadError) {
          console.error("S3 업로드 실패:", uploadError);
          alert("이미지 업로드에 실패했습니다. 프로필명만 저장됩니다.");
        }
      }

      // 서버가 기대하는 형식으로 데이터 준비 (빈 값 제거)
      const updateData: Record<string, string | number> = {};

      // 값이 있을 때만 포함
      if (profileName || profileData?.data.houseName) {
        updateData.nickname = (profileName ||
          profileData?.data.houseName) as string;
      }

      if (profileImageUrl) {
        updateData.profileImgUrl = profileImageUrl;
      }

      // email 업데이트 제거 (서버에서 허용하지 않을 수 있음)
      // if (profileData?.data.email) {
      //   updateData.email = profileData.data.email;
      // }

      // 가족수 포함
      updateData.householdMembers = householdMembers;

      // 임시로 fetch 사용해서 에러 메시지 확인
      const response = await fetch(
        "https://j13a201a.p.ssafy.io/api/v1/users/me",
        {
          method: "POST",
          credentials: "include", // 쿠키 포함 설정 추가
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(updateData),
        }
      );

      const responseText = await response.text();
      console.log("🔍 서버 응답:", response.status, responseText);

      if (!response.ok) {
        throw new Error(`서버 에러 ${response.status}: ${responseText}`);
      }

      alert("프로필 정보가 저장되었습니다.");
      setExpandedProfile(false);
      setSelectedImage(null);
      setSelectedImageFile(null);
      setProfileName("");

      // 페이지 새로고침 대신 데이터 갱신 (필요시 useCurrentProfile을 useQuery로 변경하여 invalidateQueries 사용)
      window.location.reload();
    } catch (error) {
      console.error("프로필 저장 오류:", error);
      alert("프로필 저장 중 오류가 발생했습니다.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <UserInfoTemplate
      // Profile Card Props
      profileData={profileData?.data}
      profileLoading={isLoading}
      profileError={error}
      onImageError={() => setImageLoadError(true)}
      // Favorites Section Props
      favoritesData={favoritesData}
      favoritesLoading={favoritesLoading}
      onRemoveFavorite={handleRemoveFromFavorites}
      onProductClick={handleProductClick}
      isRemovingFavorite={removeFavoriteMutation.isPending}
      // Profile Edit Section Props
      profileEditExpanded={expandedProfile}
      onProfileEditToggle={handleProfileClick}
      selectedImage={selectedImage}
      profileName={profileName}
      householdMembers={householdMembers}
      onImageChange={handleImageChange}
      onNameChange={setProfileName}
      onMembersChange={setHouseholdMembers}
      onProfileSave={handleSaveProfile}
      onProfileCancel={() => setExpandedProfile(false)}
      profileUploading={uploading}
      imageLoadError={imageLoadError}
      // Device Edit Section Props
      deviceEditExpanded={expandedDevice}
      onDeviceEditToggle={handleDeviceClick}
      devices={appliances}
      devicesLoading={appliancesLoading}
      onDeviceSave={handleDeviceYearUpdate}
      onDeviceCancel={() => setExpandedDevice(false)}
      devicesUpdating={updatingDevices}
      // Code Input Section Props
      codeInputExpanded={expandedCode}
      onCodeInputToggle={handleCodeClick}
      codeInput={codeInput}
      onCodeChange={setCodeInput}
      onCodeConnect={handleAccountConnect}
      onLogout={handleLogout}
    />
  );
}
