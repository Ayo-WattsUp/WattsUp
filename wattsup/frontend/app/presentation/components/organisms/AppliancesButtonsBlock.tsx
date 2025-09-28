import AppliancesButtons from "../../components/molecules/AppliancesButtons";

interface AppliancesButtonsBlockProps {
  devices: any[];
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
        width: "360px",
        height: "85px",
        padding: "10px",
        boxSizing: "border-box",
        backgroundColor: "transparent",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        flexShrink: 0,
      }}
    >
      <AppliancesButtons
        devices={devices}
        selectedDeviceId={selectedDeviceId || undefined}
        onDeviceSelect={onDeviceSelect}
        loading={loading}
      />
    </div>
  );
}
