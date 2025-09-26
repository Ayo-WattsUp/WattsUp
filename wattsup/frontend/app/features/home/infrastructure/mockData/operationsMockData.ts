import type { OperationsResponse } from "../../domain/Operations";

export const operationsMockData: OperationsResponse = {
  "success": true,
  "count": 12,
  "data": [
    {
      "timestamp": "2025-09-17T00:00:00.000Z",
      "temperature": 24.8,
      "windchill": 4.2,
      "humidity": 68,
      "houses": [
        {
          "houseId": "870d1ce1-0733-453d-95f0-012dcfc93138",
          "houseType": 1,
          "appliances": [
            {
              "name": "세탁기",
              "deviceId": "417194e1-be31-6d08-b222-48e37ee4ad0e",
              "power_consumption": 450,
              "energy_efficiency": 85.2,
              "active_inactive": [0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0]
            },
            {
              "name": "벽걸이형 에어컨",
              "deviceId": "660e29dd-5e57-9a89-5cb9-df9a41cf6c59",
              "power_consumption": 850,
              "energy_efficiency": 92.5,
              "active_inactive": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0]
            },
            {
              "name": "Samsung 8 Series (55)",
              "deviceId": "7396afdd-3f94-ea4e-4e41-ccd9ff1e473d",
              "power_consumption": 180,
              "energy_efficiency": 88.7,
              "active_inactive": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1]
            },
            {
              "name": "건조기",
              "deviceId": "ae093719-0428-2d8a-99f8-27aa599eda7d",
              "power_consumption": 920,
              "energy_efficiency": 78.9,
              "active_inactive": [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
            }
          ]
        }
      ]
    },
    {
      "timestamp": "2025-09-18T00:00:00.000Z",
      "temperature": 23.2,
      "windchill": 3.8,
      "humidity": 72,
      "houses": [
        {
          "houseId": "870d1ce1-0733-453d-95f0-012dcfc93138",
          "houseType": 1,
          "appliances": [
            {
              "name": "세탁기",
              "deviceId": "417194e1-be31-6d08-b222-48e37ee4ad0e",
              "power_consumption": 450,
              "energy_efficiency": 85.2,
              "active_inactive": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
            },
            {
              "name": "벽걸이형 에어컨",
              "deviceId": "660e29dd-5e57-9a89-5cb9-df9a41cf6c59",
              "power_consumption": 850,
              "energy_efficiency": 92.5,
              "active_inactive": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0]
            },
            {
              "name": "Samsung 8 Series (55)",
              "deviceId": "7396afdd-3f94-ea4e-4e41-ccd9ff1e473d",
              "power_consumption": 180,
              "energy_efficiency": 88.7,
              "active_inactive": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1]
            },
            {
              "name": "건조기",
              "deviceId": "ae093719-0428-2d8a-99f8-27aa599eda7d",
              "power_consumption": 920,
              "energy_efficiency": 78.9,
              "active_inactive": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
            }
          ]
        }
      ]
    },
    {
      "timestamp": "2025-09-19T00:00:00.000Z",
      "temperature": 26.1,
      "windchill": 5.1,
      "humidity": 65,
      "houses": [
        {
          "houseId": "870d1ce1-0733-453d-95f0-012dcfc93138",
          "houseType": 1,
          "appliances": [
            {
              "name": "세탁기",
              "deviceId": "417194e1-be31-6d08-b222-48e37ee4ad0e",
              "power_consumption": 450,
              "energy_efficiency": 85.2,
              "active_inactive": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0]
            },
            {
              "name": "벽걸이형 에어컨",
              "deviceId": "660e29dd-5e57-9a89-5cb9-df9a41cf6c59",
              "power_consumption": 850,
              "energy_efficiency": 92.5,
              "active_inactive": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0]
            },
            {
              "name": "Samsung 8 Series (55)",
              "deviceId": "7396afdd-3f94-ea4e-4e41-ccd9ff1e473d",
              "power_consumption": 180,
              "energy_efficiency": 88.7,
              "active_inactive": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1]
            },
            {
              "name": "건조기",
              "deviceId": "ae093719-0428-2d8a-99f8-27aa599eda7d",
              "power_consumption": 920,
              "energy_efficiency": 78.9,
              "active_inactive": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
            }
          ]
        }
      ]
    },
    {
      "timestamp": "2025-09-20T00:00:00.000Z",
      "temperature": 22.7,
      "windchill": 3.9,
      "humidity": 70,
      "houses": [
        {
          "houseId": "870d1ce1-0733-453d-95f0-012dcfc93138",
          "houseType": 1,
          "appliances": [
            {
              "name": "세탁기",
              "deviceId": "417194e1-be31-6d08-b222-48e37ee4ad0e",
              "power_consumption": 450,
              "energy_efficiency": 85.2,
              "active_inactive": [0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
            },
            {
              "name": "벽걸이형 에어컨",
              "deviceId": "660e29dd-5e57-9a89-5cb9-df9a41cf6c59",
              "power_consumption": 850,
              "energy_efficiency": 92.5,
              "active_inactive": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0]
            },
            {
              "name": "Samsung 8 Series (55)",
              "deviceId": "7396afdd-3f94-ea4e-4e41-ccd9ff1e473d",
              "power_consumption": 180,
              "energy_efficiency": 88.7,
              "active_inactive": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0]
            },
            {
              "name": "건조기",
              "deviceId": "ae093719-0428-2d8a-99f8-27aa599eda7d",
              "power_consumption": 920,
              "energy_efficiency": 78.9,
              "active_inactive": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
            }
          ]
        }
      ]
    },
    {
      "timestamp": "2025-09-21T00:00:00.000Z",
      "temperature": 25.3,
      "windchill": 4.7,
      "humidity": 62,
      "houses": [
        {
          "houseId": "870d1ce1-0733-453d-95f0-012dcfc93138",
          "houseType": 1,
          "appliances": [
            {
              "name": "세탁기",
              "deviceId": "417194e1-be31-6d08-b222-48e37ee4ad0e",
              "power_consumption": 450,
              "energy_efficiency": 85.2,
              "active_inactive": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
            },
            {
              "name": "벽걸이형 에어컨",
              "deviceId": "660e29dd-5e57-9a89-5cb9-df9a41cf6c59",
              "power_consumption": 850,
              "energy_efficiency": 92.5,
              "active_inactive": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0]
            },
            {
              "name": "Samsung 8 Series (55)",
              "deviceId": "7396afdd-3f94-ea4e-4e41-ccd9ff1e473d",
              "power_consumption": 180,
              "energy_efficiency": 88.7,
              "active_inactive": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1]
            },
            {
              "name": "건조기",
              "deviceId": "ae093719-0428-2d8a-99f8-27aa599eda7d",
              "power_consumption": 920,
              "energy_efficiency": 78.9,
              "active_inactive": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0]
            }
          ]
        }
      ]
    },
    {
      "timestamp": "2025-09-22T00:00:00.000Z",
      "temperature": 21.4,
      "windchill": 2.8,
      "humidity": 75,
      "houses": [
        {
          "houseId": "870d1ce1-0733-453d-95f0-012dcfc93138",
          "houseType": 1,
          "appliances": [
            {
              "name": "세탁기",
              "deviceId": "417194e1-be31-6d08-b222-48e37ee4ad0e",
              "power_consumption": 450,
              "energy_efficiency": 85.2,
              "active_inactive": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
            },
            {
              "name": "벽걸이형 에어컨",
              "deviceId": "660e29dd-5e57-9a89-5cb9-df9a41cf6c59",
              "power_consumption": 850,
              "energy_efficiency": 92.5,
              "active_inactive": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0]
            },
            {
              "name": "Samsung 8 Series (55)",
              "deviceId": "7396afdd-3f94-ea4e-4e41-ccd9ff1e473d",
              "power_consumption": 180,
              "energy_efficiency": 88.7,
              "active_inactive": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0]
            },
            {
              "name": "건조기",
              "deviceId": "ae093719-0428-2d8a-99f8-27aa599eda7d",
              "power_consumption": 920,
              "energy_efficiency": 78.9,
              "active_inactive": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
            }
          ]
        }
      ]
    },
    {
      "timestamp": "2025-09-23T00:00:00.000Z",
      "temperature": 27.2,
      "windchill": 5.8,
      "humidity": 58,
      "houses": [
        {
          "houseId": "870d1ce1-0733-453d-95f0-012dcfc93138",
          "houseType": 1,
          "appliances": [
            {
              "name": "세탁기",
              "deviceId": "417194e1-be31-6d08-b222-48e37ee4ad0e",
              "power_consumption": 450,
              "energy_efficiency": 85.2,
              "active_inactive": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
            },
            {
              "name": "벽걸이형 에어컨",
              "deviceId": "660e29dd-5e57-9a89-5cb9-df9a41cf6c59",
              "power_consumption": 850,
              "energy_efficiency": 92.5,
              "active_inactive": [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0]
            },
            {
              "name": "Samsung 8 Series (55)",
              "deviceId": "7396afdd-3f94-ea4e-4e41-ccd9ff1e473d",
              "power_consumption": 180,
              "energy_efficiency": 88.7,
              "active_inactive": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1]
            },
            {
              "name": "건조기",
              "deviceId": "ae093719-0428-2d8a-99f8-27aa599eda7d",
              "power_consumption": 920,
              "energy_efficiency": 78.9,
              "active_inactive": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
            }
          ]
        }
      ]
    },
    {
      "timestamp": "2025-09-24T00:00:00.000Z",
      "temperature": 23.9,
      "windchill": 4.1,
      "humidity": 67,
      "houses": [
        {
          "houseId": "870d1ce1-0733-453d-95f0-012dcfc93138",
          "houseType": 1,
          "appliances": [
            {
              "name": "세탁기",
              "deviceId": "417194e1-be31-6d08-b222-48e37ee4ad0e",
              "power_consumption": 450,
              "energy_efficiency": 85.2,
              "active_inactive": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0]
            },
            {
              "name": "벽걸이형 에어컨",
              "deviceId": "660e29dd-5e57-9a89-5cb9-df9a41cf6c59",
              "power_consumption": 850,
              "energy_efficiency": 92.5,
              "active_inactive": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0]
            },
            {
              "name": "Samsung 8 Series (55)",
              "deviceId": "7396afdd-3f94-ea4e-4e41-ccd9ff1e473d",
              "power_consumption": 180,
              "energy_efficiency": 88.7,
              "active_inactive": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0]
            },
            {
              "name": "건조기",
              "deviceId": "ae093719-0428-2d8a-99f8-27aa599eda7d",
              "power_consumption": 920,
              "energy_efficiency": 78.9,
              "active_inactive": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
            }
          ]
        }
      ]
    },
    {
      "timestamp": "2025-09-25T00:00:00.000Z",
      "temperature": 24.6,
      "windchill": 4.3,
      "humidity": 71,
      "houses": [
        {
          "houseId": "870d1ce1-0733-453d-95f0-012dcfc93138",
          "houseType": 1,
          "appliances": [
            {
              "name": "세탁기",
              "deviceId": "417194e1-be31-6d08-b222-48e37ee4ad0e",
              "power_consumption": 450,
              "energy_efficiency": 85.2,
              "active_inactive": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
            },
            {
              "name": "벽걸이형 에어컨",
              "deviceId": "660e29dd-5e57-9a89-5cb9-df9a41cf6c59",
              "power_consumption": 850,
              "energy_efficiency": 92.5,
              "active_inactive": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0]
            },
            {
              "name": "Samsung 8 Series (55)",
              "deviceId": "7396afdd-3f94-ea4e-4e41-ccd9ff1e473d",
              "power_consumption": 180,
              "energy_efficiency": 88.7,
              "active_inactive": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1]
            },
            {
              "name": "건조기",
              "deviceId": "ae093719-0428-2d8a-99f8-27aa599eda7d",
              "power_consumption": 920,
              "energy_efficiency": 78.9,
              "active_inactive": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
            }
          ]
        }
      ]
    },
    {
      "timestamp": "2025-09-26T00:00:00.000Z",
      "temperature": 22.1,
      "windchill": 3.5,
      "humidity": 74,
      "houses": [
        {
          "houseId": "870d1ce1-0733-453d-95f0-012dcfc93138",
          "houseType": 1,
          "appliances": [
            {
              "name": "세탁기",
              "deviceId": "417194e1-be31-6d08-b222-48e37ee4ad0e",
              "power_consumption": 450,
              "energy_efficiency": 85.2,
              "active_inactive": [0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
            },
            {
              "name": "벽걸이형 에어컨",
              "deviceId": "660e29dd-5e57-9a89-5cb9-df9a41cf6c59",
              "power_consumption": 850,
              "energy_efficiency": 92.5,
              "active_inactive": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0]
            },
            {
              "name": "Samsung 8 Series (55)",
              "deviceId": "7396afdd-3f94-ea4e-4e41-ccd9ff1e473d",
              "power_consumption": 180,
              "energy_efficiency": 88.7,
              "active_inactive": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0]
            },
            {
              "name": "건조기",
              "deviceId": "ae093719-0428-2d8a-99f8-27aa599eda7d",
              "power_consumption": 920,
              "energy_efficiency": 78.9,
              "active_inactive": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
            }
          ]
        }
      ]
    },
    {
      "timestamp": "2025-09-27T00:00:00.000Z",
      "temperature": 26.8,
      "windchill": 5.4,
      "humidity": 61,
      "houses": [
        {
          "houseId": "870d1ce1-0733-453d-95f0-012dcfc93138",
          "houseType": 1,
          "appliances": [
            {
              "name": "세탁기",
              "deviceId": "417194e1-be31-6d08-b222-48e37ee4ad0e",
              "power_consumption": 450,
              "energy_efficiency": 85.2,
              "active_inactive": [0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
            },
            {
              "name": "벽걸이형 에어컨",
              "deviceId": "660e29dd-5e57-9a89-5cb9-df9a41cf6c59",
              "power_consumption": 850,
              "energy_efficiency": 92.5,
              "active_inactive": [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0]
            },
            {
              "name": "Samsung 8 Series (55)",
              "deviceId": "7396afdd-3f94-ea4e-4e41-ccd9ff1e473d",
              "power_consumption": 180,
              "energy_efficiency": 88.7,
              "active_inactive": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1]
            },
            {
              "name": "건조기",
              "deviceId": "ae093719-0428-2d8a-99f8-27aa599eda7d",
              "power_consumption": 920,
              "energy_efficiency": 78.9,
              "active_inactive": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
            }
          ]
        }
      ]
    },
    {
      "timestamp": "2025-09-28T00:00:00.000Z",
      "temperature": 23.5,
      "windchill": 3.7,
      "humidity": 69,
      "houses": [
        {
          "houseId": "870d1ce1-0733-453d-95f0-012dcfc93138",
          "houseType": 1,
          "appliances": [
            {
              "name": "세탁기",
              "deviceId": "417194e1-be31-6d08-b222-48e37ee4ad0e",
              "power_consumption": 450,
              "energy_efficiency": 85.2,
              "active_inactive": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0]
            },
            {
              "name": "벽걸이형 에어컨",
              "deviceId": "660e29dd-5e57-9a89-5cb9-df9a41cf6c59",
              "power_consumption": 850,
              "energy_efficiency": 92.5,
              "active_inactive": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0]
            },
            {
              "name": "Samsung 8 Series (55)",
              "deviceId": "7396afdd-3f94-ea4e-4e41-ccd9ff1e473d",
              "power_consumption": 180,
              "energy_efficiency": 88.7,
              "active_inactive": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1]
            },
            {
              "name": "건조기",
              "deviceId": "ae093719-0428-2d8a-99f8-27aa599eda7d",
              "power_consumption": 920,
              "energy_efficiency": 78.9,
              "active_inactive": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0]
            }
          ]
        }
      ]
    }
  ]
};