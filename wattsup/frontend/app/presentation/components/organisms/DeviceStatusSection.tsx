import LayoutGrid from "../molecules/LayoutGrid";

interface Props {
  isLoadingDevices: boolean;
  deviceData: Record<string, any>;
  realTimePrice: number;
  devicePowerCount: number;
  tvHasEnergy: boolean;
}

export default function DeviceStatusSection({
  isLoadingDevices,
  deviceData,
  realTimePrice,
  devicePowerCount,
  tvHasEnergy,
}: Props) {
  return (
    <div style={{ paddingLeft: "15px", paddingRight: "15px", height: "300px" }}>
      {isLoadingDevices ? (
        <div
          style={{
            width: "100%",
            height: "100%",
            position: "relative",
            backgroundImage: "url(/images/room_bg.png)",
            backgroundSize: "cover",
            backgroundPosition: "center",
            backgroundRepeat: "no-repeat",
            borderRadius: "10px",
            padding: "5px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
          }}
        >
          {/* <DeviceLoader /> */}
        </div>
      ) : (
        <div
          style={{
            width: "100%",
            height: "100%",
            borderRadius: "10px",
            overflow: "hidden",
          }}
        >
          <LayoutGrid
            deviceData={deviceData}
            costData={{
              totalEnergyKwh: realTimePrice / 120,
              estimatedCost: realTimePrice,
              deviceCount: devicePowerCount + (tvHasEnergy ? 1 : 0),
            }}
          />
        </div>
      )}
    </div>
  );
}
