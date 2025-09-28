import { httpClient } from "../../../../shared/infrastructure/api/httpClient";
import type {
  PowerDeltasResponse,
  PowerDeltasRequest,
} from "../../domain/PowerDeltas";

export const powerDeltasApi = {
  getPowerDeltas: async (
    request: PowerDeltasRequest
  ): Promise<PowerDeltasResponse> => {
    const response = await httpClient.get("/smart/daily/power-deltas", {
      params: {
        days: request.days,
      },
    });
    return response.data;
  },
};