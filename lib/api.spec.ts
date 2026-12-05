import { ApiError, request } from "./api";

const response = (payload: unknown, status: number, statusText = "") =>
  ({
    status,
    statusText,
    ok: status >= 200 && status < 300,
    json: async () => payload,
  }) as Response;

describe("request", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("serializes JSON, includes credentials, and returns a parsed response", async () => {
    const fetchMock = jest
      .spyOn(global, "fetch")
      .mockResolvedValue(response({ id: "story-1" }, 200));

    await expect(
      request("/stories", {
        method: "POST",
        body: { theme: "HONESTY" },
        cookie: "sid=session-token",
      }),
    ).resolves.toEqual({ id: "story-1" });

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/v1\/stories$/),
      expect.objectContaining({
        method: "POST",
        credentials: "include",
        body: JSON.stringify({ theme: "HONESTY" }),
        headers: expect.objectContaining({
          "content-type": "application/json",
          cookie: "sid=session-token",
          "x-csrf-protection": "1",
        }),
      }),
    );
  });

  it("returns undefined for a successful 204 response", async () => {
    jest.spyOn(global, "fetch").mockResolvedValue(response(undefined, 204));
    await expect(
      request("/auth/logout", { method: "POST" }),
    ).resolves.toBeUndefined();
  });

  it("passes FormData through without forcing a JSON content type", async () => {
    const fetchMock = jest
      .spyOn(global, "fetch")
      .mockResolvedValue(response({ id: "story-1" }, 201));
    const form = new FormData();
    form.append("topic", "دوست داشتن حیوانات");

    await request("/stories", { method: "POST", body: form });

    const init = fetchMock.mock.lastCall?.[1] as RequestInit;
    expect(init.body).toBe(form);
    expect(init.headers).toEqual(
      expect.objectContaining({ "x-csrf-protection": "1" }),
    );
    expect(init.headers).not.toEqual(
      expect.objectContaining({ "content-type": "application/json" }),
    );
  });

  it("does not add mutation proof to a safe request", async () => {
    const fetchMock = jest
      .spyOn(global, "fetch")
      .mockResolvedValue(response({ ok: true }, 200));

    await request("/auth/me", { method: "GET" });

    const init = fetchMock.mock.lastCall?.[1] as RequestInit;
    expect(init.headers).not.toEqual(
      expect.objectContaining({ "x-csrf-protection": expect.anything() }),
    );
  });

  it("never emits x-internal-token or x-client-ip from the browser", async () => {
    const fetchMock = jest
      .spyOn(global, "fetch")
      .mockResolvedValue(response({ ok: true }, 200));

    await request("/auth/change-password", {
      method: "POST",
      clientIp: "203.0.113.10",
    });

    const headers = (fetchMock.mock.lastCall?.[1] as RequestInit)
      .headers as Record<string, string>;
    expect(headers["x-internal-token"]).toBeUndefined();
    expect(headers["x-client-ip"]).toBeUndefined();
  });

  it("maps API error arrays and preserves status and payload", async () => {
    jest
      .spyOn(global, "fetch")
      .mockResolvedValue(
        response(
          {
            message: ["phone is invalid", "name is short"],
            code: "VALIDATION",
          },
          400,
          "Bad Request",
        ),
      );

    await expect(
      request("/auth/register", { method: "POST", body: {} }),
    ).rejects.toEqual(
      expect.objectContaining<ApiError>({
        name: "ApiError",
        status: 400,
        message: "phone is invalid، name is short",
        body: {
          message: ["phone is invalid", "name is short"],
          code: "VALIDATION",
        },
      }),
    );
  });
});
