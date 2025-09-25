import {
  TruckIcon,
  Star,
  UserRoundPen,
  Zap,
  FileDigit,
  Copy,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import CardTitle from "../../components/atoms/CardTitle";
import SettingItem from "../../components/molecules/SettingItem";
import { useState, useEffect } from "react";
import {
  useCurrentProfile,
} from "../../../features/user/application/hooks/useUsers";
import {
  useFavorites,
  useRemoveFavorite,
} from "../../../features/favorite/application/hooks/useFavorite";
import { favoriteApi } from "../../../features/favorite/infrastructure/api/favoriteApi";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";

export default function UserInfo() {
  const { data: profileData, isLoading, error } = useCurrentProfile();
  // const updateProfileMutation = useUpdateProfile();

  // 즐겨찾기 데이터 사용
  const { data: favoritesData, isLoading: favoritesLoading } = useFavorites();
  const removeFavoriteMutation = useRemoveFavorite();
  const [expandedProfile, setExpandedProfile] = useState(false);
  const [imageLoadError, setImageLoadError] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
  const [profileName, setProfileName] = useState("");
  const [householdMembers, setHouseholdMembers] = useState<number>(1);
  const [uploading, setUploading] = useState(false);
  const [expandedDevice, setExpandedDevice] = useState(false);
  const [expandedCode, setExpandedCode] = useState(false);
  const [codeIssued, setCodeIssued] = useState(false);
  const [issuedCode, setIssuedCode] = useState("");
  const [codeInput, setCodeInput] = useState("");

  // 프로필 데이터가 로드되면 기존 값으로 초기화
  useEffect(() => {
    if (profileData?.data) {
      setHouseholdMembers(profileData.data.householdMembers || 1);
    }
  }, [profileData]);

  const navigate = useNavigate();

  const handleRemoveFromFavorites = async (productId: number) => {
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
    // 저장된 추천 상세 페이지로 이동
    navigate(`/saved-recommendation?recId=${recId}`);
  };

  const handleProfileClick = () => {
    setExpandedProfile(!expandedProfile);
    setExpandedDevice(false); // 다른 영역 닫기
    if (expandedCode) {
      // 코드 영역 닫을 때 상태 초기화
      setCodeIssued(false);
      setIssuedCode("");
      setCodeInput("");
    }
    setExpandedCode(false); // 다른 영역 닫기
  };

  const handleDeviceClick = () => {
    setExpandedDevice(!expandedDevice);
    setExpandedProfile(false); // 다른 영역 닫기
    if (expandedCode) {
      // 코드 영역 닫을 때 상태 초기화
      setCodeIssued(false);
      setIssuedCode("");
      setCodeInput("");
    }
    setExpandedCode(false); // 다른 영역 닫기
  };

  const handleCodeClick = () => {
    if (expandedCode) {
      // 닫을 때 코드 발급 상태 초기화
      setCodeIssued(false);
      setIssuedCode("");
      setCodeInput("");
    }
    setExpandedCode(!expandedCode);
    setExpandedProfile(false); // 다른 영역 닫기
    setExpandedDevice(false); // 다른 영역 닫기
  };

  const handleCodeIssue = () => {
    // 계정 고유 하우스 코드 사용
    const houseCode = profileData?.data.houseCode || "H09Z2K";
    setIssuedCode(houseCode);
    setCodeIssued(true);
  };

  const handleCodeInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    // 영어, 숫자만 허용하고 6자리 제한
    const filteredValue = value.replace(/[^A-Za-z0-9]/g, "");
    if (filteredValue.length <= 6) {
      setCodeInput(filteredValue.toUpperCase());
    }
  };

  const handleAccountConnect = () => {
    if (codeInput.length === 6) {
      alert(`코드 ${codeInput}로 계정 연결을 시도합니다.`);
      setCodeInput("");
    } else {
      alert("6자리 코드를 입력해주세요.");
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
      const updateData: any = {};

      // 값이 있을 때만 포함
      if (profileName || profileData?.data.houseName) {
        updateData.nickname = profileName || profileData?.data.houseName;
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
      const response = await fetch("https://j13a201a.p.ssafy.io/api/v1/users/me", {
        method: "POST",
        credentials: 'include',  // 쿠키 포함 설정 추가
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(updateData),
      });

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

  // 기기 개수에 따른 동적 높이 계산
  const getDeviceAreaHeight = () => {
    if (!expandedDevice) return "65px";

    const baseHeight = 150; // 기본 높이 (헤더, 버튼 등)
    const deviceItemHeight = 120; // 각 기기 항목당 높이
    const deviceCount = favoritesData?.data?.items?.length || 0;

    return `${baseHeight + deviceCount * deviceItemHeight}px`;
  };
  return (
    <div>
      {/* 프로필 카드 영역 */}
      <div
        style={{
          height: "210px",
          padding: "15px",
          background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
          borderRadius: "15px",
          margin: "10px",
          color: "white",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        {isLoading ? (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              height: "100%",
            }}
          >
            <div
              style={{
                fontSize: "16px",
                fontFamily: "Paperlogy-4Regular, sans-serif",
                color: "white",
              }}
            >
              프로필 정보를 불러오는 중...
            </div>
          </div>
        ) : error ? (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              height: "100%",
            }}
          >
            <div
              style={{
                fontSize: "16px",
                fontFamily: "Paperlogy-4Regular, sans-serif",
                color: "white",
              }}
            >
              프로필 정보를 불러올 수 없습니다
            </div>
          </div>
        ) : (
          <>
            {/* 상단 - 프로필 이미지와 기본 정보 */}
            <div style={{ display: "flex", alignItems: "center", gap: "15px" }}>
              <div
                style={{
                  width: "120px",
                  height: "120px",
                  borderRadius: "50%",
                  backgroundColor: "rgba(255, 255, 255, 0.2)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  overflow: "hidden",
                  position: "relative",
                }}
              >
                {profileData?.data.profileImageUrl && !imageLoadError ? (
                  <img
                    src={profileData.data.profileImageUrl}
                    alt="프로필 이미지"
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      borderRadius: "50%",
                    }}
                    onError={() => setImageLoadError(true)}
                  />
                ) : (
                  <div
                    style={{
                      width: "100%",
                      height: "100%",
                      backgroundImage: `url(/android/wattsup/assets/images/icon.png)`,
                      backgroundSize: "cover",
                      backgroundRepeat: "no-repeat",
                      backgroundPosition: "center",
                      borderRadius: "50%",
                    }}
                  />
                )}
              </div>
              <div>
                <div
                  style={{
                    fontSize: "24px",
                    fontFamily: "Paperlogy-6SemiBold, sans-serif",
                    marginBottom: "5px",
                    color: "white",
                  }}
                >
                  {profileData?.data.houseName || "사용자"}
                </div>
                <div
                  style={{
                    fontSize: "14px",
                    fontFamily: "Paperlogy-4Regular, sans-serif",
                    opacity: 0.9,
                    color: "white",
                  }}
                >
                  {profileData?.data.email}
                </div>
              </div>
            </div>

            {/* 하단 - 하우스 코드와 가입일 */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "end",
              }}
            >
              <div>
                <div
                  style={{
                    fontSize: "12px",
                    fontFamily: "Paperlogy-4Regular, sans-serif",
                    opacity: 0.8,
                    marginBottom: "2px",
                    color: "white",
                  }}
                >
                  하우스 코드
                </div>
                <div
                  style={{ display: "flex", alignItems: "center", gap: "8px" }}
                >
                  <div
                    style={{
                      fontSize: "18px",
                      fontFamily: "Paperlogy-6SemiBold, sans-serif",
                      backgroundColor: "rgba(255, 255, 255, 0.2)",
                      padding: "5px 12px",
                      borderRadius: "8px",
                      letterSpacing: "1px",
                      color: "white",
                    }}
                  >
                    {profileData?.data.houseCode || "H09Z2K"}
                  </div>
                  <button
                    onClick={() => {
                      const houseCode = profileData?.data.houseCode || "H09Z2K";
                      navigator.clipboard.writeText(houseCode);
                      alert("하우스 코드가 복사되었습니다.");
                    }}
                    style={{
                      background: "rgba(255, 255, 255, 0.2)",
                      border: "none",
                      borderRadius: "6px",
                      padding: "6px",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Copy size={16} color="white" />
                  </button>
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div
                  style={{
                    fontSize: "12px",
                    fontFamily: "Paperlogy-4Regular, sans-serif",
                    opacity: 0.8,
                    color: "white",
                  }}
                >
                  가입일
                </div>
                <div
                  style={{
                    fontSize: "14px",
                    fontFamily: "Paperlogy-5Medium, sans-serif",
                    color: "white",
                  }}
                >
                  {profileData?.data.createdAt
                    ? new Date(profileData.data.createdAt).toLocaleDateString(
                        "ko-KR"
                      )
                    : "2025.08.01"}
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* 찜한 기기 제목 영역 */}
      <div
        style={{
          height: "50px",
          padding: "10px",
          display: "flex",
          alignItems: "center",
        }}
      >
        <CardTitle
          icon={<TruckIcon size={22} color="black" />}
          title="찜한 기기"
          textColor="black"
        />
      </div>

      {/* 찜한 기기 목록 영역 */}
      <div
        style={{
          display: "flex",
          gap: "10px",
          width: "100%",
          paddingRight: "10px",
          alignItems: "center",
          height: "110px",
          overflowX: "auto",
          overflowY: "visible",
        }}
      >
        {favoritesLoading ? (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: "100%",
              height: "90px",
              fontSize: "14px",
              color: "#666",
            }}
          >
            즐겨찾기 목록 로딩 중...
          </div>
        ) : favoritesData?.data.items && favoritesData.data.items.length > 0 ? (
          favoritesData.data.items.map((item) => (
            <div
              key={item.productId}
              style={{
                position: "relative",
                flexShrink: 0,
                width: "90px",
                height: "90px",
              }}
            >
              {/* 제품 이미지 영역 */}
              <div
                onClick={() => handleProductClick(item.recId)}
                style={{
                  width: "90px",
                  height: "90px",
                  backgroundColor: "#f5f5f5",
                  border: "1px solid #e0e0e0",
                  borderRadius: "8px",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundImage: item.productImageUrl
                    ? `url(${item.productImageUrl})`
                    : "none",
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                  backgroundRepeat: "no-repeat",
                  boxSizing: "border-box",
                  overflow: "hidden",
                }}
              >
                {!item.productImageUrl && (
                  <div
                    style={{
                      fontSize: "12px",
                      color: "#666",
                      textAlign: "center",
                      padding: "5px",
                    }}
                  >
                    {item.productName}
                  </div>
                )}
              </div>

              {/* 노란 별 아이콘 */}
              <button
                onClick={() => item.productId && handleRemoveFromFavorites(item.productId)}
                disabled={removeFavoriteMutation.isPending}
                style={{
                  position: "absolute",
                  top: "5px",
                  right: "5px",
                  background: "rgba(255, 255, 255, 0.8)",
                  border: "none",
                  borderRadius: "50%",
                  cursor: removeFavoriteMutation.isPending
                    ? "not-allowed"
                    : "pointer",
                  padding: "2px",
                  width: "20px",
                  height: "20px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  opacity: removeFavoriteMutation.isPending ? 0.5 : 1,
                }}
              >
                <Star size={12} fill="#FFD700" color="#FFD700" />
              </button>
            </div>
          ))
        ) : (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: "100%",
              height: "90px",
              fontSize: "14px",
              color: "#666",
            }}
          >
            즐겨찾기한 제품이 없습니다
          </div>
        )}
      </div>

      {/* 추가 영역 1 */}
      <div
        style={{
          height: expandedProfile ? "460px" : "65px",
          marginTop: "10px",
          marginBottom: "10px",
          padding: "10px",
          boxSizing: "border-box",
          transition: "height 0.3s ease",
          overflow: "hidden",
        }}
      >
        <SettingItem
          icon={<UserRoundPen size={24} color="black" />}
          text="프로필 정보 수정"
          onClick={handleProfileClick}
          isExpanded={expandedProfile}
        />
        {expandedProfile && (
          <div style={{ marginTop: "15px", color: "black" }}>
            {/* 프로필 이미지 변경 */}
            <div style={{ marginBottom: "20px", textAlign: "center" }}>
              <div
                style={{
                  marginBottom: "10px",
                  fontSize: "16px",
                  fontFamily: "Paperlogy-6SemiBold, sans-serif",
                }}
              >
                프로필 이미지
              </div>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: "10px",
                }}
              >
                <div
                  style={{
                    width: "80px",
                    height: "80px",
                    borderRadius: "50%",
                    backgroundColor: "rgba(0, 0, 0, 0.1)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    overflow: "hidden",
                    position: "relative",
                  }}
                >
                  {selectedImage ? (
                    <img
                      src={selectedImage}
                      alt="선택된 프로필 이미지"
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                        borderRadius: "50%",
                      }}
                    />
                  ) : profileData?.data.profileImageUrl && !imageLoadError ? (
                    <img
                      src={profileData.data.profileImageUrl}
                      alt="프로필 이미지"
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                        borderRadius: "50%",
                      }}
                      onError={() => setImageLoadError(true)}
                    />
                  ) : (
                    <div
                      style={{
                        width: "100%",
                        height: "100%",
                        backgroundImage: `url(/android/wattsup/assets/images/icon.png)`,
                        backgroundSize: "cover",
                        backgroundRepeat: "no-repeat",
                        backgroundPosition: "center",
                        borderRadius: "50%",
                      }}
                    />
                  )}
                </div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  style={{ display: "none" }}
                  id="profile-image-input"
                />
                <label
                  htmlFor="profile-image-input"
                  style={{
                    padding: "8px 16px",
                    backgroundColor: "#f5f5f5",
                    border: "1px solid #D3D3D3",
                    borderRadius: "8px",
                    fontSize: "14px",
                    fontFamily: "Paperlogy-4Regular, sans-serif",
                    cursor: "pointer",
                    color: "#666",
                    display: "inline-block",
                  }}
                >
                  이미지 변경
                </label>
              </div>
            </div>

            {/* 프로필 명 */}
            <div style={{ marginBottom: "15px" }}>
              <div
                style={{
                  marginBottom: "8px",
                  fontSize: "16px",
                  fontFamily: "Paperlogy-6SemiBold, sans-serif",
                }}
              >
                프로필 명
              </div>
              <input
                type="text"
                placeholder="프로필명 입력"
                value={profileName || profileData?.data.houseName || ""}
                onChange={(e) => setProfileName(e.target.value)}
                style={{
                  width: "100%",
                  height: "40px",
                  borderRadius: "10px",
                  border: "1px solid #D3D3D3",
                  padding: "0 10px",
                  fontSize: "16px",
                  fontFamily: "Paperlogy-4Regular, sans-serif",
                  boxSizing: "border-box",
                }}
              />
            </div>

            {/* 가족 수 */}
            <div style={{ marginBottom: "20px" }}>
              <div
                style={{
                  marginBottom: "8px",
                  fontSize: "16px",
                  fontFamily: "Paperlogy-6SemiBold, sans-serif",
                }}
              >
                가족 수
              </div>
              <select
                style={{
                  width: "100%",
                  height: "40px",
                  borderRadius: "10px",
                  border: "1px solid #D3D3D3",
                  padding: "0 10px",
                  fontSize: "16px",
                  fontFamily: "Paperlogy-4Regular, sans-serif",
                  boxSizing: "border-box",
                }}
                value={householdMembers}
                onChange={(e) => setHouseholdMembers(Number(e.target.value))}
              >
                <option value={1}>1명</option>
                <option value={2}>2명</option>
                <option value={3}>3명</option>
                <option value={4}>4명</option>
                <option value={5}>5명</option>
                <option value={6}>6명 이상</option>
              </select>
            </div>

            {/* 버튼 영역 */}
            <div
              style={{ display: "flex", gap: "10px", justifyContent: "center" }}
            >
              <button
                style={{
                  width: "160px",
                  height: "40px",
                  backgroundColor: "white",
                  border: "1px solid #4A89FF",
                  borderRadius: "10px",
                  color: "#4A89FF",
                  fontSize: "16px",
                  fontFamily: "Paperlogy-5Medium, sans-serif",
                  cursor: "pointer",
                }}
                onClick={() => setExpandedProfile(false)}
              >
                취소
              </button>
              <button
                style={{
                  width: "160px",
                  height: "40px",
                  backgroundColor: "#1466FF",
                  border: "none",
                  borderRadius: "10px",
                  color: "white",
                  fontSize: "16px",
                  fontFamily: "Paperlogy-5Medium, sans-serif",
                  cursor: "pointer",
                }}
                onClick={handleSaveProfile}
                disabled={uploading}
              >
                {uploading ? "저장 중..." : "저장"}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 구분선 1 */}
      <div
        style={{
          height: "1px",
          backgroundColor: "#e0e0e0",
          margin: "0 20px",
        }}
      />

      {/* 추가 영역 2 */}
      <div
        style={{
          height: getDeviceAreaHeight(),
          marginTop: "10px",
          marginBottom: "10px",
          padding: "10px",
          boxSizing: "border-box",
          transition: "height 0.3s ease",
          overflow: "hidden",
        }}
      >
        <SettingItem
          icon={<Zap size={24} color="black" />}
          text="기기 정보 수정"
          onClick={handleDeviceClick}
          isExpanded={expandedDevice}
        />
        {expandedDevice && (
          <div style={{ marginTop: "20px", color: "black" }}>
            {/* 기기 목록 */}
            {[1, 2, 3].map((index) => (
              <div
                key={index}
                style={{
                  backgroundColor: "#F9FAFB",
                  borderRadius: "20px",
                  padding: "15px",
                  marginBottom: "15px",
                }}
              >
                {/* 기기 정보 상단 */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: "15px",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center" }}>
                    {/* 기기 아이콘 */}
                    <div
                      style={{
                        width: "60px",
                        height: "60px",
                        backgroundColor: "#E0EAFC",
                        borderRadius: "10px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        marginRight: "15px",
                      }}
                    >
                      <span style={{ fontSize: "24px" }}>📱</span>
                    </div>

                    {/* 기기명 */}
                    <div
                      style={{
                        fontSize: "18px",
                        fontFamily: "Paperlogy-5Medium, sans-serif",
                      }}
                    >
                      기기명
                    </div>
                  </div>

                  {/* 구매 년월 */}
                  <div
                    style={{
                      fontSize: "14px",
                      color: "#595959",
                      fontFamily: "Paperlogy-4Regular, sans-serif",
                    }}
                  >
                    구매 년월
                  </div>
                </div>

                {/* 입력 필드들 */}
                <div
                  style={{ display: "flex", gap: "10px", alignItems: "center" }}
                >
                  {/* 년도 입력 */}
                  <select
                    style={{
                      width: "120px",
                      height: "40px",
                      backgroundColor: "#F3F3F5",
                      border: "none",
                      borderRadius: "10px",
                      padding: "0 10px",
                      fontSize: "16px",
                      fontFamily: "Paperlogy-4Regular, sans-serif",
                      color: "#8A8A8A",
                    }}
                  >
                    <option>2020</option>
                    <option>2021</option>
                    <option>2022</option>
                    <option>2023</option>
                    <option>2024</option>
                  </select>

                  {/* 년 텍스트 */}
                  <div
                    style={{
                      fontSize: "16px",
                      color: "#595959",
                      fontFamily: "Paperlogy-5Medium, sans-serif",
                      margin: "0 5px",
                    }}
                  >
                    년
                  </div>

                  {/* 월 선택 */}
                  <select
                    style={{
                      width: "160px",
                      height: "40px",
                      backgroundColor: "#F3F3F5",
                      border: "none",
                      borderRadius: "10px",
                      padding: "0 10px",
                      fontSize: "16px",
                      fontFamily: "Paperlogy-4Regular, sans-serif",
                    }}
                  >
                    <option>알 수 없음</option>
                    <option>1월</option>
                    <option>2월</option>
                    <option>3월</option>
                    <option>4월</option>
                    <option>5월</option>
                    <option>6월</option>
                    <option>7월</option>
                    <option>8월</option>
                    <option>9월</option>
                    <option>10월</option>
                    <option>11월</option>
                    <option>12월</option>
                  </select>
                </div>
              </div>
            ))}

            {/* 버튼 영역 */}
            <div
              style={{
                display: "flex",
                gap: "10px",
                justifyContent: "center",
                marginTop: "20px",
              }}
            >
              <button
                style={{
                  width: "160px",
                  height: "40px",
                  backgroundColor: "white",
                  border: "1px solid #4A89FF",
                  borderRadius: "10px",
                  color: "#4A89FF",
                  fontSize: "16px",
                  fontFamily: "Paperlogy-5Medium, sans-serif",
                  cursor: "pointer",
                }}
                onClick={() => setExpandedDevice(false)}
              >
                취소
              </button>
              <button
                style={{
                  width: "160px",
                  height: "40px",
                  backgroundColor: "#1466FF",
                  border: "none",
                  borderRadius: "10px",
                  color: "white",
                  fontSize: "16px",
                  fontFamily: "Paperlogy-5Medium, sans-serif",
                  cursor: "pointer",
                }}
                onClick={() => {
                  alert("기기 정보가 저장되었습니다.");
                  setExpandedDevice(false);
                }}
              >
                저장
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 구분선 2 */}
      <div
        style={{
          height: "1px",
          backgroundColor: "#e0e0e0",
          margin: "0 20px",
        }}
      />

      {/* 추가 영역 3 */}
      <div
        style={{
          height: expandedCode ? (codeIssued ? "350px" : "450px") : "65px",
          marginTop: "10px",
          padding: "10px",
          boxSizing: "border-box",
          marginBottom: "30px",
          transition: "height 0.3s ease",
          overflow: "hidden",
        }}
      >
        <SettingItem
          icon={<FileDigit size={24} color="black" />}
          text="코드 발급 및 입력"
          onClick={handleCodeClick}
          isExpanded={expandedCode}
        />
        {expandedCode && (
          <div
            style={{
              marginTop: "20px",
              display: "flex",
              flexDirection: "column",
              gap: "20px",
            }}
          >
            {/* 설명 텍스트 */}
            <div
              style={{
                textAlign: "center",
                fontSize: "16px",
                fontFamily: "Paperlogy-4Regular, sans-serif",
                color: "#5C5C5C",
                lineHeight: "1.4",
              }}
            >
              다른 기기에서 같은 계정으로
              <br />
              연결 할 수 있습니다
            </div>

            {/* 연결 코드 발급 버튼 또는 코드 발급 후 표시 영역 */}
            {!codeIssued ? (
              <>
                {/* 연결 코드 발급 버튼 */}
                <button
                  style={{
                    width: "100%",
                    height: "62px",
                    backgroundColor: "white",
                    borderRadius: "10px",
                    border: "1px solid #D3D3D3",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                  }}
                  onClick={handleCodeIssue}
                >
                  <span
                    style={{
                      fontFamily: "Paperlogy-6SemiBold, sans-serif",
                      fontSize: "20px",
                      color: "black",
                    }}
                  >
                    연결 코드 발급
                  </span>
                </button>

                {/* 구분선 */}
                <div
                  style={{
                    height: "1px",
                    backgroundColor: "#D3D3D3",
                    margin: "10px 0",
                  }}
                />
              </>
            ) : (
              <>
                {/* 코드 발급 후 표시 영역 */}
                <div
                  style={{
                    width: "100%",
                    height: "120px",
                    borderRadius: "10px",
                    background:
                      "linear-gradient(180deg, #F1F5FE 0%, #F2F5FE 7%, #F3F5FE 18%, #F4F5FE 35%, #F6F5FE 52%, #F8F6FE 72%)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    position: "relative",
                  }}
                >
                  {/* 복사 버튼 - 우측 상단 */}
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(issuedCode);
                      alert("코드가 복사되었습니다.");
                    }}
                    style={{
                      position: "absolute",
                      top: "10px",
                      right: "10px",
                      background: "rgba(255, 255, 255, 0.8)",
                      border: "none",
                      borderRadius: "6px",
                      padding: "8px",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Copy size={16} color="#4960F2" />
                  </button>

                  {/* 발급된 코드 */}
                  <div
                    style={{
                      fontSize: "32px",
                      fontFamily: "Paperlogy-5Medium, sans-serif",
                      color: "#4960F2",
                      letterSpacing: "4px",
                    }}
                  >
                    {issuedCode.split("").join(" ")}
                  </div>
                </div>
              </>
            )}

            {/* 코드가 발급되지 않았을 때만 6자리 코드 입력 영역 표시 */}
            {!codeIssued && (
              <>
                {/* 6자리 코드 입력 필드 */}
                <input
                  type="text"
                  placeholder="6자리 코드 입력"
                  value={codeInput}
                  onChange={handleCodeInputChange}
                  style={{
                    width: "100%",
                    height: "62px",
                    borderRadius: "10px",
                    border: "1px solid #D3D3D3",
                    padding: "0 20px",
                    fontSize: "20px",
                    fontFamily: "Paperlogy-5Medium, sans-serif",
                    boxSizing: "border-box",
                    textAlign: "center",
                  }}
                />

                {/* 계정 연결하기 버튼 */}
                <button
                  style={{
                    width: "100%",
                    height: "62px",
                    backgroundColor: "white",
                    borderRadius: "10px",
                    border: "1px solid #D3D3D3",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                  }}
                  onClick={handleAccountConnect}
                >
                  <span
                    style={{
                      fontFamily: "Paperlogy-6SemiBold, sans-serif",
                      fontSize: "20px",
                      color: "black",
                    }}
                  >
                    계정 연결하기
                  </span>
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
