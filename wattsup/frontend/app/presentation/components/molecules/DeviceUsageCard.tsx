import React from "react";
import { HousePlug } from "lucide-react";
import CardTitle from "../atoms/CardTitle";
import DeviceUsageChart from "./DeviceUsageChart";

interface DeviceUsageCardProps {
  title: string;
  applianceUsage: any;
  userDevices: any[];
}

const DeviceUsageCard: React.FC<DeviceUsageCardProps> = ({
  title,
  applianceUsage,
  userDevices,
}) => {
  return (
    <div
      style={{
        height: "250px",
        padding: "10px 0",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <div style={{ paddingLeft: "0", paddingRight: "0" }}>
        <CardTitle icon={<HousePlug size={22} color="white" />} title={title} />
      </div>

      <DeviceUsageChart
        applianceUsage={applianceUsage}
        userDevices={userDevices}
      />
    </div>
  );
};

export default DeviceUsageCard;
