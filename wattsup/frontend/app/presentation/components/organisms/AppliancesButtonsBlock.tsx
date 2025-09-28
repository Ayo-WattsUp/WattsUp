import AppliancesButtons from "../../components/molecules/AppliancesButtons";

interface AppliancesButtonsBlockProps {
  devices: unknown[];
  selectedDeviceId?: number | null;
  onDeviceSelect: (id: number | null) => void;
  loading: boolean;
}

export default function AppliancesButtonsBlock({
  devices,
  selectedDeviceId,
  onDeviceSelect,
  loading,
}: AppliancesButtonsBlockProps) {
  return (
    <div
      style={{
        width: "100%",
        maxWidth: "450px",
        height: "85px",
        padding: "10px",
        margin: "0 auto",
        boxSizing: "border-box",
        backgroundColor: "transparent",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        flexShrink: 0,
      }}
    >
      <AppliancesButtons
        devices={
          devices as Array<{
            deviceId: number;
            deviceName: string;
            category: string;
          }>
        }
        selectedDeviceId={selectedDeviceId || undefined}
        onDeviceSelect={onDeviceSelect}
        loading={loading}
      />
    </div>
  );
}
