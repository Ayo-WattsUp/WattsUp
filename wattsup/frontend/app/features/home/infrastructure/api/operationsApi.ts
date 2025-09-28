import type {
  OperationsRequest,
  OperationsResponse,
} from "../../domain/Operations";

const BASE_URL = "https://j13a201a.p.ssafy.io/smart/daily/operations";

export const operationsApi = {
  async getOperations(
    request: OperationsRequest,
    token: string
  ): Promise<OperationsResponse> {
    const url = new URL(BASE_URL);
    url.searchParams.append("days", request.days.toString());

    const response = await fetch(url.toString(), {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return await response.json();
  },
};
