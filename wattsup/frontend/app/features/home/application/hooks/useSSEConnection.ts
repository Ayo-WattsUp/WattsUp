import { useCallback, useEffect, useRef, useState } from "react";

export interface PowerData {
  energy: number;
  power: number;
}

export interface SSECallbacks {
  onSwitch: (deviceId: string, isOn: boolean) => void;
  onPowerReport: (
    deviceId: string,
    powerData: PowerData,
    meta: { deviceName?: string; timestamp?: string }
  ) => void;
  onRealtimePrice: (price: number) => void;
}

type ConnectionStatus = "disconnected" | "connecting" | "connected";

interface Options {
  enabled?: boolean;
}

export function useSSEConnection(
  callbacks: SSECallbacks,
  options: Options = {}
) {
  const { enabled = true } = options;
  const [sseConnectionStatus, setSseConnectionStatus] =
    useState<ConnectionStatus>("disconnected");
  const [lastSSEEventTime, setLastSSEEventTime] = useState<number>(Date.now());
  const [sseRetryCount, setSseRetryCount] = useState(0);
  const maxRetries = 3;

  const eventSourceRef = useRef<EventSource | null>(null);
  const sharedWorkerRef = useRef<SharedWorker | null>(null);
  const workerPortRef = useRef<MessagePort | null>(null);
  const callbacksRef = useRef<SSECallbacks>(callbacks);
  const locationIdRef = useRef<string | null>(null);

  useEffect(() => {
    callbacksRef.current = callbacks;
  }, [callbacks]);

  const getLocationId = useCallback(async () => {
    if (locationIdRef.current) return locationIdRef.current;
    const cookies = document.cookie.split(";").reduce(
      (acc, cookie) => {
        const [key, value] = cookie.trim().split("=");
        acc[key] = value;
        return acc;
      },
      {} as Record<string, string>
    );

    let locationId = cookies["locationId"];
    if (locationId) {
      locationIdRef.current = locationId;
      return locationId;
    }

    // 로컬 개발 환경에서는 원격 호출을 건너뜁니다.
    if (import.meta.env.DEV) {
      return null;
    }

    try {
      const { default: axios } = await import("axios");
      const userHttpClient = axios.create({
        baseURL: import.meta.env.DEV ? "" : "https://j13a201a.p.ssafy.io",
        timeout: 10000,
        headers: { "Content-Type": "application/json" },
        withCredentials: true,
      });
      const userResponse = await userHttpClient.get("/api/v1/users/me");
      locationId = userResponse.data.data?.locationId;
      locationIdRef.current = locationId || null;
      return locationIdRef.current;
    } catch {
      return null;
    }
  }, []);

  const handleSSEEvent = useCallback((eventData: unknown) => {
    try {
      // 일부 서버는 원시 숫자를 보낼 수 있음
      if (typeof eventData === "number") {
        callbacksRef.current.onRealtimePrice(eventData);
        return;
      }

      if (typeof eventData !== "object" || eventData === null) {
        return;
      }

      const data = eventData as Record<string, unknown>;
      const rawType =
        typeof data.type === "string" ? (data.type as string) : "";
      const type = String(rawType).toLowerCase();

      const eventDataObj =
        typeof data.eventData === "object" && data.eventData !== null
          ? (data.eventData as Record<string, unknown>)
          : undefined;

      // switch
      if (type === "switch" && typeof eventDataObj?.stDeviceId === "string") {
        const deviceId = eventDataObj.stDeviceId as string;
        const isOn = data.value === "on";
        callbacksRef.current.onSwitch(deviceId, isOn);
        return;
      }

      // power report (다양한 타입명 호환)
      if (
        (type === "powerconsumptionreport" ||
          type === "power_consumption_report" ||
          type === "power_report" ||
          type === "power") &&
        typeof eventDataObj?.stDeviceId === "string"
      ) {
        const deviceId = eventDataObj.stDeviceId as string;
        const powerRaw = data.powerData as unknown;
        const powerDataObj =
          typeof powerRaw === "object" && powerRaw !== null
            ? (powerRaw as Record<string, unknown>)
            : undefined;
        const energy =
          typeof powerDataObj?.energy === "number" ? powerDataObj.energy : 0;
        const power =
          typeof powerDataObj?.power === "number" ? powerDataObj.power : 0;
        const powerData: PowerData = { energy, power };
        callbacksRef.current.onPowerReport(deviceId, powerData, {
          deviceName:
            typeof data.deviceName === "string"
              ? (data.deviceName as string)
              : undefined,
          timestamp:
            typeof data.timestamp === "string"
              ? (data.timestamp as string)
              : undefined,
        });
        return;
      }

      // realtime price (다양한 타입/필드 호환)
      if (
        type === "power_usage_update" ||
        type === "realtime_price" ||
        type === "price_update" ||
        type === "current_price" ||
        type === "realtimeprice"
      ) {
        const candidates: Array<unknown> = [
          (data as Record<string, unknown>).currentPrice,
          (data as Record<string, unknown>).price,
          (data as Record<string, unknown>).amount,
          (data as Record<string, unknown>).total,
          (data as Record<string, unknown>).value,
        ];
        const firstDefined = candidates.find((v) => v !== undefined);
        const price =
          typeof firstDefined === "number"
            ? firstDefined
            : Number(firstDefined || 0);
        callbacksRef.current.onRealtimePrice(
          Number.isFinite(price) ? price : 0
        );
        return;
      }

      // 알 수 없는 이벤트 타입 로깅 (디버그 용)
      console.debug("[SSE] Unhandled event:", eventData);
    } catch (e) {
      console.error("❌ SSE 이벤트 처리 오류:", e, eventData);
    }
  }, []);

  const initializeDirectSSE = useCallback(async () => {
    console.log("🔄 직접 SSE 연결 시작 (Shared Worker 폴백)");
    const locationId = await getLocationId();
    if (!locationId) {
      console.warn("locationId를 찾을 수 없어 SSE를 시작할 수 없습니다.");
      return;
    }

    const baseUrl = import.meta.env.DEV ? "" : "https://j13a201a.p.ssafy.io";
    const sseUrl = `${baseUrl}/smart/events?locationId=${locationId}`;
    console.log("🔗 직접 SSE 연결 시도:", sseUrl);

    setSseConnectionStatus("connecting");
    const eventSource = new EventSource(sseUrl, { withCredentials: true });
    eventSourceRef.current = eventSource;

    eventSource.onopen = () => {
      console.log("✅ 직접 SSE 연결 성공!");
      setSseRetryCount(0);
      setSseConnectionStatus("connected");
      setLastSSEEventTime(Date.now());
    };

    eventSource.onmessage = (event: MessageEvent) => {
      setLastSSEEventTime(Date.now());
      try {
        const data = JSON.parse(event.data);
        handleSSEEvent(data);
      } catch (e) {
        console.error("❌ 직접 SSE 이벤트 파싱 오류:", e);
      }
    };

    eventSource.onerror = (error) => {
      console.error("❌ 직접 SSE 연결 에러:", error);
      setSseConnectionStatus("disconnected");

      if (import.meta.env.DEV) {
        console.log("💡 로컬 환경에서는 SSE 서버가 없어서 실패가 정상입니다.");
      } else if (sseRetryCount < maxRetries) {
        console.log(
          `🔄 직접 SSE 재연결 시도 (${sseRetryCount + 1}/${maxRetries})`
        );
        setSseRetryCount((prev) => prev + 1);
        setTimeout(() => {
          initializeDirectSSE();
        }, 3000);
      } else {
        console.log("❌ 직접 SSE 재연결 최대 시도 횟수 초과");
      }

      eventSource.close();
      eventSourceRef.current = null;
    };
  }, [getLocationId, handleSSEEvent, sseRetryCount]);

  useEffect(() => {
    if (!enabled) {
      setSseConnectionStatus("disconnected");
      return;
    }
    const initializeSharedWorker = async () => {
      if (typeof SharedWorker === "undefined") {
        console.warn("⚠️ Shared Worker 미지원. 직접 SSE 사용.");
        initializeDirectSSE();
        return;
      }

      try {
        console.log("🔗 Shared Worker를 통한 SSE 연결 시작");
        const worker = new SharedWorker("/sse-worker.js");
        sharedWorkerRef.current = worker;
        workerPortRef.current = worker.port;

        worker.port.onmessage = (e) => {
          const { type, status, data, timestamp } = e.data || {};
          switch (type) {
            case "connection_status":
              setSseConnectionStatus(status as ConnectionStatus);
              if (status === "connected") setLastSSEEventTime(Date.now());
              break;
            case "sse_event":
              setLastSSEEventTime(timestamp);
              handleSSEEvent(data);
              break;
            case "pong":
              setLastSSEEventTime(timestamp);
              break;
            default:
              // ignore
              break;
          }
        };

        worker.port.addEventListener("messageerror", (error: MessageEvent) => {
          console.error("❌ Shared Worker messageerror:", error);
          setSseConnectionStatus("disconnected");
        });

        worker.port.start();

        const locationId = await getLocationId();
        if (!locationId) {
          console.warn("사용자 정보에서 locationId를 찾을 수 없습니다.");
          return;
        }

        worker.port.postMessage({ type: "init", data: { locationId } });
        console.log("✅ Shared Worker 초기화 완료");
      } catch (e) {
        console.error("❌ Shared Worker 초기화 실패:", e);
        console.log("🔄 직접 SSE로 폴백");
        initializeDirectSSE();
      }
    };

    initializeSharedWorker();

    return () => {
      if (workerPortRef.current) {
        workerPortRef.current.close();
        workerPortRef.current = null;
      }
      if (sharedWorkerRef.current) {
        sharedWorkerRef.current = null;
      }
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
      setSseConnectionStatus("disconnected");
    };
  }, [enabled, getLocationId, handleSSEEvent, initializeDirectSSE]);

  return { sseConnectionStatus, lastSSEEventTime };
}
