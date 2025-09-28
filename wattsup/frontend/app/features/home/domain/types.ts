export interface Device {
  deviceId: number;
  stDeviceId: string;
  deviceName: string;
  category: string;
  manufacturer: string;
  releaseYear?: string;
}

export interface DeviceInfo {
  isOn: boolean;
  onToggle: () => void;
  deviceInfo?: Device;
}
